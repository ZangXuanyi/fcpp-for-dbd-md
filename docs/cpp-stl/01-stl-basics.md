---
title: C++的STL（一）
description: STL 容器总览、迭代器、算法与顺序表
---

# C++的STL（一）

STL 是 C++ 标准库的一部分，也可以认为是最重要的一部分。它提供了许多通用的数据结构和算法，极大地提高了 C++ 程序的开发效率。

区间和视图是 C++ 标准库最近新增的一部分，它们提供了一种更高层次的抽象，使得操作集合和序列变得更加简洁和直观。区间（Ranges）允许我们以一种声明式的方式处理数据，而视图（Views）则提供了一种惰性求值的机制，使得我们可以在不创建中间容器的情况下对数据进行操作。

本章默认的 C++ 标准为 **C++23**。

## C++的STL

STL 分三部分：容器（Containers）、算法（Algorithms）和迭代器（Iterators）。容器是用来存储数据的对象，算法是对数据进行操作的函数，而迭代器则是连接容器和算法的桥梁。通过迭代器，算法可以在不同类型的容器上工作，而不需要了解容器的具体实现。但要写好 C++，还是要了解一下容器的实现原理，以及相应算法的复杂度。因此，本章会以容器为纲目，展开介绍算法和迭代器，并在介绍的过程中，穿插一些算法和数据结构的基础知识。

STL 的容器分为三类：相同类型元素的容器、不同类型元素的容器、其他容器。

相同类型元素的容器最多，它们可以存储复数个相同类型的元素。

- 顺序容器：`std::array`、`std::vector`（连续顺序表），`std::deque`（分段连续的双端队列），`std::list`、`std::forward_list`（链表）；
- 关联容器：`std::set`、`std::map`、`std::multiset`、`std::multimap`；
- 无序关联容器：`std::unordered_set`、`std::unordered_map`、`std::unordered_multiset`、`std::unordered_multimap`；
- 容器适配器：`std::stack`、`std::queue`、`std::priority_queue`；
- 字符串：`std::string` 等；
- 位集合：`std::bitset`。

不同类型元素的容器较少，它们可以存储复数个不同类型的元素。只有两个：对 `std::pair`、元组 `std::tuple`。

最后是其他容器，主要是一些特殊用途的容器，如变体 `std::variant`、可选值 `std::optional`、任意类型 `std::any`、智能指针 `std::shared_ptr`、`std::unique_ptr`、`std::weak_ptr`。

不同容器的不同使用情况见下表。

<a id="tab-stl-containers"></a>

**表 6.1　STL 容器底层与使用场景简表**

| 底层 | 容器 | 使用场景 |
| --- | --- | --- |
| 顺序表（连续数组） | `std::array` | 编译期定长的小缓存：固定配置表、常量数据、小矩阵等。作为局部变量时通常分配在栈上 |
| 顺序表（连续数组） | `std::vector` | 通用首选，尤其是频繁遍历、尾部增删的场景 |
| 双端队列（分段连续） | `std::deque` | 两头进出、中间不常访问的场景，例如消息队列、撤销重做历史 |
| 容器适配器（默认基于 `deque`） | `std::stack` | LIFO 逻辑，主要用于模拟递归等 |
| 容器适配器（默认基于 `deque`） | `std::queue` | FIFO 逻辑，主要用于模拟缓存等 |
| 字符串（连续存储，常带 SSO） | `std::string` | 一切文本处理。小字符串存在栈上，大字符串存在堆上；不修改时尽量声明为常量 |
| 单链表（链式） | `std::forward_list` | 内存极度受限、中间插入删除、且无需反向遍历的海量节点 |
| 双链表（链式） | `std::list` | 频繁中间插入和删除的场景，如 LRU 缓存 |
| 红黑树 | `std::set` | 自动去重排序 |
| 红黑树 | `std::map` | 有序键值字典 |
| 红黑树 | `std::multiset` | 允许重复元素的有序集合，重复元素多时慎用 |
| 红黑树 | `std::multimap` | 一般不推荐，建议回退到 `std::map` |
| 哈希桶 + 链表（实现相关） | `std::unordered_set` | 高频查找的快速去重和存在性查询 |
| 哈希桶 + 链表（实现相关） | `std::unordered_map` | 高频查找的键值对缓存，不关心顺序 |
| 哈希桶 + 链表（实现相关） | `std::unordered_multiset` | 允许重复元素的快速计数集合 |
| 哈希桶 + 链表（实现相关） | `std::unordered_multimap` | 一般不推荐，建议改用 `unordered_map<Key, vector<Value>>` |
| 堆（完全二叉树，数组存储） | `std::priority_queue` | 海量数据 top-k 筛选 |
| 位集合（位压缩） | `std::bitset` | 编译期定长标志位，硬件场景常用 |
| 位集合（位压缩） | `std::vector<bool>` | 动态大位图，多用于内存压缩；行为特殊，多线程下不要使用 |

## 前置知识：迭代器和STL算法

迭代器是 STL 所有容器都有的对象，它们提供了一种统一的方式来访问容器中的元素。迭代器可以看作是指向容器中元素的指针，但它们不仅仅是指针，还提供了许多额外的功能，如遍历、修改和比较等。

比如说，对于一个 `std::vector<int> vec`，有：

```cpp
auto it = vec.begin();  // 指向 vec 的第一个元素
auto it2 = vec.end();   // 指向 vec 最后一个元素的下一个位置
for (auto it = vec.begin(); it != vec.end(); ++it) {
    std::cout << *it << " "; // 通过解引用迭代器访问元素
}
```

上述循环也可以写成以下两种形式：

```cpp
for (auto it : vec) { // 范围 for 循环，自动使用迭代器
    std::cout << it << " ";
}

std::for_each(vec.begin(), vec.end(), [](int x) { // 使用算法 std::for_each
    std::cout << x << " ";
});
```

迭代器确实可以算术加减，包括：

- 自增、自减、普通的加减。加（减）一个整数 `n`，迭代器会向前（向后）移动 `n` 个元素。
- 迭代器之间的差值。两个迭代器相减，得到的是它们之间的元素个数。因此，想知道某迭代器 `it` 在容器中的索引，可以用 `it - vec.begin()` 来计算。
- 迭代器的比较。两个迭代器可以进行大小比较，判断它们在容器中的相对位置。

迭代器的算术加减也可以用 `std::advance(it, n)` 来实现，它会将迭代器 `it` 向前（向后）移动 `n` 个元素。

除了最基础的 `begin()` 和 `end()`，STL 的容器还提供了其他一些迭代器，如 `rbegin()`、`rend()`、`cbegin()`、`cend()`、`crbegin()`、`crend()` 等。带字母 `r` 的是反向迭代器，表示从后往前遍历；带字母 `c` 的是常量迭代器，表示不能修改元素的值。

迭代器从底层实现上，分为随机访问迭代器和顺序访问迭代器。对于支持随机访问的数据类型，如顺序表，迭代器可以直接跳转到任意位置（即 `&vec[x] + y`，指针加法会自动乘以 `sizeof(T)`）；而对于不支持随机访问的数据类型，如链表，迭代器必须一个一个从头遍历到尾，不能直接跳转到任意位置。

对于绝大多数算法，有两种版本：第一种是利用迭代器的普通算法，另一种是约束版本的算法（C++20）。例如要在一个表中查找第一个等于 `x` 的元素：

```cpp
auto it = std::find(vec.begin(), vec.end(), x); // 普通算法，返回迭代器
auto it2 = std::ranges::find(vec, x);           // 约束版本，返回迭代器
```

部分算法允许原生多线程，适用于非常大的数据结构。当数据结构不太大时，建议不使用原生多线程。这要求应用该算法的容器必须采用随机访问迭代器（如顺序表）。其语法就是在函数后面加一个 `std::execution::xx`，其中 `xx` 可以是 `seq`、`par`、`par_unseq`，分别表示顺序执行、并行执行、并行无序执行。在数据结构大小超过 50 万后，建议使用 `par`。虽然 `par_unseq` 理论上有着最快的速度，但对于不少算法——例如 `std::sort`，它的实现是基于 `std::stable_sort` 的，而 `std::stable_sort` 是不支持 `par_unseq` 的——会退化为 `par`，它只在数据结构极大、对数据之间的访问独立（如 `std::transform`）时，才会有明显的速度优势。因此，除非你非常了解算法的实现，否则不建议使用 `par_unseq`。在数据结构小于一万时，建议使用 `seq` 或不写（默认为 `seq`）。此外，Clang 对这个写法的支持稍差，建议使用 GCC 编译。

## 顺序表

顺序表指的是在内存中连续、线性存储的元素集合。下一个元素的地址一定是上一个元素的地址加上等于元素大小的偏移量。

这两个容器，我们在 C++ 基础中已经简要地介绍了：

- `std::array<T, N>` 是固定大小为 `N` 的数组，且固定在栈上分配内存。它的大小在编译时就已经确定，不能动态改变。
- `std::vector<T>` 是动态大小的数组，大小可以随时扩容（但一般不会缩容），它的内存分配在堆上进行。它的大小可以在运行时动态改变。

接下来我们将以 `std::vector<int> vec` 为例。

`std::vector` 的构造方法，最常见的有四种：

```cpp
std::vector<int> vec1;                    // 空 vector
std::vector<int> vec2(10);                // 10 个元素，默认初始化为 0
std::vector<int> vec3(10, 5);             // 10 个元素，全部初始化为 5
std::vector<int> vec4 = {1, 2, 3, 4, 5};  // 列表初始化
```

顺序表最基础的几个操作的复杂度包括：

- 访问指定索引的元素所用的时间复杂度为 $O(1)$。这是显然的，只需要一次计算就可以得到对应元素的地址。对应的算法是 `vec.at(i)` 或者 `vec[i]`。建议使用 `vec.at(i)`，因为它会进行边界检查，如果索引越界，会抛出异常，而后者不会进行边界检查，可能会导致未定义行为。
- 在顺序表的末尾添加一个元素所用的时间复杂度为 $O(1)$（不考虑扩容）。如果添加这个元素引发了扩容，那么时间复杂度为 $O(n)$，其中 $n$ 是当前顺序表的大小。因为需要分配一块新的内存，并将原有元素复制到新内存中。对应的算法是 `vec.push_back(x)` 和 `vec.emplace_back(x)`：前者会将一个“已经构造好”的 `x` 添加到顺序表的末尾；后者会把 `x` 视为构造 `T` 的参数，直接在顺序表的末尾构造一个 `T` 对象。在已有对象时，两者性能差不太多；在需要构造时，后者更快，因为前者需要构造和移动两步操作。
- 在顺序表的末尾删除一个元素所用的时间复杂度为 $O(1)$。对应的算法是 `vec.pop_back()`。
- 在顺序表的中间或开头插入或删除一个元素，所用的时间复杂度为 $O(n)$，其中 $n$ 是当前顺序表的大小。因为需要移动后续的元素以腾出空间或填补空缺。对应的算法是 `vec.insert(it, x)` 和 `vec.erase(it)`，其中 `it` 是一个迭代器，指向要插入或删除的位置。

什么时候用顺序表？实际上大多数情况用顺序表都是没有问题的，除非：

- 频繁地在中间插入删除；
- 需要其他的特殊功能，如双端队列在头部的插删、优先队列最大（小）值始终在队首等。

我们将以顺序表为例，介绍最常用的一些算法。其他的容器，也有类似的算法。对于适用的算法，我们不会再在之后的章节重复介绍。

### 本身的性质

用以下操作可以获取或更改顺序表的性质，它们都是 `std::vector` 的成员函数：

- `vec.size()` 返回顺序表的大小，即当前存储的元素个数；
- `vec.capacity()` 返回顺序表的容量，即当前分配的内存可以容纳的元素个数；
- `vec.empty()` 返回顺序表是否为空；
- `vec.resize(n)` 改变顺序表的大小为 `n`，如果 `n` 大于当前大小，则新元素默认初始化为 0；如果 `n` 小于当前大小，则多余的元素被删除；
- `vec.reserve(n)` 改变顺序表的容量为 `n`，如果 `n` 大于当前容量，则分配新的内存；如果 `n` 小于当前容量，则不做任何操作；
- `vec.clear()` 清空顺序表的所有元素，但不改变容量；
- `vec.shrink_to_fit()` 将顺序表的容量缩小到当前大小，以节省内存。一般不使用这个，而是在表的内存利用率小于一半时，将表的容量缩小为当前大小的一半，保证内存利用率略大于一半但又不会频繁扩容。

### 检查

我们经常会需要检查某容器内的某个或全部元素是否具有某种性质。以判断全部数值都为偶数为例，以前的写法可能是这样的：

```cpp
bool is_all_even(const std::vector<int>& vec) {
    for (const auto& x : vec) {
        if (x % 2 != 0) return false;
    }
    return true;
}
```

在有了 STL 算法之后，我们可以用更简洁的写法：

```cpp
bool is_all_even(const std::vector<int>& vec) {
    return std::all_of(vec.begin(), vec.end(), [](int x) { return x % 2 == 0; });
    // return std::ranges::all_of(vec, [](int x) { return x % 2 == 0; }); // C++20 约束算法
}
```

这里的 `std::all_of` 是一个算法，它接受三个参数：一个迭代器范围（起始和结束），以及一个谓词（一个返回布尔值的函数或 lambda 表达式）。它会对范围内的每个元素应用谓词，如果所有元素都满足谓词，则返回 `true`，否则返回 `false`。很多 STL 算法都符合这个特征：这个迭代器范围是左闭右开区间，即包含起始迭代器指向的元素，但不包含结束迭代器指向的元素。这个迭代器范围也可以不是全部元素，而是一个子范围。比如说，如果我们只想在 `vec[2]` 到 `vec[5]` 之间检查是否符合这个标准，可以这样写：

```cpp
bool is_all_even(const std::vector<int>& vec) {
    return std::all_of(vec.begin() + 2, vec.begin() + 6,
                       [](int x) { return x % 2 == 0; });
}
```

而约束算法就不需要指定迭代器范围了，它会自动使用容器的全部元素作为范围。如果想要指定范围，那需要结合 `std::ranges::subrange` 或者 `std::views::drop`、`std::views::take` 等视图来实现：

```cpp
bool is_all_even(const std::vector<int>& vec) {
    auto subrange = std::ranges::subrange(vec.begin() + 2, vec.begin() + 6);
    return std::ranges::all_of(subrange, [](int x) { return x % 2 == 0; });
}

bool is_all_even2(const std::vector<int>& vec) {
    return std::ranges::all_of(
        vec | std::views::drop(2) | std::views::take(4),
        [](int x) { return x % 2 == 0; });
} // drop(2) 跳过前两个元素，take(4) 取接下来的四个元素
```

之后的算法，我们不再提及以上取子区间或子视图的写法，都按照整个容器来处理，读者可以自行指定范围。此后也不会再提及约束算法的写法，读者可以自行模仿上述代码的实现。

与之类似的还有 `std::any_of`（至少一个元素满足谓词）、`std::none_of`（没有元素满足谓词）等。

### 复制和移除操作

将一个容器复制到另一个容器中，可以使用 `std::copy` 算法：

```cpp
std::vector<int> vec1 = {1, 2, 3, 4, 5};
std::vector<int> vec2(vec1.size()); // 创建一个大小相同的容器
std::copy(vec1.begin(), vec1.end(), vec2.begin()); // 将 vec1 的元素复制到 vec2
// std::copy_n(vec1.begin(), 3, vec2.begin()); // 复制前 3 个元素
// std::copy_if(vec1.begin(), vec1.end(), vec2.begin(), [](int x) { return x % 2 == 0; }); // 复制所有偶数
```

这一招可以用于快速打印数组，因为即使容器并不相同也可以直接复制：

```cpp
std::vector<int> vec = {1, 2, 3, 4, 5};
std::copy(vec.begin(), vec.end(), std::ostream_iterator<int>(std::cout, " ")); // 输出 1 2 3 4 5
```

`std::ostream_iterator<int>` 是一个输出流的迭代器，它会将元素输出到指定的输出流（这里是 `std::cout`），并在每个元素后面添加一个指定的分隔符（这里是空格）。这样可以方便地将容器中的元素输出到控制台或文件中。

将一个容器中的元素移除，可以使用 `std::remove` 算法：

```cpp
std::vector<int> vec = {1, 2, 3, 4, 5};
auto new_end = std::remove(vec.begin(), vec.end(), 3); // 移除所有等于 3 的元素，但不会真的移除
std::println("{}", vec); // 输出 [1, 2, 4, 5, 5]，3 被覆盖了，但最后一个元素仍然存在（C++23）
vec.erase(new_end, vec.end()); // 真正移除逻辑结尾之后的元素
std::println("{}", vec); // 输出 [1, 2, 4, 5]
```

因此，`std::remove` 经常会和成员函数 `vec.erase` 一起使用，形成“擦除-移除惯用法”（Erase-Remove Idiom）。它的时间复杂度为 $O(n)$，其中 $n$ 是容器的大小。C++20 起也可以直接写 `std::erase(vec, 3)`。

此外，还可以使用 `remove_if` 来移除满足某个条件的元素：

```cpp
std::vector<int> vec = {1, 2, 3, 4, 5};
auto new_end = std::remove_if(vec.begin(), vec.end(), [](int x) { return x % 2 == 0; });
vec.erase(new_end, vec.end()); // 真正移除逻辑结尾之后的元素
std::println("{}", vec); // 输出 [1, 3, 5]
```

<Box type="remark" title="迭代器失效">

注意！如果要移除满足某条件的元素，绝对不可以这么写：

```cpp
for (auto it = vec.begin(); it != vec.end(); ++it)
    if (*it % 2 == 0)
        vec.erase(it); // 错误！erase 会使 it 失效
```

这是因为，不论是 `std::remove` 还是 `vec.erase(it)`，都会使迭代器失效。迭代器失效指的是迭代器不能再正确地指向容器中的元素，这可能会导致未定义行为。以下操作都可能会导致迭代器失效：

- 插入元素，尤其是在中间或开头插入元素；
- 删除元素，尤其是在中间或开头删除元素；
- 容器扩容或缩容；
- 清空元素。

因此，在使用迭代器时，一定要注意它们的有效性，避免在迭代器失效后继续使用它们。

</Box>

<Box type="remark" title="bool数组">

`std::vector<bool>` 的实现非常特殊。它实际上是一个 `bitset`，每个元素只占用一位，而不是一个字节。这种实现方式可以节省内存，但也带来了一些问题：

- 不能直接获取元素的引用，因为每个元素只占用一位，无法返回一个可以修改的引用，单个位也没有地址；
- 迭代器返回的是代理对象，不能像普通 `bool&` 一样使用（例如 `auto&` 绑定会失败）；
- 线程不安全，位压缩导致读写冲突可能性极高；
- 排序、查找等算法能用，但是缓慢。

因此，在空间允许的情况下，可以使用其他的数组来代替这个实现。

</Box>

### 查找操作

在查找某容器中是否存在某元素时，朴素的写法是：

```cpp
bool contains(const std::vector<int>& vec, int x) {
    for (const auto& y : vec) {
        if (y == x) return true;
    }
    return false;
}
```

为了简化，可以使用 `std::find` 算法：

```cpp
bool contains(const std::vector<int>& vec, int x) {
    return std::find(vec.begin(), vec.end(), x) != vec.end();
    // return std::ranges::find(vec, x) != vec.end(); // C++20 约束算法
}
```

这些算法都会寻找第一个满足特定条件的元素。如果要寻找最后一个，使用 `std::ranges::find_last`（C++23，返回子区间）；如果要查找所有（并返回一个新的序列），使用 `copy_if`：

```cpp
const std::vector<int> vec = {1, 2, 3, 4, 5};
std::vector<int> result;
std::copy_if(vec.begin(), vec.end(), std::back_inserter(result),
             [](int x) { return x % 2 == 0; });
// result 现在包含 {2, 4}
```

上文中的 `std::back_inserter(result)` 是一个迭代器适配器，它会将元素插入到 `result` 的末尾。它的作用是将算法的输出直接写入到一个容器中，而不需要手动管理容器的大小和位置。

如果要查找的是一个序列而不是单个元素，可以使用 `std::search`：

```cpp
const std::vector<int> vec = {1, 2, 3, 4, 5};
const std::vector<int> subseq = {3, 4};
bool found = (std::search(vec.begin(), vec.end(), subseq.begin(), subseq.end()) != vec.end());
```

当这个序列是同一元素重复 $n$ 次时，可以使用 `std::search_n`：

```cpp
const std::vector<int> vec = {1, 2, 3, 3, 3, 4, 5};
int n = 3;
bool found = (std::search_n(vec.begin(), vec.end(), n, 3) != vec.end());
```

当 $n=2$ 时，可以使用 `std::adjacent_find`，它也可以用来查找相邻的两个元素是否满足某种条件：

```cpp
const std::vector<int> vec = {1, 2, 3, 3, 4, 5};
bool found = std::adjacent_find(
    vec.begin(), vec.end(), [](int a, int b) { return a == 3 && b == 3; })
    != vec.end();
```

此外，还可以查找一些特殊数值，比如最大值 `std::max_element`、最小值 `std::min_element`、最大最小值 `std::minmax_element`、第 $n$ 大的数值 `std::nth_element` 等。

```cpp
std::vector<int> vec = {1, 2, 3, 4, 5};
int max = *std::max_element(vec.begin(), vec.end()); // max = 5
int min = *std::min_element(vec.begin(), vec.end()); // min = 1
auto [min_it, max_it] = std::minmax_element(vec.begin(), vec.end());

std::nth_element(vec.begin(), vec.begin() + 1, vec.end(), std::greater<int>());
int second_largest = vec.at(1); // 4
```

上述代码中的 `std::nth_element` 算法会重新排列容器中的元素，使得第 $n$ 大的元素位于指定位置，并且该位置左边的元素都不小于它，右边的元素都不大于它。注意，这个算法并不会完全排序容器，只是保证了第 $n$ 大的元素的位置。

上述代码中的 `auto [min_it, max_it]` 是“结构化绑定”，它允许我们将 `std::pair` 解包为两个独立的变量。这个结构化绑定也可以用于 `std::tuple`。

特别的，如果数组是有序的，可以使用二分查找算法 `std::binary_search`、`std::lower_bound`、`std::upper_bound` 等，它们的时间复杂度为 $O(\log n)$，比线性查找的 $O(n)$ 更高效。

### 排序操作

排序操作很简单，分两种：不改变相同元素相对顺序的排序 `std::stable_sort` 和改变相同元素相对顺序的排序 `std::sort`。它们的时间复杂度都是 $O(n \log n)$，其中 $n$ 是容器的大小。排序操作可以使用默认的比较函数（小于号），也可以自定义比较函数。

```cpp
std::vector<int> vec = {5, 2, 3, 1, 4};
std::sort(vec.begin(), vec.end()); // 升序排序
std::sort(vec.begin(), vec.end(), std::greater<int>()); // 降序排序
std::stable_sort(vec.begin(), vec.end(), [](int a, int b) { return a % 2 < b % 2; });
// 偶数在前，奇数在后，相同奇偶性的元素保持相对顺序不变
```

检查一个数组是否按升序排列，可以使用 `std::is_sorted` 和 `std::is_sorted_until`。

```cpp
std::vector<int> vec = {1, 2, 3, 4, 5};
bool sorted = std::is_sorted(vec.begin(), vec.end()); // true

std::vector<int> vec2 = {1, 3, 2, 4, 5};
bool sorted2 = std::is_sorted(vec2.begin(), vec2.end()); // false
auto it = std::is_sorted_until(vec2.begin(), vec2.end()); // 指向第一个不满足有序的元素，即 2

std::vector<int> vec3 = {5, 4, 3, 2, 1};
bool sorted3 = std::is_sorted(vec3.begin(), vec3.end(), std::greater<int>()); // true
```

### 数值操作和计算

STL 还提供了一些数值操作的方法。用得较多的有四个：生成序列、计数、累加、“求导”（差分）。

生成序列，顾名思义，就是生成一个数值序列。可以使用 `std::iota` 算法，它会将一个范围内的元素赋值为从指定起始值开始的连续整数。

```cpp
std::vector<int> vec(5);
std::iota(vec.begin(), vec.end(), 1); // vec 现在包含 {1, 2, 3, 4, 5}
```

计数也是很简单的，可以使用 `std::count` 算法，它会计算一个范围内等于指定值的元素个数；也可以使用 `std::count_if` 算法，它会计算一个范围内满足指定条件的元素个数。

```cpp
std::vector<int> vec = {1, 2, 3, 4, 5, 2, 3, 4};
int count_2 = std::count(vec.begin(), vec.end(), 2); // 2
int count_even = std::count_if(vec.begin(), vec.end(), [](int x) { return x % 2 == 0; }); // 4
```

累加，包含“部分和”和“总和”。可以使用 `std::partial_sum` 算法，它会计算一个范围内的部分和，并将结果存储在另一个范围中；也可以使用 `std::accumulate` 算法，它会计算一个范围内的总和，并返回结果。

```cpp
std::vector<int> vec = {1, 2, 3, 4, 5};
std::vector<int> partial_sum(vec.size());
std::partial_sum(vec.begin(), vec.end(), partial_sum.begin()); // {1, 3, 6, 10, 15}
int total_sum = std::accumulate(vec.begin(), vec.end(), 0); // 15
```

求导（差分），用于计算一个序列的相邻元素之差。可以使用 `std::adjacent_difference` 算法，它会计算一个范围内的相邻元素之差，并将结果存储在另一个范围中。

```cpp
std::vector<int> vec = {1, 2, 4, 7, 11};
std::vector<int> diff(vec.size());
std::adjacent_difference(vec.begin(), vec.end(), diff.begin()); // {1, 1, 2, 3, 4}
```

<Exercise title="例 6.1.1（股票买卖）" id="stock-trading">

给定一个数组，表示一只股票在不同时间的价格。你初始不持有股票，且在股市收盘时必须卖出所有股票。你至多同时持有 1 股股票，并可以买入/卖出至多 $n$ 次。请设计一个算法，计算你能获得的最大利润。鉴于不同的股票管理规则，你应该设计两种算法：

- $n=1$，即只能买卖一次；
- $n=\infty$，即可以买卖任意次。

请使用 STL 算法，使代码简洁。

**输入**：一个整数数组，表示股票在不同时间的价格。

**输出**：一个整数，表示能获得的最大利润。如果没有任何交易可以获得利润，返回 0。

<template #answer>

**只交易一次**：假设希望在第 $i$ 天卖出，那么必须在第 $i$ 天之前价格最低的一天买入。可以用一个变量维护当前最低价，同时维护最大利润。

```cpp
#include <algorithm>
#include <limits>
#include <vector>

int maxProfitOnce(const std::vector<int>& prices) {
    int min_price = std::numeric_limits<int>::max();
    int max_profit = 0;
    for (int price : prices) {
        min_price = std::min(min_price, price);
        max_profit = std::max(max_profit, price - min_price);
    }
    return max_profit;
}
```

**可以交易任意多次**：只要今天的价格低于明天的价格，就今天买入、明天卖出；把所有正的价格差累加即可。

```cpp
#include <vector>

int maxProfitUnlimited(const std::vector<int>& prices) {
    int max_profit = 0;
    for (std::size_t i = 1; i < prices.size(); ++i) {
        if (prices[i] > prices[i - 1]) {
            max_profit += prices[i] - prices[i - 1];
        }
    }
    return max_profit;
}
```

两个算法都是 $O(n)$ 时间、$O(1)$ 额外空间。第一种的关键是“在最低点买入”；第二种的关键是“把每一段上涨都吃掉”。

</template>

</Exercise>
