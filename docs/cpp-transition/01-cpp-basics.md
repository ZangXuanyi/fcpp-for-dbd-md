---
title: 从C到C++的过渡（上）
description: 第一个 C++ 程序、命名空间、标准头文件、基本类型与变量
---

# 从C到C++的过渡（上）

C++ 和 C 的基本语法几乎一致。如果已经掌握了 C 语言，那么 C++ 会非常容易。本章将建立在前两章的基础之上，帮助大家顺利过渡到 C++ 编程。

本章默认的 C++ 标准为 **C++17**；涉及 C++20 的特性时会单独注明。

## 你的第一个C++程序

下面是一个最简单的 C++ 程序，它像 C 一样，输出“Hello, World!”：

```cpp
#include <iostream> // 引入输入输出流库

int main() {
    std::cout << "Hello, World!" << std::endl; // 输出 Hello, World!
    return 0; // 返回 0 表示程序成功结束
}
```

我们发现，这个 Hello World 和 C 语言的 Hello World 长得很像，但确实存在一些区别：

- 引入的头文件有区别；
- 输出语句有区别。

## 命名空间

命名空间是 C++ 独有的一个特性，这里放到最前面来讲，因为极其重要。

我们知道，一个软件或程序可能由很多人来完成。为了方便，每一个人都有可能定义自己的东西，例如功能（函数）、数据（变量）等。那么，如果两个人给自己不同的东西起了同样的名字怎么办？这时，电脑就无法区分它们了。

一个简单的方法是加强沟通，减少重名的可能性。但是，这样做并不现实。有的项目可能有数百人参与，沟通成本过高；有的项目是给下游使用的，这时又不可能沟通。这个问题非常棘手。

为了解决这个问题，C++ 引入了**命名空间**的概念。命名空间可以参照我们说过的虚拟环境概念来理解：每一个人都有自己的一个沙盒，在自己的沙盒里可以随便起名字，互不干扰。这样一来，即使两个人起了同样的名字，也不会冲突，因为它们属于不同的命名空间。

```cpp
#include <iostream>

namespace Alice {
    int value = 42; // 数据（变量）
    void show() {   // 功能（函数）
        std::cout << "Alice's value: " << value << std::endl;
    }
}

namespace Bob {
    int value = 100; // 数据（变量）
    void show() {    // 功能（函数）
        std::cout << "Bob's value: " << value << std::endl;
    }
}

int main() {
    Alice::show(); // 调用 Alice 命名空间中的 show 函数
    Bob::show();   // 调用 Bob 命名空间中的 show 函数
    return 0;
}
```

这样，两者并不冲突。

但是新的问题又来了：有时候，别人在他们的命名空间里写了一些东西，而这些东西又是我们想要的。为了方便起见，肯定不能写第二遍。那么，我们该怎么办呢？可以这样写：

```cpp
Alice::show(); // 调用 Alice 命名空间中的 show 函数
Bob::show();   // 调用 Bob 命名空间中的 show 函数
```

于是困扰我们的重名问题就彻底解决了。

为了帮助我们更好地开发，C++ 将标准库中的几乎所有函数、对象等都放在了“标准”命名空间 `std` 中。于是，我们在使用标准库中的函数、对象时，就需要加上 `std::` 前缀。

为了方便起见，我们可以使用 `using` 关键字来引入命名空间：

```cpp
#include <iostream>

int main() {
    using namespace std; // 引入 std 命名空间
    cout << "Hello, World!" << endl; // 直接调用 std::cout 和 std::endl
    return 0;
}
```

但是这样做风险巨大：这会把整个标准命名空间都引进来，容易导致重名冲突等问题。比方说，你自己写了个 `swap`，而标准库中也有一个 `swap`，那么就冲突声明（或重声明）了，编译器就会报错。

::: danger 严格禁止
**严格禁止在头文件中使用 `using namespace std;`！** 这会污染全局的命名空间：头文件是写完以后给别人用的，绝对禁止污染他人的命名空间。即使在源文件中使用 `using namespace std;` 也要谨慎，最好只在块中使用，避免污染全局命名空间。
:::

除此之外，也可以仅引入需要的函数或对象：

```cpp
#include <iostream>

int main() {
    using std::cout; // 仅引入 std 命名空间中的 cout 对象
    using std::endl; // 仅引入 std 命名空间中的 endl 对象
    cout << "Hello, World!" << endl; // 直接调用 cout 和 endl
    return 0;
}
```

这样也不会污染其他的东西，而一般的 C++ 程序员也不会去给对象取名 `cout` 或 `endl`，所以不会发生重名冲突，基本可以认为是安全的。

## C++的标准头文件

C++ 的头文件和 C 有些微的不同。C++ 的标准头文件包括三种：

- **C++ 自己的头文件**：这些头文件没有后缀名，直接使用 `#include <iostream>` 这样的形式引入。它们是 C++ 标准库的一部分，提供了 C++ 特有的功能和类，如输入输出流、字符串类、容器类等。
- **从 C 移植过来的头文件**：这些头文件以 `c` 开头，并且没有后缀名，如 `#include <cstdio>`、`#include <cstdlib>` 等。它们是 C 标准库的一部分，但经过 C++ 的改造和封装，使其更适合 C++ 的编程风格和特性。
- **C 自己的头文件**：这些头文件以 `.h` 结尾，如 `#include <stdio.h>`、`#include <stdlib.h>` 等。它们是 C 标准库的一部分，提供了 C 语言的基本功能和接口。

建议使用前两种头文件，因为它们是 C++ 标准库的一部分，经过 C++ 的改造和封装，更适合 C++ 的编程风格和特性。使用第三种头文件可能会导致一些兼容性问题和命名冲突。

```cpp
#include <iostream> // C++ 标准库头文件
#include <cstdio>   // 从 C 移植过来的头文件

int main() {
    std::cout << "Hello, World!" << std::endl;
    std::printf("Hello, World!\n"); // std::printf 在 <cstdio> 中
    return 0;
}
```

## 基本类型的变量

C++ 的基本类型与 C 几乎相同，但多了 `bool` 类型，并且提供了一些更现代的类型别名。`bool` 的取值只有 `true` 和 `false`，占 1 个字节；参与算术运算时会隐式转换为整数，`true` 为 1，`false` 为 0。条件表达式也因此正式拥有了 `bool` 类型，而不再只是整数。

除此之外，C++ 还提供了 `size_t` 等类型别名。`size_t` 是一个无符号整数类型，常用于表示大小、下标、内存偏移等，定义在 `<cstddef>` 中。

### 变量的声明和初始化

C++ 支持三种变量初始化方式：

```cpp
int a = 1;  // 拷贝初始化（C 风格）
int b(1);   // 直接初始化
int c{1};   // 列表初始化（C++11 起推荐）
```

列表初始化用花括号 `{}`，可以防止窄化转换，例如 `int x{3.14};` 会编译失败，而 `int x = 3.14;` 只会截断。因此，现代 C++ 更推荐使用列表初始化。

### 变量的运算

和 C 完全一样，没有任何区别。

### 常变量和常量

常变量（也叫不可变变量、只读变量、运行时常量）、常量（也叫编译期常量）往往笼统地称为常量。它们一旦确定就不会**在程序运行时**改变，任何试图对它们进行运行时更改的操作都会使得编译不通过。常量的值应当在声明时确定，可以通过赋值或者计算得到。它们的名字通常使用大写字母来表示，以便和变量区分。

```cpp
int a = 1, b = 2;
const int MAX_VALUE = 100; // 常变量：运行期只读
const int P = a + b;       // 常变量：值在运行时确定，之后不能改
constexpr int Q = 100;     // 常量：编译期就能确定
constexpr int R = Q * 2;   // 常量：编译期计算
```

`const` 只保证“不能通过这个名字修改”，但它修饰的对象未必是编译期常量；`constexpr` 则明确要求编译期常量，可以用于数组大小、模板参数、`static_assert` 等场景。

```cpp
int sqr(int x) { return x * x; }
constexpr int sqr_ce(int x) { return x * x; }
const int sqr_c(int x) { return x * x; }
consteval int sqr_cv(int x) { return x * x; } // C++20：立即函数
```

上表中的 `sqr_ce` 是 `constexpr` 函数，参数为常量时可以在编译期求值；`sqr_c` 只是返回 `const int`，并不是 `constexpr` 函数；`sqr_cv` 是 C++20 的 `consteval` 立即函数，只能在编译期调用。

<a id="tab-variable-constant"></a>

**表 4.1　变量/常量声明与编译器表现**

| 声明 | 编译器表现 | 理由 |
| --- | --- | --- |
| `int a0 = 5;` | 变量 | 显然 |
| `const int a1 = 5;` | 常量 | 不依赖运行时初始化 |
| `constexpr int a2 = 5;` | 常量 | 字面值 |
| `const int a3 = a0;` | 常变量 | 依赖运行时值 `a0` |
| `constexpr int a4 = a0;` | 编译失败 | 严格常量不能用运行时值初始化 |
| `int a5 = sqr(1);` | 变量 | 显然 |
| `const int a6 = sqr(1);` | 常变量 | 依赖运行时函数 |
| `constexpr int a7 = sqr(1);` | 编译失败 | 严格常量不能用运行时函数初始化 |
| `int a8 = sqr_c(1);` | 变量 | 显然 |
| `const int a9 = sqr_c(1);` | 常变量 | 依赖运行时函数 |
| `constexpr int a10 = sqr_c(1);` | 编译失败 | 严格常量不能用运行时函数初始化 |
| `int a11 = sqr_ce(1);` | 变量 | 显然 |
| `const int a12 = sqr_ce(1);` | 常量 | 实参是常量，函数可在编译期求值 |
| `const int a13 = sqr_ce(a0);` | 常变量 | 依赖运行时值 `a0` |
| `constexpr int a14 = sqr_ce(1);` | 常量 | 实参和函数都满足编译期要求 |
| `constexpr int a15 = sqr_ce(a0);` | 编译失败 | 严格常量不能用运行时值初始化 |
| `int a16 = sqr_cv(1);` | 变量 | 立即函数在编译期求值，结果用于初始化变量 |
| `const int a17 = sqr_cv(1);` | 常量 | 立即函数在编译期求值 |
| `const int a18 = sqr_cv(a0);` | 编译失败 | 立即函数不可以在运行时调用 |
| `constexpr int a19 = sqr_cv(1);` | 常量 | 立即函数在编译期求值 |
| `constexpr int a20 = sqr_cv(a0);` | 编译失败 | 立即函数不可以在运行时调用 |

表中“常量”表示可以用于 `constexpr` 上下文，“常变量”表示运行期只读但未必是编译期常量；“编译失败”表示在严格模式下会报错。`consteval` 是 C++20 特性，其余内容按 C++17 讲解。

### 变量类型的转换

C 风格的强制转换在 C++ 中仍然可用，但它会依次尝试多种转换（常量性转换、数值转换、指针转换、按位重解释等），语义复杂且不检查类型安全。因此，C++ 提供了四种更明确的转换运算符：

- `static_cast<T>(expr)`：用于基本类型之间、有继承关系的指针/引用之间的转换，以及 `void*` 与具体类型指针之间的转换；它是编译期检查的。
- `const_cast<T>(expr)`：用于去掉或加上 `const`/`volatile` 限定；只有它才能去掉 `const`。
- `dynamic_cast<T>(expr)`：用于多态类型的安全向下转换或交叉转换，运行时检查，失败时返回 `nullptr`（指针）或抛出 `std::bad_cast`（引用）。
- `reinterpret_cast<T>(expr)`：用于重新解释底层二进制位，最危险，除非你非常清楚自己在做什么，否则不要使用。

```cpp
#include <cstdint>

class Base {
public:
    virtual ~Base() = default;
};
class Derived : public Base {};

int main() {
    double d = 3.14;
    [[maybe_unused]] int i1 = static_cast<int>(d);
    [[maybe_unused]] int i2 = (int)d;
    const int c = 42;
    [[maybe_unused]] int* p = const_cast<int*>(&c);
    // *p = 100; // 未定义行为：c 本身是 const 对象

    Base* b = new Derived();
    [[maybe_unused]] Derived* d1 = dynamic_cast<Derived*>(b); // 安全的向下转换
    [[maybe_unused]] Derived* d2 = static_cast<Derived*>(b);  // 不做运行时检查
    [[maybe_unused]] uintptr_t ptr = reinterpret_cast<uintptr_t>(b); // 重新解释地址
    delete b;
    return 0;
}
```

这段代码里第一次出现了 `[[maybe_unused]]`。它是 C++17 的属性标注，意思是“这个变量/参数可能不会被用到，请不要因此发出 `-Wunused-variable` 或 `-Wunused-parameter` 警告”。开启 `-Wall` 时，未使用的局部变量会触发警告；加上 `[[maybe_unused]]` 就可以明确表达“我知道它没被用到，这是有意的”。C++14 及以前没有这个属性，通常用 `(void)value;` 来抑制警告；C++17 起应优先使用 `[[maybe_unused]]`。

`dynamic_cast` 需要基类是多态类型（至少有一个虚函数），并且需要 RTTI 支持；它比 `static_cast` 更安全，但也有运行时开销。

### 变量类型推断

C++11 引入了 `auto` 和 `decltype`，让编译器根据初始化表达式推断类型。

```cpp
auto x = 5;       // int
auto y = 3.14;    // double
const auto z = 10; // const int
auto& ref = x;    // int&
decltype(x) w = 20;    // int
decltype((x)) u = x;   // int&：带括号是表达式，推导为引用
```

`auto` 推导时会丢掉顶层的 `const` 和引用：

```cpp
const int c = 5;
auto d = c;    // int，而不是 const int
auto& e = c;   // const int&
```

这些错误写法要避免：

```cpp
auto a;           // 错误：没有初始化表达式，无法推断
auto b = 5;
b = "Hello";      // 错误：b 是 int，不能赋字符串
```

`auto` 适合简化冗长的类型名，但不要滥用。只推荐在**类型确定**、**类型名非常冗长**、**你清楚它是什么类型**时使用；如果类型不明显，写清楚类型反而更利于阅读。

C++11 还允许把返回值类型后置，用 `->` 写出：

```cpp
#include <vector>

auto max_element(std::vector<int>::iterator begin,
                 std::vector<int>::iterator end) -> decltype(begin);
```

后置返回类型的主要作用是让返回类型能够引用参数名：参数在 `->` 之前已经进入作用域，所以可以写 `decltype(begin)` 这类依赖参数类型的返回类型。它也能让特别复杂的返回类型读起来更顺，但“避免头重脚轻”只是附带效果，不是主要理由。

### 类型别名

在 C++ 中，允许给一个类型定义别名。这可以通过 `typedef` 或 `using` 关键字来实现。

```cpp
typedef int Integer;  // 使用 typedef 定义别名
using Real = double;  // 使用 using 定义别名
```

`using` 的语法更直观，也更适合模板别名，现代 C++ 更推荐使用 `using`。

### 常用属性标注

属性（attribute）是写在声明或语句前面的 `[[...]]` 标注，用来给编译器提供额外信息。它们不是宏，也不是注释；标准属性由编译器识别；写错或不认识的属性通常会被忽略并给出警告（如 `-Wattributes`），而不是报错。下面是最常见的几个。

#### `[[maybe_unused]]`

C++17 引入，可以标注变量、函数参数、函数、类、结构化绑定等，表示“它可能不被使用，不要为此报警”。

```cpp
#include <iostream>

int compute(int x, [[maybe_unused]] int mode) {
    return x * 2;
}

int main() {
    [[maybe_unused]] int unused = 42;
    std::cout << compute(3, 0) << std::endl;
    return 0;
}
```

C++14 及以前没有这个属性，常见写法是 `(void)unused;`；它只是把变量“用”一下，从而骗过警告。C++17 起优先用 `[[maybe_unused]]`，语义更清楚。

#### `[[nodiscard]]`

C++17 引入，用于函数、类型或枚举，表示“返回值不应该被忽略”。如果调用者丢弃了返回值，编译器会发出警告。

```cpp
[[nodiscard]] int read_value();

struct Container {
    [[nodiscard]] bool empty() const;
};

void demo() {
    read_value();          // 警告：忽略了 [[nodiscard]] 返回值
    if (read_value() == 0) { /* ... */ } // 正确
}
```

C++20 起可以带原因：`[[nodiscard("why")]]`。注意标准里的拼写是 `nodiscard`，不是 `no_discard`。标准库中不少函数（如 `std::vector::empty`）也被标记为 `[[nodiscard]]`。

#### `[[deprecated]]`

C++14 引入，表示“这个接口已废弃，不建议继续使用”。使用被标注的实体时，编译器会给出警告；它不会阻止编译（除非你把警告当成错误）。

```cpp
[[deprecated("use new_api() instead")]] void old_api();

void new_api();
```

给旧接口保留 `[[deprecated]]` 一段时间，可以让调用者逐步迁移，而不是突然编译失败。

#### `[[noreturn]]`

C++11 引入，表示函数不会正常返回。例如 `std::exit`、`std::abort` 或自定义的 `fatal()`。编译器知道调用后不会继续执行，有助于优化和消除“缺少 return”的警告。

```cpp
[[noreturn]] void fatal(const char* message);
```

被标注的函数不能正常返回；如果它真的返回了，行为是未定义的。

#### `[[fallthrough]]`

C++17 引入，用在 `switch` 中，表示“这里故意贯穿到下一个 `case`”。它可以避免 `-Wimplicit-fallthrough` 警告。

```cpp
void f(int x) {
    switch (x) {
    case 1:
        // ...
        [[fallthrough]];
    case 2:
        // ...
        break;
    }
}
```

#### `[[likely]]` / `[[unlikely]]`

C++20 引入，用于分支提示，告诉编译器哪个分支更可能被执行。它们只是优化提示，不应该改变程序逻辑，也不要滥用。

```cpp
void g(bool ok) {
    if (ok) [[likely]] {
        // 常见路径
    } else {
        // 罕见路径
    }
}
```

#### 版本与写法速查

| 属性 | 标准 | 常见用途 |
| --- | --- | --- |
| `[[noreturn]]` | C++11 | 函数不会正常返回 |
| `[[deprecated]]` | C++14 | 标记废弃接口 |
| `[[maybe_unused]]` | C++17 | 抑制未使用变量/参数警告 |
| `[[nodiscard]]` | C++17 | 返回值不应被忽略 |
| `[[fallthrough]]` | C++17 | 标明 `switch` 的有意贯穿 |
| `[[likely]]` / `[[unlikely]]` | C++20 | 分支预测提示 |

标准属性都使用 `[[...]]` 语法；`__attribute__((...))`、`__declspec(...)` 等是编译器扩展，不属于标准 C++。写跨平台代码时，优先使用标准属性。
