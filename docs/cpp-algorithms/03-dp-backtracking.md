---
title: 精确算法思想（下）
description: 分治、减治、动态规划与回溯
---

# 精确算法思想（下）

## 分治（减治）

分治法指的是**将一个复杂的问题分解为若干个规模较小的子问题，分别解决这些子问题，然后将它们的解合并，得到原问题的解**。它通常适用于具有“最优子结构性质”的问题。优势是能显著降低复杂度；缺点是实现相对复杂，且子问题不独立时不适用。

减治法是分治的一个变体：分解之后只解决其中一个或几个子问题，再用这些子问题的解构建原问题的解。二分查找就是典型的减治。

<Exercise title="例 10.2.10（重要反转对）" id="reverse-pairs">

给你一个数组。如果存在下标对 `(i, j)` 使得 `0 <= i < j < nums.length` 且 `nums[i] > 2 * nums[j]`，则称 `(i, j)` 是一个“重要的反转对”。请你返回给定数组中的重要反转对的数量。

例如 `nums = [1,3,2,3,1]`，返回 `2`，因为重要反转对是 `(1,4)` 和 `(3,4)`。

<template #answer>

以归并排序为基底：左右两半递归排好序后，对于右半的每个元素 $x$，统计左半中有多少个元素 $>2x$。因为两半都有序，左半的指针只会向右移动，统计是线性的。

```cpp
#include <algorithm>
#include <vector>

std::vector<int> mergeSorted(const std::vector<int>& left, const std::vector<int>& right) {
    std::vector<int> merged;
    merged.reserve(left.size() + right.size());
    std::size_t i = 0, j = 0;
    while (i < left.size() && j < right.size()) {
        if (left[i] <= right[j]) merged.push_back(left[i++]);
        else merged.push_back(right[j++]);
    }
    while (i < left.size()) merged.push_back(left[i++]);
    while (j < right.size()) merged.push_back(right[j++]);
    return merged;
}

int countImportantReversePairs(std::vector<int>& nums) {
    if (nums.size() <= 1) return 0;
    std::size_t mid = nums.size() / 2;
    std::vector<int> left(nums.begin(), nums.begin() + mid);
    std::vector<int> right(nums.begin() + mid, nums.end());

    int count = countImportantReversePairs(left) + countImportantReversePairs(right);

    std::size_t i = 0;
    for (std::size_t j = 0; j < right.size(); ++j) {
        while (i < left.size() && left[i] <= 2LL * right[j]) ++i;
        count += static_cast<int>(left.size() - i);
    }

    nums = mergeSorted(left, right);
    return count;
}
```

用 `2LL` 避免 `2 * right[j]` 溢出。时间复杂度 $O(n\log n)$。

</template>

</Exercise>

<Exercise title="例 10.2.11（两个有序数组的中位数）" id="median-two-arrays">

给定两个大小分别为 $m$ 和 $n$ 的有序数组 `nums1` 和 `nums2`。请你找出这两个有序数组的中位数。

例如 `nums1 = [1, 3]`，`nums2 = [2]`，返回 `{2, 2}`；`nums1 = [1, 2]`，`nums2 = [3, 4]`，返回 `{2, 3}`（中位数 2.5 的两侧）。

<template #answer>

把两个数组各切一刀，使左半边元素个数等于总数的一半（奇数时左半边多一个），并保证左半最大值不大于右半最小值。对较短的数组二分切点，另一个数组的切点由总数推出。

```cpp
#include <algorithm>
#include <climits>
#include <utility>
#include <vector>

std::pair<int, int> findMedianPair(const std::vector<int>& nums1, const std::vector<int>& nums2) {
    if (nums1.size() > nums2.size()) return findMedianPair(nums2, nums1);

    int m = static_cast<int>(nums1.size());
    int n = static_cast<int>(nums2.size());
    int left = 0, right = m;

    while (left <= right) {
        int i = (left + right) / 2;
        int j = (m + n + 1) / 2 - i;

        int maxLeftX = (i == 0) ? INT_MIN : nums1[i - 1];
        int minRightX = (i == m) ? INT_MAX : nums1[i];
        int maxLeftY = (j == 0) ? INT_MIN : nums2[j - 1];
        int minRightY = (j == n) ? INT_MAX : nums2[j];

        if (maxLeftX <= minRightY && maxLeftY <= minRightX) {
            if ((m + n) % 2 == 0) {
                return {std::max(maxLeftX, maxLeftY), std::min(minRightX, minRightY)};
            }
            return {std::max(maxLeftX, maxLeftY), std::max(maxLeftX, maxLeftY)};
        }
        if (maxLeftX > minRightY) right = i - 1;
        else left = i + 1;
    }
    return {INT_MIN, INT_MAX}; // 理论上不会到这里
}
```

时间复杂度 $O(\log\min(m,n))$，空间复杂度 $O(1)$。

</template>

</Exercise>

## 动态规划

动态规划法指的是**将一个复杂的问题分解为若干个子问题，先解决这些子问题，然后通过子问题的解来构建原问题的解**。适合用动态规划求解的问题通常具有以下性质（其中重叠子问题决定 DP 是否比朴素递归高效）：

- **最优子结构性质**：原问题的最优解可以通过子问题的最优解来构建。
- **重叠子问题性质**：子问题之间存在重叠，即同一个子问题可能会被多次计算。
- **无后效性**：一旦子问题的解被确定，它就不会再受到后续决策的影响。

动态规划往往以递推的形式实现。贪心和动态规划都通过局部决策解决全局最优化问题，但**贪心每一步只看眼前最优，不能回头**，而动态规划会保存子问题状态，更综合地保证全局最优。

<Exercise title="例 10.2.12（爬楼梯）" id="climb-stairs">

假设你正在爬楼梯。需要 $n$ 阶你才能到达楼顶。每次你可以爬 1 或 2 个台阶。你有多少种不同的方法可以爬到楼顶？

<template #answer>

设 $f(n)$ 为爬到第 $n$ 阶的方法数，则 $f(n)=f(n-1)+f(n-2)$，初始值 $f(1)=1$，$f(2)=2$。

```cpp
int climbStairs(int n) {
    if (n <= 2) return n;
    int first = 1, second = 2;
    for (int i = 3; i <= n; ++i) {
        int third = first + second;
        first = second;
        second = third;
    }
    return second;
}
```

时间复杂度 $O(n)$，空间复杂度 $O(1)$。

</template>

</Exercise>

<Exercise title="例 10.2.13（最长递增子序列）" id="lis">

给定一个无序的整数数组，找到其中最长的严格递增子序列的长度。子序列指的是删除（或不删除）数组中的元素但不改变其余元素顺序得到的序列。

例如，给定数组 `[10,9,2,5,3,7,101,18]`，最长递增子序列的长度是 4，对应 `[2,3,7,101]`。

<template #answer>

朴素 DP：设 $f(i)$ 为以第 $i$ 个元素结尾的 LIS 长度，则

$$
f(i)=\max_{j<i,\ nums[j]<nums[i]} f(j)+1.
$$

时间复杂度 $O(n^2)$。

```cpp
#include <algorithm>
#include <vector>

int lengthOfLIS(const std::vector<int>& nums) {
    if (nums.empty()) return 0;
    std::vector<int> dp(nums.size(), 1);
    for (std::size_t i = 1; i < nums.size(); ++i) {
        for (std::size_t j = 0; j < i; ++j) {
            if (nums[i] > nums[j]) {
                dp[i] = std::max(dp[i], dp[j] + 1);
            }
        }
    }
    return *std::max_element(dp.begin(), dp.end());
}
```

更快的做法是维护 `tails`：`tails[i]` 表示长度为 `i+1` 的递增子序列的最小末尾元素。对每个 `num`，用 `lower_bound` 找到第一个大于等于它的位置并替换；如果比所有元素都大，就追加。时间复杂度 $O(n\log n)$。

```cpp
#include <algorithm>
#include <vector>

int lengthOfLISFast(const std::vector<int>& nums) {
    std::vector<int> tails;
    for (int num : nums) {
        auto it = std::lower_bound(tails.begin(), tails.end(), num);
        if (it == tails.end()) tails.push_back(num);
        else *it = num;
    }
    return static_cast<int>(tails.size());
}
```

注意：`tails` **不是 LIS 本身**，它只用于计算长度。若要还原具体的 LIS，需要额外记录每个元素的前驱索引。

</template>

</Exercise>

## 回溯

回溯法指的是**通过逐步构建解的候选解空间，并在发现某个候选解不满足条件时，回溯到上一步继续尝试其他可能的解**。它通常适用于具有“约束满足性质”的问题。优势是能找到所有满足条件的解；缺点是最坏时间复杂度往往是指数级。

为了减少回溯次数，需要在回溯过程中进行剪枝：可行性剪枝、最优性剪枝、启发式剪枝。核心都是“发现某个分支一定不可能产生答案时，立即停止”。

<Exercise title="例 10.2.14（全排列）" id="permutations">

给定一个不含重复数字的数组，返回其所有可能的全排列。

例如，给定数组 `[1,2,3]`，返回 `[[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]`。可以按任何顺序返回答案。

<template #answer>

用一个 `used` 数组标记已经选过的元素，递归地构造当前排列；长度达到数组长度时收集答案，然后回溯。

```cpp
#include <vector>

void backtrack(const std::vector<int>& nums, std::vector<bool>& used,
               std::vector<int>& current, std::vector<std::vector<int>>& result) {
    if (current.size() == nums.size()) {
        result.push_back(current);
        return;
    }
    for (std::size_t i = 0; i < nums.size(); ++i) {
        if (used[i]) continue;
        used[i] = true;
        current.push_back(nums[i]);
        backtrack(nums, used, current, result);
        current.pop_back();
        used[i] = false;
    }
}

std::vector<std::vector<int>> permute(const std::vector<int>& nums) {
    std::vector<std::vector<int>> result;
    std::vector<int> current;
    std::vector<bool> used(nums.size(), false);
    backtrack(nums, used, current, result);
    return result;
}
```

时间复杂度 $O(n\cdot n!)$，空间复杂度 $O(n)$（不计结果）。

</template>

</Exercise>
