---
title: 泛型编程与概念
description: 函数模板、类模板、concept 约束、模板特化、变参模板与模板元编程
---

# 泛型编程与概念

泛型编程的意思是：编写与类型无关的代码，从而实现代码的重用。在 C++ 中，泛型编程的核心机制是模板（Templates）。模板允许我们编写通用的代码，可以处理不同类型的数据。现代 STL 的几乎所有组件都是基于模板实现的，因此可以支持几乎所有的类型。

本节默认的 C++ 标准为 **C++20**。

## 函数模板

在没有模板编程的时候，我们想写一个通用的加法，会这么写：

```cpp
int add(int a, int b) { return a + b; }
double add(double a, double b) { return a + b; }

int main() {
    [[maybe_unused]] int a = add(1, 2);       // 调用 int 版本
    [[maybe_unused]] double b = add(1.0, 2.0); // 调用 double 版本
    return 0;
}
```

但如果我们想支持更多类型，就需要写更多的函数重载，这样代码会变得冗长且难以维护。使用函数模板，我们可以写出一个通用的加法函数：

```cpp
template <typename T>
T add(T a, T b) { return a + b; }

int main() {
    [[maybe_unused]] int a = add(1, 2);       // 调用 int 版本
    [[maybe_unused]] double b = add(1.0, 2.0); // 调用 double 版本
    return 0;
}
```

在上述代码中，`template<typename T>` 就是模板。它声明了一个模板参数 `T`，表示函数 `add` 可以接受两个参数，这两个参数只要类型相同就可以。对于不支持加法运算符的类型，编译器会报错，但我们可以为这些类型重载加法运算符。在调用函数时，编译器会为我们选择最合适的 `T`，并生成对应的函数代码，这个过程称为模板实例化。模板实例化在编译期进行。

也可以显式指定类型，比如 `add<int>(1.0, 2.0)` 会显式调用 `add` 函数模板的 `int` 版本，编译器会将参数转换为 `int` 类型。

在试着调用一个函数的时候，编译器会按以下方式查找合适的函数：

1. 首先查找是否有与调用参数类型完全匹配的非模板函数。

```cpp
#include <iostream>

void add(int a, int b) {
    std::cout << "non-template function called" << std::endl;
}

template <typename T>
T add(T a, T b) {
    std::cout << "template function called" << std::endl;
    return a + b;
}

int main() {
    add(5, 10); // 调用非模板函数
    return 0;
}
```

2. 如果没有找到，则查找是否有与调用参数类型匹配的模板函数，并进行模板实例化。

```cpp
#include <iostream>

template <typename T>
T add(T a, T b) {
    std::cout << "template function called" << std::endl;
    return a + b;
}

int main() {
    add(5, 10); // 调用模板函数
    return 0;
}
```

3. 如果找到多个匹配的模板函数，编译器会尝试进行模板参数推导，以确定最合适的模板实例。

```cpp
#include <iostream>

template <typename T>
T add(T a, T b) {
    std::cout << "template function 1 called" << std::endl;
    return a + b;
}

template <typename T>
T add(T a, double b) {
    std::cout << "template function 2 called" << std::endl;
    return a + b;
}

int main() {
    add(5, 3.14); // 调用模板函数 2
    return 0;
}
```

4. 如果仍然无法确定唯一的匹配，编译器会报错，提示存在二义性。

```cpp
template <typename T>
T add(T a, T b) { return a + b; }

template <typename T>
T add(T a, int b) { return a + b; }

int main() {
    add(1, 1); // 二义性错误：两个模板都匹配
    return 0;
}
```

5. 如果没有找到任何匹配的函数，编译器会报错，提示找不到合适的函数。

模板也可以使用多种类型：

```cpp
template <typename T1, typename T2>
auto add(T1 a, T2 b) { return a + b; } // 使用 auto 返回类型

int main() {
    [[maybe_unused]] int a = add(1, 2);          // int
    [[maybe_unused]] double b = add(1.0, 2.0);   // double
    [[maybe_unused]] auto c = add(1, 2.0);       // double
    return 0;
}
```

## 类模板

类模板的语法类似，只不过这里是定义一个类，而不是一个函数：

```cpp
template <typename T>
class Box {
public:
    T value; // 存储一个值
    Box(T v) : value(v) {} // 构造函数
    T getValue() const { return value; } // 获取值的方法
};

int main() {
    [[maybe_unused]] Box<int> intBox(42);      // 存储整数
    [[maybe_unused]] Box<double> doubleBox(3.14); // 存储双精度浮点数
    return 0;
}
```

使用模板可以避免为每种数据类型编写重复的代码，提高代码的复用性和可维护性。

## 概念约束的模板

概念 `concept` 是 C++20 引入的一个新特性，指的是“某种类型满足某个性质”。它允许我们为模板参数定义约束条件，从而实现更灵活和安全的模板编程。概念可以用来限制模板参数的类型，确保它们满足特定的要求。比较常见的是使用 `std::integral`、`std::floating_point` 等标准库提供的概念，或者自定义概念来约束模板参数。

例如，上文写的 `add` 函数模板，我想让它只能加“整数”，就可以使用概念约束：

```cpp
#include <concepts>

template <typename T>
requires std::integral<T> // 约束 T 必须是整数类型
T add(T a, T b) { return a + b; }

int main() {
    [[maybe_unused]] auto a = add(1, 2);       // int，合法
    [[maybe_unused]] auto b = add(1L, 2L);     // long，合法
    [[maybe_unused]] auto c = add(1UL, 2UL);   // unsigned long，合法
    // auto d = add(1.0, 2.0); // 编译错误：double 不满足 std::integral
    return 0;
}
```

更多概念请参见 C++ 标准库文档。

概念可以被自定义。一般形式是 `template <typename T> concept Name = 约束表达式;`。比如：

```cpp
#include <concepts>

template <typename T>
concept Addable = requires(T a, T b) {
    { a + b } -> std::same_as<T>; // 要求 a + b 合法，且结果类型与 T 相同
};

template <typename T>
requires Addable<T>
T add(T a, T b) { return a + b; }

int main() {
    [[maybe_unused]] auto a = add(1, 2);       // int，合法
    [[maybe_unused]] auto b = add(1.0, 2.0);   // double，合法
    return 0;
}
```

虽然这种概念约束不写也行（因为无法实例化会导致编译失败），但写上概念约束可以让编译器在编译期的报错更易读，且可以让模板的使用者更清楚地知道该模板的使用限制。

## 模板特化

### 普通的特化

模板特化指的是为特定类型提供专门的实现，而不是使用通用的模板实现。模板特化可以分为完全特化和偏特化两种。完全特化指的是对“一个”类型提供专门的实现，而偏特化指的是对“某一类”类型提供专门的实现。比如对上文的 `Box<T>` 进行完全特化和偏特化：

```cpp
template <typename T>
class Box {
public:
    T value;
    Box(T v) : value(v) {}
    T getValue() const { return value; }
};

template <>
class Box<bool> { // 全特化
public:
    bool value;
    Box(bool v) : value(v) {}
    void toggle() noexcept { value = !value; } // 特化方法，切换布尔值
};

template <typename T>
class Box<T*> { // 偏特化
public:
    T* value;
    Box(T* v) : value(v) {}
    T* getValue() const { return value; }
};

int main() {
    Box<bool> boolBox(true);
    boolBox.toggle();
    int x = 1;
    [[maybe_unused]] Box<int*> intPtrBox(&x);
    [[maybe_unused]] auto value = intPtrBox.getValue();
    return 0;
}
```

模板特化很像继承，但实际不是继承：模板特化不会继承通用模板的成员。因此，在使用模板特化时，需要为特化类型提供一个完整的实现，而不是依赖于通用模板的成员。

### 受约束的成员函数

`requires` 也可以直接约束某个成员函数，让它在类型满足条件时才参与重载决议。这**不是**模板特化，也不是“概念特化”；它只是给成员函数加了一个编译期约束。例如：

```cpp
#include <concepts>

template <typename T>
class Box {
public:
    T value;
    Box(T v) : value(v) {}
    T getValue() const { return value; }

    void toggle() requires std::same_as<T, bool> { // 仅当 T 是 bool 时才参与重载
        value = !value;
    }
};

int main() {
    Box<bool> boolBox(true);
    boolBox.toggle();
    [[maybe_unused]] Box<int> intBox(42);
    // intBox.toggle(); // 编译错误：不满足概念约束
    return 0;
}
```

## 可变数量参数的模板和折叠表达式

变参模板允许我们定义接受可变数量模板参数的模板。这样，我们可以编写更加通用和灵活的代码。变参模板使用省略号（`...`）来表示可变数量的参数，通常和折叠表达式一起使用。

折叠表达式用于简洁地对可变参数模板中的参数包进行归约运算。它本质上是一种编译期的“循环”，将二元操作符依次应用于参数包的所有元素，最终生成一个单一的结果。折叠表达式常与匿名函数（lambda）配合使用，极大简化了编程代码。

```cpp
#include <iostream>

template <typename... Args>
void printAll(const Args&... args) {
    ((std::cout << args << ' '), ...); // 逗号折叠，依次输出所有参数
    std::cout << std::endl;
}

int main() {
    printAll(1, 2.5, "Hello", 'A');
    return 0;
}
```

例如计算一组数的均值：

```cpp
template <typename... Args>
double mean(Args... args) {
    return (static_cast<double>(args) + ...) / sizeof...(args); // 计算均值
}

int main() {
    [[maybe_unused]] double result = mean(1, 2, 3, 4, 5); // result = 3.0
    return 0;
}
```

在使用匿名函数时，可以直接 `(auto... args)`，而不需要手动定义模板。

```cpp
#include <vector>

// 一元右折叠：对参数包应用二元操作符（从右向左结合）
auto sum = [](auto... args) {
    return (args + ...); // 等价于 1 + (2 + (3 + 4))
};

// 包展开（并非折叠表达式）：直接构造容器
auto to_vector = [](auto... args) {
    return std::vector{args...}; // 将参数包展开为初始化列表
};

// 逗号折叠：依次执行多个操作（一元右折叠，操作符为逗号）
auto all_multiply2 = [](auto... args) {
    std::vector<int> result;
    ((result.push_back(args * 2)), ...); // 展开为 result.push_back(1*2), ...
    return result;
};

int main() {
    [[maybe_unused]] int result = sum(1, 2, 3, 4); // 10
    [[maybe_unused]] auto vec = to_vector(1, 2, 3, 4); // {1, 2, 3, 4}
    [[maybe_unused]] auto doubled = all_multiply2(1, 2, 3, 4); // {2, 4, 6, 8}
    return 0;
}
```

可以看出，C++17 的折叠表达式主要分为以下两类：

- **一元折叠**：仅使用操作符和参数包，格式为 `(pack op ...)`（右折叠）或 `(... op pack)`（左折叠）。
- **二元折叠**：额外提供一个初始值，格式为 `(pack op ... op init)` 或 `(init op ... op pack)`。它可以保证在参数包为空时返回初始值，而不是报错。

此外，利用逗号操作符可以构造“循环”效果，即对每个参数依次执行某个操作（如上述的 `push_back`），其本质是左折叠或右折叠，操作符为逗号。

需要特别指出的是，示例中的 `std::vector{args...}` 并非折叠表达式，而是包展开（pack expansion），它只是将参数包直接展开为初始化列表，不涉及归约运算。理解这一点有助于避免概念混淆。

通过折叠表达式，我们可以用极简的代码实现参数包的归约、遍历和累积，是 C++ 模板编程中非常实用的利器。

## 非类型的模板参数和模板元编程

### 普通的非类型模板参数

非类型模板参数是指在模板中使用的参数不是类型，而是一个常量值。非类型模板参数可以是整数、枚举、指针或引用等类型（必须是常量，不能是常变量）。非类型模板参数允许我们在编译时传递值，从而实现更灵活的模板编程。

`std::array<T, N>` 就是一个典型的非类型模板参数的例子，其中 `N` 是一个整数常量，表示数组的大小。使用非类型模板参数可以在编译时确定数组的大小，从而提高性能和安全性。我们这里写一个简单的封装数组。

```cpp
#include <cstddef>

template <typename T, std::size_t N>
class Array {
public:
    T data[N]; // 使用非类型模板参数 N 定义数组大小
    T& operator[](std::size_t index) { return data[index]; }
    std::size_t size() const { return N; }
};

int main() {
    Array<int, 5> intArray; // 创建一个存储 5 个整数的 Array 对象
    intArray[0] = 1;        // 使用下标运算符
    [[maybe_unused]] std::size_t size = intArray.size(); // 获取数组大小
    return 0;
}
```

### 模板元编程

模板元编程是模板的一种高级玩法，它利用模板的特性在编译时进行计算和类型推导，从而实现类似于函数式编程的效果。模板元编程在 C++ 中一开始被用作数值计算（由于是编译时计算，运行时相当于打表）、类型体操、代码结构生成。但现在，随着 C++20 引入的 `consteval`，模板元编程在数值领域已经不再风光；而 C++26 即将引入的 `reflect` 也在挤占模板元编程的地位（但目前很不稳定）。至少在可见的将来，模板元编程仍然是 C++ 的一个重要特性。

我们来举一个例子：现在希望对 `std::tuple<T1, T2, T3>` 进行遍历。这听起来非常简单，但元组的性质使得这个问题极为困难：因为正式的实现 `std::get<N>(tuple)` 中，`N` 是一个常量，而如果用 `for` 循环遍历 `N`，就会导致编译器报错，因为 `N` 不是一个常量。为了解决这个问题，我们可以使用模板元编程来实现一个递归的遍历函数：

```cpp
#include <iostream>
#include <string>
#include <tuple>
#include <type_traits>
#include <utility>

// 开始类型体操，先把主要模板写出来
template <typename T, typename Tuple>
struct TupleIndex; // 声明一个模板结构体，用于获取类型 T 在元组 Tuple 中的索引

// 第一种特化：找到了！此时 T 就是元组的第一个类型，索引为 0
template <typename T, typename... Rest>
struct TupleIndex<T, std::tuple<T, Rest...>> {
    static constexpr std::size_t value = 0;
};

// 第二种特化：没找到，继续在剩余类型中查找
template <typename T, typename U, typename... Rest>
struct TupleIndex<T, std::tuple<U, Rest...>>
    : std::integral_constant<std::size_t, 1 + TupleIndex<T, std::tuple<Rest...>>::value> {};

// 这是一个辅助函数，用于递归遍历元组中的每个元素，并对每个元素应用给定的函数
template <typename Tuple, typename Func, std::size_t... Is>
void for_each_impl(Tuple&& tuple, Func&& func, std::index_sequence<Is...>) {
    // 这里用一下折叠表达式，实际上会被展开为：
    // func(std::get<0>(std::forward<Tuple>(tuple)));
    // func(std::get<1>(std::forward<Tuple>(tuple)));
    // ……
    (func(std::get<Is>(std::forward<Tuple>(tuple))), ...);
}

template <typename Tuple, typename Func>
void for_each_tuple(Tuple&& tuple, Func&& func) {
    constexpr std::size_t N =
        std::tuple_size_v<std::remove_reference_t<Tuple>>; // 获取元组的大小
    for_each_impl(std::forward<Tuple>(tuple), std::forward<Func>(func),
                  std::make_index_sequence<N>{}); // 生成索引序列并调用辅助函数
}

int main() {
    using Tuple = std::tuple<int, double, std::string>;
    Tuple tuple(42, 3.14, "Hello");

    for_each_tuple(tuple, [](const auto& value) {
        std::cout << value << std::endl; // 输出每个元素的值
    });
    return 0;
}
```

实际上上述内容就是 `std::apply` 的实现原理。这说明，标准库真是个好东西。所以上述内容实际上被三行代码秒杀掉了：

```cpp
#include <iostream>
#include <tuple>

int main() {
    auto tuple = std::make_tuple(42, 3.14, "Hello");
    std::apply([](const auto&... value) { // 遍历元组中的每个元素
        ((std::cout << value << std::endl), ...); // 输出
    }, tuple);
    return 0;
}
```
