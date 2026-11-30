---
title: 树和图的算法
description: 树/图存储、遍历、最短路、最大流与电车运货
---

# 树和图的算法

在计算机科学中，树和图是两种重要的数据结构，它们广泛应用于各种算法设计和分析中。

## 树和图的存储

树最常用指针存储（完全树也可以展平成数组，见下文）。图的存储方式则有多种，除了朴素的指针法之外，对于稀疏图可以用邻接表，对于稠密图可以用邻接矩阵。

### 指针法

树有一个根，每个节点有若干个子节点。我们可以用一个结构体来表示树的节点，其中包含一个指向父节点的指针和一个指向子节点的指针数组。对于图，我们可以用一个结构体来表示图的顶点，其中包含一个指向邻接顶点的指针数组。

```cpp
#include <memory>
#include <utility>
#include <vector>

struct TreeNode { // 一般的树
    int value;
    std::vector<std::unique_ptr<TreeNode>> children;
    TreeNode* parent; // 观察用，不拥有
    explicit TreeNode(int val) : value(val), parent(nullptr) {}
};

struct BinaryTreeNode { // 二叉树节点
    int value;
    std::unique_ptr<BinaryTreeNode> left;
    std::unique_ptr<BinaryTreeNode> right;
    BinaryTreeNode* parent;
    explicit BinaryTreeNode(int val)
        : value(val), left(nullptr), right(nullptr), parent(nullptr) {}
};

struct GraphNode { // 有向无权图；无向图可用两条有向边表示
    int value;
    std::vector<GraphNode*> neighbors;
    explicit GraphNode(int val) : value(val) {}
};

struct GraphNodeWithWeight { // 有向有权图
    int value;
    std::vector<std::pair<GraphNodeWithWeight*, int>> neighbors;
    explicit GraphNodeWithWeight(int val) : value(val) {}
};
```

### 展平数组

仅限完全 $k$ 叉树。完全 $k$ 叉树是指：一棵树的所有节点都至多有 $k$ 个子节点；除了最后一层外，每一层的节点都被完全填满；所有节点都尽可能向左对齐。对于完全 $k$ 叉树，可以用一维数组存储：

- 父节点：如果节点索引为 $i$，父节点索引为 $\lfloor(i-1)/k\rfloor$。
- 子节点：如果节点索引为 $i$，第 $j$ 个子节点索引为 $ki+j+1$，其中 $0\le j<k$。

完全二叉树（堆）的索引关系为：

- 父节点：$(i-1)/2$ 向下取整；
- 左子节点：$2i+1$；
- 右子节点：$2i+2$。

普通的树不能这么压缩。如果硬把普通树看成完全 $k$ 叉树的特殊情况（插入许多 nil 节点），会大量浪费空间。

### 邻接矩阵法

邻接矩阵是一个二维数组，元素表示顶点之间是否有边。有向图的邻接矩阵一般不对称；无向图对称。

```cpp
#include <optional>
#include <vector>

class GraphAdjacencyMatrix {
public:
    explicit GraphAdjacencyMatrix(int numVertices)
        : numVertices(numVertices),
          adjacencyMatrix(numVertices, std::vector<std::optional<int>>(numVertices)) {}

    void addEdge(int from, int to, int weight = 1) {
        adjacencyMatrix[from][to] = weight; // 有向图；weight 可以为 0 或负数
        // adjacencyMatrix[to][from] = weight; // 无向图
    }

    bool hasEdge(int from, int to) const {
        return adjacencyMatrix[from][to].has_value();
    }

    int at(int from, int to) const {
        return *adjacencyMatrix[from][to];
    }

    int numVertices;

private:
    std::vector<std::vector<std::optional<int>>> adjacencyMatrix;
};
```

矩阵元素用 `std::optional<int>`：`std::nullopt` 表示没有边，`0` 或负数都是合法权重。这样 Dijkstra、Bellman-Ford、Floyd 的示例才能构造带权图，包括负权边（Dijkstra 仍要求非负）。

### 邻接表法

邻接表为每个顶点维护一个列表，存储与它相邻的顶点。有向图只存从该顶点出发的边；无向图存双向边。

```cpp
#include <vector>

class GraphAdjacencyList {
public:
    explicit GraphAdjacencyList(int numVertices)
        : numVertices(numVertices), adjacencyList(numVertices) {}

    void addEdge(int from, int to) {
        adjacencyList[from].push_back(to); // 有向图
        // adjacencyList[to].push_back(from); // 无向图
    }

    const std::vector<int>& getNeighbors(int vertex) const {
        return adjacencyList[vertex];
    }

    int numVertices;

private:
    std::vector<std::vector<int>> adjacencyList;
};
```

邻接表只建议用来存稀疏图，稠密图建议用邻接矩阵。

## 树和图的遍历

遍历（周游）是指访问图中所有顶点或树中所有节点的过程，分为深度优先遍历和广度优先遍历。

### 树的深度优先遍历

树的深度优先遍历分三种：

- **前序遍历**：先访问根节点，然后递归地前序遍历每个子树。
- **中序遍历**：对二叉树，先递归中序遍历左子树，再访问根节点，最后递归中序遍历右子树。
- **后序遍历**：先递归后序遍历每个子树，最后访问根节点。

```cpp
#include <iostream>

struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
    explicit TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
};

void preorderTraversal(TreeNode* root) {
    if (root == nullptr) return;
    std::cout << root->val << " ";
    preorderTraversal(root->left);
    preorderTraversal(root->right);
}

void inorderTraversal(TreeNode* root) {
    if (root == nullptr) return;
    inorderTraversal(root->left);
    std::cout << root->val << " ";
    inorderTraversal(root->right);
}

void postorderTraversal(TreeNode* root) {
    if (root == nullptr) return;
    postorderTraversal(root->left);
    postorderTraversal(root->right);
    std::cout << root->val << " ";
}
```

递归实现最直观；非递归实现可以用栈模拟。对于完全二叉树，可以用展平数组加栈实现前序遍历：

```cpp
#include <iostream>
#include <stack>
#include <vector>

void preorderTraversalArray(const std::vector<int>& tree) {
    if (tree.empty()) return;
    std::stack<int> s;
    s.push(0);
    while (!s.empty()) {
        int index = s.top();
        s.pop();
        std::cout << tree[index] << " ";
        int rightChild = 2 * index + 2;
        int leftChild = 2 * index + 1;
        if (rightChild < static_cast<int>(tree.size())) s.push(rightChild);
        if (leftChild < static_cast<int>(tree.size())) s.push(leftChild);
    } // 先压右再压左，保证左子节点先弹出
}
```

### 树的广度优先遍历

广度优先遍历也称层序遍历，按层次访问节点，用队列实现。

```cpp
#include <iostream>
#include <queue>

void levelOrderTraversal(TreeNode* root) {
    if (root == nullptr) return;
    std::queue<TreeNode*> q;
    q.push(root);
    while (!q.empty()) {
        TreeNode* node = q.front();
        q.pop();
        std::cout << node->val << " ";
        if (node->left) q.push(node->left);
        if (node->right) q.push(node->right);
    }
}
```

完全二叉树的层序遍历可以直接打印数组：

```cpp
#include <algorithm>
#include <iostream>
#include <iterator>
#include <vector>

void levelOrderTraversalArray(const std::vector<int>& tree) {
    std::copy(tree.begin(), tree.end(), std::ostream_iterator<int>(std::cout, " "));
}
```

### 图的周游

图可能有环，因此遍历时需要记录已经访问过的顶点。

```cpp
void dfs(const GraphAdjacencyMatrix& graph, int vertex, std::vector<bool>& visited) {
    visited[vertex] = true;
    std::cout << vertex << " ";
    for (int i = 0; i < graph.numVertices; ++i) {
        if (graph.hasEdge(vertex, i) && !visited[i]) {
            dfs(graph, i, visited);
        }
    }
}

void dfsTraversal(const GraphAdjacencyMatrix& graph, int startVertex) {
    std::vector<bool> visited(graph.numVertices, false);
    dfs(graph, startVertex, visited);
}

void bfsTraversal(const GraphAdjacencyMatrix& graph, int startVertex) {
    std::vector<bool> visited(graph.numVertices, false);
    std::queue<int> q;
    visited[startVertex] = true;
    q.push(startVertex);
    while (!q.empty()) {
        int vertex = q.front();
        q.pop();
        std::cout << vertex << " ";
        for (int i = 0; i < graph.numVertices; ++i) {
            if (graph.hasEdge(vertex, i) && !visited[i]) {
                visited[i] = true;
                q.push(i);
            }
        }
    }
}
```

### 指定终点的周游

如果要找从起点到终点的所有路径，深度优先更适合；广度优先可能错过路径。可以用栈保存“当前顶点 + 路径”：

```cpp
#include <algorithm>

std::vector<std::vector<int>> dfsAllPaths(const GraphAdjacencyMatrix& graph,
                                          int startVertex, int endVertex) {
    std::vector<std::vector<int>> allPaths;
    std::stack<std::pair<int, std::vector<int>>> s;
    s.push({startVertex, {startVertex}});

    while (!s.empty()) {
        auto [vertex, path] = s.top();
        s.pop();
        if (vertex == endVertex) {
            allPaths.push_back(path);
            continue;
        }
        for (int i = 0; i < graph.numVertices; ++i) {
            if (graph.hasEdge(vertex, i) &&
                std::find(path.begin(), path.end(), i) == path.end()) {
                auto nextPath = path;
                nextPath.push_back(i);
                s.push({i, std::move(nextPath)});
            }
        }
    }
    return allPaths;
}
```

## 树和图上的最短路问题

最短路问题是指在图中寻找从一个顶点到另一个顶点的最短路径。按边数计算和按权重计算是两种常见形式。树可以看成一种特殊的图，因此树上的最短路是图上的特例。

无权图的最短路可以用 BFS；带权图可以使用 Dijkstra 算法、Bellman-Ford 算法：Dijkstra 适用于非负权重图，Bellman-Ford 适用于有负权重图。

### Dijkstra算法

Dijkstra 是贪心算法：每次选择当前距离最小的未确定顶点，松弛它的出边。用邻接表加优先队列实现的时间复杂度为 $O((V+E)\log V)$；下面的邻接矩阵版本为 $O(V^2+E\log V)$。

```cpp
#include <functional>
#include <limits>
#include <queue>
#include <utility>
#include <vector>

int dijkstra(const GraphAdjacencyMatrix& graph, int startVertex, int endVertex) {
    std::vector<int> distances(graph.numVertices, std::numeric_limits<int>::max());
    distances[startVertex] = 0;
    using P = std::pair<int, int>;
    std::priority_queue<P, std::vector<P>, std::greater<>> pq;
    pq.push({0, startVertex});

    while (!pq.empty()) {
        auto [currentDistance, vertex] = pq.top();
        pq.pop();
        if (currentDistance > distances[vertex]) continue;
        for (int i = 0; i < graph.numVertices; ++i) {
            if (!graph.hasEdge(vertex, i)) continue;
            int weight = graph.at(vertex, i);
            if (distances[vertex] + weight < distances[i]) {
                distances[i] = distances[vertex] + weight;
                pq.push({distances[i], i});
            }
        }
    }
    return distances[endVertex];
}
```

### Bellman-Ford算法

Bellman-Ford 通过多次松弛处理负权重图。$V$ 个顶点最多需要 $V-1$ 轮松弛；再跑一轮，如果还能松弛，就说明存在负权重环。

```cpp
#include <limits>
#include <optional>
#include <vector>

std::optional<int> bellmanFord(const GraphAdjacencyMatrix& graph, int startVertex, int endVertex) {
    const int INF = std::numeric_limits<int>::max();
    std::vector<int> distances(graph.numVertices, INF);
    distances[startVertex] = 0;

    for (int round = 0; round < graph.numVertices - 1; ++round) {
        for (int u = 0; u < graph.numVertices; ++u) {
            if (distances[u] == INF) continue;
            for (int v = 0; v < graph.numVertices; ++v) {
                if (!graph.hasEdge(u, v)) continue;
                int weight = graph.at(u, v);
                if (distances[u] + weight < distances[v]) {
                    distances[v] = distances[u] + weight;
                }
            }
        }
    }

    for (int u = 0; u < graph.numVertices; ++u) {
        if (distances[u] == INF) continue;
        for (int v = 0; v < graph.numVertices; ++v) {
            if (graph.hasEdge(u, v) && distances[u] + graph.at(u, v) < distances[v]) {
                return std::nullopt; // 负权重环
            }
        }
    }
    return distances[endVertex];
}
```

<Exercise title="例 10.3.1（电车运货）" id="tram-cargo">

山区通了电车，电车在多个站点之间沿单行的山路行驶。电车装有能源回收系统，上坡时耗电 $e>0$，下坡时反过来充电 $e<0$。此外，由于山路颠簸，电车在跑完一趟之后需要进行养护，每一个路段都有一个固定的养护成本 $c_i$，电车经过多个路段后，最终的养护成本由经过路段的最大 $c_i$ 决定。

现在有一辆车从站点甲前往站点乙，一开始有电量 $k$。要求：全程 $k-\sum e \ge 0$。求最低的养护成本。

**输入**：先是 1 行 5 个整数，表示站点数 $N$，路段数 $M$，起点站点编号 $S$，终点站点编号 $T$，初始电量 $k$。接下来有 $M$ 行，每行 4 个整数，表示路段的起点站点编号 $a_i$、终点 $b_i$、耗电量 $e_i$、养护成本 $c_i$。保证图中不存在总耗电量为负的环（否则可以无限充电，SPFA 也可能无法终止）。

**输出**：1 行 1 个整数，表示最低的养护成本。

<template #answer>

把问题翻译成图：每条边有两个权重——耗电量 $e_i$ 和养护成本 $c_i$。要求路径上的最大 $c_i$ 最小，且总耗电量不超过 $k$。

对养护成本排序后二分答案 $C$：只保留 $c_i \le C$ 的边，判断是否存在从 $S$ 到 $T$、总耗电量不超过 $k$ 的路径。因为 $e_i$ 可能为负（下坡充电），不能用 Dijkstra，可以用 SPFA/Bellman-Ford。

```cpp
#include <algorithm>
#include <limits>
#include <queue>
#include <vector>

struct Edge {
    int to;
    int energy;
    int cost;
};

bool canReachWithCost(const std::vector<std::vector<Edge>>& graph,
                      int S, int T, int k, int maxCost) {
    const int INF = std::numeric_limits<int>::max();
    std::vector<int> dist(graph.size(), INF);
    std::vector<bool> inQueue(graph.size(), false);
    std::vector<int> edgeCount(graph.size(), 0); // 当前最短路径的边数
    std::queue<int> q;

    dist[S] = 0;
    q.push(S);
    inQueue[S] = true;

    while (!q.empty()) {
        int u = q.front();
        q.pop();
        inQueue[u] = false;

        for (const Edge& edge : graph[u]) {
            if (edge.cost > maxCost) continue;
            if (dist[u] == INF) continue;
            if (dist[u] + edge.energy < dist[edge.to]) {
                dist[edge.to] = dist[u] + edge.energy;
                edgeCount[edge.to] = edgeCount[u] + 1;
                if (edgeCount[edge.to] >= static_cast<int>(graph.size())) {
                    return false; // 负环：本题保证不会出现，这里仍做保护
                }
                if (dist[edge.to] <= k && !inQueue[edge.to]) {
                    q.push(edge.to);
                    inQueue[edge.to] = true;
                }
            }
        }
    }
    return dist[T] <= k;
}

int minMaintenanceCost(const std::vector<std::vector<Edge>>& graph,
                       int S, int T, int k, std::vector<int> costs) {
    std::sort(costs.begin(), costs.end());
    costs.erase(std::unique(costs.begin(), costs.end()), costs.end());

    int left = 0, right = static_cast<int>(costs.size()) - 1;
    int answer = -1;
    while (left <= right) {
        int mid = left + (right - left) / 2;
        if (canReachWithCost(graph, S, T, k, costs[mid])) {
            answer = costs[mid];
            right = mid - 1;
        } else {
            left = mid + 1;
        }
    }
    return answer;
}
```

二分 $O(\log M)$ 轮，每轮 SPFA 最坏 $O(VE)$；实际数据下通常远小于这个上界。

</template>

</Exercise>

### Floyd-Warshall算法

Floyd-Warshall 用动态规划求所有顶点对之间的最短路，时间复杂度 $O(V^3)$，适用于稠密图；稀疏图用 Dijkstra 依次枚举更高效。

```cpp
#include <algorithm>
#include <limits>
#include <vector>

std::vector<std::vector<int>> floydWarshall(const GraphAdjacencyMatrix& graph) {
    const int INF = std::numeric_limits<int>::max();
    int n = graph.numVertices;
    std::vector<std::vector<int>> dist(n, std::vector<int>(n, INF));

    for (int i = 0; i < n; ++i) dist[i][i] = 0;
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < n; ++j) {
            if (graph.hasEdge(i, j)) dist[i][j] = graph.at(i, j);
        }
    }

    for (int k = 0; k < n; ++k) {
        for (int i = 0; i < n; ++i) {
            if (dist[i][k] == INF) continue;
            for (int j = 0; j < n; ++j) {
                if (dist[k][j] == INF) continue;
                dist[i][j] = std::min(dist[i][j], dist[i][k] + dist[k][j]);
            }
        }
    }
    return dist;
}
```

## 最大流问题

最大流问题是指在一个流网络中，找到从源节点到汇节点的最大流量。常见算法包括 Ford-Fulkerson、Edmonds-Karp 等。

- **流网络**：每条边有非负容量，表示该边能承载的最大流量；有一个源节点和一个汇节点。
- **流**：满足容量约束（每条边的流量不超过容量）和流守恒（除源、汇外，流入量等于流出量）。
- **最大流**：从源到汇的最大可能流量。

最大流有一个重要定理：**最大流等于最小割**。最小割是把网络分成两部分、使源和汇分开，且割断边容量之和最小的划分。

Ford-Fulkerson 算法不断寻找增广路径（每条边都有剩余容量的路径），沿路径增加流量，直到找不到增广路径为止。

```text
Ford-Fulkerson(G, s, t):
    初始化所有边的流量为 0
    max_flow = 0
    while 存在从 s 到 t 的增广路径 P:
        c = P 上所有边的最小剩余容量
        for 每条边 (u, v) in P:
            增加 (u, v) 的流量 c
            减少 (v, u) 的流量 c   // 反向边
        max_flow += c
    return max_flow
```

用 BFS 找增广路径就是 Edmonds-Karp 算法，时间复杂度 $O(VE^2)$；用 DFS 则是朴素的 Ford-Fulkerson。
