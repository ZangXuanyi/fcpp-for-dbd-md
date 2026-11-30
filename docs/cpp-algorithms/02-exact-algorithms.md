---
title: 精确算法思想（上）
description: 查表、枚举、模拟、双指针、滑窗与贪心
---

# 精确算法思想（上）

算法可以简单地分为两类：精确算法和近似算法。精确算法是指能够在有限时间内找到问题的最优解的算法，通常适用于那些问题规模较小或者对解的精度要求较高的场景；而近似算法则是“差不多就行”的算法，通常适用于那些问题规模较大或者对解的精度要求不高的场景。

## 查表和广义查表

查表法指的是**预先计算出问题所有可能的结果，然后根据需要直接查表得出结果**。在日常生活中，我们经常看到查表的影子，例如速算 20 以内乘法时，我们往往会直接记住大乘法表，而不是每一次都重新计算一次。

有时候问题的计算非人力所能及但规模不大，此时可以使用广义查表，例如编译时计算、预计算等。广义查表的本质是将问题的计算过程转移到编译期或预处理阶段，从而在运行时直接查表得出结果。这种方法在一些特定场景中非常有效，例如游戏开发中的“预编译着色器”。

查表严格说来不能算是一个“算法”，因为实际上该方法并没有提供一个解决问题的手段，而是通过牺牲空间来换取时间。查表法的优势是时间复杂度极低，结合哈希表等数据结构，查找时间可以达到 $O(1)$。缺点是它的空间复杂度往往很大，且实际上在大多数情况下因为可能的解太多了而并不实用。查表往往只在**问题规模非常小**、**问题的解数量非常有限**、**对时间的要求非常高**的场景下使用。

<Exercise title="例 10.2.1（素数表）" id="prime-table">

请编写一个程序，这个程序接受一些整数，然后输出这些整数是不是素数。

**输入**：$m+1$ 行，第一行是一个整数 $m$，表示接下来有 $m$ 个整数需要判断；接下来的 $m$ 行，每行一个整数 $n$。$n$ 的数值在 0 到 1000 之间。

**输出**：$m$ 行，每行一个字符串，表示对应的整数是不是素数。如果是素数，输出 `YES`，否则输出 `NO`，如果输入的是 1，输出 `NA`。

<template #answer>

顺序表的索引天然是自然数，因此可以建立一个长度为 1001 的数组，索引表示整数，值表示是否为素数。建表可以用线性筛（欧拉筛），时间复杂度 $O(n)$。

```cpp
#include <iostream>
#include <vector>

std::vector<short> sieve(int n) {
    std::vector<short> isPrime(n + 1, 1);
    std::vector<int> primes;
    isPrime.at(0) = 0;
    isPrime.at(1) = 0;
    for (int i = 2; i <= n; ++i) {
        if (isPrime.at(i)) primes.push_back(i);
        for (int prime : primes) {
            if (1LL * i * prime > n) break;
            isPrime.at(i * prime) = 0;
            if (i % prime == 0) break;
        }
    }
    return isPrime;
}

int main() {
    auto isPrime = sieve(1000);
    int m;
    std::cin >> m;
    while (m--) {
        int n;
        std::cin >> n;
        if (n == 1) std::cout << "NA\n";
        else std::cout << (isPrime.at(n) ? "YES\n" : "NO\n");
    }
}
```

朴素筛、埃氏筛和线性筛的核心区别在于“每个合数被筛几次”：线性筛保证每个合数只被它的最小质因子筛一次。

</template>

</Exercise>

## 枚举

枚举，也叫“暴力”，指的是**通过穷举所有可能的解来找到问题的答案**。这种方法通常适用于那些问题规模较小，或者解的数量有限的情况。其优势在于它能够确保找到最优解，且实现简单直观。缺点是时间复杂度往往较高。

在枚举的时候，我们一定要尽可能地缩小枚举的范围、减少枚举的次数。例如，在求解组合问题时，我们可以通过剪枝、排序等方法来减少不必要的枚举。

<Exercise title="例 10.2.2（买鸡）" id="buy-chicken">

公鸡每只 5 元，母鸡每只 3 元，小鸡三只 1 元，100 元钱买 100 只鸡，请问公鸡、母鸡、小鸡各买多少只刚好凑足 100 元钱？请编写程序计算所有可能的购买方案。

**输入**：无。

**输出**：每一行三个整数，分别表示公鸡、母鸡、小鸡的数量，按公鸡数量升序排列；如果有多种方案，按母鸡数量升序排列；如果仍有多种方案，按小鸡数量升序排列。

<template #answer>

设公鸡 $x$、母鸡 $y$、小鸡 $z$，则

$$
\begin{cases}
x+y+z=100,\\
5x+3y+\frac{z}{3}=100.
\end{cases}
$$

两边乘 3 并消去 $z$，得到 $7x+4y=100$。因此 $x$ 只需以 4 为步长枚举，$y$ 可以直接算出来。

```cpp
#include <iostream>

int main() {
    for (int x = 0; x <= 25; x += 4) {
        if ((100 - 7 * x) % 4 != 0) continue;
        int y = (100 - 7 * x) / 4;
        int z = 100 - x - y;
        if (y >= 0 && z >= 0) {
            std::cout << x << ' ' << y << ' ' << z << '\n';
        }
    }
}
```

</template>

</Exercise>

<Exercise title="例 10.2.3（算术推导）" id="arithmetic-formula">

给定一个 $n$，求

$$
42 \times \sum_{i=1}^{n}\sum_{j=1}^{n}(i+j)(ij), \quad 1 \le n \le 998244353.
$$

<template #answer>

提示：若 $i$ 和 $j$ 取值无关，则

$$
\sum_i\sum_j f(i)g(j) = \left(\sum_i f(i)\right)\left(\sum_j g(j)\right).
$$

展开并化简后，结果是

$$
7n^2(n+1)^2(2n+1).
$$

直接按这个公式计算即可。需要特别说明：原题没有给出模数，而 $n$ 取到 $998244353$ 时，这个结果远远超出 64 位整数；实际题目通常会要求对某个数取模，届时要使用 `long long` 并在每一步取模，或者使用大整数。不要把“结果在 `long long` 范围内”当成默认前提。

</template>

</Exercise>

## 模拟

模拟法指的是**通过逐步模拟问题的过程来解决问题**。这种方法通常适用于那些问题本身具有明确的步骤或过程的情况。其优势在于它直观易懂；缺点是时间复杂度往往较高。

有时候，容易想到的模拟法并不是最好的算法，如果能够通过数学推导、逻辑分析等方法来优化算法，往往能得到更高效的解决方案。

### 对撞指针法

双指针法指的是**在遍历数据结构时，使用两个指针分别指向不同的位置，通过移动指针来查找满足条件的元素**。对撞指针法是两个指针向中间移动的那种情况，最简单的例子是回文串验证。

<Exercise title="例 10.2.4（验证回文串）" id="valid-palindrome">

如果在将所有大写字符转换为小写字符、并移除所有非字母数字字符之后，短语正着读和反着读都一样，则称该短语是一个回文串。字母和数字都属于字母数字字符。

给你一个字符串 `s`，如果它是回文串，返回 `true`；否则，返回 `false`。

<template #answer>

两个指针分别指向头和尾；遇到非字母数字字符就跳过，然后比较转成小写后的字符。

```cpp
#include <cctype>
#include <string>

bool isPalindrome(const std::string& s) {
    int left = 0, right = static_cast<int>(s.size()) - 1;
    while (left < right) {
        while (left < right && !std::isalnum(static_cast<unsigned char>(s[left]))) ++left;
        while (left < right && !std::isalnum(static_cast<unsigned char>(s[right]))) --right;
        if (std::tolower(static_cast<unsigned char>(s[left])) !=
            std::tolower(static_cast<unsigned char>(s[right]))) {
            return false;
        }
        ++left;
        --right;
    }
    return true;
}
```

注意：`std::isalnum` 和 `std::tolower` 的参数应当是 `unsigned char` 或 `EOF`，直接传可能为负的 `char` 是未定义行为。

</template>

</Exercise>

<Exercise title="例 10.2.5（盛水最多的容器）" id="container-with-most-water">

给定一个长度为 $n$ 的整数数组 `height`。有 $n$ 条垂线，第 $i$ 条线的两个端点是 `(i, 0)` 和 `(i, height[i])`。找出其中的两条线，使得它们与 $x$ 轴共同构成的容器可以容纳最多的水，返回最大水量。

例如，输入 `[1,8,6,2,5,4,8,3,7]`，输出 `49`。

<template #answer>

暴力枚举所有两条线是 $O(n^2)$。用对撞指针：**能盛多少水由短板决定，只有更换短板，才有可能通过增加高度来增加盛水量**。

```cpp
#include <algorithm>
#include <vector>

int maxArea(const std::vector<int>& height) {
    int left = 0;
    int right = static_cast<int>(height.size()) - 1;
    int best = 0;
    while (left < right) {
        int current = std::min(height[left], height[right]) * (right - left);
        best = std::max(best, current);
        if (height[left] < height[right]) ++left;
        else --right;
    }
    return best;
}
```

时间复杂度 $O(n)$，空间复杂度 $O(1)$。

</template>

</Exercise>

<figure class="fai-fig">
  <img src="../assets/figures/algo/leet-question_11.jpg" alt="盛水最多的容器示意图">
  <figcaption>图 10.1　盛水最多的容器</figcaption>
</figure>

<Exercise title="例 10.2.6（接雨水）" id="trapping-rain-water">

给定 $n$ 个非负整数表示每个宽度为 1 的柱子的高度图，计算下雨之后能接多少雨水。

例如，输入 `[0,1,0,2,1,0,1,3,2,1,2,1]`，输出 `6`。

<template #answer>

对每个柱子，它能接的雨水等于 `min(左边最高, 右边最高) - 当前高度`（不小于 0）。可以用两个数组预处理左右最高，也可以用对撞指针把空间降到 $O(1)$。

```cpp
#include <algorithm>
#include <vector>

int trap(const std::vector<int>& height) {
    int left = 0;
    int right = static_cast<int>(height.size()) - 1;
    int leftMax = 0, rightMax = 0;
    int result = 0;
    while (left < right) {
        if (height[left] < height[right]) {
            if (height[left] >= leftMax) leftMax = height[left];
            else result += leftMax - height[left];
            ++left;
        } else {
            if (height[right] >= rightMax) rightMax = height[right];
            else result += rightMax - height[right];
            --right;
        }
    }
    return result;
}
```

时间复杂度 $O(n)$，空间复杂度 $O(1)$。

</template>

</Exercise>

<figure class="fai-fig">
  <img src="../assets/figures/algo/leet-rainwatertrap.png" alt="接雨水示意图">
  <figcaption>图 10.2　接雨水</figcaption>
</figure>

### 滑窗法

所谓“滑窗”，是双指针法的另一种情形：两个指针同向移动，形成一个窗口。滑窗法通常用于处理数组或字符串中的子序列问题。

<Exercise title="例 10.2.7（无重复字符的最长子串）" id="longest-substring">

给你一个字符串，请你找出其中不含有重复字符的最长子串的长度。子串是字符串中的一个连续字符序列。大小写不同的字母视为不同的字符。

例如，`abcabcbb` 的无重复字符最长子串是 `abc`，长度为 3。

<template #answer>

用两个指针维护窗口；窗口内没有重复字符就扩展右端，有重复字符就收缩左端。用 `unordered_set` 查重。

```cpp
#include <algorithm>
#include <string>
#include <unordered_set>

int lengthOfLongestSubstring(const std::string& s) {
    std::unordered_set<char> window;
    int left = 0, right = 0, best = 0;
    while (right < static_cast<int>(s.size())) {
        if (window.contains(s[right])) {
            window.erase(s[left]);
            ++left;
        } else {
            window.insert(s[right]);
            ++right;
            best = std::max(best, right - left);
        }
    }
    return best;
}
```

</template>

</Exercise>

<Exercise title="例 10.2.8（最小覆盖子串）" id="minimum-window">

给你两个字符串 `s` 和 `t`，请你在 `s` 中找出包含 `t` 所有字符的最小子串，包括重复字符。如果不存在满足条件的子串，返回空字符串。保证答案是唯一的。

例如，`s = "ADOBECODEBANC"`，`t = "ABC"`，答案是 `"BANC"`。

<template #answer>

用哈希表记录 `t` 中每个字符还缺多少个；右指针扩展窗口，当所有计数都不大于 0 时，窗口已经覆盖 `t`，再收缩左指针并更新答案。

```cpp
#include <algorithm>
#include <climits>
#include <string>
#include <unordered_map>

std::string minWindow(const std::string& s, const std::string& t) {
    std::unordered_map<char, int> need;
    for (char c : t) ++need[c];

    int left = 0, right = 0;
    int minLength = INT_MAX, minLeft = 0;
    int missing = static_cast<int>(t.size());

    while (right < static_cast<int>(s.size())) {
        char c = s[right];
        if (need.contains(c)) {
            if (need[c] > 0) --missing;
            --need[c];
        }
        ++right;

        while (missing == 0) {
            if (right - left < minLength) {
                minLength = right - left;
                minLeft = left;
            }
            char leftChar = s[left];
            if (need.contains(leftChar)) {
                ++need[leftChar];
                if (need[leftChar] > 0) ++missing;
            }
            ++left;
        }
    }
    return minLength == INT_MAX ? "" : s.substr(minLeft, minLength);
}
```

时间复杂度 $O(|s| + |t|)$，空间复杂度 $O(|t|)$。

</template>

</Exercise>

## 贪心

有的问题需要多步骤决策。贪心法就是**在每一步决策中都选择当前最优的选项，从而希望最终得到全局最优解**。贪心法通常适用于具有“最优子结构”和“贪心选择性质”的问题。其优势是快速、实现简单；缺点是并不总能保证全局最优。

<Exercise title="例 10.2.9（分糖）" id="candy">

$n$ 个孩子站成一排，给你一个整数数组 `ratings` 表示每个孩子的评分。你需要按照以下要求给这些孩子分发糖果：

- 每个孩子至少分配到 1 个糖果；
- 相邻的孩子中，评分更高的孩子必须获得更多的糖果。评分一样的孩子可以分到不一样多的糖果。

请你求出最少需要多少个糖果。

<template #answer>

从左向右遍历一次，处理“右边比左边高”的情况；再从右向左遍历一次，处理“左边比右边高”的情况。每个孩子最终取两次遍历中的较大值。

```cpp
#include <algorithm>
#include <numeric>
#include <vector>

int candy(const std::vector<int>& ratings) {
    int n = static_cast<int>(ratings.size());
    std::vector<int> left(n, 1), right(n, 1);

    for (int i = 1; i < n; ++i) {
        if (ratings[i] > ratings[i - 1]) left[i] = left[i - 1] + 1;
    }
    for (int i = n - 2; i >= 0; --i) {
        if (ratings[i] > ratings[i + 1]) right[i] = right[i + 1] + 1;
    }

    int total = 0;
    for (int i = 0; i < n; ++i) {
        total += std::max(left[i], right[i]);
    }
    return total;
}
```

时间复杂度 $O(n)$，空间复杂度 $O(n)$。这个问题也可以只用常数空间做，但两次遍历的写法最直观。

</template>

</Exercise>
