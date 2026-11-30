---
title: C++的STL（四）
description: 哈希表、堆与优先队列、位集合、pair/tuple 与其他容器
---

# C++的STL（四）

## 哈希表

再次回顾一下平衡二叉搜索树。它能做到插入删除和检索的速度都是 $O(\log n)$。我们也知道，不存在一种数据结构，它既支持基于物理内存相对位置的 $O(1)$ 随机访问，又支持在中间 $O(1)$ 的插入或删除元素。

那么，能不能“不基于物理内存位置”来进行 $O(1)$ 随机访问呢？答案是肯定的，这就是哈希表。哈希表的底层是一个普通的顺序表，但它上面有一个哈希函数：我们将一个输入通过哈希函数映射到一个整数，这个整数对数组长度取模，就能得到一个数组下标，形成变相的随机访问。如果不同的键算出相同的下标（哈希冲突），可以用其他手段来解决，比如拉链法：把这个底层顺序表存的不再是数值，而是一个桶；桶一般用链表，发生冲突时把新元素挂到对应的桶里。需要说明的是，C++ 标准并没有规定“桶过长就转红黑树”，libstdc++、libc++ 通常就是链表桶；“桶过长树化”是 Java `HashMap` 的做法，不要套到 C++ 上。这样，哈希表的查找、插入和删除操作平均是 $O(1)$，但最坏情况下（所有的键全都撞在同一个位置）会退化到 $O(n)$，所以哈希表的性能极度依赖于哈希函数的质量。

所以实际上可以看出这是一个投机取巧的手段：顺序表的随机访问是“给我第 $i$ 个元素”，而哈希表的“随机访问”是“给我 Key 为‘张三’的元素”：这么一来，哈希表里，元素根本就没有“中间”这个概念。

因此所有的插入、删除、查找，只要不发生哈希冲突，就都是 $O(1)$ 的时间复杂度：不管输入什么，先进哈希函数滚一圈变成整数，然后利用顺序表的随机访问性质就都能在常数时间内完成。

但这导致了一个致命的问题：哈希表里的元素**不可能有序**，它也不可能提供“按物理位置插入”的功能。所以哈希表的迭代器是顺序访问迭代器，不能排序。

### 无序集合和无序映射

在 C++ 中，`std::unordered_set<T>` 和 `std::unordered_map<K, V>` 就是哈希表的实现。它们的特点是：

- 元素是唯一的，不能重复；
- 元素是无序的，不能排序；
- 查找、插入和删除操作平均是 $O(1)$，但最坏情况下可能退化到 $O(n)$。

无序集合和无序映射的时间复杂度常数项非常大，所以数据不大（低于 100）时，可以选择顺序表来代替。

早期某些标准库实现的 `std::hash<std::string>` 质量参差不齐，可能被恶意构造冲突，甚至被利用进行拒绝服务攻击（DoS）；现代标准库已经改进了哈希函数。重点是避免多个元素落入同一个桶：有东西的桶数量越多，哈希表的性能就越好。

哈希表是按需重新分配大小的，且哈希表的重分配代价巨大：所有元素重新分桶，所有迭代器全部失效。因此，如果能预知元素数量，务必预分配桶：

```cpp
#include <cstddef>
#include <unordered_set>

constexpr std::size_t EXPECTED_MAX_SIZE = 1000000;
std::unordered_set<int> uset;
uset.reserve(EXPECTED_MAX_SIZE); // 预分配桶，避免哈希表重分配
```

`reserve(n)` 的语义就是“保证容纳 n 个元素而不超过 `max_load_factor()`”（libstdc++ 与 libc++ 默认都是 1.0），因此直接传入预期元素数即可，无需再乘系数。

无序集合和无序映射的比较器要求是只实现相等和哈希即可。当你的类型不是预先定义的类型时，想把这种东西塞进无序集合和无序映射的键时，必须提供哈希函数（特化 `std::hash`，或像下面这样传入自定义哈希类型），并提供 `operator==`：

```cpp
#include <cstddef>
#include <string>
#include <unordered_set>

struct MyType {
    int a;
    std::string b;
    bool operator==(const MyType&) const = default;
};

struct MyTypeHash {
    std::size_t operator()(const MyType& obj) const {
        std::size_t h1 = std::hash<int>{}(obj.a);
        std::size_t h2 = std::hash<std::string>{}(obj.b);
        return h1 ^ (h2 << 1); // 或者使用其他组合方式
    }
};

std::unordered_set<MyType, MyTypeHash> mySet;
```

此外，一切对无序集合和无序映射的排序都是不合理的。

最后，哈希表的迭代器也是相当稳定的：当且仅当重新分桶或删除元素时，迭代器才会失效。

哈希表的应用场景主要在于：不需要排序的超大量查找，且不介意偶发的最坏情况。如果需要有序的遍历、区间查询，请使用有序集合和有序映射。在量化交易这种不能接受偶尔的最坏情况的场景下，需使用其他的方法，如做平滑扩容，或使用非标准库的其他哈希表。

### 多重无序集合

这个还算能用。

它和无序集合差不多，只是允许重复键，所以查找所有依然要用 `equal_range`，插入永远成功，删除 `erase(key)` 会删除所有等价元素，删除 `erase(iterator)` 会删除指定迭代器指向的元素。

一个问题是：假如有一百万个元素，且都是相同的键，那么这东西就变成链表了，挂在同一个桶里，性能非常不好。遇到这种情况，建议使用无序映射，把值当成计数器或放进数组，这样查找 Key 还是 $O(1)$。

这东西的迭代器失效规则和无序集合一样：当且仅当重新分桶或删除元素时，迭代器才会失效。特别注意：当使用 `equal_range` 拿到区间并移除某些元素时，必须妥善保存下一个迭代器。

```cpp
auto range = umm.equal_range(key);
for (auto it = range.first; it != range.second; ) {
    if (cond) it = umm.erase(it);
    else ++it;
}
```

另外，多重有序集合保证插入顺序的稳定性，即先进集合的一定在左边，后进集合的在右边。但多重无序集合对此做不到，因为插入顺序无法保证。

多重无序集合的应用面很窄：仅当你需要极频繁地插入重复 Key，且从不遍历重复组、从不关心顺序、Key 的重复度极低时，才考虑这个。

最后，说一个事：**一般不推荐使用多重无序映射**。工业上更常见的是下面这个：

```cpp
std::unordered_map<Key, std::vector<Value>> myMap;
// 或者 std::unordered_map<Key, std::list<Value>> myMap; 当 Value 不多时
// 不建议 std::unordered_multimap<Key, Value>
```

## 堆

这个堆和之前那个“栈”差不多。之前说到栈，有两个：数据结构栈，和内存栈。这里也是一样的：数据结构堆，和内存堆。我们这里的堆自然是数据结构堆，因为不涉及 `new`。

堆的逻辑形态是一棵完全二叉树：在二叉树的基础上，要求从上到下、从左到右依次填满每一层。不过因为完全二叉树的良好特性，所以我们完全可以在物理上用一个顺序表去存这个。理由：除了最后一层外，其他层都是满的，且最后一层节点从左到右紧密排布，这种特性可以让我们把数组的下标和树的层次结构对应起来：根节点的下标是 0，对于任意一个节点，它的左孩子下标是 $2i+1$，右孩子下标是 $2i+2$，父节点下标是 $(i-1)/2$（向 0 舍入）。这样，不仅节省了内存，还缓存非常友好。

但仅仅是一个“堆”，我们并不能用他来做什么，所以要给他加上一些限制。比如“大根堆”：要求对于每一个父节点，它不小于它的两个孩子节点。这样一来，根节点就是整个堆中最大的元素。类似的还有“小根堆”，要求每一个父节点不大于它的两个孩子节点，这样根节点就是整个堆中最小的元素。我们以大根堆来举例说明。

当我们在大根堆中插入一个新元素时，我们先把它放在顺序表的末尾，此时它在大根堆的最后一层。随后，逐步上浮：如果它大于它的父亲，那么就把它和父亲换位，如此不断上浮，直到它不大于它的父亲，或者它已经是根节点了。这个过程的时间复杂度是 $O(\log n)$。

当我们在大根堆中移除根节点时（我们只关心堆顶元素，不关心其他元素），我们则反过来：把最后一个元素提到堆顶（实际上由于底层是顺序表，是将顺序表最后元素和首元素换位，然后移除最后的元素，这样是 $O(1)$ 的），然后逐步下沉：如果它小于它的两个孩子节点中较大的那个，那么就把它和那个孩子换位，如此不断下沉，直到它不小于它的两个孩子节点，或者它已经是叶子节点了。这个过程的时间复杂度也是 $O(\log n)$。

当我们从一个普通数组建立堆的时候，它的时间复杂度是 $O(n)$：从最后一个非叶子节点开始逐步向前下沉，直到根节点。为什么是 $O(n)$ 呢？因为叶子节点不需要下沉，倒数第二层的节点最多下沉一层，倒数第三层的节点最多下沉两层……根节点最多下沉 $\log n$ 层。于是总的时间复杂度就是：

$$
\sum_{i=0}^{\log n} \frac{n}{2^{i+1}} \cdot i = O(n)
$$

建立堆后，有一个巨大的好处：如果是大根堆，那么根节点就是整个堆里最大的；如果是小根堆，那么根节点就是整个堆里最小的。于是我们可以用堆来做一个排序算法：堆排序。堆排序的时间复杂度是 $O(n \log n)$，空间复杂度是 $O(1)$，是一种原地排序算法。做法就是建堆，然后把堆顶（最大元素）和最后一个元素交换，堆大小减一，重新下沉堆顶元素，直到堆的大小为 1。堆排序是不稳定的排序算法。

当然，我们比起排序，更关心的是每一次都能把最大值（最小值）拿到队首。于是，优先队列诞生了。

### 优先队列

优先队列就是堆。一般的优先队列是大根堆，队首元素是整个队列中最大的元素。优先队列的插入和删除操作的时间复杂度都是 $O(\log n)$，获取队首元素的时间复杂度是 $O(1)$。

如果要用小根堆，应该这么写：

```cpp
#include <functional>
#include <queue>
#include <vector>

std::priority_queue<int, std::vector<int>, std::greater<int>> pq;
```

这是模板类 `std::priority_queue` 的一个实例化，三个模板参数分别是：元素类型、底层容器类型、比较函数对象类型。默认的底层容器是 `std::vector`，默认的比较函数对象是 `std::less<T>`，也就是大根堆。传 `std::greater<T>` 时，最小的元素会被放在队首，于是变成小根堆。

优先队列是非常“有性格”的数据结构：不提供迭代器，不支持直接修改或移除其中的元素，只能通过插入和删除队首元素来操作。它的主要用途是需要频繁获取最大值或最小值的场景，比如任务调度、事件驱动模拟等。

<Exercise title="例 6.1.8（武士对决）" id="warrior-duel">

假设现在有许多武士要角斗。每个武士都有一个名字和一个体力值，当两个武士相互角斗的时候，体力值较高的武士将会获胜，而体力值较低的武士会耗尽体力，并被淘汰。然而，角斗会消耗武士的体力值，因此每一次角斗后，胜者的体力值会减少等同于败者当前体力值的数值。如果有两个武士体力相等，则他们都会耗尽体力被淘汰。为了保证公平，武士们决定按照体力值从高到低的顺序进行角斗；如果有多个体力值最高的武士，那么他们会在这些武士中选择姓名字典序最靠前的两个武士进行角斗（例如有 abc 三个武士，则 a 的姓名字典序最靠前，b 次之，c 最靠后）。每次角斗后，胜者会回到队列中继续参与角斗，直到只剩下一个武士或者没有武士剩下为止。

请你写一个程序，模拟这个过程，并输出最后剩下的武士的姓名和体力值。如果没有武士剩下，则输出 `No warrior left`。

**输入**：第一行输入一个整数 $n$，表示武士的数量。接下来 $n$ 行，每行输入一个字符串和一个整数，分别表示武士的姓名和体力值。

**输出**：输出最后剩下的武士的姓名和体力值，如果没有武士剩下，则输出 `No warrior left`。

<template #answer>

看到“每次取体力最高的两个”就知道是优先队列。关键在比较器：体力高的优先；体力相等时，姓名字典序**小**的优先。

```cpp
#include <iostream>
#include <print>
#include <queue>
#include <string>
#include <utility>
#include <vector>

struct Warrior {
    std::string name;
    int strength;
    Warrior(std::string n, int s) : name(std::move(n)), strength(s) {}
    bool operator<(const Warrior& other) const {
        if (strength == other.strength) {
            return name > other.name; // 相等时姓名字典序小的优先
        }
        return strength < other.strength; // 体力高的优先
    }
};

int main() {
    int n;
    std::cin >> n;
    std::priority_queue<Warrior> pq;
    for (int i = 0; i < n; ++i) {
        std::string name;
        int strength;
        std::cin >> name >> strength;
        pq.emplace(std::move(name), strength);
    }

    while (pq.size() > 1) {
        Warrior w1 = pq.top(); pq.pop();
        Warrior w2 = pq.top(); pq.pop();
        if (w1.strength == w2.strength) {
            continue; // 双方都耗尽
        } else if (w1.strength > w2.strength) {
            w1.strength -= w2.strength;
            pq.push(std::move(w1));
        } else {
            w2.strength -= w1.strength;
            pq.push(std::move(w2));
        }
    }

    if (pq.empty()) {
        std::println("No warrior left");
    } else {
        std::println("{} {}", pq.top().name, pq.top().strength);
    }
    return 0;
}
```

每次角斗会减少一个武士，最多 $n-1$ 次；每次优先队列操作 $O(\log n)$，总时间复杂度 $O(n\log n)$。

</template>

</Exercise>

## 位集合

位集合是另一个“顺序表”。它接受一个编译期的整数作为位集合的长度，并在内存中为每一位分配一个二进制位（bit），而不是一个字节（byte）；其成员类型是一个代理，和 `std::vector<bool>` 类似。位集合的大小是固定的，不能动态扩展。它的主要用途是节省内存空间，尤其是在需要存储大量布尔值的情况下。

位集合可以使用字符串或整数来初始化：

```cpp
#include <bitset>
#include <iostream>

int main() {
    std::bitset<8> bs("11001010"); // 初始化为 11001010
    std::bitset<4> bs2{0xA};       // 用整数初始化，0xA 是 1010
    std::cout << bs.to_string() << std::endl;  // 输出 11001010
    std::cout << bs2.to_string() << std::endl; // 输出 1010
}
```

这个东西支持的算法和先前有较大的不同。它的主要支持算法是位运算：与、或、非、异或、左移、右移；除此之外，比较需要注意的一点是它没有 `begin()` 和 `end()`，而是提供了 `count()`、`any()`、`none()`、`all()` 等方法来统计集合中为真的元素个数，或者判断集合中是否有为真的元素。要访问特定位，应使用方括号或 `test()` 方法。要修改特定位，应使用 `set()`、`reset()`、`flip()` 等方法。必须说明的是，这个特定位是从右往左数的，最右边的位是第 0 位，最左边的位是第 $n-1$ 位，所以将一个 64 位的位集合仅输出右面 4 位，如使用循环应当逆序，但更常见的是转成字符串再处理。

也可以直接全部打印：

```cpp
#include <bitset>
#include <iostream>

int main() {
    std::bitset<64> bs;
    bs.set(0); // 设置第 0 位为 1
    bs.set(1); // 设置第 1 位为 1
    std::cout << bs << std::endl;
    std::cout << bs.to_string().substr(60) << std::endl; // 输出右面 4 位
}
```

此外，它还能转成整数，`to_ullong()` 方法将位集合转成无符号长整数，`to_ulong()` 方法将位集合转成无符号整数。

## 对和元组

对、元组是不同类型元素的容器。对是一个固定大小为 2 的容器，元组是一个固定大小为 $n$ 的容器。它们可以存储不同类型的元素，并且可以通过下标访问元素。对和元组都是值类型，它们的元素可以是任意类型，包括其他对和元组。

```cpp
#include <iostream>
#include <string>
#include <tuple>
#include <utility>

int main() {
    std::pair<int, std::string> p(1, "hello");
    auto [x, y] = p; // C++17 结构化绑定
    std::cout << x << " " << y << std::endl; // 输出 1 hello

    std::tuple<int, std::string, double> t(1, "hello", 3.14);
    auto [a, b, c] = t;
    std::cout << a << " " << b << " " << c << std::endl; // 输出 1 hello 3.14
}
```

这两个容器一般用于函数返回多个值，或者在 STL 中作为键值对使用，比如 `std::map` 和 `std::unordered_map` 的元素类型就是 `std::pair<const Key, T>`。

要返回对的第一项和第二项，可以用 `p.first` 和 `p.second`，要返回元组的第 $n$ 项，可以用 `std::get<n>(t)`，这里的 `n` 是一个编译期常量，表示要访问的元素的索引。所以以下写法是错误的：

```cpp
for (int i = 0; i < 3; ++i) {
    std::cout << std::get<i>(t) << std::endl; // 错误，i 不是编译期常量
}
```

而应该用提供的现成函数：

```cpp
std::apply([](auto&&... args) {
    ((std::cout << args << std::endl), ...);
}, t);
```

或者干脆用结构化绑定处理，能更省事。一般元组也不建议写太大，超过 5 个元素就不太好读了。实在不行，可以考虑用结构体代替元组。

## 其他容器

这里的“其他容器”主要是一些特殊用途的容器，即变体 `variant`、可选值 `optional`、任意类型 `any`。

它们实际上都是一个“盒子”，可以存储不同类型的值，但每次只能存储一个值。它们的主要用途是解决函数返回值的问题：当函数可能返回不同类型的值时，可以使用这些容器来封装返回值，从而避免使用指针或引用。

- `std::optional`：表示一个可能存在也可能不存在的值。它可以用来表示函数的返回值可能为空的情况，或者表示一个变量可能没有被初始化的情况。
- `std::variant`：表示一个可能是多种类型之一的值。它可以用来表示一个变量可能是多种类型之一的情况，或者表示一个函数的返回值可能是多种类型之一的情况。
- `std::any`：表示一个可以存储任意类型的值。它可以用来表示一个变量可以存储任意类型的值，或者表示一个函数的返回值可以是任意类型的值。

比如说：

```cpp
#include <any>
#include <iostream>
#include <optional>
#include <string>
#include <typeinfo>
#include <variant>

int main() {
    std::optional<int> opt; // 空
    opt = 42;
    if (opt) {
        std::cout << *opt << std::endl; // 输出 42
    }

    std::variant<int, std::string> var; // 默认持有第一个类型 int，值为 0
    var = 42;
    if (std::holds_alternative<int>(var)) {
        std::cout << std::get<int>(var) << std::endl; // 输出 42
    }
    var = std::string("Hello");
    if (std::holds_alternative<std::string>(var)) {
        std::cout << std::get<std::string>(var) << std::endl; // 输出 Hello
    }

    std::any a;
    a = 42;
    if (a.type() == typeid(int)) {
        std::cout << std::any_cast<int>(a) << std::endl; // 输出 42
    }
    a = std::string("Hello");
    if (a.type() == typeid(std::string)) {
        std::cout << std::any_cast<std::string>(a) << std::endl; // 输出 Hello
    }
}
```

`std::optional` 是一个轻量级的容器，其开销非常小，几乎可以忽略不计（相当于 `std::optional<T>` 内部存储了一个 `T` 对象和一个布尔值，表示是否有值）。这使它成为多人编程中许多函数返回值的不二之选，因为它是自解释的：如果函数返回一个 `std::optional<T>`，那么调用者就知道这个函数可能返回一个 `T` 类型的值，也可能不返回任何值。相比之下，如果函数返回一个指针，调用者就需要额外的文档或注释来说明这个指针是否可能为空。

```cpp
#include <algorithm>
#include <optional>
#include <span>

// 建议调用者保证 data 中有正数
std::optional<int> findFirstPositive(std::span<int> data) noexcept {
    auto it = std::find_if(data.begin(), data.end(), [](int x) {
        return x > 0;
    });
    return (it != data.end()) ? std::optional<int>(*it) : std::nullopt;
}
```

相比之下，`std::any` 有类型擦除和可能的堆分配开销；`std::variant` 的候选类型在编译期已知，通常不涉及类型擦除或堆分配，但访问时需要用 `std::visit` 或 `std::get` 做类型检查。两者在性能敏感的场景下都要谨慎使用，但原因不同。
