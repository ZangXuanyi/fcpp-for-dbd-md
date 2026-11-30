---
title: C++的STL（二）
description: 双端队列、栈、队列、字符串与链表
---

# C++的STL（二）

## 双端队列和栈、队列

### 双端队列

双端队列是另一种线性容器。它不是一整块连续的顺序表，而是分段连续存储；不同于 `std::vector`，它允许在两端进行高效的插入和删除操作。双端队列的时间复杂度为：

- 访问指定索引的元素所用的时间复杂度为 $O(1)$：元素虽然分段存储，但可以通过中控器在常数时间内定位；
- 在双端队列的两端添加或删除一个元素所用的时间复杂度为 $O(1)$。对应的算法是 `dq.push_front(x)`、`dq.push_back(x)`、`dq.pop_front()`、`dq.pop_back()`，也有 `emplace_front(x)`、`emplace_back(x)`，此处它们的作用类似 `std::vector` 的同名方法；
- 在双端队列的中间插入或删除一个元素所用的时间复杂度为 $O(n)$，和之前一样，因为它仍然需要移动后续的元素；
- 一般情况下，使用双端队列时，我们只会在两端进行操作，而不会在中间进行操作。访问两端的元素需要的时间复杂度是 $O(1)$，对应的算法是 `dq.front()` 和 `dq.back()`。

双端队列虽然分段存储，但支持随机访问迭代器，因此也可以使用要求随机访问迭代器的 STL 算法。

其实双端队列的操作很“骚”。我们有定理：不存在一种数据结构，它既支持基于物理内存相对位置的 $O(1)$ 随机访问，又支持在中间 $O(1)$ 的插入或删除元素。但是，双端队列却可以在两端 $O(1)$ 的插入或删除元素，并且支持基于物理内存相对位置的 $O(1)$ 随机访问，这是怎么做出来的？

双端队列并不是一整块连续的顺序表。其核心包括两部分：

- **缓冲区**：实际存放元素的小顺序表，每个缓冲区大小固定，比如 8 个 `int`。
- **中控器**：一个指针数组，每个指针指向一个缓冲区。中控器的大小是动态变化的，当缓冲区满了时，中控器会扩容；当缓冲区空了时，中控器会缩容。

双端队列维护两个迭代器（指针）：一个指头（第一个有效缓冲区的起始）、一个指尾（最后一个有效缓冲区的末尾）。

当我们试图基于下标访问的时候，内部做了两次计算：先算出所在缓冲区的索引（一次除法），再算出在缓冲区内的偏移量（取模），于是就可以在 $O(1)$ 的时间内访问到元素了。当在两端插入或删除元素时，只需要移动那两个指着头和尾的指针即可；块要是满了就直接加新的块，总体时间复杂度非常低。但一旦试图在中间插入或删除，那就完蛋了：需要移动大量的元素，时间复杂度会退化到 $O(n)$。

也正因此，双端队列对比 `std::vector` 的问题在于其常数较大，因为块不连续，对缓存不友好。

### 栈

虽然双端队列足够好用，但对于大多数编程任务而言，我们更关心抽象出来的两个数据结构：栈和队列。

我们在讲函数的栈帧时就提到过了栈。这里的栈和内存上的“栈”不是一个概念，虽然它们的行为很像：栈都是后进先出的数据结构，可以想象为一个极长但极窄的管道，数据只能从一端进出。也正因此，作为数据结构的栈只能访问一端：

- `stack.push(x)`：将元素 `x` 压入栈顶，也有类似的 `emplace(x)`，它的作用是直接在栈顶构造一个 `T` 对象；
- `stack.pop()`：弹出栈顶元素；
- `stack.top()`：访问栈顶元素，但不弹出。

这些的时间复杂度都是常数。栈在编程上非常常用，我们将以两个题目来说明。

<Exercise title="例 6.1.2（括号配对）" id="bracket-matching">

给你一个字符串，只包含六种字符：`(`、`)`、`[`、`]`、`{`、`}`。请你判断所有括号是否被正确闭合。一个括号闭合的条件是：

- 每个左括号必须有一个对应的右括号；
- 这对括号中所有的括号都在该括号内闭合。

例如 `()`、`()[]{}` 和 `{[()]}` 都是闭合的，而 `(]`、`([)]` 和 `{[}` 都不是闭合的。

**输入**：一个字符串，只包含六种字符。

**输出**：如果所有括号都闭合，返回 `true`；否则返回 `false`。

<template #answer>

`{[()]}` 中 `()` 是最内层的括号，必须先闭合，才能闭合外层的 `[]`，最后闭合最外层的 `{}`。**最后压进去的括号必须最先闭合**，这正是栈的特性。

遍历字符串：左括号入栈；右括号则检查栈顶是否匹配，匹配就弹出，不匹配或栈空就返回 `false`。最后栈空则说明全部闭合。

```cpp
#include <stack>
#include <string>

bool isValid(const std::string& s) {
    std::stack<char> stk;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') {
            stk.push(c);
        } else {
            if (stk.empty()) return false;
            char top = stk.top();
            if ((c == ')' && top != '(') ||
                (c == ']' && top != '[') ||
                (c == '}' && top != '{')) {
                return false;
            }
            stk.pop();
        }
    }
    return stk.empty();
}
```

时间复杂度 $O(n)$，空间复杂度 $O(n)$。

</template>

</Exercise>

<Exercise title="例 6.1.3（逆波兰表达式）" id="rpn">

逆波兰表达式（Reverse Polish Notation，RPN）是一种算术表达式的表示方法，它将运算符放在操作数的后面。例如，表达式 `3 + 4` 在逆波兰表示法中写作 `3 4 +`，而表达式 `(1 + 2) * (3 + 4)` 在逆波兰表示法中写作 `1 2 + 3 4 + *`。请你计算给定的逆波兰表达式的值。有效的运算符包括 `+`、`-`、`*` 和 `/`。每个操作数可以是整数或另一个逆波兰表达式。

**输入**：一个字符串数组，表示一个逆波兰表达式。保证给出的表达式合法。

**输出**：一个整数，表示逆波兰表达式的值。

<template #answer>

当一个运算符出现时，它必然要作用于它前面的两个操作数，而这两个操作数一定是最后被压进栈的操作数。**最后压进去的操作数必须最先被运算**，这又是栈的特性。

遍历数组：操作数入栈；运算符则弹出两个操作数，先弹出的是右操作数，后弹出的是左操作数，运算后把结果压回栈中。最后栈中只剩一个元素，就是答案。

```cpp
#include <stack>
#include <string>
#include <vector>

int evalRPN(const std::vector<std::string>& tokens) {
    std::stack<int> stk;
    for (const auto& token : tokens) {
        if (token == "+" || token == "-" || token == "*" || token == "/") {
            int b = stk.top(); stk.pop();
            int a = stk.top(); stk.pop();
            if (token == "+") stk.push(a + b);
            else if (token == "-") stk.push(a - b);
            else if (token == "*") stk.push(a * b);
            else stk.push(a / b); // 整数除法
        } else {
            stk.push(std::stoi(token));
        }
    }
    return stk.top();
}
```

时间复杂度 $O(n)$，空间复杂度 $O(n)$。

</template>

</Exercise>

此外，栈还用于手动递归、防止爆栈等。

### 队列

队列是一种先进先出的数据结构，可以想象为一个极长但极窄的管道，数据只能从一端进，从另一端出。队列的操作包括：

- `queue.push(x)`：将元素 `x` 放入队列的末尾；
- `queue.pop()`：移除队列的头部元素；
- `queue.front()`：访问队列的头部元素，但不移除；
- `queue.back()`：访问队列的末尾元素，但不移除。

队列在算法中也有相当的地位。我们将以两个题目来说明。

<Exercise title="例 6.1.4（缓存）" id="cache">

现代 CPU 的运算速度显著高于它访问内存的速度，所以如果频繁访问内存，程序性能会大幅下降。为了提高性能，CPU 通常会使用缓存（Cache）来存储最近访问过的数据。缓存的容量有限，当缓存满了之后，就需要淘汰一些数据。某型号 CPU 的缓存采用如下策略管理：当缓存满了、且要访问的数据不在缓存中时，触发缓存不命中：将最早进入缓存的数据移除，然后将新数据放入缓存。

现在请模拟这个过程：给你一些数，表示一些内存地址；再给你一个整数，表示缓存的容量。请你计算在访问这些内存地址时，缓存不命中多少次？

**输入**：两行。第一行是一个整数数组，表示一些内存地址；第二行是一个整数，表示缓存的容量。

**输出**：一个整数，表示缓存不命中的次数。

<template #answer>

这个缓存的行为显然就是一个 FIFO 队列。队列维护进入缓存的顺序；另用一个 `unordered_set` 快速判断地址是否在缓存中。

```cpp
#include <queue>
#include <unordered_set>
#include <vector>

int cacheMisses(const std::vector<int>& addresses, int capacity) {
    std::queue<int> cache;
    std::unordered_set<int> cache_set;
    int misses = 0;
    for (int addr : addresses) {
        if (cache_set.find(addr) == cache_set.end()) { // 不命中
            ++misses;
            if (static_cast<int>(cache.size()) == capacity) {
                int old_addr = cache.front();
                cache.pop();
                cache_set.erase(old_addr);
            }
            cache.push(addr);
            cache_set.insert(addr);
        }
    }
    return misses;
}
```

时间复杂度 $O(n)$（平均），空间复杂度 $O(\text{capacity})$。

</template>

</Exercise>

<Exercise title="例 6.1.5（约瑟夫问题）" id="josephus">

有一群人围成一圈报数，从第一个人开始报数，报到第 $m$ 个人时，这个人出列，然后从下一个人开始重新报数。这个过程一直持续下去，直到所有人都出列。请输出一个列表，表示每个人出列的顺序。

**输入**：两个整数，分别表示总人数 $n$ 和报数的上限 $m$。

**输出**：一个整数数组，表示每个人出列的顺序。

<template #answer>

**队列模拟**：把所有人依次入队；每次把队头移到队尾，重复 $m-1$ 次，此时队头就是第 $m$ 个人，出队并记录。

```cpp
#include <queue>
#include <vector>

std::vector<int> josephus(int n, int m) {
    std::queue<int> q;
    for (int i = 0; i < n; ++i) q.push(i);
    std::vector<int> result;
    while (!q.empty()) {
        for (int i = 1; i < m; ++i) {
            q.push(q.front());
            q.pop();
        }
        result.push_back(q.front());
        q.pop();
    }
    return result;
}
```

也可以直接用顺序表模拟，每次计算下一个出列者的下标：

```cpp
#include <numeric>
#include <vector>

std::vector<int> josephusVector(int n, int m) {
    std::vector<int> people(n);
    std::iota(people.begin(), people.end(), 0);
    std::vector<int> result;
    int index = 0;
    while (!people.empty()) {
        index = (index + m - 1) % static_cast<int>(people.size());
        result.push_back(people[index]);
        people.erase(people.begin() + index);
    }
    return result;
}
```

队列版的时间复杂度是 $O(nm)$；顺序表版的时间复杂度是 $O(n^2)$（`erase` 需要移动元素）。如果 $n$ 很大，应使用更高级的数据结构（如树状数组）优化。

</template>

</Exercise>

## 字符串

字符串在 C++ 中也是连续存储的线性容器，但有点区别。

字符串使用了 SSO 优化：当字符串小时（通常小于 15 个字符），字符串会在栈上分配内存；当字符串大时，会在堆上分配内存。具体阈值由标准库实现决定。

字符串的行为和 `std::vector` 类似，但有一些特殊的成员函数，比如 `substr` 可以切分子串、`find` 可以查找子串、`replace` 可以替换子串、`insert` 可以插入子串、`erase` 可以删除子串等。它们的复杂度不能一概而论：`substr` 会构造新字符串，复杂度与子串长度成正比；`find` 最坏为 $O(nm)$；`replace`、`insert`、`erase` 与需要移动的字符数有关。

## 链表

链表也是一种线性结构。它不要求元素在内存中是连续的，而是在每一个元素上维护指向下一个元素的指针（和指向前一个元素的指针），以此来保证元素之间的逻辑顺序。根据是否维护指向前一个元素的指针，链表分为单链表 `std::forward_list` 和双链表 `std::list`。它们的时间复杂度为：

- 访问指定索引的元素所用的时间复杂度为 $O(n)$，因为链表不支持随机访问，只能从头开始遍历。链表没有 `at()` 和 `operator[]`，只能用 `std::next(lst.begin(), i)` 逐个走过去。
- 在链表的指定索引插入、删除一个元素所用的时间复杂度是 $O(n)$。插入删除元素这一项本身只需要更改两个指针的指向，时间复杂度是 $O(1)$，但是由于链表不支持随机访问，所以需要先遍历到指定索引的位置，时间复杂度是 $O(n)$。对双链表，操作是 `lst.insert(it, x)`、`lst.erase(it)`，其中 `it` 是一个迭代器，指向要插入或删除的位置。对单链表，则只能移除某元素之后的元素，操作是 `lst.insert_after(it, x)`、`lst.erase_after(it)`；在单链表头部插入元素的操作是 `lst.push_front(x)`，在单链表头部删除元素的操作是 `lst.pop_front()`。

由于链表是线性访问迭代器，所以不支持随机访问迭代器，包括所有的排序算法和基于排序的算法（例如 `std::nth_element`），以及二分查找的算法。但它们有自己的优化算法，是它们的成员函数。例如 `std::list::sort`、`std::list::merge`、`std::list::unique` 等。使用例：

```cpp
std::list<int> lst = {5, 2, 3, 1, 4};
lst.sort(); // 升序排序

std::list<int> lst2 = {3, 4, 5, 6};
lst.merge(lst2); // 合并两个有序链表，lst 现在包含 {1, 2, 3, 3, 4, 4, 5, 5, 6}，lst2 为空
lst.unique(); // 移除相邻的重复元素，lst 现在包含 {1, 2, 3, 4, 5, 6}
lst.sort(std::greater<int>()); // 降序排序，lst 现在包含 {6, 5, 4, 3, 2, 1}
```

由于单链表的迭代器是单向的，所以部分公司面试时会要求考生手搓单链表的排序、反转等。

<Exercise title="例 6.1.6（单链表冒泡）" id="list-bubble">

小王参加了一家公司的面试。这家不讲道理的公司要求小王对单链表进行**冒泡**排序，且**必须交换节点**，不能交换节点的值。小王虽然知道单链表排序的标准做法实际上是归并排序，但为了面试，他还是决定硬着头皮写冒泡排序。但他最终没能写出来，请你帮帮他吧！

**输入**：指向单链表的头节点的指针。

**输出**：指向排序后单链表的头节点的指针。

单链表的节点是这样的：

```cpp
struct ListNode {
    int val;
    std::unique_ptr<ListNode> next;
    ListNode(int x) : val(x), next(nullptr) {}
};
```

<template #answer>

用 `std::unique_ptr<ListNode>*` 保存“指向当前节点的那个指针”的地址，这样交换节点时可以直接改写前驱的 `next`，包括头节点的情况。

```cpp
#include <memory>
#include <utility>

struct ListNode {
    int val;
    std::unique_ptr<ListNode> next;
    ListNode(int x) : val(x), next(nullptr) {}
};

std::unique_ptr<ListNode> bubbleSortList(std::unique_ptr<ListNode> head) {
    if (!head || !head->next) return head;
    bool swapped = true;
    while (swapped) {
        swapped = false;
        std::unique_ptr<ListNode>* pprev = &head;
        while (*pprev && (*pprev)->next) {
            auto& curr = *pprev;
            if (curr->val > curr->next->val) {
                auto next = std::move(curr->next);
                curr->next = std::move(next->next);
                next->next = std::move(curr);
                curr = std::move(next);
                swapped = true;
            }
            pprev = &((*pprev)->next);
        }
    }
    return head;
}
```

时间复杂度 $O(n^2)$，空间复杂度 $O(1)$。

更标准的做法是归并排序，时间复杂度 $O(n \log n)$：

```cpp
#include <memory>
#include <utility>

struct ListNode {
    int val;
    std::unique_ptr<ListNode> next;
    ListNode(int x) : val(x), next(nullptr) {}
};

std::unique_ptr<ListNode> mergeSortList(std::unique_ptr<ListNode> head) {
    if (!head || !head->next) return head;

    auto slow = head.get();
    auto fast = head.get();
    std::unique_ptr<ListNode>* prev = nullptr;
    while (fast && fast->next) {
        prev = &slow->next;
        slow = slow->next.get();
        fast = fast->next->next.get();
    }

    std::unique_ptr<ListNode> mid = std::move(*prev);
    *prev = nullptr;

    auto left = mergeSortList(std::move(head));
    auto right = mergeSortList(std::move(mid));

    auto dummy = std::make_unique<ListNode>(0);
    auto curr = dummy.get();
    while (left && right) {
        if (left->val < right->val) {
            curr->next = std::move(left);
            curr = curr->next.get();
            left = std::move(curr->next);
        } else {
            curr->next = std::move(right);
            curr = curr->next.get();
            right = std::move(curr->next);
        }
    }
    curr->next = std::move(left ? left : right);
    return std::move(dummy->next);
}
```

双链表不需要这么麻烦；直接使用 `std::list::sort` 即可，它会自动完成节点重排。

</template>

</Exercise>

<Exercise title="例 6.1.7（单链表反转）" id="list-reverse">

给你一个单链表的头节点，请你反转这个链表，并返回反转后的头节点。

**输入**：指向单链表的头节点的指针。

**输出**：指向反转后单链表的头节点的指针。

节点结构同上一题。

<template #answer>

遍历一次，用三个指针（前驱、当前、后继）逐个把 `next` 反向。用 `std::unique_ptr` 时，需要先用 `std::move` 把后继取出来，避免所有权混乱。

```cpp
#include <memory>
#include <utility>

struct ListNode {
    int val;
    std::unique_ptr<ListNode> next;
    ListNode(int x) : val(x), next(nullptr) {}
};

std::unique_ptr<ListNode> reverseList(std::unique_ptr<ListNode> head) {
    std::unique_ptr<ListNode> prev = nullptr;
    while (head) {
        auto next = std::move(head->next); // 保存后继
        head->next = std::move(prev);      // 当前节点指向前驱
        prev = std::move(head);            // 前驱后移
        head = std::move(next);            // 当前后移
    }
    return prev;
}
```

时间复杂度 $O(n)$，空间复杂度 $O(1)$。

</template>

</Exercise>
