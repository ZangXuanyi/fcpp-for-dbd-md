---
title: 搜索和排序
description: 冒泡、选择、插入、快排、归并、堆排序与常见搜索算法
---

# 搜索和排序

搜索和排序是两个基本的算法问题，广泛应用于各种计算任务中。搜索问题涉及在数据结构中查找特定元素，而排序问题则涉及将一组元素按照某种顺序排列。下面介绍一些常见的搜索和排序算法（只讨论线性数据结构，不涉及树、图、并行/分布式算法，也不涉及非精确算法）。

## 排序算法

### 冒泡排序

冒泡排序重复地遍历要排序的数列，一次比较两个元素，如果顺序错误就交换。遍历重复进行，直到没有再需要交换。

```cpp
#include <algorithm>
#include <vector>

void bubbleSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    for (int i = 0; i < n - 1; ++i) {
        for (int j = 0; j < n - i - 1; ++j) {
            if (arr[j] > arr[j + 1]) {
                std::swap(arr[j], arr[j + 1]);
            }
        }
    }
}
```

### 选择排序

选择排序每次从未排序部分中选择最小（或最大）的元素，放到已排序部分的末尾。

```cpp
#include <algorithm>
#include <vector>

void selectionSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    for (int i = 0; i < n - 1; ++i) {
        int minIndex = i;
        for (int j = i + 1; j < n; ++j) {
            if (arr[j] < arr[minIndex]) minIndex = j;
        }
        std::swap(arr[i], arr[minIndex]);
    }
}
```

### 插入排序

插入排序从左向右构建有序序列；对未排序数据，在已排序序列中从后向前扫描，找到相应位置并插入。

```cpp
#include <vector>

void insertionSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    for (int i = 1; i < n; ++i) {
        int key = arr[i];
        int j = i - 1;
        while (j >= 0 && arr[j] > key) {
            arr[j + 1] = arr[j];
            --j;
        }
        arr[j + 1] = key;
    }
}
```

### 快速排序

快速排序通过一个“基准”元素把数组分成两部分，左边都小于基准，右边都大于基准，然后递归排序。它是分治算法。

```cpp
#include <algorithm>
#include <vector>

void quickSort(std::vector<int>& arr, int left, int right) {
    if (left >= right) return;
    int pivot = arr[(left + right) / 2];
    int i = left, j = right;
    while (i <= j) {
        while (arr[i] < pivot) ++i;
        while (arr[j] > pivot) --j;
        if (i <= j) {
            std::swap(arr[i], arr[j]);
            ++i;
            --j;
        }
    }
    quickSort(arr, left, j);
    quickSort(arr, i, right);
}
```

随机快排每次随机选择基准，避免在某些特定输入下退化为 $O(n^2)$。它是一种拉斯维加斯算法：保证正确，但运行时间是随机的。

### 归并排序

归并排序把数组分成两半，分别排序，再合并。它也是分治算法。

```cpp
#include <vector>

void merge(std::vector<int>& arr, int left, int mid, int right) {
    int n1 = mid - left + 1;
    int n2 = right - mid;
    std::vector<int> L(n1), R(n2);
    for (int i = 0; i < n1; ++i) L[i] = arr[left + i];
    for (int j = 0; j < n2; ++j) R[j] = arr[mid + 1 + j];

    int i = 0, j = 0, k = left;
    while (i < n1 && j < n2) {
        if (L[i] <= R[j]) arr[k++] = L[i++];
        else arr[k++] = R[j++];
    }
    while (i < n1) arr[k++] = L[i++];
    while (j < n2) arr[k++] = R[j++];
}

void mergeSort(std::vector<int>& arr, int left, int right) {
    if (left >= right) return;
    int mid = left + (right - left) / 2;
    mergeSort(arr, left, mid);
    mergeSort(arr, mid + 1, right);
    merge(arr, left, mid, right);
}
```

### 堆排序

堆排序把数组构建成最大堆，然后不断把堆顶与数组末尾交换，堆大小减一，再调整堆。

```cpp
#include <algorithm>
#include <vector>

void heapify(std::vector<int>& arr, int n, int i) {
    int largest = i;
    int left = 2 * i + 1;
    int right = 2 * i + 2;
    if (left < n && arr[left] > arr[largest]) largest = left;
    if (right < n && arr[right] > arr[largest]) largest = right;
    if (largest != i) {
        std::swap(arr[i], arr[largest]);
        heapify(arr, n, largest);
    }
}

void heapSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    for (int i = n / 2 - 1; i >= 0; --i) heapify(arr, n, i);
    for (int i = n - 1; i > 0; --i) {
        std::swap(arr[0], arr[i]);
        heapify(arr, i, 0);
    }
}
```

也可以直接用标准库：

```cpp
#include <algorithm>
#include <vector>

void heapSortStd(std::vector<int>& arr) {
    std::make_heap(arr.begin(), arr.end());
    std::sort_heap(arr.begin(), arr.end());
}
```

或者用 `std::priority_queue`：

```cpp
#include <algorithm>
#include <queue>
#include <vector>

std::vector<int> heapSortQueue(const std::vector<int>& arr) {
    std::priority_queue<int> pq;
    for (int num : arr) pq.push(num);
    std::vector<int> sorted;
    while (!pq.empty()) {
        sorted.push_back(pq.top());
        pq.pop();
    }
    std::reverse(sorted.begin(), sorted.end()); // 升序
    return sorted;
}
```

<a id="tab-sorting-complexity"></a>

**表 10.2　常见排序算法的时间和空间复杂度**

| 排序算法 | 平均时间复杂度 | 最坏时间复杂度 | 空间复杂度 |
| --- | --- | --- | --- |
| 冒泡排序 | $\Theta(n^2)$ | $O(n^2)$ | $O(1)$ |
| 选择排序 | $\Theta(n^2)$ | $O(n^2)$ | $O(1)$ |
| 插入排序 | $\Theta(n^2)$ | $O(n^2)$ | $O(1)$ |
| 快速排序 | $\Theta(n\log n)$ | $O(n^2)$ | $O(\log n)$ |
| 归并排序 | $\Theta(n\log n)$ | $O(n\log n)$ | $O(n)$ |
| 堆排序 | $\Theta(n\log n)$ | $O(n\log n)$ | $O(1)$ |

快速排序平均表现好，但最坏会退化到 $O(n^2)$；归并排序和堆排序最坏也能保持 $O(n\log n)$。冒泡、选择、插入适合小规模数据。大多数情况下不要手写排序，直接用 `std::sort`，它通常混合了多种算法。

## 搜索算法

<a id="tab-searching-complexity"></a>

**表 10.3　常见搜索算法的适用场景和时间复杂度**

| 搜索算法 | 适用场景 | 时间复杂度 |
| --- | --- | --- |
| 线性搜索 | 数据量小且无序 | $O(n)$ |
| 二分搜索 | 有序数组 | $O(\log n)$ |
| 快速选择 | 查找第 k 小元素 | 平均 $O(n)$ |
| 哈希搜索 | 频繁插入、删除和查找 | 平均 $O(1)$，最坏 $O(n)$ |

### 线性搜索

从第一个元素开始逐个比较，直到找到目标或遍历完。

```cpp
#include <iostream>
#include <vector>

void linearSearch(const std::vector<int>& arr, int target) {
    for (std::size_t i = 0; i < arr.size(); ++i) {
        if (arr[i] == target) {
            std::cout << "Found at index " << i << std::endl;
            return;
        }
    }
}
```

### 双向搜索

双向搜索从起点和终点同时开始搜索，直到两个搜索相遇。它常用于状态空间对称的问题，例如图中最短路径；在线性数据结构上不常见，但其变体“双指针法”很有用。

```text
BidirectionalSearch(G, s, t):
    ds[s] = 0; dt[t] = 0
    Qs = [s]; Qt = [t]
    best = ∞
    while Qs 和 Qt 均非空:
        if minDepth(Qs) + minDepth(Qt) + 1 >= best:
            break   // 两侧 frontier 再走也不可能更短
        选择较小的一侧，扩展完整的一层
        for 每个弹出的节点 u:
            for 每条边 (u, v):
                if v 在另一侧的距离表中:
                    best = min(best, ds[u] + 1 + dt[v])  // 或对称的 dt[u] + 1 + ds[v]
                if v 尚未访问:
                    记录距离并把 v 入队
    return best
```

只从两侧各弹出一个点、第一次相遇就返回，得到的只是“某条相遇路径”，不保证是全图最短。例如边为 `0-1, 0-3, 1-2, 1-3, 2-4, 3-4`、`s=0, t=4` 时，可能先沿 `0-1-2-4` 相遇而返回 3，但最短路是 `0-3-4`，长度为 2。上面的写法按层交替扩展，并用跨边候选更新 `best`，停止条件保证不会漏掉更短的路径。

### 二分搜索

二分查找适用于**有序数组**，每次把搜索范围缩小一半。

```cpp
#include <iostream>
#include <vector>

void binarySearch(const std::vector<int>& arr, int target) {
    int left = 0;
    int right = static_cast<int>(arr.size()) - 1;
    while (left <= right) {
        int mid = left + (right - left) / 2; // 防止溢出
        if (arr[mid] == target) {
            std::cout << "Found at index " << mid << std::endl;
            return;
        }
        if (arr[mid] < target) left = mid + 1;
        else right = mid - 1;
    }
}
```

### 哈希搜索

哈希搜索把数据映射到哈希表，适用于频繁插入、删除、查找。平均 $O(1)$，最坏 $O(n)$；建表本身是 $O(n)$，并且有较大的常数和空间开销。通常直接用 `std::unordered_map` / `std::unordered_set`，不要手写哈希表。

```cpp
#include <iostream>
#include <unordered_map>

void hashDemo() {
    std::unordered_map<int, int> hash_map;
    int key = 1, value = 42;
    hash_map[key] = value;
    if (hash_map.find(key) != hash_map.end()) {
        std::cout << "Found: " << hash_map[key] << std::endl;
    }
    hash_map.erase(key);
}
```

### 快速选择

快速选择基于快速排序的分区思想，在无序数组中查找第 k 小（或第 k 大）元素。它只递归处理包含第 k 个元素的那一半，平均时间复杂度 $O(n)$。

```cpp
#include <algorithm>
#include <vector>

int quickSelect(std::vector<int>& arr, int left, int right, int k) {
    if (left == right) return arr[left];
    int pivot = arr[(left + right) / 2];
    int i = left, j = right;
    while (i <= j) {
        while (arr[i] < pivot) ++i;
        while (arr[j] > pivot) --j;
        if (i <= j) {
            std::swap(arr[i], arr[j]);
            ++i;
            --j;
        }
    }
    if (k <= j) return quickSelect(arr, left, j, k);
    if (k >= i) return quickSelect(arr, i, right, k);
    return arr[k];
}
```

也可以直接用 `std::nth_element`：

```cpp
#include <algorithm>
#include <vector>

int kthSmallest(std::vector<int> arr, int k) { // k 从 0 开始
    std::nth_element(arr.begin(), arr.begin() + k, arr.end());
    return arr[k];
}
```

如果数据规模小或只查找一次，线性搜索更好；数据量小且有序，二分搜索更好；数据量大且需要频繁查找，哈希搜索更好。数据量大时，哈希表的常数开销会被其查找性能抵消。
