---
title: C++的STL（三）
description: 二叉搜索树、红黑树、set/map 与多重集合/映射
---

# C++的STL（三）

## 红黑树

顺序表支持随机访问，但在中间插入或删除元素的时间复杂度为 $O(n)$；链表支持在中间插入或删除元素的时间复杂度为 $O(1)$，但不支持随机访问。我们希望有一种数据结构，它既支持随机访问，又支持在中间快速地插入或删除元素。

能不能把访问和插入/删除的时间复杂度都降低到 $O(1)$ 呢？很遗憾，不能。实际上有下面这个定理，“不存在这样的数据结构”是它的推论。

<Box type="theorem" title="定理 6.1.1（Fredman-Saks 下界）">

任何数据结构维护一个动态序列，其按物理位置查找和插入/删除的时间复杂度的和至少为 $\Omega(\log n / \log\log n)$，其中 $n$ 是序列的长度。

</Box>

<Box type="theorem" title="推论 6.1.1">

不存在一种数据结构，它既支持基于物理内存位置的 $O(1)$ 随机访问，又支持在中间 $O(1)$ 的插入或删除元素。

</Box>

所以我们只能退而求其次，利用定理的结论，让查找、插入/删除的时间复杂度的和尽量低。一般的实现是 $O(\log n)$，例如红黑树。

为了解释清楚红黑树，要先解释清楚二叉搜索树。

### 二叉搜索树

“树”是一种数据结构，它由节点组成。每一个节点都包含指向其子节点的指针，一个节点可以有任意多个子节点，也可以没有子节点；一个节点至多有一个父节点。没有父节点的节点被称为“根”节点，没有子节点的节点被称为“叶子”节点。一棵树有且仅有一个根节点，但可以有任意多个叶子节点。

插入显然是常数的（因为只需要动一个指针），但查找和删除看起来比线性数据结构还要复杂。

我们不妨思考一下在**有序的**顺序表中怎么去查找一个元素。最快的方法自然是二分查找：先和中间值比较，如果小于中间值，就在左半部分继续查找；如果大于中间值，就在右半部分继续查找。每次查找都将查找范围缩小一半，直到找到目标元素或者查找范围为空。

那么，模仿这个过程，保证树的一个节点至多有 2 个子节点，左子节点比它小，右子节点比它大，那么查找的时候就可以这样：先和中间值比较，如果小于中间值，就在左子树继续查找；如果大于中间值，就在右子树继续查找。每次查找都将查找范围缩小一半，直到找到目标元素或者查找范围为空。而向树中插入一个元素时，也可以按照同样的规则找到合适的位置插入，且新插入的元素一定是叶子节点。

最后的问题自然是如何删除元素了。当删除的是叶子时，直接删除即可；删除树中间的元素时，我们可以将这个节点的值替换为它的左子树中最大的值或者右子树中最小的值，然后删除那个叶子节点。这样就可以保证树的结构不变。

这个东西，就叫**二叉搜索树**（Binary Search Tree，BST），如图 6.1(a) 所示。

```cpp
#include <memory>
#include <vector>

struct TreeNode {
    int val;
    std::unique_ptr<TreeNode> left;
    std::unique_ptr<TreeNode> right;
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
};

class BinarySearchTree {
    std::unique_ptr<TreeNode> root;
public:
    BinarySearchTree() : root(nullptr) {}
    BinarySearchTree(const std::vector<int>& values) : root(nullptr) {
        for (int value : values) insert(value);
    }

    void insert(int value) {
        if (!root) {
            root = std::make_unique<TreeNode>(value);
            return;
        }
        TreeNode* current = root.get();
        while (true) {
            if (value < current->val) {
                if (!current->left) {
                    current->left = std::make_unique<TreeNode>(value);
                    return;
                }
                current = current->left.get();
            } else {
                if (!current->right) {
                    current->right = std::make_unique<TreeNode>(value);
                    return;
                }
                current = current->right.get();
            }
        }
    }

    bool search(int value) const {
        TreeNode* current = root.get();
        while (current) {
            if (value == current->val) return true;
            current = (value < current->val) ? current->left.get() : current->right.get();
        }
        return false;
    }

    void remove(int value) {
        root = removeNode(std::move(root), value);
    }

private:
    std::unique_ptr<TreeNode> removeNode(std::unique_ptr<TreeNode> node, int value) {
        if (!node) return nullptr;
        if (value < node->val) {
            node->left = removeNode(std::move(node->left), value);
        } else if (value > node->val) {
            node->right = removeNode(std::move(node->right), value);
        } else {
            if (!node->left) return std::move(node->right);
            if (!node->right) return std::move(node->left);
            TreeNode* minNode = findMin(node->right.get());
            node->val = minNode->val;
            node->right = removeNode(std::move(node->right), minNode->val);
        }
        return node;
    }

    TreeNode* findMin(TreeNode* node) const {
        while (node && node->left) node = node->left.get();
        return node;
    }
};
```

但是，朴素的二叉搜索树有一个问题：如果插入的元素本来就高度有序，那么这东西最终很快就会退化成链表，这样查找的时间复杂度就会从 $O(\log n)$ 退化到 $O(n)$，如图 6.1(b) 所示。

<div class="fai-figrow">
<figure class="fai-fig">
  <img src="../assets/figures/stl/binary-search-tree.svg" alt="二叉搜索树">
  <figcaption>图 6.1(a)　二叉搜索树，插入顺序是 5、3、7、2、4、6</figcaption>
</figure>
<figure class="fai-fig">
  <img src="../assets/figures/stl/bad-bst.svg" alt="几乎退化成链表的二叉搜索树">
  <figcaption>图 6.1(b)　几乎退化成链表的二叉搜索树，插入顺序是 6、5、4、3、7、8</figcaption>
</figure>
</div>

很容易看出来到底发生了什么。当我们按照图 6.1(b) 中的顺序插入元素时，根据朴素的二叉树规则，新的节点总是加在左（右）边，导致树的高度变得很高，但每一层并没有“填满”；而好的二叉树应该是图 6.1(a) 中的样子，树的高度尽量低，每一层尽量填满。于是我们就需要一种机制来保证二叉搜索树的高度尽量低，这就是红黑树。

### 红黑树

红黑树是一种二叉搜索树。比起朴素的二叉搜索树，红黑树只干了一件事：设定一套规则，让树的高度尽量低、每一层尽量填满。红黑树的规则如下：

- 每一个节点，要么是红的，要么是黑的；
- 根节点必须是黑的[^1]；
- 每一个叶子节点（NIL 节点，空节点）是黑的；
- 如果一个节点是红的，那么它的两个子节点必须是黑的；
- 新插入的节点必须是红的（如果因此违反了规则，需要进行调整）；
- 对于每一个节点，从该节点到其所有后代叶子节点的简单路径上，必须包含相同数目的黑色节点。

<figure class="fai-fig">
  <img src="../assets/figures/stl/rbt.svg" alt="一棵红黑树" style="width:100%; max-width:560px;">
  <figcaption>图 6.2　一棵红黑树</figcaption>
</figure>

所以，在插入一个节点时，新节点的父亲可能是黑的，也可能是红的。

- 如果新节点的父亲是黑的，那么插入操作完成后，红黑树仍然满足所有性质；
- 如果新节点的父亲是红的，那么插入操作完成后，红黑树不再满足性质 4（红色节点不能有红色子节点），需要调整，此时包括：
  - **父叔同红**（图 6.3(a)），父叔都染黑、祖父染红（图 6.3(b)），再把祖父当作新插入的节点继续向上调整；若祖父是根，把它染回黑色后结束。
  - **父红叔黑，父子同向**（即父子都是左孩子，或者父子都是右孩子，图 6.4(a)）：父变祖父，祖父变父亲的右（左）子树（图 6.4(b)），父染黑、祖染红（图 6.4(c)），调整结束。
  - **父红叔黑，父子异向**（即父亲是左孩子，子节点是右孩子，或者父亲是右孩子，子节点是左孩子，图 6.5(a)）：子变父，父变子的左（右）子树（图 6.5(b)）。现在变成了第二种情况（父子同向），继续调整。

<div class="fai-figrow">
<figure class="fai-fig">
  <img src="../assets/figures/stl/rbt-modify1-1.svg" alt="父叔同红，调整前">
  <figcaption>图 6.3(a)　父叔同红，调整前</figcaption>
</figure>
<figure class="fai-fig">
  <img src="../assets/figures/stl/rbt-modify1-2.svg" alt="父叔同红，调整后">
  <figcaption>图 6.3(b)　父叔都染黑，调整结束</figcaption>
</figure>
</div>

<div class="fai-figrow">
<figure class="fai-fig">
  <img src="../assets/figures/stl/rbt-modify2-1.svg" alt="父子同向，调整前">
  <figcaption>图 6.4(a)　父红叔黑，父子同向</figcaption>
</figure>
<figure class="fai-fig">
  <img src="../assets/figures/stl/rbt-modify2-2.svg" alt="父子同向，第一次旋转">
  <figcaption>图 6.4(b)　父变祖父，祖父变父亲的子树</figcaption>
</figure>
<figure class="fai-fig">
  <img src="../assets/figures/stl/rbt-modify2-3.svg" alt="父子同向，调整后">
  <figcaption>图 6.4(c)　父染黑、祖染红，调整结束</figcaption>
</figure>
</div>

<div class="fai-figrow">
<figure class="fai-fig">
  <img src="../assets/figures/stl/rbt-modify3-1.svg" alt="父子异向，调整前">
  <figcaption>图 6.5(a)　父红叔黑，父子异向</figcaption>
</figure>
<figure class="fai-fig">
  <img src="../assets/figures/stl/rbt-modify3-2.svg" alt="父子异向，旋转后">
  <figcaption>图 6.5(b)　子变父，父变子的子树；转为父子同向</figcaption>
</figure>
</div>

至于删除，那麻烦就更大了。首先，红黑树是二叉搜索树，所以删除节点的方式和二叉搜索树完全一致：如果删除的是叶子节点，直接删除即可；如果删除的是中间节点，则将这个节点的值替换为它的左子树中最大的值或者右子树中最小的值，然后删除那个节点（它至多有一个孩子）。然后再根据红黑树的性质进行调整。这里不妨记真正被删除的节点的颜色为 $y$，以及谁来“顶替”这个被删除的节点为 $x$。容易理解，如果 $y$ 是红色，那么这个操作不会破坏任何红黑树的性质；但如果 $y$ 是黑色，这个操作会破坏“根到 NIL 的黑色节点数目相同”的性质。所以，有以下四种情况，请读者自行验证调整后的树会满足红黑树的性质：

- 兄弟是红的。此时，令兄弟成为新的父亲，父亲成为兄弟的左（$x$ 在左）或右（$x$ 在右）子树，但 $x$ 还是父亲的儿子。然后，交换兄弟和父亲的颜色，转为下列情况之一。
- 兄弟和所有侄子都是黑的。此时，兄弟变红：若父亲原来是红的，把父亲染黑，调整结束；若父亲原来是黑的，则以父亲作为新的 $x$ 继续向上调整。
- 兄弟是黑的，更远的侄子（$x$ 在左，则这里是兄弟的右节点；反之亦然）是红的。此时，兄弟变父亲，父亲变成兄弟的左（$x$ 在左）或右（$x$ 在右）子树，交换兄弟和父亲的颜色，将新叔叔（原来的远侄子）染成黑色，调整结束。
- 兄弟是黑的，更近的侄子是红的。此时，更近的侄子变兄弟，兄弟变成更近的侄子的右（$x$ 在左）或左（$x$ 在右）子树，新兄弟（原来的侄子）变黑，新远侄子（原来的兄弟）变红，转为第三种情况继续处理。

红黑树的代码复杂，这里就不展示了。在 C++ 中，红黑树的实现是 `std::set` 和 `std::map`，它们的底层实现就是红黑树。由于红黑树的高度是 $O(\log n)$，所以它们的查找、插入和删除操作的时间复杂度都是 $O(\log n)$。

## 集合

`std::set<T>` 是一个集合，它的底层实现是红黑树。它的特点是：

- 元素是唯一的，不能重复；
- 元素是有序的，默认是升序排列；
- 查找、插入和删除操作的时间复杂度都是 $O(\log n)$。

`std::set` 的迭代器是双向迭代器（因为是树），所以不能用 `std::sort`（虽然它天然“有序”），也不能用 `std::binary_search`（但其底层天然是二分查找），请使用 `std::set::find`、`std::set::lower_bound`、`std::set::upper_bound` 等成员函数来查找元素。

**但该容器的空间复杂度和时间复杂度常数非常大**。如果是偏静态的查找（构建后只查不改）且数据量不大（1000 以内），其效果不如 `std::vector`、`std::sort` 和 `std::binary_search` 的组合，这个组合的时间常数非常小，在不涉及频繁插删的情况下更快。

此外，`std::set` 的有序性依赖于严格弱序，判断重复用的不是 `==`，而是 `<`。如果 `a < b` 和 `b < a` 都为假，则认为 `a` 和 `b` 是相同的元素。也就是说，`std::set` 的有序性依赖于严格弱序，而不是等价关系。另外，这个比较必须是稳定且不改变元素状态的，否则会产生未定义行为。类似地，**不能通过 `std::set` 的迭代器修改元素的值**：`std::set` 的迭代器是 const 的，强行 `const_cast` 修改会破坏红黑树的性质，导致未定义行为。C++ 标准规定：修改任何元素键值若改变排序位置，属于未定义行为，编译器不会报错，但运行结果随机。

此外，`std::set` 必须使用异构查找来消灭临时对象，即在 `std::set<T, std::less<>>` 中使用 `std::less<>`，而不是 `std::less<T>`。否则，查找时会创建一个临时对象，这个临时对象的生命周期只在查找函数中，浪费一次堆内存分配。

此外，`std::set` 是线程不安全的，高并发场景不要使用该容器。

最后，节点句柄使得现在拿出某一个特定的元素很容易了：

```cpp
std::set<int> s = {1, 2, 3, 4, 5};
auto it = s.extract(5); // 提取元素 5，返回一个节点句柄
s.insert(std::move(it)); // 将节点句柄重新插入到集合中
```

这样是零拷贝用法，能避免不必要的拷贝和析构，提升性能。这个拿出来的句柄甚至可以修改，但 `std::set` 要特别小心：修改后元素的排序位置可能改变，重新插入时要保证比较器仍然满足严格弱序；`std::map` 则可以直接改值。

但 `std::set` 的巨大优势在于，除非迭代器指向一个被删除的元素，否则迭代器不会失效。也就是说，`std::set` 的迭代器是稳定的。

因此，`std::set` 仅在一种情况下有用：频繁插入、删除、查找，且数据量极大。否则，请尽量使用其他数据结构。

## 映射

`std::map<K, V>` 是一个映射，它的底层实现也是红黑树。它的特点是：

- 键是唯一的，不能重复；
- 键是有序的，默认是升序排列；
- 查找、插入和删除操作的时间复杂度都是 $O(\log n)$。

在业务逻辑上，把 `std::map<K, V>` 看作一个字典就行。它基本上和 `std::set` 一样：红黑树底层、严格弱序比较、异构查找、线程不安全、迭代器稳定、适用范围等。

但因为它多了一个 `V`，所以有了一些好处和注意事项。

首先，`std::map` 的迭代器是 `std::pair<const K, V>`，也就是说，迭代器指向的键是 `const` 的，不能修改。因为如果修改了键，那么这个元素在红黑树中的位置就会改变，从而破坏红黑树的性质，导致未定义行为。但值可以随便改，包括通过迭代器改。

其次，`std::map::operator[]` 的行为和 `std::map::at` 不同。前者如果键不存在，会创建一个新的元素，值为默认构造的 `V`；后者如果键不存在，会抛出 `std::out_of_range` 异常。因此，**绝对禁止用方括号去查找**，必须用 `std::map::find`、`std::map::contains` 来查找。此外，使用方括号时的“不存在则插入”性质会要求键值对中的值默认可构造，否则不能编译，但其他算法或成员方法依然可用。若想插入或修改，使用 `std::map::insert_or_assign` 更好一些。

最后，`std::map::emplace` 和 `std::map::try_emplace` 的行为不同：前者无论插入是否成功，都会去构造；而后者只有当插入成功（键不存在）时，才会去构造。也就是说，`std::map::try_emplace` 可以避免不必要的构造，从而提高性能。

## 多重集合、多重映射

这俩玩意依然是红黑树。内存模型、迭代器稳定性、异构查找、严格弱序的比较器、线程不安全、适用范围等都和 `std::set`、`std::map` 一样。但它们允许等价元素的重复，所以这就把许多行为彻底改写了。

首先，我们使用多重集合、多重映射的时候，往往查找时要的不是“第一个”，而是“全部”。那么这时候用 `find` 就不行，必须使用 `equal_range`，它返回一个区间，包含所有等价元素的迭代器。然后我们就可以遍历这个区间，处理所有等价元素。

```cpp
std::multiset<int> ms = {1, 2, 2, 3, 4};
auto [beg, end] = ms.equal_range(2); // 返回一个区间，包含所有等价元素的迭代器
for (auto it = beg; it != end; ++it) {
    std::cout << *it << " "; // 输出 2 2
}
```

但如果只想知道“有没有”，不想知道“有哪些”，那就用 `find` 也行。因为 `find` 返回的是第一个等价元素的迭代器，如果返回的是 `end`，说明没有；否则，说明有。不能 `count`，它会大规模遍历、偷吃性能，只有在你想知道“有多少个”等价元素时才用 `count`。

其次，这俩东西的插入操作是**永远成功**的：重复键一定允许插入，不会存在单集合、单映射的拒绝插入场景。所以，在实际业务逻辑中，我们不能通过返回值来判断“这是否首次出现”，必须使用 `count` 或者 `equal_range` 来判断“有多少个”等价元素。

再次，这东西不能用方括号和 `at` 来查找，因为它们的键不是唯一的，不能用一个键去唯一确定一个值。要插入，必须 `insert`；要修改，必须先 `equal_range`，找到具体的迭代器再改（当然只能改多重映射的值）。

最后，`erase` 也不一样：`erase(key)` 会删除所有等价元素；`erase(iterator)` 会删除指定迭代器指向的元素。

[^1]: 部分书籍允许根节点是红的。“根节点必须是黑的”这条性质要求完成插入操作后若根节点为红色则将其染黑，但实际这个操作确实可以延迟到删除操作时再进行，所以不是本质的要求。
