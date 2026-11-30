---
title: C++的多线程编程（三）
description: shared_mutex、原子变量、信号量、packaged_task、栅栏与并发陷阱
---

# C++的多线程编程（三）

## 更多同步原语

### 共享互斥量和读写锁

共享互斥量（`std::shared_mutex`）是一个同步原语，它允许多个线程同时读取共享数据，但在写入共享数据时，必须保证没有其他线程在读取或写入。

```cpp
#include <shared_mutex>

std::shared_mutex smtx;

// 线程 A（读线程）
{
    std::shared_lock<std::shared_mutex> lock(smtx); // 共享所有权
    // 读取共享数据，其他读线程也可以读，但不能写
}

// 线程 B（写线程）
{
    std::unique_lock<std::shared_mutex> lock(smtx); // 独占所有权
    // 写入共享数据，其他线程不能读也不能写
}
```

共享互斥量的使用场景是读多写少的情况，比如缓存、配置文件等。它可以提高并发性能，但也可能导致写线程饥饿（即写线程一直无法获取独占所有权）。

一般情况下，还是建议使用普通的互斥量和锁，因为它们的语义更简单，容易理解和使用。

### 原子变量

原子变量（`std::atomic`）是一个同步原语，它允许多个线程同时访问同一个变量而不会发生数据竞争。这是一个不需要加锁也能保证线程安全的变量，但只保证单一的读写操作原子性，不能保证复合操作的原子性。

```cpp
#include <atomic>

std::atomic<int> counter(0);

// 线程 A
counter++; // 原子操作，线程安全
if (counter.load() > 10) {
    // ...
}
// 线程 B
counter--; // 原子操作，线程安全
counter = -counter; // 事务性不安全：读和写之间可能被其他线程插入
```

为了保证最后这个复合操作的逻辑安全（编译上肯定没问题，因为所有操作都是原子的，只是操作复合了，可能在中途 `counter` 就被其他线程修改了），我们必须使用 CAS 循环（Compare-And-Swap，比较并交换）：

```cpp
std::atomic<int> counter(0);

int expected = counter.load();
int desired = -expected;
while (!counter.compare_exchange_weak(expected, desired)) {
   // 失败时 expected 会被更新为当前值
    desired = -expected;
}
```

除了 `compare_exchange_weak`，还有 `compare_exchange_strong`，它们的区别在于前者可能会因为虚假失败而返回 false，而后者则不会。一般来说，如果在循环中使用，推荐使用前者，因为它可能会更快。

此外，原子变量还解决了 CPU 的 OoO（Out-of-Order）问题。OoO 指的是 CPU 为了提高性能，允许某一条指令的操作数好了就提前开跑，而不管这条指令和前后指令的逻辑先后顺序；表现在多线程上，就是一个线程的操作可能会被重排到另一个线程的操作之前，从而导致加了锁也没用。为了解决这个问题，C++ 提供了内存顺序（memory order）来保证原子变量的操作顺序：

- `memory_order_seq_cst`：默认的顺序，保证所有线程看到的操作顺序一致；
- `memory_order_acquire`：获取操作，本线程中位于它之后的读写不能被重排到它之前；若它读到某个 release 写入的值，则该 release 之前的写入对本线程全部可见，常用于数据的“消费者”获取数据；
- `memory_order_release`：释放操作，本线程中位于它之前的读写不能被重排到它之后，常用于数据的“生产者”发布数据；
- `memory_order_relaxed`：放宽顺序，不保证操作顺序一致，但可以提高性能，实际是直面 OoO，只保证原子操作的原子性，因此建议仅在不涉及数据依赖的情况下使用。

```cpp
#include <atomic>
#include <print>

std::atomic<bool> ready{false};
int data = 0;

// 线程甲：发布
data = 42;
ready.store(true, std::memory_order_release);

// 线程乙：获取
while (!ready.load(std::memory_order_acquire));
std::println("Data: {}", data); // 读取到的 data 是 42
```

这个操作需要注意的另一点是：`release`/`acquire` 能建立“生产者-消费者”的先后关系，但并不保证所有线程对两个独立变量的写入顺序有**相同的**观察结果。经典的例子是 IRIW（Independent Reads of Independent Writes）：

```cpp
#include <atomic>
#include <thread>

std::atomic<int> x{0}, y{0};

// 写线程 W1
x.store(1, std::memory_order_seq_cst);
// 写线程 W2
y.store(1, std::memory_order_seq_cst);

// 读线程 R1
[[maybe_unused]] int r1 = x.load(std::memory_order_seq_cst);
[[maybe_unused]] int r2 = y.load(std::memory_order_seq_cst);

// 读线程 R2
[[maybe_unused]] int r3 = y.load(std::memory_order_seq_cst);
[[maybe_unused]] int r4 = x.load(std::memory_order_seq_cst);
```

在 `seq_cst` 下，`r1 == 1 && r2 == 0` 和 `r3 == 1 && r4 == 0` **不能同时成立**；否则两个读线程对“先写 x 还是先写 y”会得出互相矛盾的结论，违反所有线程看到的单一全序。若把这里的 `seq_cst` 全部换成 `release`/`acquire`，这种结果则是允许的：`acquire`/`release` 只保证成对的同步关系，不保证跨线程的全局写顺序。

这里要把 IRIW 和“消息传递”（一个线程写数据、另一个线程读数据）区分开：消息传递用 `release`/`acquire` 就够了；IRIW 关心的是**多个写者、多个读者对多个独立变量的观察顺序**，这时才需要 `seq_cst`（或更强的栅栏）。另外，不要把多个读写在同一条 `std::println` 的实参里完成——函数实参的求值顺序未指定，那样写会让例子本身变得不可分析；上面的代码把每次读写拆成独立语句，正是为了避免这个问题。

### 信号量

信号量可以理解为“停车场空位可以有多少”。其内部维护一个计数器，支持三个操作：

- `acquire()`：尝试将信号量的计数器减一，如果计数器为零，则阻塞当前线程，直到有其他线程释放信号量，即 `P()` 操作，是原子的；
- `release(n=1)`：释放一个信号量，增加计数器的值，并唤醒 $n$ 个等待的线程（如果有的话，默认为 1），即 `V()` 操作，是原子的；
- `try_acquire()`：尝试获取信号量，如果计数器为零，则立即返回 false，否则减一并返回 true。

信号量是没有所有权的，任何线程都可以释放信号量。这实际上是很灵活的，但也很危险。如果某个线程因为异常或逻辑错误少调用了 `release()`，那么其他线程就可能永远阻塞，导致假死。此外，信号量有硬上限，可以传入一个较大的数值。在极端的高性能场景，其调用开销不如无锁队列；但对于常规业务已经基本足够。最后，信号量不保护数据，只计数，因此要保护数据的话还是要加锁。

另一个信号量是 `std::binary_semaphore`，它是一个二值信号量，计数器只能为 0 或 1。强烈不建议用它替代 `std::mutex`。

其典型用途是限流，比如限制同时访问某个资源的线程数，或者实现生产者-消费者模型。

```cpp
#include <chrono>
#include <iostream>
#include <semaphore>
#include <thread>
#include <vector>

std::counting_semaphore<3> sem(3); // 计数器为 3

void heavy_task(int id) {
    sem.acquire();
    std::cout << "Thread " << id << " is doing heavy task." << std::endl;
    std::this_thread::sleep_for(std::chrono::seconds(2));
    std::cout << "Thread " << id << " finished heavy task." << std::endl;
    sem.release();
}

int main() {
    std::vector<std::thread> threads;
    for (int i = 0; i < 10; ++i) {
        threads.emplace_back(heavy_task, i);
    }
    for (auto& t : threads) {
        t.join();
    }
    return 0;
}
```

这个代码中，控制台会每隔 2 秒输出 3 行，表示同时只有三个线程在执行，而其他线程则在等待信号量的释放。

或者把它当成纯计数器也行。它实现了和原子量、条件变量类似的功能：当队列中没有东西的时候，消费者会睡觉、等着生产者产生新的数据，而不是空转 CPU。

```cpp
#include <iostream>
#include <mutex>
#include <queue>
#include <semaphore>

std::queue<int> q;
std::mutex mtx;
std::counting_semaphore<1000> data_count(0); // 假设队列不会这么长

void producer() {
    for (int i = 0; i < 10; ++i) {
        {
            std::lock_guard<std::mutex> lock(mtx);
            q.push(i);
        }
        data_count.release();
        std::cout << "Produced: " << i << std::endl;
    }
}

void consumer() {
    for (int i = 0; i < 10; ++i) {
        data_count.acquire();
        std::lock_guard<std::mutex> lock(mtx);
        int val = q.front();
        q.pop();
        std::cout << "Consumed: " << val << std::endl;
    }
}
```

### 任务打包

任务打包（`std::packaged_task`）是一个模板类，它允许你将一个可调用对象（函数、函数指针、lambda 表达式等）包装成一个任务，并与一个 `std::future` 对象关联，从而可以在未来的某个时间点获取任务的结果。

```cpp
#include <future>
#include <print>

int main() {
    std::packaged_task<int(int, int)> task([](int a, int b) { return a + b; });
    std::future<int> result = task.get_future();
    task(2, 3);
    std::println("Result: {}", result.get());
}
```

这个东西不能复制，只能移动，只能调用一次，且会把异常传进 `std::future` 对象中。当调用 `result.get()` 时，如果任务抛出了异常，那么这个异常会被重新抛出，从而可以在调用方捕获。

### 栅栏

可复用栅栏（`std::barrier`）和一次性栅栏（`std::latch`）是两个同步原语，它们都用于线程之间的同步，但有不同的使用场景。可复用栅栏是阶段性的同步，而一次性栅栏是一次性的同步。注意：这两个栅栏不是内存栅栏（fence）。

一次性栅栏是一个向下的计数器，在创建时就设定一个初始值。不同的线程可以递减这个计数器或阻塞等待，直到计数器归零。当计数器归零后，该栅栏被释放，所有等待的线程都会被唤醒。

```cpp
#include <latch>

std::latch latch(3);
// 子线程们
{
    // working...
    latch.count_down();
}

// 主线程
{
    latch.wait(); // 阻塞等待，直到计数器归零
    // 所有子线程都完成了工作
}
```

一次性栅栏是无锁的，适合用于一次性的同步场景。

可复用栅栏与前者类似，但它可以在每个阶段结束后被重置，从而可以在多个阶段中使用。

```cpp
#include <barrier>

std::barrier barrier(3);
// 子线程们
{
    for (int phase = 0; phase < 3; ++phase) {
        // 多阶段工作
        barrier.arrive_and_wait(); // 递减并等待，直到所有线程到达
    }
}
// 主线程
{
    for (auto& t : threads) {
        t.join();
    }
}
```

注意：构造栅栏时指定的线程数量必须和实际参与的线程数目一致。如果有一个线程需要中途退出，那么就必须在退出前调用 `barrier.arrive_and_drop()`，以减少后续阶段的参与计数，否则会导致其他线程一直阻塞等待，最终导致假死。

## 竞态条件、死锁和逻辑死锁

虽然在 RAII 和线程池的设计下把这三尊大佛规避了大半，但实际情形是如果逻辑错误，那这些条件都有可能发生。

### 竞态条件

在多个线程同时访问共享资源时，如果有多个线程试图读写该资源而没有明显的顺序，就可能会出现竞态条件（Race Condition）。竞态条件发生的主要原因是没有加锁或没有按原子操作，导致多个线程同时修改共享资源，从而产生不可预测的结果。竞态条件的典型结果是：程序能编译，能执行完，但结果不符合预期，且多次执行得到的结果不同。

```cpp
#include <iostream>
#include <thread>

int counter = 0; // 共享资源

void increment() {
    for (int i = 0; i < 100000; ++i) {
        ++counter; // 竞态条件
    }
}

int main() {
    std::thread t1(increment);
    std::thread t2(increment);
    t1.join();
    t2.join();
    std::cout << "Counter: " << counter << std::endl; // 结果可能不是 200000
    return 0;
}
```

为了避免竞态条件，我们有三个主要手段：

- **上锁**：

```cpp
std::mutex mtx;
void increment() {
    for (int i = 0; i < 100000; ++i) {
        std::lock_guard<std::mutex> lock(mtx);
        ++counter;
    }
}
```

- **原子操作**：

```cpp
std::atomic<int> counter(0);
void increment() {
    for (int i = 0; i < 100000; ++i) {
        ++counter;
    }
}
```

- **传拷贝而不是引用**，避免共享状态。

### 死锁

死锁是指多个线程在等待彼此持有的资源，从而导致所有线程都无法继续执行。死锁发生的主要原因是：

- **不可剥夺**：线程持有的资源不能被其他线程强行夺走；
- **占有且等待**：线程自己持有资源的同时又在等待其他线程持有的资源；
- **互斥**：线程对资源的访问是互斥的，即同一时间只能有一个线程访问资源；
- **循环等待**：线程形成一个环形的等待链，每个线程都在等待下一个线程持有的资源。

就相当于：车钥匙在家里，家门钥匙却在车里，而且车钥匙和家门钥匙都只有一把，导致车和家都无法进入。死锁的主要表现是：程序卡住了，无法继续执行，且没有任何错误提示，且并不会很吃 CPU 资源。

只要废掉这四个条件中的任何一个，就可以避免死锁的发生：

- **废掉不可剥夺**：可以使用信号量或条件变量来实现资源的可剥夺性；
- **废掉占有且等待**：要求线程一次性获取所有需要的资源；
- **废掉互斥**：使用读写锁或共享锁，允许多个线程同时访问资源；
- **废掉循环等待**：给资源分配全局顺序号，所有线程按相同顺序加锁。这是破除死锁的核心法则。

实际情况下一般按下面四步操作：

1. 固定锁顺序，约定所有线程都必须按相同的顺序加锁；
2. 一次性获取所有锁，避免占有且等待；
3. 少加锁，只有真正操作共享数据的临界区内才上锁；
4. 如果长期拿不到锁，就放弃当前操作，主动释放已有的锁，防止无限僵持。

### 逻辑死锁

逻辑死锁是指程序在逻辑上陷入了死循环，但不是因为资源竞争导致的死锁。比如说，信号量丢失（少 `release()` 了一次，导致之后的线程等待一次永远都不会来的 `release()`）、参与量计数永久未达标（少 `arrive_and_drop()` 了一次，导致之后的线程等待一次永远都不会来的同步）等。这种情况是有线程等待一个永远不来的事件，虽然不符合死锁的经典条件，效果却一致：整个系统会卡死。

对于这种情况，最好的办法就是：RAII，或永远不要绕过计数器直接操作。要么 RAII，要么在可能抛异常的地方之后再开始计数，再或者在即将抛异常之前释放计数。总之，不 RAII 的情况下，信号量或参与量必须被正确调用。

比如我们来 RAII 地包装一个信号量：

```cpp
#include <semaphore>

template <std::ptrdiff_t T>
class CountingSemaphoreGuard {
    std::counting_semaphore<T>& sem;
public:
    explicit CountingSemaphoreGuard(std::counting_semaphore<T>& s) : sem(s) {
        sem.acquire();
    }
    ~CountingSemaphoreGuard() { sem.release(); }
    CountingSemaphoreGuard(const CountingSemaphoreGuard&) = delete;
    CountingSemaphoreGuard& operator=(const CountingSemaphoreGuard&) = delete;
    CountingSemaphoreGuard(CountingSemaphoreGuard&&) = delete;
};
```

极端情况下，也可以用超时重置机制。但这是最后的手段。
