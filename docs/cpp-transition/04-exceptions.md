---
title: 异常及其处理
description: 异常的抛出与捕获、noexcept、资源安全与断言
---

# 异常及其处理

在 C 语言中，我们可能会遇到一些不愿意发生的事情，例如：

```c
#include <stdio.h>

int foo(FILE* ptr) {
    if (ptr == NULL) {
        // 错误处理
        return -1;
    }
    // 正常处理
    return 0;
}
```

这个函数中的 `-1` 和 `0` 并不代表一个真切的“计算结果”，而是一个状态码。此时，调用者必须检查返回值，以确定函数是否成功执行。这种方式有几个问题：

- 它混淆了函数的返回值和错误状态码，使得代码的可读性和可维护性降低；
- 它要求调用者必须检查返回值，否则可能会忽略错误，导致程序在不知情的情况下继续执行，从而引发更严重的问题；
- 它无法提供丰富的错误信息，例如错误的类型、位置和上下文等，这使得调试和排查问题变得困难。

我们希望函数的返回值就是“处理结果”，如果没有合适的结果就不返回值；如果发生了错误，能从另一条“旁路”传递错误消息给调用者，而不会影响正确的返回值。在 C++ 中，这个“旁路”就是异常处理机制。C++ 的异常处理机制允许我们在函数中抛出异常，并在调用者中捕获异常，从而实现错误的传递和处理。

<Box type="remark" title="异常的使用场合">

C++ 的异常在设计上是为了处理“异常情况”，而不是用于控制程序的正常流程。也就是说，异常应该用于处理那些不常发生的错误情况，而不是用于替代正常的条件判断或循环控制。滥用异常可能会导致代码难以理解和维护，并且会引入巨大的性能开销。

**如果错误可以通过前置检查避免（即逻辑错误），则不应使用异常；异常必须保留给真正罕见且无法恢复的错误情况。** 例如，访问数组时的越界错误、文件打开失败、网络连接中断等，这些才是异常的典型使用场景。而例如循环边界控制、条件判断等，这些都是程序的正常流程，绝对禁止使用异常来处理。现代编程的“软契约”更多使用 `std::optional` 等来处理可能缺失的返回值；“硬契约”则使用 `assert` 来处理不可能发生的错误情况，而不是使用异常。

此外，异常若不被处理，就会调用 `std::terminate`。因此在设计函数时，应该明确哪些函数可能会抛出异常，并在文档中进行说明；调用可能抛出异常的任何函数时，必须负责任地处理异常。在超大型项目中，可能由于少数人的疏忽、没有处理被上游抛出的异常，而导致服务崩溃，是生产环境的灾难。因此，部分生产环境会禁用异常。实际是否使用异常，应当遵从团队的代码规范。

</Box>

## 异常的抛出

异常，`std::exception`，是 C++ 中用于表示错误或异常情况的对象。它们可以在程序运行时被抛出，并在调用者中被捕获，从而实现错误的传递和处理。异常的抛出和捕获机制使得程序能够在发生错误时，优雅地退出当前的执行路径，并将控制权转移到适当的错误处理代码中。

异常被定义在 `<exception>` 头文件中，它是一个类层次结构的根类，所有标准异常类都继承自 `std::exception`。常见的标准异常类包括：

- `std::runtime_error`：表示运行时错误，例如除零错误、数组越界等；
- `std::logic_error`：表示逻辑错误，例如违反程序逻辑的操作；
- `std::invalid_argument`：表示无效的参数，例如传入了不合法的参数值；
- `std::out_of_range`：表示超出范围的错误，例如访问数组时索引越界；
- `std::bad_alloc`：表示内存分配失败的错误，例如在堆上分配内存时失败。

这些异常在标准库中多有采用，例如 `std::vector::at` 在访问越界时会抛出 `std::out_of_range` 异常，而不是强行访问导致的段错误，增加了程序的可靠性。

具体的写法类似于：

```cpp
#include <cstdio>
#include <stdexcept>

void foo(FILE* ptr) { // ptr 是一个文件指针
    if (ptr == nullptr) {
        throw std::invalid_argument("ptr cannot be null"); // 抛出异常
    }
    // 正常处理
}
```

这种函数是没有返回值的，它要么正常执行，要么抛出异常。当抛出异常时，函数的执行会立即中止，并将异常对象传递给调用者。调用者可以选择捕获异常，也可以选择不捕获异常，让异常继续向上传递。

如果一个函数“肯定不会出错”（这包括两种情况：函数内部不可能抛出异常，或者函数内部可能抛出异常但调用者的输入使它实际上不可能抛出异常），那么它可以声明为 `noexcept`。`noexcept` 是一个**承诺**，不是语法上的禁止：函数体里可以写 `throw`，也可以调用可能抛出异常的函数，只要异常不会逃出这个函数。如果异常真的逃出了 `noexcept` 函数，标准要求调用 `std::terminate`（通常直接终止程序，不保证栈展开）。例如：

```cpp
#include <cstdio>

void bar() noexcept {
    // 函数体可以 throw，但必须在本函数内捕获，不能让异常逃出去
    try {
        throw 1;
    } catch (...) {
        // 处理掉异常
    }
}

void baz(FILE* ptr) noexcept {
    // 直接正常处理，看似可能会引发错误
}

// 但实际上
void foo(FILE* ptr) noexcept {
    if (ptr == nullptr) {
        // 这里不会抛出异常，而是直接处理错误
        return;
    }
    baz(ptr); // 调用 baz 函数，因为已经检查过了，所以这里不会让异常逃逸
}
```

## 抛出异常的时机与注意事项

虽然异常解决了错误处理的问题，但因为它会中断程序的执行，所以可能会引发一些错误。最典型的错误是这类：

```cpp
#include <cstdio>
#include <stdexcept>

void foo(FILE* ptr) {
    int* arr = new int[10]; // 分配内存
    if (ptr == nullptr) {
        throw std::invalid_argument("ptr cannot be null"); // 抛出异常
    }
    // 正常处理
    delete[] arr; // 释放内存
}
```

在这个例子中，如果 `ptr` 为 `nullptr`，那么 `throw` 会抛出异常，导致函数立即中止执行，而 `delete[] arr` 就不会正确释放 `new` 分配的内存，从而引发内存泄漏问题。

为此，必须保证：

- 在抛出异常之前，尽量不分配资源；
- 如果确需分配资源，尽量使用 RAII 的方式管理资源（如智能指针等）；
- 如果确需手动分配资源，在抛出异常之前，必须释放所有资源，包括动态分配的内存、文件句柄、网络连接等。

所以说，上述的 `foo` 函数有三种改写方法：

```cpp
#include <cstdio>
#include <memory>
#include <stdexcept>

void foo1(FILE* ptr) {
    if (ptr == nullptr) {
        throw std::invalid_argument("ptr cannot be null"); // 先检查，再分配
    }
    int* arr = new int[10]; // 分配内存
    // 正常处理
    delete[] arr; // 释放内存
}

void foo2(FILE* ptr) {
    std::unique_ptr<int[]> arr(new int[10]); // 使用智能指针管理内存
    if (ptr == nullptr) {
        throw std::invalid_argument("ptr cannot be null"); // 抛出异常
    }
    // 正常处理
    // 智能指针会自动释放内存
}

void foo3(FILE* ptr) {
    int* arr = new int[10]; // 分配内存
    if (ptr == nullptr) {
        delete[] arr; // 释放内存，防止内存泄漏
        throw std::invalid_argument("ptr cannot be null"); // 抛出异常
    }

    // 正常处理
    delete[] arr; // 释放内存
}
```

## 异常的捕获和处理

如果异常不被捕获，它就会终止程序的执行，并沿着调用栈向上传递，直到找到一个合适的异常处理程序。如果没有找到合适的异常处理程序，程序将会终止，并调用 `std::terminate()` 函数。为了避免这种情况，我们需要在调用可能抛出异常的函数时，使用 `try-catch` 块来捕获和处理异常。它会在所有的 `catch` 块中寻找一个匹配的异常类型，各 `catch` 按书写顺序依次匹配，第一个匹配的生效，因此派生类的 `catch` 必须写在基类之前。

```cpp
#include <cstdio>
#include <exception>
#include <iostream>
#include <stdexcept>

void foo(FILE* ptr) {
    if (ptr == nullptr) {
        throw std::invalid_argument("ptr cannot be null");
    }
}

int main() {
    try {
        foo(nullptr); // 调用可能抛出异常的函数
    } catch (const std::invalid_argument& e) { // 捕获特定类型的异常
        std::cerr << "Caught exception: " << e.what() << std::endl; // 输出异常信息
    } catch (const std::exception& e) { // 捕获所有标准异常
        std::cerr << "Caught exception: " << e.what() << std::endl; // 输出异常信息
    } catch (...) { // 捕获所有其他类型的异常
        std::cerr << "Caught unknown exception" << std::endl;
    }
    return 0;
}
```

在异常被捕获后，程序一般会进行适当的错误处理，即 `catch` 块中的代码。处理完异常后，程序会继续执行 `try-catch` 块之后的代码，而不会中止整个程序的执行。

不要将 `catch` 块置空，这样会导致异常被吞掉，程序继续执行，可能会引发更严重的问题。如果你不知道怎么处理这个异常，至少应该记录异常信息，或者将这个异常原样向上传递。错误的执行比程序崩溃更可怕。

## 断言

断言分两种：`assert`（定义在 `<cassert>` 中）和静态断言 `static_assert`。它们都是**硬约束**。

`assert` 是一种在运行时进行检查的机制，它用于验证程序的逻辑是否正确。断言通常用于检查函数的前置条件、后置条件和不变量等。它在运行时检查条件是否成立，如果不成立，程序会输出错误信息并终止执行。

`static_assert` 是一种在编译期进行检查的机制，它用于验证编译期逻辑的正确性，如跨平台类型大小、模板约束等。它在编译期就会检查条件是否成立，如果不成立，编译器会输出错误信息并终止编译。

**断言应当只用于调试环境之内，生产环境不应使用**，可以通过 `#define NDEBUG` 来禁用断言；但静态断言是纯编译时断言，不会影响运行时（在运行时这玩意和注释无区别），也无法在运行时被禁用，因此在生产环境中不会产生任何影响，所以建议多用来检查，这东西必须存在。

```cpp
static_assert(sizeof(int) == 4, "int should be 4 bytes");
```

编译器会在编译时检查 `sizeof(int)` 是否等于 4，如果不等于 4，就会输出错误信息并终止编译。
