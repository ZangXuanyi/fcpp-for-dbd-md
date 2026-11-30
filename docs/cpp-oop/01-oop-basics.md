---
title: 面向对象编程（上）
description: 类与对象、访问权限、构造与析构、拷贝、移动与三/五/零法则
---

# 面向对象编程（上）

在上一章中，我们初步认识了 C++ 和 C 的许多区别：命名空间、流、引用、智能指针等。本章将介绍 C++ 与 C 的本质不同之处：C++ 的面向对象编程（OOP）和泛型编程（Generic Programming）。

## 面向对象编程

面向对象编程是 C++ 最重要的特性之一。它允许我们将数据和操作数据的函数封装在一起，形成一个对象。对象是一个包含数据和方法的实体，它可以表示现实世界中的事物。同时，面向对象编程还提供了继承、多态等特性，可以帮助我们更好地组织代码和数据。

这种编程范式可以通俗地理解为“对主体进行描述”。我们以前可能会写“翻书”：

```cpp
#include <cstddef>

struct Book {
    std::size_t pages;       // 当前页数
    std::size_t totalPages;  // 总页数
};

void flipBook(Book& book, std::size_t pages) {
    book.pages += pages; // 翻书
    if (book.pages > book.totalPages) {
        book.pages = book.totalPages; // 不要翻过头了
    }
}

int main() {
    Book myBook{0, 100}; // 创建一本书，当前页数为 0，总页数为 100
    flipBook(myBook, 5); // 翻 myBook 的 5 页
    return 0;
}
```

可以把 `Book` 当成结构体看待。此时，上述函数是一个独立的函数。当这样的独立函数很多的时候，就会导致代码的可读性和可维护性变差，因为它们没有明确的归属关系，难以理解它们与数据之间的联系。

现在则写“书被翻了”：

```cpp
#include <cstddef>

class Book {
public:
    std::size_t pages;       // 当前页数
    std::size_t totalPages;  // 总页数
    void flip(std::size_t pages) { // 翻书方法
        this->pages += pages;
        if (this->pages > this->totalPages) {
            this->pages = this->totalPages;
        }
    }
};

int main() {
    Book myBook{0, 100}; // 创建一本书，当前页数为 0，总页数为 100
    myBook.flip(5);      // myBook 被翻了 5 页
    return 0;
}
```

这里书是主体（即对象），翻书是对主体的描述（即方法），目的是提高代码的可读性、可维护性和可重用性。

于是就抽象出了“类”的概念：一般有相似特征的东西被归为一类，例如“书”是一个类，即上文的 `class Book`；而每个具体的书则是这个类的一个**实例**，例如上文的 `myBook` 就是 `Book` 类的一个实例。

本节默认的 C++ 标准为 **C++17**。

## 类、属性和方法及其访问权限

类也可以看作“一个类型”，所以自然可以前向声明和定义。

```cpp
class MyClass; // 声明一个类 MyClass

class MyClass {
    // 类的定义
};
```

类中可以存储数据（属性）和操作数据的函数（方法）。在类中，属性和方法有不同的访问权限：

- `public`：公有成员，可以在类的外部访问。
- `protected`：保护成员，可以在类的内部和子类中访问。
- `private`：私有成员，只能在类的内部访问，外部无法访问。

如不写访问权限，默认是 `private`。

```cpp
#include <iostream>

class Point2D {
public:
    static const int DIMENSION = 2; // 类的常量属性
    static int count;               // 类的静态属性
    int x, y;

    void move(int dx, int dy) {
        x += dx;
        y += dy;
    }

    Point2D(int x = 0, int y = 0) : x(x), y(y) {
        count++;
    } // 构造函数

    ~Point2D() { count--; } // 析构函数
};

int Point2D::count = 0; // 静态成员需要在类外定义

int main() {
    Point2D p(1, 2); // 创建一个 Point2D 对象 p，x=1, y=2
    p.move(5, -3);   // 点 p 移动
    std::cout << Point2D::count << std::endl; // 输出类的静态属性
    return 0;
}
```

这就是“把数据和对数据的操作绑在一起”，即面向对象的核心思想。

在类中，可以看到诸如 `static int` 这类关键字。这个关键字说明，这个属性是**属于类本身**的静态属性，在所有实例中共享，且即使没有实例也可以访问该属性；静态属性可以通过类名直接访问，如 `Point2D::count`。

与之相对的就是**实例属性**，它是属于每个实例的，每个实例都有自己独立的属性值。

类的属性自然可以是常变量和常量。

类的方法也可以是常方法，即在方法声明后加上 `const`，表示该方法不会修改类的属性值。常方法只能调用其他常方法，不能调用非常方法。

类的方法也可以是静态方法，即在方法声明前加上 `static`，表示该方法是属于类本身的，而不是属于某个实例的。静态方法没有 `this`，不能直接访问实例属性和实例方法；它可以访问静态成员，也可以通过对象来访问实例成员。

非静态成员函数中都有一个关键字：`this`，它是一个指针，指向当前对象的地址。通过 `this` 可以访问当前对象的属性和方法。静态成员函数没有 `this`。

## 类的构造和析构

由于类一般比较复杂，所以在创建类的实例时，通常需要进行一些资源获取或初始化操作，这时就需要使用**构造函数**。构造函数是类的一种特殊方法，它在创建类的实例时自动调用，用于初始化对象的属性。构造函数的名称与类名相同，并且没有返回类型。例如上文的 `Point2D(...)` 就是一个构造函数。

因为相同的原因，在销毁类的实例时，因为 RAII 思想，要正确地释放所有资源，这时就需要使用**析构函数**。析构函数也是类的一种特殊方法，它在销毁类的实例时自动调用，用于释放对象占用的资源。析构函数的名称与类名相同，但在前面加上波浪号（`~`），并且没有返回类型，如上文的 `~Point2D()` 就是一个析构函数。

任何类在创建时，都会有默认的构造和析构函数。它们没有任何参数，也不执行任何操作。此时，构造函数会从上到下依次调用每个属性的默认构造函数，析构函数会从下到上依次调用每个属性的析构函数。只有默认构造和析构函数的类被称为**平凡且标准类型**，其行为与 C 语言的结构体类似。否则，一般叫做复杂类。

如果我们自己写了自己的构造和析构函数，编译器就不会再隐式生成默认构造函数（拷贝构造、拷贝赋值仍会生成；自定义析构函数则会抑制隐式移动操作）。

```cpp
#include <iostream>

class Point2D {
public:
    int x, y;
    static int count;

    Point2D(int _x, int _y) { // 自己写的构造函数
        x = _x;
        y = _y;
        count++;
    }
    ~Point2D() { count--; } // 自己写的析构函数
};

int Point2D::count = 0;

int main() {
    [[maybe_unused]] Point2D p(1, 2); // 创建一个 Point2D 对象 p
    // Point2D q; // 错误，没有默认构造函数
    return 0;
}
```

类的构造函数也可以使用初始化列表来分配：

```cpp
class MyClass {
    int x, y;
public:
    MyClass(int a, int b) : x(a), y(b) {} // 初始化列表
};
```

这些初始化列表会调用这些对象的构造函数。对于基本类型（如 `int`、`double` 等），初始化列表会直接赋值。对于复杂类型（如 STL 容器等），初始化列表会调用它们的构造函数。

构造函数和析构函数虽然负责类成员属性的资源获取或资源释放，但它们只是“在类本身获取或释放资源时执行的操作”，而不能“获取或释放类本身的资源”。所以，以下写法是错误的：

```cpp
class MyClass {
public:
    MyClass() { new MyClass(); } // 错误
    ~MyClass() { delete this; }  // 错误，析构函数不应该释放自身
};
```

上述代码中，构造函数创建的新对象和当前正在构造的对象毫无关系——构造函数本应初始化当前对象，而不是创建另一个对象。而我们知道，`delete` 操作的本质就是调用其析构函数，所以这个析构函数会导致无限递归调用自身，也有可能双重释放，这是一个未定义行为。类资源的释放应在类外用 RAII 句柄（如智能指针）或手动管理（`new` 和 `delete`）来完成，不应该在类的析构函数中释放自身。

但完全可以在构造函数中获取类成员属性的资源，在析构函数中释放类成员属性的资源：

```cpp
class MyClass {
    int* data;
public:
    MyClass() : data(new int[10]) {} // 构造时获取资源
    ~MyClass() { delete[] data; }    // 析构时释放资源
};

int main() {
    [[maybe_unused]] MyClass obj;
    return 0;
}
```

此外，构造函数也可以是私有的。此时如果还想创建类的实例，就需要使用静态方法来创建，这种方法一般被称作“工厂”方法，是一种常见的设计模式：

```cpp
class MyClass {
    int x;
    MyClass(int _x) : x(_x) {} // 私有构造函数
public:
    static MyClass create(int _x) { // 工厂方法
        return MyClass(_x);         // 调用私有构造函数创建实例
    }
};

int main() {
    [[maybe_unused]] MyClass obj = MyClass::create(5); // 使用工厂方法创建实例
    return 0;
}
```

工厂方法更多用于控制类的实例化过程，例如在创建实例时进行一些额外的操作，或者限制实例的数量、进行多态操作等。一般不要让构造函数手动抛异常；就算抛了异常也要在抛异常前把资源释放掉，否则会造成内存泄漏。建议使用 RAII，这样即使资源分配失败、抛了 `std::bad_alloc` 异常，也不会造成内存泄漏（因为智能指针会自动释放资源）。

使用工厂构造函数则会避免这个问题：

```cpp
#include <optional>

class MyClass {
    static constexpr int MAX_INSTANCES = 5; // 最大实例数
    static int instanceCount;               // 当前实例数
    MyClass() { instanceCount++; }          // 私有构造函数
public:
    static std::optional<MyClass> create() { // 工厂方法
        if (instanceCount >= MAX_INSTANCES)
            return std::nullopt; // 返回空值，表示无法创建实例
        return MyClass();        // 调用私有构造函数创建实例
    }
};

int MyClass::instanceCount = 0;

int main() {
    [[maybe_unused]] auto obj = MyClass::create();
    return 0;
}
```

## 类的拷贝与“三法则”

类的拷贝由拷贝构造函数和拷贝赋值运算符负责，主要任务就是将一个已有的实例复制到一个新的类中。

编译器在默认情况下会自动生成拷贝构造函数和拷贝赋值运算符。它们的默认行为是简单地将成员变量的数值复制过去。在常规情况下，这种行为是可以接受的。但当类中出现了指针，默认的拷贝行为可能会出问题，如下文示例：

```cpp
class MyClass {
    int* data;
public:
    MyClass() : data(new int[10]) {} // 构造时获取资源
    ~MyClass() { delete[] data; }    // 析构时释放资源
    MyClass(const MyClass& other) = default;            // 默认拷贝构造函数
    MyClass& operator=(const MyClass& other) = default; // 默认拷贝赋值运算符
};

int main() {
    [[maybe_unused]] MyClass a;
    [[maybe_unused]] MyClass b = a; // 调用默认拷贝构造函数，此时还不会出问题
    return 0;
} // a 和 b 离开作用域，两个析构函数 delete[] 同一块内存，双重释放
```

上述代码出错的原因是，我们在构造函数中为 `data` 分配了内存、在析构函数中回收了内存。但拷贝构造中，默认的拷贝行为只是简单地将 `data` 的指针值复制给了 `b.data`，所以 `a.data` 和 `b.data` 指向了同一块内存。当 `a` 和 `b` 先后销毁时，两个析构函数都会试图释放同一块内存，这就导致了双重释放错误。

因此，在上世纪末，人们总结出了 C++ 类的“三法则”：**如果一个类需要自定义析构函数、拷贝构造函数或拷贝赋值运算符中的任意一个，那么它们三个都应该被自定义。**

所以，正确的写法应该是：

```cpp
#include <algorithm>

class MyClass {
    int* data;
public:
    MyClass() : data(new int[10]) {} // 构造时获取资源
    ~MyClass() { delete[] data; }    // 析构时释放资源

    MyClass(const MyClass& other) : data(new int[10]) {
        std::copy(other.data, other.data + 10, data); // 拷贝
    }

    MyClass& operator=(const MyClass& other) {
        if (this != &other) { // 防止自我赋值
            delete[] data;    // 释放旧资源
            data = new int[10]; // 分配新资源
            std::copy(other.data, other.data + 10, data); // 拷贝
        }
        return *this;
    }
};

int main() {
    [[maybe_unused]] MyClass a;
    [[maybe_unused]] MyClass b = a;
    return 0;
}
```

此时就不会出现类似的双重释放问题了。

## 类的移动和“五法则”、“零法则”

C++11 引入了移动语义，大大提高了性能。移动语义允许我们在不进行深拷贝的情况下，将资源从一个对象“移动”到另一个对象，从而避免了不必要的资源分配和释放。它主要用于临时对象被拷贝时，为避免深拷贝而进行。

一般情况下，编译器会自动生成移动构造和移动赋值。下面是把编译器生成的行为展开写出来的样子：

```cpp
class MyClass {
    int data;
public:
    // 如果没有自定义析构、拷贝等，编译器会生成类似下面的移动操作
    MyClass(MyClass&& other) noexcept : data(other.data) {
        other.data = 0; // 移动后将源对象置为默认状态
    }

    MyClass& operator=(MyClass&& other) noexcept {
        if (this != &other) {
            data = other.data; // 移动数据
            other.data = 0;    // 移动后将源对象置为默认状态
        }
        return *this;
    }
};
```

但一旦自定义了析构函数，编译器就**不再**自动生成移动构造函数和移动赋值运算符。为了效率，程序员应当手动加上它们。这就是本世纪 10 年代提出的“五法则”：**如果一个类需要自定义析构函数、拷贝构造函数、拷贝赋值运算符、移动构造函数或移动赋值运算符中的任意一个，那么它们五个都应该被自定义。**

虽然三五法则很重要，但随着计算机处理能力的提升和 C++ 底层的不断完善，大家更加推崇零法则：**如果可以，尽量不要自定义析构函数、拷贝和移动，而应直接使用现成的 RAII 句柄（如智能指针、STL 容器等）来管理资源。** 在这种情况下，编译器会自动生成所有的析构、拷贝、移动函数，且它们的行为是正确的：

```cpp
#include <vector>

class MyClass {
    std::vector<int> data; // 使用 STL 容器管理资源
public:
    MyClass() : data(10) {} // 构造时分配资源
    // 其他的啥都不用写，默认的就能完美工作
};

int main() {
    [[maybe_unused]] MyClass obj;
    return 0;
}
```

零法则是现代 C++ 的最佳实践，鼓励程序员尽量使用现成的资源管理工具，而不是手动管理资源，从而减少错误和提高代码的可维护性。

> 本章中未使用的变量统一使用 `[[maybe_unused]]` 标注；它的含义和 `(void)value` 的替代关系已在第 4 章“常用属性标注”中说明。
