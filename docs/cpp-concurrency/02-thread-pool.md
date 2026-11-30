---
title: C++的多线程编程（二）
description: 线程池、互斥量、锁与条件变量
---

# C++的多线程编程（二）

## 线程池

既然创建线程的开销不小，那么我们为什么还要频繁创建、销毁线程呢？如果预先创造好一组线程，并让它们睡觉、等待任务的到来；当有任务时，便唤醒一些线程，让它们去干活，干完活继续睡觉，而不是被销毁；如果任务到来时，线程池中的线程都在干活，那么就让任务排队等待，等有线程空闲了再去干活。这样就可以大大减少线程的创建和销毁开销，还能控制线程的总数。而按照这个思路写出来的东西，就是**线程池**。

### 线程池的基本原理和实现

那么问题是：怎么给这群线程派任务？任务来了，谁去干活？怎么保证这个任务仅唤醒一个线程去干活？怎么保证唤醒多个线程时，这些线程不会抢着做同一件事？这些问题都需要我们去解决。

在线程池的实现中，我们通常会让所有的线程都在 `while(true)` 这个死循环中消极等待。任务被包装成一个个 `std::function<void()>` 对象，放入一个任务队列中，并由主线程通知一个线程起来干活。为了进一步保证仅有一个线程在干这个活（因为有时候线程确实可能在没有收到通知的时候被意外唤醒），我们要给这个任务队列加上锁，保证一次只有一个线程能访问它（即“获得锁”）；当其他线程获得锁时，队列中已经没有那个任务了，此时不会重复执行，而是继续睡觉。

因此，一个简单而功能完整的固定大小线程池的实现大致如下：

```cpp
#include <atomic>
#include <chrono>
#include <condition_variable>
#include <functional>
#include <future>
#include <iostream>
#include <memory>
#include <mutex>
#include <queue>
#include <stdexcept>
#include <thread>
#include <type_traits>
#include <utility>
#include <vector>

class ThreadPool {
    std::vector<std::thread> workers;              // 工作线程们
    std::queue<std::function<void()>> tasks;       // 任务队列
    std::mutex queue_mutex;                        // 任务队列的锁
    std::condition_variable condition;             // 条件变量，用于通知线程有新任务
    std::atomic<bool> stop;                        // 停止标志，用于关闭线程池

    void workerLoop() {
        while (true) {
            std::function<void()> task;
            {
                // 进块，获取 RAII 的锁
                std::unique_lock<std::mutex> lock(queue_mutex);

                // 等待条件变量，直到有任务或者线程池被停止
                condition.wait(lock, [this] { return stop || !tasks.empty(); });
                if (stop && tasks.empty())
                    return; // 停止且任务队列为空，退出线程

                task = std::move(tasks.front());
                tasks.pop();
            } // 出块，自动释放锁
            if (task) task();
        }
    }

public:
    // 构造，启动这些线程，默认为 CPU 核心数
    explicit ThreadPool(std::size_t threads = std::thread::hardware_concurrency()) : stop(false) {
        for (std::size_t i = 0; i < threads; ++i)
            workers.emplace_back(&ThreadPool::workerLoop, this);
    }

    // 析构，停止线程池，此时要保证所有线程都退出
    ~ThreadPool() {
        {
            std::unique_lock<std::mutex> lock(queue_mutex);
            stop = true;
        }
        condition.notify_all();
        for (std::thread& worker : workers)
            if (worker.joinable())
                worker.join();
    }

    ThreadPool(const ThreadPool&) = delete;
    ThreadPool& operator=(const ThreadPool&) = delete;

    // 干活（void）
    void enqueue(std::function<void()> task) {
        {
            std::unique_lock<std::mutex> lock(queue_mutex);
            if (stop) throw std::runtime_error("enqueue on stopped ThreadPool");
            tasks.emplace(std::move(task));
        }
        condition.notify_one();
    }

    // 干活（有返回值），用完美转发和 std::packaged_task
    template <class F, class... Args>
    auto enqueue(F&& f, Args&&... args) -> std::future<std::invoke_result_t<F, Args...>> {
        using return_type = std::invoke_result_t<F, Args...>;

        // 必须用共享所有权的智能指针：任务队列和返回的 future 都可能引用这个任务
        auto task = std::make_shared<std::packaged_task<return_type()>>(
            [f = std::forward<F>(f), ... args = std::forward<Args>(args)]() mutable {
                return f(args...);
            });

        std::future<return_type> res = task->get_future();
        {
            std::unique_lock<std::mutex> lock(queue_mutex);
            if (stop) throw std::runtime_error("enqueue on stopped ThreadPool");
            tasks.emplace([task]() { (*task)(); });
        }
        condition.notify_one();
        return res;
    }
};

int addsleep(int a, int b) { // 睡 1 秒的加法，模拟耗时计算
    std::this_thread::sleep_for(std::chrono::seconds(1));
    return a + b;
}

int main() {
    ThreadPool pool(4); // 4 个工作线程
    std::vector<std::future<int>> results;

    for (int i = 0; i < 8; ++i) {
        results.emplace_back(pool.enqueue(addsleep, i, i));
    }

    for (auto&& result : results) {
        std::cout << result.get() << ' ';
    }
    std::cout << std::endl;
    return 0;
}
```

如果正常，上述线程池的测试结果是：4 个线程处理 8 个各睡 1 秒的任务，约 2 秒后输出 0 到 14 之间的所有偶数。

### 互斥量和锁

互斥量（`std::mutex`）是一个同步原语，顾名思义就是“互相排斥”的量，主要作用就是保证一个共享的数据（在上述线程池中是任务队列）在同一时刻只能被一个线程访问。

可以这样理解：一个房间就是一个共享数据，一般不会把整个房间（整个共享数据）都设成锁，而是用一个门钥匙来控制谁能进去。一个线程要访问共享数据，就必须先获取这个钥匙（即获取互斥量的所有权），访问完毕后再把钥匙还回去（即释放互斥量的所有权）。因为钥匙只有一个，所以其他线程也想访问这个共享数据时就必须等待，直到钥匙被归还。

普通的锁，类似 `new`/`delete`，需要手动去获取和释放：

```cpp
std::mutex mtx;
mtx.lock();
// 访问共享数据
mtx.unlock();
```

但是如果在访问共享数据的过程中抛出了异常，那么 `unlock()` 就不会被调用，从而导致互斥量的所有权无法释放，其他线程就无法获取互斥量的所有权，从而导致死锁。为了解决这个问题，C++ 提供了许多 RAII 的锁。

最轻的 RAII 锁是 `std::lock_guard`，它在构造时获取互斥量的所有权，在析构时释放互斥量的所有权：

```cpp
std::mutex mtx;
{
    std::lock_guard<std::mutex> lock(mtx);
    // 访问共享数据，此时其他线程无法访问
} // 离开作用域，lock 析构，释放互斥量
```

`std::lock_guard` 不能复制也不能移动，而且其生命周期和作用域高度绑定，不能手动解锁加锁，而且被设计为仅能用于互斥量。在语义明确且操作简单时，它是最好的选择。

而更灵活的 RAII 锁是 `std::unique_lock`，它可以手动加锁解锁，而且可以移动，但不能复制：

```cpp
std::mutex mtx;
{
    std::unique_lock<std::mutex> lock(mtx);
    // 访问共享数据
    lock.unlock(); // 手动解锁
    // 纯计算，不访问共享数据
    lock.lock();   // 手动上锁
    // 访问共享数据
} // 离开作用域，lock 析构，释放互斥量
```

它允许手动解锁加锁、延迟加锁 `std::defer_lock`、尝试加锁 `try_lock` 等操作。另外，要配合条件变量使用的话，必须用它。

### 条件变量

条件变量（`std::condition_variable`）是一个同步原语，它允许线程在某个条件不满足时进入睡眠状态，避免空转 CPU；当条件满足时，其他线程可以通知它们醒来继续执行。

条件变量有三个主要的用法：睡觉、唤醒一个线程、唤醒所有线程。

```cpp
#include <condition_variable>
#include <mutex>

std::condition_variable cv;
std::mutex mtx;
bool ready = false;

// 线程 A：等待
{
    std::unique_lock<std::mutex> lock(mtx);
    cv.wait(lock, [&] { return ready; }); // 条件不满足就睡眠
    // 条件满足，继续执行
}

// 主线程：修改条件并通知
{
    std::lock_guard<std::mutex> lock(mtx);
    ready = true;
} // 先解锁
cv.notify_one(); // 再通知
// 或者 cv.notify_all();
```

**重要**：用条件变量让线程睡觉时，必须用带谓词的 `wait`，或把 `wait` 放在 `while (!condition)` 循环中。原因有二：

- **虚假唤醒**：操作系统可能无故唤醒线程，这不是 bug，但可能导致错误；
- **多唤醒竞争**：可能唤醒多个线程或错误的线程，也有可能在停止场景下被唤醒但没有任务可做。

另外，能唤醒一个线程就尽量不要唤醒所有线程，因为唤醒所有线程会引发“惊群效应”：虽然通过循环检查和队列 `pop` 能保证线程安全（只有一个线程能拿到任务），但其他线程被唤醒后又要进入睡眠状态，这样会造成 CPU 资源的浪费。

最后，最佳实践是**先解锁再通知**，因为如果先通知再解锁，可能会导致被唤醒的线程立即争抢锁（但此时锁还在主线程手里），从而导致被唤醒的线程被阻塞，影响程序性能。
