---
title: 从C到C++的过渡（下）
description: 流式 I/O、控制流程、复合数据结构与函数的高级特性
---

# 从C到C++的过渡（下）

## C++的输入、输出、格式化

C++17 以前的输入输出是比较烦人的。从 C++20 引入 `std::format` 之后，C++ 的输入输出终于可以像 Python 一样方便了。不过我们讲的是 C++17，所以还是先讲讲 C++17 以前的输入输出。C++17 是迄今为止**最重要**的 C++ 版本，在不提及版本时默认指 C++17。

### 输入输出流

C++ 的输入输出是通过流（stream）来实现的：把数据看成正在流动的内容。输入输出流在头文件 `<iostream>` 中。

流可以是输入流（如 `std::cin`）或输出流（如 `std::cout`），它们分别对应标准输入（stdin）和标准输出（stdout）。流的操作符是 `<<` 和 `>>`，分别用于输出和输入。

```cpp
#include <iostream>

int main() {
    int age;
    std::cout << "Enter your age: "; // 输出提示信息
    std::cin >> age; // 从标准输入流读取整数
    std::cout << "You are " << age << " years old." << std::endl; // 输出结果
    return 0;
}
```

`std::endl` 是一个操纵符，其作用是输出一个换行符并刷新输出缓冲区，相当于先输出 `"\n"` 再执行 `std::flush`。所谓“缓冲区”，指的是输出流在输出数据时会先将数据存储在一个临时的内存区域（缓冲区）中，等到缓冲区满了或者遇到换行符时才会将数据真正输出到屏幕上。但需要注意，频繁刷新缓冲区会带来性能问题，因此在不需要立即输出的情况下，尽量避免使用 `std::endl`，而是使用 `"\n"` 来换行，或考虑其他的 IO 手段。

在此类输入输出中，如涉及运算，**必须使用括号**，否则会出现优先级错误的问题：

```cpp
std::cout << "两数之和为：" << (a + b) << std::endl; // 正确
```

当然，C 风格的输入输出没有被禁止，它们被定义在 `<cstdio>` 中，使用 `printf`、`scanf` 等函数。C++17 以前的输入输出流和 C 风格的输入输出函数各有优缺点：输入输出流更安全、更灵活，但性能较低；C 风格的输入输出函数性能较高，但不够安全。

关于混用：在默认的同步模式（`std::ios_base::sync_with_stdio(true)`）下，C 与 C++ 标准流是同步的，同一线程内按程序顺序混用 `printf` 和 `cout`，输出顺序通常是确定的，也不会因此死锁。真正需要避免混用的是：调用了 `sync_with_stdio(false)` 之后、在多线程中各自使用不同流、或者依赖未定义/未指定的求值顺序时。即使如此，为了可读性和性能，工程上仍建议统一使用一套 I/O；但不要把“混用”本身说成必然导致缓冲区混乱或死锁。

另外，`std::cin` 和 `std::cout` 是“对象”，不是“函数”，详见后续的面向对象编程章节。

在 C++ 中，除了 `std::cout`，还有 `std::cerr` 和 `std::clog` 两个标准流对象用于错误输出和日志输出。它们的用法和 `std::cin`、`std::cout` 类似，但有一些区别：

- `cout` 是**行缓冲**的，也就是缓冲到换行符或缓冲区满才输出，可以重定向到文件或其他设备（例如 `./program > file`），一般用于正常输出，关联的设备是标准输出设备（stdout）。
- `cerr` 是**无缓冲**的，也就是每次输出都会立即显示，不会缓冲，常用作错误信息的输出。其关联的设备也不是标准输出设备，而是标准错误设备（stderr）。重定向方式例如 `2> error.log`，其中 `2>` 表示重定向标准错误输出。
- `clog` 是**全缓冲**的，也就是缓冲区满才输出，可以重定向到文件或其他设备，一般用于日志信息的输出。虽然该流对象也关联标准错误设备（stderr），但其行为更像 `cout`。重定向方式同 `cerr`。

### 格式化输出

有时候，我们需要对输入输出进行一些格式化操作，例如设置小数点位数、对齐方式等。除了使用 `printf` 的格式化字符串外，C++ 提供了一些操纵符（manipulator）来实现这些功能，这些操纵符被定义在 `<iomanip>` 中。常用的操纵符有：

- `std::setw(n)`：设置输出宽度为 `n`，不足部分用空格填充；
- `std::setprecision(n)`：设置浮点数的输出精度为 `n` 位；
- `std::fixed`：和 `std::setprecision(n)` 配合使用，保证小数位数为定长的 `n` 位；
- `std::scientific`：以科学计数法格式输出浮点数；
- `std::left`、`std::right`、`std::internal`：设置输出对齐方式，分别为左对齐、右对齐和内部对齐；
- `std::hex`、`std::dec`、`std::oct`：设置整数的输出进制，分别为十六进制、十进制和八进制；
- `std::boolalpha`、`std::noboolalpha`：设置布尔值的输出格式，分别为 `true`/`false` 和 `1`/`0`。

我们可以使用这些操纵符来格式化输出一个表格：

```cpp
#include <iostream>
#include <iomanip> // 引入操纵符库

int main() {
    std::cout << std::left << std::setw(10) << "Name" << std::setw(5) << "Age" << std::setw(10) << "GPA" << std::endl;
    std::cout << std::left << std::setw(10) << "Alice" << std::setw(5) << 20 << std::setw(10) << std::fixed << std::setprecision(2) << 3.5 << std::endl;
    std::cout << std::left << std::setw(10) << "Bob" << std::setw(5) << 22 << std::setw(10) << std::fixed << std::setprecision(2) << 3.8 << std::endl;
    return 0;
}
```

当然这个还是太冗繁了。用过这些东西，就会感觉 C++20 的 `std::format` 是多么的方便了。

### 清洗输入

对于确定数量的干净输入，即空格或换行符分隔、无其他分隔符（如逗号）的输入，直接 `std::cin` 就行：

```cpp
int a, b, c;
// 假设输入格式为：1 2 3
std::cin >> a >> b >> c; // 读入三个整数
```

对于不确定数量的干净输入，可以使用循环：

```cpp
int x;
while (std::cin >> x) { // 读入直到 EOF 或错误
    // 处理 x
}

// 或者使用 std::cin.eof()、std::cin.fail() 等方法判断输入状态
while (!std::cin.eof()) {
    std::cin >> x;
    if (std::cin.fail()) {
        // 处理输入错误
        break;
    }
    // 处理 x
}
```

如果遇到脏输入，情况就复杂得多了。这里给出两种手段：字符串流，以及用 `std::cin` 的“偷看”功能。

字符串流是最通行的手段，它的原理是：先把整行输入读入一个字符串，然后再用字符串流来处理这个字符串。这样就可以使用 `std::getline` 来读取每个分隔符之间的内容了。

```cpp
#include <iostream>
#include <sstream>
#include <string>

int main() {
    // 假设输入是 1,2,3，我们要以逗号为分隔符读取每个数字
    std::string line;
    std::getline(std::cin, line); // 读取整行输入
    std::istringstream iss(line); // 将整行输入放入字符串流中
    std::string token;
    while (std::getline(iss, token, ',')) { // 以逗号为分隔符读取每个 token
        int number = std::stoi(token); // 将字符串转换为整数
        std::cout << number << std::endl; // 输出每个数字
    }
    return 0;
}
```

或者用“偷看”方法：

```cpp
#include <cstdio>
#include <iostream>

int main() {
    int x;
    int c;
    while (std::cin >> x) { // 读入整数
        std::cout << "Read integer: " << x << std::endl;
        c = std::cin.peek(); // “偷看”下一个字符；用 int 接收，便于和 EOF 比较
        if (c == ',') // 如果是逗号，说明还有下一个整数
            std::cin.ignore(); // 忽略下一个字符（即逗号）
        else if (c == '\n' || c == EOF) // 如果是换行符或 EOF，说明输入结束
            break;
        else { // 如果是其他字符，说明输入格式错误
            std::cerr << "Invalid input format!" << std::endl;
            break;
        }
    }
    return 0;
}
```

“偷看”比字符串流更好理解，但完全是特解。字符串流比偷看要通用。如果输入格式复杂，建议使用字符串流。当然，感觉不如 C++20 的 `std::ranges` 和 `std::format` 方便。

## 控制程序的执行流程

这个没什么好说的，和 C 语言完全一样，除了 `switch` 语句的 `case` 标签可以使用常量表达式（`constexpr`）而不仅仅是整数常量表达式。

但 `if` 的功能变多了，接下来分别说明。`for` 的功能也变多了，会在之后的 STL 容器中介绍。此外，这里还会介绍一种新的“循环”，即折叠表达式，在后续的泛型编程章节中详细介绍。

### if初始化

除了传统的 `if` 写法，下面这个写法也可以：

```cpp
if (int x = get_value(); x > 0) {
    // 使用 x
}
```

`if` 初始化语句中的变量只在 `if` 及其分支中可见，这样可以避免变量泄漏到外层作用域。

### 编译期if

C++17 引入了 `if constexpr` 语句，它允许在编译期根据条件选择性地编译代码块。与普通的 `if` 语句不同，`if constexpr` 的条件必须是一个编译期常量表达式（`constexpr`），并且在编译时会根据条件的真假来决定是否编译相应的代码块。

```cpp
#include <iostream>
#include <type_traits>

template <typename T>
void foo(T value) {
    if constexpr (std::is_integral_v<T>) {
        std::cout << "整数: " << value << std::endl;
    } else {
        std::cout << "不是整数" << std::endl;
    }
}

int main() {
    foo(1);
    foo(1.5);
    return 0;
}
```

这个特性在模板编程中非常有用，可以让编译器在编译期选择正确的代码路径，从而避免不必要的运行时开销。

## 复合数据结构

### 结构体和联合体

这里和 C 也基本一样，但不需要多写一个 `typedef`（或 `struct`）了。C++ 中，结构体和联合体的定义可以直接使用类型名，而不需要额外的 `typedef` 声明。例如：

```cpp
#include <iostream>

struct Point {
    int x;
    int y;
};

int main() {
    Point p1; // 直接使用类型名 Point 定义变量 p1
    p1.x = 1;
    p1.y = 2;
    std::cout << p1.x << ", " << p1.y << std::endl;
    return 0;
}
```

联合体也类似。

### 枚举类型

C++11 引入了强类型枚举（scoped enumeration），使用关键字 `enum class` 来定义。强类型枚举具有以下特点：

- 枚举成员具有自己的作用域，避免了命名冲突；
- 枚举成员的类型是枚举类型本身，而不是整数类型；
- 可以指定枚举类型的底层类型，默认是 `int`。

之所以不讲 C 的传统枚举，是因为传统枚举功能实在有限，且容易出错。

强枚举可以这么写：

```cpp
#include <cstdint>

enum class Color : std::uint8_t { RED, GREEN = 5, BLUE };
```

这定义了一个枚举 `Color`，其底层类型为 `std::uint8_t`，枚举成员为 `RED`、`GREEN` 和 `BLUE`。其中，`GREEN` 的值被显式指定为 5，而 `RED` 和 `BLUE` 的值分别为 0 和 6（因为 `BLUE` 是在 `GREEN` 之后定义的）。

调用枚举，必须使用作用域限定符：

```cpp
#include <cstdint>

enum class Color : std::uint8_t { RED, GREEN = 5, BLUE };

int main() {
    Color c = Color::RED; // 使用作用域限定符访问枚举成员
    [[maybe_unused]] int value = static_cast<int>(c); // 将枚举类型转换为整数类型，不再接受隐式转换
    return 0;
}
```

可以看出，这种枚举有类型安全性，也有作用域隔离。

枚举作为一个数据类型很“笨”，不仅没有任何方法，也不能进行运算，唯一的作用是定义一组常量，便于阅读；此外，在 `switch` 语句中用得较多，因为编译器会帮忙检查是否覆盖了所有枚举值。

### 数组

C++ 风格的数组在 STL 中定义，分为静态（编译时确定）和动态（运行时确定）两种。

#### 静态数组 array

静态数组固定在栈上，大小在编译时确定，类似不开 VLA 的 C 数组。

```cpp
#include <array>

int main() {
    std::array<int, 5> arr = {1, 2, 3, 4, 5}; // 定义一个包含 5 个整数的静态数组
    [[maybe_unused]] int a = arr[0]; // 访问数组元素
    [[maybe_unused]] int b = arr.at(0); // 更建议的写法
    return 0;
}
```

这东西的实现和 C 风格数组相似，但一个重要的区别是：它是一个复杂类，而不是基本类型，有很多方法能够操作；另一个重要的区别是，在作为函数参数传递时，它**不会退化**为指针，从而避免了信息丢失的问题。

也就是说：

```cpp
#include <array>
#include <iostream>

void foo(std::array<int, 10> arr) {
    std::cout << arr.size() << std::endl; // 可以获取数组的大小
}

void bar(int arr[10]) {
    std::cout << sizeof(arr) / sizeof(arr[0]) << std::endl; // 这里会输出错误的结果，因为 arr 退化为指针
}
```

这些方法会在 STL 容器中详细介绍。

#### 动态数组 vector

动态数组固定在堆上，大小在运行时确定。底层实现是：划分一块连续的内存空间，开头是一个指针，指向这块内存空间；然后在这块内存空间中存储数据。如果向其中添加元素，可能会导致内存空间不够用，此时就会重新分配一块更大的内存空间，并将原来的数据拷贝过去。STL 中的 `std::vector` 就是动态数组的实现。

```cpp
#include <vector>

int main() {
    std::vector<int> vec = {1, 2, 3, 4, 5}; // 定义一个包含 5 个整数的动态数组
    vec.push_back(6); // 在数组末尾添加一个元素
    [[maybe_unused]] int a = vec[0]; // 访问数组元素
    [[maybe_unused]] int b = vec.at(0); // 更建议的写法
    vec.pop_back(); // 删除数组末尾的元素
    [[maybe_unused]] auto size = vec.size(); // 获取数组的大小
    return 0;
}
```

使用 vector 能够避免和 C 一样用 `malloc` 和 `free` 来直接操作内存，省心省力。关于 vector 的更多用法和性能问题，STL 容器中会详细介绍。

#### 字符串 string

C++ 风格的字符串是 `std::string`，它是一个复杂类，提供了丰富的字符串操作方法。C++ 风格的字符串可以动态增长，底层实现类似于动态数组。它的使用方法如下：

```cpp
#include <iostream>
#include <string>

int main() {
    std::string str = "Hello, World!"; // 定义一个字符串
    str += " How are you?"; // 字符串拼接
    [[maybe_unused]] char c = str[0]; // 访问字符串中的字符
    [[maybe_unused]] char d = str.at(0); // 更建议的写法
    std::cout << str << std::endl; // 输出字符串
    std::cout << str.size() << std::endl; // 获取字符串长度
    std::cout << str.substr(0, 5) << std::endl; // 获取子字符串，从索引 0 开始，长度为 5
    std::cout << str.find("World") << std::endl; // 查找子字符串，返回索引位置，如果未找到则返回 std::string::npos
    str.replace(7, 5, "C++"); // 替换子字符串，从索引 7 开始，长度为 5，替换为 "C++"
    str.erase(5, 7); // 删除子字符串，从索引 5 开始，长度为 7
    str.clear(); // 清空字符串
    return 0;
}
```

这些方法在 STL 容器中也会详细介绍。

## C++函数的高级特性

C++ 相比 C 的函数有许多扩展特性。基本的定义方式其实没变，并加了一个返回值后置的写法：

```cpp
type function_name(parameter_list) {
    // 函数体
}

auto function_name(parameter_list) -> return_type {
    // 函数体
}
```

这两个写法的含义是一样的。

### 函数的重载

函数重载是 C++ 中的一个重要特性，它允许我们定义多个同名的函数或运算符，但它们的参数列表不同。写一个例子就好了：

```cpp
int add(int a, int b) {
    return a + b;
}
float add(float a, float b) {
    return a + b;
}
struct v2d { float x; float y; };
v2d add(v2d a, v2d b) {
    return {a.x + b.x, a.y + b.y};
}
```

以上代码就是重载的一个鲜活实例。我们重载了加法函数，使得它可以用于整数、浮点数和二维向量的加法操作。合适的重载可以使代码更简洁、更易读。在调用时，编译器会根据传入的参数类型来选择合适的函数进行调用，从而实现多态性。

不能仅通过返回类型来区分重载函数。在重载函数时，必须通过参数类型或数量的不同来区分不同的函数。

### 运算符重载

函数重载有一个特殊情形：运算符重载。这是因为，C++ 将部分运算符视作函数的特殊形式，因此可以对这些运算符进行重载，使其能够作用于自定义类型。

```cpp
struct v2d { float x; float y; };

v2d operator+(const v2d& a, const v2d& b) {
    return {a.x + b.x, a.y + b.y};
}

int main() {
    v2d p1 = {1.0f, 2.0f};
    v2d p2 = {3.0f, 4.0f};
    v2d p3 = p1 + p2; // 使用重载的加法
    return 0;
}
```

以上代码重载了加法运算符，使得我们可以直接使用 `+` 来对两个 `v2d` 类型的对象进行加法操作，而不需要调用一个专门的函数。这种方式使得代码更直观、更符合数学表达式的习惯。

### C++函数的编译原理

C++ 函数之所以支持重载，是因为其编译原理与 C 不同。C 编译时，符号表中只记录函数名。而 C++ 编译时，符号表中记录了函数名和参数类型等信息，这样就可以区分同名的函数。编译器在编译时会根据函数调用的上下文来选择合适的重载函数进行调用。

例如，假设我们有以下两个函数：

```cpp
int add(int a, int b);
double add(double a, double b);
```

这个函数在 C 中是不允许的，因为函数名称相同，编译器不能区分它们，会报错“冲突声明”。但是在 C++ 中是允许的，因为编译器会对函数名称进行修饰，生成不同的符号名，例如：

```asm
call _Z3addii  # 对应 int add(int, int)
call _Z3adddd  # 对应 double add(double, double)
```

上述代码中，`_Z3addii` 和 `_Z3adddd` 分别是两个 `add` 函数的修饰名称，包含了参数类型的信息，从而使得编译器能够区分它们。但是我们发现一个问题：函数的返回值是不参与名称修饰的，这意味着如果两个函数只有返回值类型不同，而参数列表相同，那么它们仍然会冲突，编译器会报错。

但这就会导致一个问题：如果我们需要在 C++ 中调用 C 语言的函数怎么办？因为 C 语言不支持名称修饰，而 C++ 支持名称修饰，这就会导致链接错误。为了解决这个问题，C++ 提供了 `extern "C"` 关键字，它告诉编译器按照 C 语言的方式来处理函数名称，从而避免名称修饰。例如：

```cpp
extern "C" {
    void c_function(int a);
}
```

这里的 `extern "C"` 告诉编译器，`c_function` 是一个 C 语言函数，编译器不会对其名称进行修饰，从而可以在 C++ 中正确调用 C 语言的函数。当然，这也会有所牺牲，在该块中的函数和变量不能使用 C++ 的特性，例如函数重载、命名空间等。

### 函数的默认参数值

C++ 允许在函数声明中为参数提供默认值，这样在调用函数时可以省略这些参数。默认参数值必须从右向左依次提供，也就是说，如果一个参数有默认值，那么它右边的所有参数也必须有默认值。例如：

```cpp
#include <iostream>
#include <string>

void print_message(const std::string& message, int times = 1) {
    for (int i = 0; i < times; ++i) {
        std::cout << message << std::endl;
    }
}

int main() {
    print_message("Hello");    // 输出一次 "Hello"
    print_message("Hello", 3); // 输出三次 "Hello"
    return 0;
}
```

这个例子中，函数 `print_message` 的第二个参数 `times` 有一个默认值 1，因此在调用时可以省略该参数，规范名称是“缺省”参数值。

而在函数声明和定义分离的情况下，默认参数值只能在函数声明中指定，而不能在函数定义中指定。例如：

```cpp
#include <iostream>
#include <string>

void greet(const std::string& name = "Guest"); // 函数声明
void greet(const std::string& name) { // 函数定义
    std::cout << "Hello, " << name << "!" << std::endl;
}
```

### 匿名函数（闭包）

C++ 允许使用匿名函数（闭包），也称为 lambda 表达式。匿名函数是一种没有名称的函数，可以在需要函数对象的地方直接定义和使用；它们可以定义在其他函数里面，可以捕获外部变量，也可以作为参数传递给其他函数。

```cpp
int main() {
    auto add = [](int a, int b) { return a + b; }; // 定义一个匿名函数并赋值给变量 add
    [[maybe_unused]] int result = add(3, 4); // 调用匿名函数，result 的值为 7
    return 0;
}
```

可以看出，匿名函数分三部分：

- 捕获列表（capture list）：用方括号 `[]` 包围，指定匿名函数可以访问的外部变量。如果写成 `[=]`，表示按值捕获所有外部变量；如果写成 `[&]`，表示按引用捕获所有外部变量；也可以指定具体的变量，例如 `[x, &y]` 表示按值捕获 `x`，按引用捕获 `y`。
- 参数列表（parameter list）：用圆括号 `()` 包围，指定匿名函数的参数。这里可以当成普通函数的参数列表来使用。
- 函数体（function body）：用花括号 `{}` 包围，包含匿名函数的具体实现。

匿名函数的类型是特殊的。每一个匿名函数都是一个独一无二、不可命名、由编译器生成的闭包。这个闭包会重载括号 `()` 运算符，使得闭包对象可以像普通函数一样被调用。因此，这是一个确定的类型，但这个类型不能命名、不能写出。匿名函数不是函数指针（但不捕获外部变量的匿名函数可以转换为函数指针），也不是函数引用。

例如下列代码：

```cpp
auto lambda = [](int x) { return x * x; };
```

其类型实际上类似于：

```cpp
class __lambda_unique_name {
public:
    int operator()(int x) const { return x * x; }
};
```

但是你永远不能直接写出这个类名，它是不可以访问的。

匿名函数在 STL 中有极为重要的作用，尤其是在算法中作为回调函数使用。它们可以让代码更简洁、更灵活，避免了定义额外的函数或类。

有时候，我们需要存储或传递匿名函数对象，这时候可以使用 `std::function` 来包装匿名函数。`std::function` 是一个通用的函数封装器，可以存储任何可调用对象，包括普通函数、成员函数、函数指针和匿名函数。例如：

```cpp
#include <functional>

int main() {
    std::function<int(int, int)> func = [](int a, int b) { return a + b; };
    [[maybe_unused]] int result = func(3, 4); // 调用匿名函数，result 的值为 7
    return 0;
}
```

但这个东西不是匿名函数本身的类型，它是一个通用的函数封装器，因此有类型擦除的开销，并且会有额外的内存分配和释放开销，所以请谨慎使用。

实际上如果 Lambda 表达式不捕获任何外部变量，我们完全可以直接转成函数指针传递：

```cpp
#include <iostream>

using FuncPtr = int(*)(int); // 定义一个函数指针类型
FuncPtr func = [](int x) { return x * x; }; // 将 Lambda 表达式转换为函数指针
int main() {
    std::cout << "Result: " << func(5) << std::endl; // 调用函数指针并输出结果
    return 0;
}
```

C++14 还允许泛型 Lambda，参数可以用 `auto`：

```cpp
auto add = [](auto a, auto b) { return a + b; };
```
