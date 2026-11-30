---
title: C++的多线程编程（四）
description: 无锁数据结构、CAS、ABA、内存回收与活锁
---

# C++的多线程编程（四）

刚刚我们写的线程池，每次对 `tasks` 队列的访问都需要加锁。加锁和解锁的开销不算小，因为有 CPU 的上下文切换开销。那么有没有一种办法，能彻底规避锁的开销？这就是无锁数据结构。

## 无锁数据结构的原理

无锁数据结构的核心就是**原子操作**，因为原子操作是 CPU 提供的最小粒度的同步原语，它可以保证在多线程环境下对共享数据的访问不会发生竞态条件。

以无锁队列为例，其工作逻辑是这样的：

- **读快照**：读当前的队列头和队列尾的指针，形成一个快照；
- **计算新值**：根据快照计算出新的队列头和队列尾的指针；
- **原子试探**：使用 CAS（Compare-And-Swap）操作尝试将队列头和队列尾的指针更新为新的值；
- **重试循环**：如果 CAS 操作失败，说明有其他线程修改了队列头和队列尾的指针，那么就重新读快照、计算新值，再尝试原子更新，直到成功为止。这会在一个循环（“自旋”）中不断尝试，线程不会休眠，直到成功为止。

因此，无锁队列的工作逻辑是这样的：

```cpp
#include <atomic>
#include <chrono>
#include <functional>
#include <iostream>
#include <thread>

template <typename T>
class LockFreeQueue {
    struct Node {
        T data;
        std::atomic<Node*> next;
        Node(T val) : data(val), next(nullptr) {}
    };
    std::atomic<Node*> head;
    std::atomic<Node*> tail;

public:
    LockFreeQueue() {
        Node* dummy = new Node(T());
        head.store(dummy);
        tail.store(dummy);
    }

    ~LockFreeQueue() {
        while (Node* node = head.load()) {
            head.store(node->next.load());
            delete node;
        }
    }

    void enqueue(T val) {
        Node* newNode = new Node(val);
        Node* oldTail;
        do {
            oldTail = tail.load();
            Node* next = oldTail->next.load();
            if (next == nullptr) {
                if (oldTail->next.compare_exchange_weak(next, newNode)) {
                    break;
                }
            } else {
                tail.compare_exchange_weak(oldTail, next);
            }
        } while (true);
        tail.compare_exchange_weak(oldTail, newNode);
    }

    bool dequeue(T& val) {
        Node* oldHead;
        do {
            oldHead = head.load();
            Node* oldTail = tail.load();
            Node* next = oldHead->next.load();
            if (oldHead == oldTail) {
                if (next == nullptr) return false;
                tail.compare_exchange_weak(oldTail, next);
            } else {
                val = next->data;
                if (head.compare_exchange_weak(oldHead, next)) {
                    delete oldHead;
                    return true;
                }
            }
        } while (true);
    }
};

void DenseTask(int a) {
    std::this_thread::sleep_for(std::chrono::seconds(1));
    std::cout << "Task " << a << " done." << std::endl;
}

int main() {
    LockFreeQueue<std::function<void()>> tasks;
    for (int i = 0; i < 8; ++i) {
        tasks.enqueue([i]() { DenseTask(i); });
    }
    return 0;
}
```

<Box type="remark" title="注意">

这段代码只用来演示 CAS 流程，不能直接用于多线程。`dequeue` 在 CAS 成功后立即 `delete oldHead`，其他线程此时可能仍在读 `oldHead->next` 或 `next->data`，会造成 use-after-free，节点地址被复用后还会引出 ABA 问题。实际使用需要配合风险指针（hazard pointer）或基于时代的回收（EBR），见下文“内存回收问题”。

</Box>

无锁（自旋锁）和互斥锁（阻塞锁）的区别见下表。

<a id="tab-lock"></a>

**表 7.1　互斥锁和自旋锁的区别**

| 对比项 | 互斥锁 | 自旋锁 |
| --- | --- | --- |
| 锁的本质 | 阻塞其他线程 | 原子操作 |
| 线程挂起 | 拿不到锁就睡，让出 CPU（消极等待） | 拿不到锁就自旋，霸占 CPU（积极等待） |
| 延迟 | 有上下文切换（微秒级） | 几乎没有 |
| 死锁风险 | 有 | 有（自旋锁也是锁，加锁顺序不一致同样会死锁） |
| 活锁风险 | 通常无（阻塞等待）；`try_lock` 退让时也可能 | 有（`try_lock` 退让/重试时可能反复相撞） |
| 内存回收 | 容易（析构时释放锁） | 复杂，需要保证没有线程在自旋时访问已释放的内存 |
| 适用场景 | 绝大多数情况 | 极致性能，或绝对不能休眠的中断上下文和内核态 |

## 无锁数据结构的致命问题

虽然无锁数据结构比正常的有锁数据结构更快，但它们也有一些致命的问题，主要包括 ABA 问题、内存回收问题和活锁问题。这和有锁数据结构不同：有锁数据结构只需要维护锁的持有关系不乱，且防止 OoO 对多线程的影响就可以了，但无锁数据结构的这些问题解决难度更大。

### ABA问题

ABA 问题最典型的场景是 **pop**，而不是 push。线程甲读取栈顶 `A` 以及 `A->next == B`，准备 CAS 把栈顶从 `A` 改成 `B`；在它计算期间，线程乙先把 `A` pop 掉、再把 `B` pop 掉，然后又 push 回一个地址与 `A` 相同的节点（可能是新分配复用了同一地址，也可能是 `A` 被重新压回）。线程甲回来执行 CAS，发现栈顶“还是 A”，于是成功把栈顶改成 `B`——但此时 `B` 已经被弹出，甚至已经释放，栈顶就指向了失效节点，可能崩溃或丢数据。

这个问题的核心原因是：线程分不清 A 和 C 是不是同一个东西。为了解决这个问题，必须引入**带版本号的指针**，每次修改的时候都让版本号变化。这样，即使地址相同，版本号变了也能识别出来。

### 内存回收问题

这个问题的现象是这样的：线程甲读取某节点的数据，线程乙却 CAS 成功了，把这个节点删除了并释放了内存。线程甲继续访问这个节点的数据，结果它的指针就成了野指针，引发未定义行为。

这个问题的核心原因是线程不知道有没有其他线程在访问现有的节点。解决方法有两种：要么引入“风险指针”，让其他线程知道有东西在读这个，不让它删；要么引入基于时代的回收策略，等所有线程都进入下一个“时代”后再删除那些该删除的节点。

### 活锁

活锁通常不是 CAS 循环本身的问题。一个正确的 CAS 循环每一轮至少有一个线程成功，失败者只是重新读取、重试，系统整体仍在前进，这属于 lock-free 的进度保证。真正容易活锁的是“拿到锁后主动退让、再重试”的场景：例如两个线程都用 `try_lock` 拿锁，失败就释放自己已经拿到的锁、退避后再试，结果每次都同时放弃、又同时重试，反复相撞，谁都完不成。事务内存的冲突回滚也可能产生类似效果。换句话说，活锁来自**退让/重试策略**，而不是“自旋”这个动作本身。

活锁的杀伤力比死锁大得多。死锁可以通过加锁的顺序规避，即使在编程中未能规避，发生死锁时 CPU 立即停摆，程序卡住，监控系统会告警，运维人员可以迅速介入，也容易察觉发生死锁的位置。但活锁会伪装：不仅很难在代码中规避，而且发生时 CPU 仍然在疯狂自旋，QPS（每秒查询率）也非常高，监控系统也不会告警，唯一的线索是业务数据库中的关键数据就是不更新，不容易意识到是活锁的问题，而且排查时也很难定位到问题的根源。

解决活锁有三种手段：

- **引入随机退避机制**：线程失败后，随机休眠几个微秒或自旋几次后再尝试，错开“撞车”时间。这是 Ethernet 的 CSMA/CD 协议的核心思想。
- **指数退避**：线程失败后，休眠一定时间，如果还失败则休眠更长时间，直到成功为止。这个做法类似于 TCP 的拥塞控制算法，也是工业级别无锁队列的常用做法。
- **让出时间片**：如果是在同一个核心上超线程竞争，可以让出时间片，给其他线程机会。

实际情况中，活锁的发生概率和严重程度取决于线程数、CPU 核心数、线程调度策略、线程优先级等因素。一般来说，线程数越多、CPU 核心数越少、线程调度策略越公平、线程优先级越接近，活锁的发生概率就越高，严重程度也就越大。

## 无锁数据结构的应用

无锁数据结构虽然够快，但我非常不建议使用无锁的数据结构，尤其是手搓。这是因为无锁数据结构非常容易出错，而且一旦出错，排查起来非常困难。除非你是一个非常有经验的并发程序员，否则不要轻易尝试，而是改用有锁数据结构代替。因为有锁数据结构对大多数场景而言确实已经足够快，且代码正确性容易证明；此外，无锁带来的收益在 IO 密集型场景下微乎其微。

真的硬要用，那建议使用成熟的无锁数据结构库，包括：

- `moodycamel::ConcurrentQueue`：高吞吐队列，工业级优化。
- `boost::lockfree::queue`：Boost 库提供的简单栈和队列。

最终依然是那句话：先保证对，再保证快；能用锁解决就不要玩无锁，要用就用现成的，不要自己手搓。
