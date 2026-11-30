---
title: C++的多线程编程（一）
description: 进程、线程、std::async、std::thread 与线程生命周期
---

# C++的多线程编程（一）

我们刚学编程的时候，代码大多数时候是一个线程跑到尾。那对于一些大型计算任务，比如大型游戏，一个线程从头跑到尾，效率太低。现代 CPU 动辄几十个核，难道一核有难、八核围观？这显然是不合适的。还有另一些情形：假如现在有两个任务，一个是要从网上下载某个超大型资源，另一个是要处理这些资源。朴素的想法是先把所有东西全都拉下来然后再一起处理，但这样就会造成资源的浪费：下载的时候 CPU 在睡觉，不能把这段时间给利用起来。

本章默认的 C++ 标准为 **C++23**。

## 前置知识：程序执行原理

在深入学习多线程编程之前，我们需要了解一些基本的程序执行原理：操作系统是如何调度程序的，CPU 是如何执行程序的。

### 进程

操作系统是一个资源管理器，它管理着计算机的各种资源，包括 CPU、内存、磁盘、网络等。

当一个程序执行起来的时候，操作系统会为它分配一个独立的内存空间，并为它创建一个**进程**，即“进行中的程序”。多数程序仅由一个进程构成，但也有一些程序会创建多个进程来完成不同的任务。每个进程都有自己的内存空间和资源，它们之间是相互隔离的。

进程是操作系统调度资源的基本单位。当一个进程被创建时，操作系统会为该进程分配一个唯一的“进程标识符”（Process ID，PID），并为其分配内存空间和其他资源。进程中的代码会被加载到内存中，并开始执行。这个过程的资源开销是比较大的。由于不同进程的内存空间相互隔离，因此要让进程之间通信，必须经过系统调用，这个开销也是较大的。

为了允许计算机执行多个线程，操作系统会进行时间片轮转调度。时间片是 CPU 分配给每个进程的时间段，操作系统会在不同进程之间切换，让它们轮流使用 CPU。这样看起来就像是多个进程同时在运行，但实际上在任意时刻，CPU 只会执行一个进程的指令。

### 线程

线程是 CPU 调度的基本单位，可以理解为一个单一的计算任务或执行路径。一个进程可以包含多个线程，这些线程共享进程的内存空间和资源。线程之间的切换开销比进程之间的切换开销小得多。这样，一个复杂的计算任务（进程）就可以被拆分成许多小的线程，并让它们同时运行在不同的 CPU 核心上，从而提升整体的计算效率。打个比方，进程是“项目组”，而线程则是“员工”；领取资源是以“项目组”的名义领取的，而具体的工作则是由“员工”来完成的。通过合理地分配任务，不同的员工同时进行不同的工作，就能提高整个项目组的工作效率。

## 基本多线程编程

### 从异步说开去

C++ 中的异步本质上也是多线程编程的一种形式，即 `std::async`。异步是 C++ 中最方便的启动多线程任务的一种方式。它可以让你在后台执行一个函数，并在需要的时候获取其结果，而不需要显式管理线程的创建和销毁。

```cpp
#include <chrono>
#include <future>
#include <print>
#include <thread>

int compute() {
    // 假装这是一个耗时的计算任务，比如两个大有序数组的归并
    std::println("Computing...");
    std::this_thread::sleep_for(std::chrono::seconds(10));
    return 42;
}

int main() {
    // 异步启动 compute()，结果在需要的时候再去获取
    std::future<int> result = std::async(std::launch::async, compute);

    // 该干嘛干嘛
    std::println("Doing other things...");

    // 如果结果没计算完，这里会等待
    int value = result.get();
    std::println("Result: {}", value);
    return 0;
}
```

这就是最基本的多线程编程。在这个例子中，`std::future` 指的是“未来的值”，它是一个占位符，表示某个值将在未来的某个时间点被计算出来。通过调用 `get()` 方法，我们可以获取这个值。如果计算还没有完成，`get()` 会阻塞当前线程，直到计算完成并返回结果。

`std::async` 是一个函数模板，其签名类似于：

```cpp
template <class F, class... Args>
std::future<std::invoke_result_t<F, Args...>> async(F&& f, Args&&... args);
```

它接受一个可调用对象（函数、函数指针、lambda 表达式等）和一组参数，并返回一个 `std::future` 对象。`std::launch::async` 表示异步任务应该在新线程中执行；`std::launch::deferred` 表示延迟执行，直到调用 `get()` 时才执行。

### 发生了什么？

用 GDB 调试这个程序，可以看到类似下面的过程：

```text
Breakpoint 1, main () at test.cc:14
14      int main()
(gdb) n
16              std::future<int> result = std::async(std::launch::async, compute);
(gdb) n
[New Thread 0x7ffff77ff6c0 (LWP 228816)]
...
Thread 2 "test" hit Breakpoint 2, compute () at test.cc:6
6       int compute()
...
Computing...
[Thread 0x7ffff77ff6c0 (LWP 228816) exited]
Result: 42
```

当 `std::async(std::launch::async, compute)` 被调用时，C++ 会创建一个新的线程来执行 `compute()` 函数。这个新线程会在后台运行，而主线程继续执行后续代码。

如果显式声明一个线程，代码就会这样：

```cpp
#include <chrono>
#include <future>
#include <print>
#include <thread>

int compute() {
    std::println("Computing...");
    std::this_thread::sleep_for(std::chrono::seconds(10));
    return 42;
}

int main() {
    std::promise<int> promise;
    std::future<int> result = promise.get_future();

    std::thread t([&promise]() {
        int value = compute();
        promise.set_value(value);
    });

    std::println("Doing other things...");

    int value = result.get();
    std::println("Result: {}", value);

    t.join(); // 等待线程结束
    return 0;
}
```

可以看到，新的线程发起了一个“承诺”，承诺它将在未来的时间点提供一个数值。然后，在这个承诺下，线程自己去跑 `compute()` 函数，计算完毕后将结果放入承诺中。主线程则继续执行其他任务，直到需要结果时才去获取它。

### 线程生命周期管理

在多线程编程中，线程的生命周期管理是一个重要的问题。整个进程结束时，所有子线程必须结束，随后主线程才能结束，否则会引发未定义行为。

通常，我们会使用 `std::thread` 的 `join()` 方法来等待线程完成，或者使用 `detach()` 方法让线程独立运行。

`join()` 方法的意思是：阻塞当前线程，直到本线程完成执行。完成执行后，线程会被销毁，资源会被释放。使用 `join()` 可以确保线程在程序结束前完成任务，避免出现未定义行为。C++ 的 RAII 在这里也发挥了作用：C++20 的 `std::jthread` 会在该线程析构时自动调用 `join()` 方法，确保线程在程序结束前完成任务。此外，该类还支持 `stop_token`，可以在需要时优雅地停止线程。用 `std::jthread` 重写上述程序如下：

```cpp
#include <chrono>
#include <future>
#include <print>
#include <thread>

int compute() {
    std::println("Computing...");
    std::this_thread::sleep_for(std::chrono::seconds(10));
    return 42;
}

int main() {
    std::promise<int> promise;
    std::future<int> result = promise.get_future();

    // std::jthread 会在析构时自动 join
    std::jthread t([&promise]() {
        int value = compute();
        promise.set_value(value);
    });

    std::println("Doing other things...");

    int value = result.get();
    std::println("Result: {}", value);
    return 0;
}
```

`detach()` 方法的意思是：让线程脱离主线程的控制，独立运行。这样，主线程不会等待该线程完成，而是继续执行后续代码。使用 `detach()` 需要特别小心，因为如果主线程在子线程完成之前就结束了，那么子线程可能会在后台继续运行，导致资源泄漏或程序崩溃。

有了这个基础，我们就可以在 C++ 中进行多线程编程了。

<Exercise title="例 7.1.1（一千万整数排序）" id="parallel-sort">

请对一个一千万个整数的数组进行排序。

<template #answer>

字越少，事越大。一千万个整数已经不是一般单线程程序能轻松应付的了。归并排序天生适合多线程：把数组分成两半，分别排序，再合并。递归到每段不超过 1000 个元素时，直接 `std::sort`。

但要注意，不能真的让每个 1000 元素的段都去 `std::async`：一千万数据会创建约一万个线程，峰值可能达到数千，调度开销反而拖垮程序。下面的实现用 `depth` 限制异步递归的层数，把并发线程数控制在约 $2^{depth}$。

```cpp
#include <algorithm>
#include <bit>
#include <future>
#include <numeric>
#include <print>
#include <random>
#include <thread>
#include <vector>

std::vector<int> parallel_merge_sort(std::vector<int>& arr, int depth) {
    if (arr.size() <= 1000 || depth <= 0) {
        std::sort(arr.begin(), arr.end());
        return arr;
    }

    std::size_t mid = arr.size() / 2;
    std::vector<int> left(arr.begin(), arr.begin() + mid);
    std::vector<int> right(arr.begin() + mid, arr.end());

    // 只在前 depth 层异步，线程数上限约为 2^depth
    auto left_future = std::async(std::launch::async, [&left, depth] {
        return parallel_merge_sort(left, depth - 1);
    });
    auto right_sorted = parallel_merge_sort(right, depth - 1);
    auto left_sorted = left_future.get();

    std::vector<int> sorted(left_sorted.size() + right_sorted.size());
    std::merge(left_sorted.begin(), left_sorted.end(),
               right_sorted.begin(), right_sorted.end(),
               sorted.begin());
    return sorted;
}

int main() {
    std::vector<int> arr(10000000);
    std::iota(arr.begin(), arr.end(), 0);
    std::shuffle(arr.begin(), arr.end(), std::mt19937{std::random_device{}()});
    std::println("Array is shuffled!");

    unsigned hw = std::thread::hardware_concurrency();
    int depth = static_cast<int>(std::bit_width(hw == 0 ? 1u : hw)) - 1;
    if (depth < 0) depth = 0;

    std::vector<int> sorted_arr = parallel_merge_sort(arr, depth);
    std::println("{}", std::ranges::is_sorted(sorted_arr) ? "Array is sorted!" : "Array is NOT sorted!");
    return 0;
}
```

也可以直接用标准库的并行执行策略：

```cpp
#include <algorithm>
#include <execution>
#include <numeric>
#include <print>
#include <random>
#include <vector>

int main() {
    std::vector<int> arr(10000000);
    std::iota(arr.begin(), arr.end(), 0);
    std::shuffle(arr.begin(), arr.end(), std::mt19937{std::random_device{}()});

    std::sort(std::execution::par, arr.begin(), arr.end());
    std::println("{}", std::ranges::is_sorted(arr) ? "Array is sorted!" : "Array is NOT sorted!");
    return 0;
}
```

手搓版本在千万级数据上表现尚可，但到一亿以上就会遇到线程过多、调度开销、内存占用等问题；这时应该使用线程池，而不是无限创建线程。

在 GCC/libstdc++ 下使用 `std::execution::par` 通常还需要链接 TBB，例如编译时加 `-ltbb`；不同标准库实现的要求可能不同。

</template>

</Exercise>
