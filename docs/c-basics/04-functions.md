---
title: 函数
description: 定义与调用、形参/实参、递归、记忆化与迭代
---

# 函数

我们刚刚把所有的东西都堆在 `main()` 里面。这引发了一些问题：代码的可复用性不强，维护起来比较困难。能不能把相似的操作打包成一个整体，方便调用呢？这就是函数[^1]的作用。

## 定义函数

函数的定义包括函数名、参数列表、返回类型和函数体。基本结构如下：

```c
return_type function_name(parameter_list); // 函数原型

return_type function_name(parameter_list) {
    // function body
    return something;
} // 函数定义
```

其中，`return_type` 是函数的返回类型，`function_name` 是函数的名字，`parameter_list` 是函数的参数列表，函数体包含了函数的具体实现代码。

函数原型是函数的声明，类似前文中的“有一个人叫张三”。如果函数的定义在调用之前，函数原型可以省略；如果函数的定义在调用之后，必须提供函数原型，以便编译器知道函数的存在和参数类型。

`return_type` 可以是任何基本数据类型，也可以是结构体、指针等类型（但不能是数组）。如果函数不返回任何值，可以使用 `void` 作为返回类型。除非 `return_type` 是 `void`，否则函数必须使用 `return` 语句返回一个与返回类型匹配的值。

函数的参数列表可以为空，也可以包含多个参数，每个参数都需要指定类型和名称。

C 语言中有一个限制：不能在一个函数内部定义另一个函数，也就是说，函数不能嵌套定义。

一个函数可以在它之后被其他函数调用，也可以被自己调用（见[函数的递归调用](#recursion)）。函数的调用会将程序的执行流程转移到被调用函数的代码块中，执行完毕后再返回到调用点继续执行。

例如：

```c
#include <stdio.h>

int max(int, int); // 函数原型

int max(int a, int b) {
    return (a > b) ? a : b;
} // 函数定义

int main() {
    int x = 10, y = 20;
    int maximum = max(x, y);
    printf("最大值是: %d\n", maximum);
    return 0;
}
```

在这个例子中，定义了一个名为 `max` 的函数，它接受两个整数参数，并返回它们的最大值。然后在 `main` 函数中调用 `max` 函数，并将结果打印出来。

在这个例子中，我们一般把 `a` 和 `b` 称为**形参**（parameter），而把 `x` 和 `y` 称为**实参**（argument）。形参是函数定义中使用的变量名，而实参是函数调用时传递给函数的实际值。形参和实参在函数调用时会进行匹配，实参的值会被传递给形参，供函数体内使用。

<Exercise title="例 2.4.1（日期差：加强版）">

写一个程序，接受两个日期输入，计算两者之间差了多少天。考虑闰年问题。

- **输入**：空格分隔的六个整数：`y1`、`m1`、`d1`、`y2`、`m2`、`d2`，分别表示第一个日期的年份、月份和日期，以及第二个日期的年份、月份和日期。假设输入的日期都是合法的。
- **输出**：一个整数，表示两个日期之间的天数差。

提示：把判断闰年和计算日期差的功能封装成函数。这两个东西我们已经学会了，封装成函数就可以重复使用了。此外，把两个年份都和公元元年 1 月 1 日比较，是不错的思路。

<template #answer>

这个题目的答案如下：

```c
#include <stdio.h>

int is_leap_year(int year) {
    return (year % 4 == 0 && year % 100 != 0) || (year % 400 == 0);
}

int days_in_month(int year, int month) {
    int days[] = {0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
    if (month == 2 && is_leap_year(year))
        return 29;
    else
        return days[month];
}

int days_since_start(int year, int month, int day) {
    int total_days = 0;
    for (int y = 1; y < year; y++)
        total_days += is_leap_year(y) ? 366 : 365;
    for (int m = 1; m < month; m++)
        total_days += days_in_month(year, m);
    total_days += day;
    return total_days;
}

int main() {
    int y1, m1, d1, y2, m2, d2;
    scanf("%d %d %d %d %d %d", &y1, &m1, &d1, &y2, &m2, &d2);
    int days1 = days_since_start(y1, m1, d1);
    int days2 = days_since_start(y2, m2, d2);
    int difference = days2 - days1;
    difference = difference < 0 ? -difference : difference; // 取绝对值
    printf("%d\n", difference);
    return 0;
}
```

由此可见，用函数来编程，帮助我们省去了许多代码。使用函数把需要反复用的功能封装起来，代码的可读性和可维护性都大大提高了。

</template>

</Exercise>

## 函数的递归调用 {#recursion}

我们刚刚说过：函数可以被自己调用，这就是函数的递归调用。递归是一种解决问题的方法，它将一个问题分解为更小的子问题，直到达到最基本的情况，然后逐步返回结果。

比方说，这个东西就是一个递归：数列 $\{a_n\}$，其中 $a_0 = 1$，$a_1 = 1$，$a_n = a_{n-1} + a_{n-2}$。实际上这东西就是斐波那契数列。在计算机上的递归，和这个也差不多。

所以说，最朴素的递归可以这么写（以斐波那契数列为例）：

```c
int fibonacci(int n) {
    return fibonacci(n - 1) + fibonacci(n - 2);
}
```

但这个写法实际上是有问题的：什么时候终止呢？如果我们调用 `fibonacci(0)` 或者 `fibonacci(1)`，它们会继续调用 `fibonacci(-1)` 和 `fibonacci(-2)`，然后继续调用更小的负数，最终无限往下调用下去……

这东西是个死循环。

这是因为：

<Box type="theorem" title="定理 2.4.1（递归必须终止）" id="thm-recursion-termination">

递归必须有一个终止条件。

</Box>

<Box type="proof" title="证明">

见[定理 2.4.1](#thm-recursion-termination) 的证明。

好了，开个玩笑。上面这东西可以理解为一个归谬法：如果递归没有终止条件，那么它就会不断地往下递归，不会终止，产生无限递归问题。在数学上这会导致死循环从而没有意义，而在计算机上会导致程序崩溃。

</Box>

所以，一个健康的递归应该是这么写的（依然以斐波那契数列为例）：

```c
int fibonacci(int n) {
    if (n == 0 || n == 1)
        return 1; // 终止条件
    else
        return fibonacci(n - 1) + fibonacci(n - 2);
}
```

实际的递归也未必写在 `return` 里，写在外面也是正常的。

但这么做依然是相当朴素的。例如上题中，假如每次调用 `fibonacci(3)`，都会导致大量的重复计算。为了防止重复计算，往往利用空间换时间，用一个数组来存储已经计算过的结果：

```c
#include <stdio.h>

int fibonacci(int n, int memo[]) {
    if (n == 0 || n == 1)
        return 1; // 终止条件
    if (memo[n] != -1) // 如果已经计算过，直接返回结果
        return memo[n];
    memo[n] = fibonacci(n - 1, memo) + fibonacci(n - 2, memo); // 计算并存储结果
    return memo[n];
}

int main() {
    int n;
    scanf("%d", &n);
    int memo[1000]; // 假设 n ≤ 45，否则结果超出 int 范围
    for (int i = 0; i <= n; i++)
        memo[i] = -1; // 初始化数组
    printf("%d\n", fibonacci(n, memo));
    return 0;
}
```

或者干脆不用递归，使用更高效的迭代（Iteration）方法（实际换汤不换药）：

```c
#include <stdio.h>

int memo[500] = {0}; // 假设 n ≤ 45，否则结果超出 int 范围

void fib_iter(int n) {
    memo[0] = 1;
    memo[1] = 1;
    for (int i = 2; i <= n; i++) {
        memo[i] = memo[i - 1] + memo[i - 2];
    }
}

int main() {
    int n;
    scanf("%d", &n);
    fib_iter(n); // 先把表打出来
    printf("%d\n", memo[n]); // 可以任意多次复用，反正都是直接查表
    return 0;
}
```

由此可见，递归是“从大到小”，迭代是“从小到大”，但两者本质等价。递归的思路是直接的，代码是简洁的，但效率往往不算高，大家都是能不递归就不递归；迭代则相反，思路更难、代码复杂，但效率往往更高。一个人如果能轻松地把迭代和递归互转，那么他就掌握了这两种算法的精髓。

建立递归思维是非常困难的，但也是非常重要的。在实际生活中，很多问题都可以通过“分治—递归”的思路来解决：把大问题分成相似的小问题，解决这些小问题，然后把小问题的解合并成大问题的解。递归函数正是实现这种思路的有力工具。

<Exercise title="例 2.4.2（爬楼）">

有一栋楼有 $n$ 层，每次可以爬 1 层或者 2 层。问有多少种不同的方式可以爬到第 $n$ 层。

- **输入**：一个整数 $n$，表示楼层数。
- **输出**：一个整数，表示不同的爬楼方式的数量。

<template #answer>

如果设 $f(n)$ 为爬到第 $n$ 层的方式数，那么可以得到递推关系：$f(n) = f(n-1) + f(n-2)$，其中 $f(1) = 1$（显然），$f(2) = 2$（一次两层、两次一层）。这实际上是斐波那契数列的一个变种。于是，我们就可以这么写：

```c
int climbStairs(int n) {
    if (n == 1) return 1;
    if (n == 2) return 2;
    return climbStairs(n - 1) + climbStairs(n - 2);
}
```

当然这是我们之前所述的最朴素递归方法。请读者自行尝试使用记忆化递归或者迭代方法来优化这个程序。

</template>

</Exercise>

[^1]: `function` 其实应该翻译成“方法”会好一些。翻译成函数（数学上的“函数”就是这个词）总觉得不甚贴切。但我们沿用习惯：在 C 中称“函数”，在 C++ 中称“函数”或“成员函数”；“方法”这个叫法更多来自其他语言。
