---
title: 视图和范围
description: std::span、std::string_view 与 ranges/views 管道
---

# 视图和范围

刚刚我们讨论的都是容器本身。要处理一个容器，可能要复制或移动，或创建新的容器，这样会有额外的开销。C++20 引入了视图（View）的概念，它是一种轻量级的、不可变的、惰性求值的容器适配器。视图不会存储数据，而是提供了一种访问和操作现有容器数据的方式。

既然它是“观察数据的容器适配器”，那就天然解决了以下问题：

- 告别裸指针 + 长度这种危险的传参组合；
- 告别复制或移动容器的开销，实现零拷贝的性能优化；
- 避免 `T&` 的过度约束，让函数可以接受任意类型的容器，而不仅仅是特定类型的容器，统一接口。

必须注意，无论是什么视图，其生命周期都**不应**比被观察的容器长（编译器通常不会检查，悬垂视图是未定义行为）。

## 一般视图

一般的视图是 `std::span`。这种视图更多的是作为函数参数存在，比如说：

```cpp
#include <array>
#include <iostream>
#include <iterator>
#include <ranges>
#include <span>
#include <vector>

void print(std::span<const int> s) {
    std::cout << "size: " << s.size() << std::endl;
    std::ranges::copy(s, std::ostream_iterator<int>(std::cout, " "));
    std::cout << std::endl;
}

int main() {
    int arr[] = {1, 2, 3, 4, 5};
    print(arr); // 传入数组，可以

    std::vector<int> vec = {6, 7, 8, 9, 10};
    print(vec); // 传入 vector，也可以

    std::array<int, 5> arr2 = {11, 12, 13, 14, 15};
    print(arr2); // 传入 array，也可以
}
```

由于视图提供了 `subspan()` 方法和相关的迭代器，我们可以从一个视图中创建一个子视图，并无缝地和 STL 算法集成。

```cpp
#include <iostream>
#include <iterator>
#include <ranges>
#include <span>

int main() {
    int arr[] = {1, 2, 3, 4, 5};
    std::span<const int> s1(arr); // 观察数组 arr
    std::span<const int> s2 = s1.subspan(1, 3); // 从第 1 个元素开始，观察 3 个元素
    std::ranges::copy(s2, std::ostream_iterator<int>(std::cout, " ")); // 输出 2 3 4
}
```

这个做法通常用于快速获取一个数组的切片，方便我们遍历：

```cpp
#include <iostream>
#include <span>
#include <vector>

int main() {
    std::vector<int> vec = {1, 2, 3, 4, 5};
    for (auto x : std::span(vec).subspan(1, 3)) { // 遍历 vec 的第 1 号元素开始的 3 个元素
        std::cout << x << " "; // 输出 2 3 4
    }
}
```

总而言之，只要一个函数需要读取或修改一段**连续**的数据，但不关心数据来自什么容器，就都可以用 `std::span` 来作为参数类型。本质上可以和 `T&` 相提并论，且更灵活。只有当函数需要对原来的容器本身（而非其中的内容）进行操作时，才需要传入容器本身。

## 字符串视图

`std::string_view` 可以当成 `std::span` 的字符串特化版本。需要注意的是，它更像是 `const std::string&`，即不可变。它可以接受 C 字符串，也可以接受其他的字符串类型，如 `std::string` 等。

```cpp
#include <iostream>
#include <string>
#include <string_view>

void print(std::string_view sv) {
    std::cout << sv << std::endl;
}

int main() {
    print("Hello");                 // C 字符串
    std::string s = "World";
    print(s);                       // std::string
    std::string_view sv = s;
    print(sv.substr(0, 3));         // 视图切片，O(1)；sv 不能比 s 活得久
}
```

在普通视图的基础上，字符串视图提供了更多的字符串操作方法，如 `substr()`、`find()`、`rfind()`、`starts_with()`、`ends_with()` 等。`substr()` 只调整指针和长度，是 $O(1)$；`find()`、`rfind()` 的最坏时间复杂度仍是 $O(n)$，与 `std::string` 的查找类似。不要把它们的复杂度一概而论。

## 视图操作（范围库）

C++20 为视图的操作提供了一整套操作手段，它们被整合在 `<ranges>` 头文件中，统称为范围库（Ranges Library）。范围库提供了许多视图适配器，可以对视图进行各种操作，如过滤、转换、连接、分割等。我们先前讨论的“约束算法”，实际上就是范围库的一部分，它们可以直接作用于容器（发生了一次隐式转换）。但范围库的视图操作更为灵活，可以对视图进行链式操作，从而实现复杂的数据处理流程。

`std::ranges` 是这个范围库的大框架，而其下有很多 `std::ranges::views`（也可以简写成 `std::views`）的视图适配器对数据进行观察和变换。它们可以通过管道操作符来进行链式调用，从而实现对视图的流水线操作。

```cpp
#include <iostream>
#include <iterator>
#include <ranges>
#include <vector>

int main() {
    std::vector<int> vec = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10};
    auto view = vec | std::views::filter([](int x) { return x % 2 == 0; }) // 过滤出偶数
                    | std::views::transform([](int x) { return x * x; }); // 将偶数平方
    std::ranges::copy(view, std::ostream_iterator<int>(std::cout, " ")); // 输出 4 16 36 64 100
}
```

视图是惰性的：`filter` 和 `transform` 并不会立刻创建新容器，而是在遍历时逐个计算。因此，视图适合“读”和“流水线处理”，不要保存视图所依赖的容器已经销毁后的视图。
