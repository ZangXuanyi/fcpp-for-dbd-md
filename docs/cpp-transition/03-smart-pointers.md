---
title: 智能指针和引用
description: RAII、new/delete、智能指针、引用与移动语义
---

# 智能指针和引用

在 C 中，指针是最重要的概念，它允许我们直接操作内存。但 C 的指针存在许多弊病，例如悬垂指针、内存泄漏等。为了解决这些问题，C++ 引入了智能指针和引用的概念。智能指针旨在解决内存管理问题，而引用则提供了更安全、简洁的手段来操作和传递对象。

## RAII与所有权

资源获取即初始化（RAII）是 C++ 的核心理念之一，后面还有一句“资源释放即销毁”。它的基本思想是：将资源的获取和释放绑定到对象的生命周期上。也就是说，当一个对象被创建时，它要自动获取所需的资源；当对象被销毁时，它要自动释放这些资源。这种机制可以有效地管理资源，避免内存泄漏和悬垂指针等问题。

在 C 语言中，实际就已经有了 RAII 的影子。我们在堆上 `malloc` 一块内存，并往里面填数，就是“资源获取即初始化”了；用完把这些内存 `free` 掉，就是“资源释放即销毁”了。C++ 的 RAII 就是把这个思想推广到所有的资源管理上，包括内存、文件句柄、网络连接等。

为了更好地 RAII，我们引入“所有权”的概念。生活中，某人对某物拥有所有权，意味着他有权使用它，并且有责任在不再需要时妥善处理它。在 C++ 中也是这个意思：某函数或类对其中的局部变量、成员属性等都有所有权，它们有权使用这些资源，并有责任在它们不再需要时释放这些资源。RAII 和所有权的结合，使得 C++ 程序在资源管理上更加安全和高效。

## new 和 delete

`new` 和 `delete` 是 C++ 中用于动态内存分配和释放的关键字。它们是对 C 语言中 `malloc` 和 `free` 的封装，提供了更安全、更灵活的内存管理方式。前者用于在堆上分配内存，并调用对象的构造函数；后者用于释放内存，并调用对象的析构函数。

比如说：

```cpp
#include <vector>

int main() {
    int* p = new int(42); // 在堆上分配一个整数，并初始化为 42
    delete p; // 释放内存，调用析构函数（如果有的话）

    auto* arr = new std::vector<int>(10, 0); // 在堆上分配一个包含 10 个整数的 vector
    delete arr; // 释放内存，调用析构函数

    int* arr2 = new int[5]{1, 2, 3, 4, 5}; // 在堆上分配一个包含 5 个整数的数组
    delete[] arr2; // 释放动态数组内存
    return 0;
}
```

它们是 C++ 中手动管理内存的基础。

## 智能指针

手动 `new`、`delete` 固然灵活，但如果有时候这两个东西没有配对，那就会引发错误了。C++ 的智能指针就是为了解决这个问题而设计的，它们可以自动管理内存，确保资源在不再使用时被正确释放，从而避免内存泄漏和悬垂指针等问题。

比如说，如果我要写一个链表，在 C 语言中会这么写：

```c
#include <stdlib.h>

struct Node {
    int data;
    struct Node* next;
};

struct List {
    struct Node* head;
};

int main() {
    struct List* list = (struct List*)malloc(sizeof(struct List));
    list->head = (struct Node*)malloc(sizeof(struct Node));
    list->head->data = 1;
    list->head->next = (struct Node*)malloc(sizeof(struct Node));
    list->head->next->data = 2;
    list->head->next->next = NULL;

    // 释放链表
    free(list->head->next);
    free(list->head);
    free(list);
    return 0;
}
```

我们发现，使用这个链表完毕后，必须严格按照倒序依次把内存 `free` 掉，否则就会造成内存泄漏。这个过程非常容易出错，尤其是在链表节点较多时，这个过程就会非常繁琐。

观察上述链表的节点结构体。我们发现，后一个节点的生命周期依赖于前一个节点的生命周期。也就是说，当我们释放前一个节点时，后一个节点也应该被释放。在这种情况下，使用智能指针就是合理的。

智能指针有三类：

- `std::unique_ptr`：独占所有权的指针。当该智能指针自身被销毁时，它会自动销毁所指对象并释放内存。它不允许多个智能指针同时拥有同一个对象的所有权。它的“`new`”是 `std::make_unique`。
- `std::shared_ptr`：共享所有权的指针。当最后一个拥有该对象的智能指针被销毁时，智能指针会自动释放内存。它的“`new`”是 `std::make_shared`。
- `std::weak_ptr`：不具有所有权的指针。它用于观察由 `std::shared_ptr` 管理的对象是否存活，不会影响对象的生命周期。它由**不安全的观察者**使用：被观察对象可能会比观察者先销毁。因此，它只允许和 `std::shared_ptr` 配合使用，避免循环引用问题。注意：没有 `std::make_weak`。

### 独占所有权的智能指针

独占所有权的智能指针很简单。当自己被销毁时，它会自动释放自己所拥有的资源，即销毁自己指向的对象。它不允许多个智能指针同时拥有同一个对象的所有权，因此它的使用场景非常明确：当一个对象的生命周期完全依赖于另一个对象时，使用独占所有权的智能指针是最合适的选择。实际上 99% 的情况下都是这个，我们大力提倡使用这个。

单链表可以改写成：

```cpp
#include <memory>

struct Node {
    int data;
    std::unique_ptr<Node> next; // 使用 std::unique_ptr 管理下一个节点
};

struct List {
    std::unique_ptr<Node> head; // 使用 std::unique_ptr 管理链表头节点
};

int main() {
    auto list = std::make_unique<List>(); // 创建链表对象
    list->head = std::make_unique<Node>(); // 创建第一个节点
    list->head->data = 1;
    list->head->next = std::make_unique<Node>(); // 创建第二个节点
    list->head->next->data = 2;
    list->head->next->next = nullptr;

    // 不需要手动释放内存，智能指针会自动管理资源
    return 0;
}
```

在离开 `main` 后，`list` 因为是一个局部变量，会被销毁。在销毁前，发现自己持有一个 `std::unique_ptr<Node>` 类型的 `head` 成员变量，它会自动去销毁 `head` 指向的对象。然后 `head` 的析构函数会去销毁它的 `next` 成员变量，依次类推，直到链表最末端。链表最末端发现自己持有的智能指针是空的，说明自己不持有资源了，于是销毁自身；前一个节点的智能指针析构函数发现自己持有的智能指针已经被销毁了，于是销毁自身……依次类推，直到链表头节点被销毁。最后，`list` 的析构函数发现自己持有的 `head` 成员变量已经被销毁了，于是销毁自身。整个链表就被正确地释放了。

<Box type="remark">

短链这么写肯定没什么问题。

但是，如果链表太长，这些递归的销毁过程会导致栈溢出。因此要在析构函数（即销毁 `List` 的函数）中手动迭代断链，防止递归析构导致栈溢出。可以这么写：

```cpp
#include <memory>
#include <utility>

struct List {
    std::unique_ptr<Node> head; // 使用 std::unique_ptr 管理链表头
    ~List() { // 析构函数。具体见 OOP 章节
        // 在这里实现迭代断链，防止递归析构导致栈溢出
        while (head) {
            head = std::move(head->next); // 夺走下一个节点的所有权，同时销毁当前节点
        }
    }
};
```

更常见的实现（标准库）会直接使用自定义分配器和手动管理原始指针（当然避免爆栈不是唯一原因，还有需要支持转移拼接等操作，而 `unique_ptr` 有些死板，会阻碍这种侵入数据结构的灵活操作）。但已经是手搓了，写成这样就行了。

</Box>

### 共享所有权的智能指针、弱指针和裸指针

共享所有权的智能指针允许多个智能指针共享同一个对象的所有权。当最后一个拥有该对象的智能指针被销毁时，智能指针会自动释放内存。共享所有权的智能指针使用引用计数来跟踪有多少个智能指针指向同一个对象：当引用计数归零时，该对象被销毁。它的控制过程要比独占所有权的智能指针复杂得多，开销较大，要谨慎使用。如果我们疑惑到底要不要用，那八成就是不要用。

比如双链表：

```cpp
struct Node {
    int data;
    std::shared_ptr<Node> next;
    std::shared_ptr<Node> prev;
};
```

这个思路是显然的，但会有一个问题：考虑一个节点以及它的后继。当整个链表被释放时，这个节点在观察它的后继的引用计数（恒为 1），而后继在观察它的前驱的引用计数（恒为 1），这就导致了循环引用问题：它和后继永远不会被正确销毁。

所以，为了打破引用，必须使用弱指针（`std::weak_ptr`）来观察前驱节点，而不是共享所有权的智能指针。弱指针不会增加引用计数，因此不会导致循环引用问题。例如这个双链表：

::: warning 仅供说明问题
下面的实现非常差，实际不要这么写！它只是为了展示循环引用和 `weak_ptr` 的作用。
:::

```cpp
#include <memory>

struct Node {
    int data;
    std::shared_ptr<Node> next; // 使用 std::shared_ptr 管理下一个节点
    std::weak_ptr<Node> prev;   // 使用 std::weak_ptr 管理上一个节点，避免循环引用
};

struct List {
    std::shared_ptr<Node> head; // 使用 std::shared_ptr 管理链表头节点
};

int main() {
    auto list = std::make_shared<List>(); // 创建链表对象
    list->head = std::make_shared<Node>(); // 创建第一个节点
    list->head->data = 1;
    list->head->next = std::make_shared<Node>(); // 创建第二个节点
    list->head->next->data = 2;
    list->head->next->prev = list->head; // 设置第二个节点的上一个节点为第一个节点

    // 不需要手动释放内存，智能指针会自动管理资源
    return 0;
}
```

`weak_ptr` 的最大问题是太慢，它虽然不维护引用计数，但通过它来访问对象时，要先 `lock()` 一下，获取一个 `shared_ptr`，然后才能访问对象。这个过程涉及到原子操作和锁的开销，因此性能非常低，比裸指针慢很多。更何况，在上述问题中，我们引入 `weak_ptr` 的目的只是为了打破循环引用，但那是我们错误地选择了 `shared_ptr`（本来就不应该使用 `shared_ptr`！），属于是“为了解决自己制造的问题而制造问题”。

所以说，`shared_ptr` 和 `weak_ptr` 的使用场景非常有限，除非你真的需要共享所有权，否则请尽量使用 `unique_ptr`。这也说明了一件事：就算是 C++ 有了智能指针，裸指针依然有着一席之地：虽然它不再管理内存了，但它可以由**安全的观察者**所持有，即被观察对象的生命周期一定不短于观察者的生命周期，这是 C++ 社区的共识。裸指针的使用场景非常明确：当你需要一个不拥有资源的指针时，使用裸指针是最合适的选择。

因此，真正的双链表应该是：

```cpp
#include <memory>

struct Node {
    int data;
    std::unique_ptr<Node> next; // 使用 std::unique_ptr 管理后继
    Node* prev; // 使用裸指针观察前驱
};

struct List {
    std::unique_ptr<Node> head; // 使用 std::unique_ptr 管理链表头节点
};

int main() {
    auto list = std::make_unique<List>(); // 创建链表对象
    list->head = std::make_unique<Node>(); // 创建第一个节点
    list->head->data = 1;
    list->head->next = std::make_unique<Node>(); // 创建第二个节点
    list->head->next->data = 2;
    list->head->next->prev = list->head.get(); // 设置第二个节点的前驱
    // 不需要手动释放内存，智能指针会自动管理资源
    return 0;
}
```

这个和刚刚的单链表遇到的问题是一致的，长链表要手动断链避免爆栈。这是在 C++ 中唯一正确的手搓双链表的方法。

## 引用

引用是有别于指针的另一种观察数据的方法。一开始加入引用的目的是为了防止使用指针，但后来发现实际上引用并没有解决问题，但也带来了新的优势，所以依然被保留了下来。

### 基本引用

引用是一个变量的别名，它必须在定义时被初始化，并且一旦绑定到一个变量，就不能再绑定到其他变量。引用的语法是在类型后面加上 `&` 符号。例如：

```cpp
#include <iostream>

int main() {
    int a = 10;
    int& ref = a; // 定义一个引用 ref，绑定到变量 a
    ref = 20; // 通过引用修改 a 的值
    std::cout << a << std::endl; // 输出 20
    return 0;
}
```

引用的主要特点是：

- 引用必须在定义时初始化；
- 引用一旦绑定到一个变量，就不能再绑定到其他变量；
- 引用本身没有独立的内存地址，它只是一个别名；
- 引用不能作为容器的元素类型（如 `std::vector<int&>` 不合法）；类可以有引用成员，但必须在构造函数的初始化列表中绑定；
- 引用只观察对象，不管理对象的生命周期；
- 引用不能为空引用，必须绑定到一个有效的变量。这一点是和指针最大的区别：指针可以为空指针，而引用必须引用一个有效的对象。

引用和指针一样，`T&` 和 `T*` 都是一个严格的类型，不能随意转换。

引用可以为常引用 `const T&`，也可以为非常引用 `T&`。常引用不能修改所引用的对象，而非常引用可以修改所引用的对象。

### 传引用

这是引用的最常见使用方法之一：

```cpp
#include <iostream>

void swap(int& a, int& b) { // 传引用
    int temp = a;
    a = b;
    b = temp;
}

int main() {
    int x = 5, y = 10;
    swap(x, y); // 传引用，交换 x 和 y 的值
    std::cout << "x: " << x << ", y: " << y << std::endl; // 输出 x: 10, y: 5
    return 0;
}
```

在不需要修改传入的数值、且不愿意拷贝原始数据的情况下，传常引用是最好的选择：

```cpp
#include <iostream>
#include <string>

void print(const std::string& str) { // 传常引用
    std::cout << str << std::endl;
}
```

在函数传参上，传引用已经基本取代了传指针（除非这个指针有别用）。

### 右值引用

右值引用传递的是“右值”，也就是临时对象或字面量，这和左值引用（普通的引用）不同。

```cpp
#include <utility>

int x = 1;
int& lref = x; // 左值引用，绑定到变量 x
int&& rref = 2; // 右值引用，绑定到字面量，可以
int&& rref2 = x + 1; // 右值引用，绑定到临时对象，可以
// int&& rref3 = lref; // 错误，不能绑定到左值
// int&& rref4 = x; // 错误，不能绑定到左值
int&& rref5 = std::move(x); // 可以，std::move 将左值转换为右值
```

那么这玩意有啥用呢，绑定一个行将就木的临时变量？

它的第一个用途是搬运。移动语义的典型场景，是把一个**已经存在的对象**的资源转交给另一个对象：

```cpp
#include <string>
#include <utility>

std::string str1 = "Hello, World!";
std::string str2 = std::move(str1); // 把 str1 的资源交给 str2
```

`std::move(str1)` 把 `str1` 转换为右值，触发 `std::string` 的移动构造函数；`str2` 接管 `str1` 的缓冲区，`str1` 进入“有效但未指定”的状态（通常为空，但标准不保证具体内容）。

注意：`std::string str2 = str1 + "World!";` 在 C++17 起是**保证的拷贝消除**，临时对象会直接在 `str2` 的存储中构造，既没有拷贝也没有移动。因此它不适合用来引出移动语义。`std::move` 本身也不移动任何东西，它只是一个把左值转换为右值的类型转换。

我们可以使用右值引用来实现自己的“搬运”操作，从而避免不必要的拷贝：

```cpp
class MyString {
public:
    MyString(MyString&& other) noexcept
        : data(other.data) { // 直接抢夺资源
        other.data = nullptr; // 抢完后将原来的指针置空，避免重复释放
    }

private:
    char* data = nullptr;
};
```

正因为右值引用绑定的临时对象马上要销毁，所以我们可以放心地把资源移走，而不必担心原来的对象会被再次使用。这个过程就是所谓的“移动语义”，它是 C++11 引入的一种优化手段，可以显著提高程序的性能。

第二个用途是完美转发。完美转发是指在函数模板中，将参数原封不动地传递给另一个函数，而不改变其值类别（左值或右值）。这在实现通用的函数模板时非常有用。例如：

```cpp
template <typename T>
void wrapper(T&& arg) { // T&& 是一个万能引用，可以绑定到左值或右值
    process(std::forward<T>(arg)); // 完美转发，将 arg 原封不动地传递给 process 函数
}
```

独占所有权的智能指针只能移动不能拷贝的特性就是右值引用的应用：

```cpp
#include <memory>
#include <utility>

int main() {
    std::unique_ptr<int> p1 = std::make_unique<int>(42); // 创建一个独占所有权的智能指针
    std::unique_ptr<int> p2 = std::move(p1); // 使用 std::move 将 p1 的所有权转移给 p2
    // p1 现在为空，p2 拥有原来的资源
    // std::unique_ptr<int> p3 = p1; // 错误，不能拷贝
    return 0;
}
```
