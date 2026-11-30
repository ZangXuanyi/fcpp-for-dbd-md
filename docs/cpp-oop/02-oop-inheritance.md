---
title: 面向对象编程（下）
description: 封装与友元、继承、虚方法、虚函数表、抽象类与虚继承
---

# 面向对象编程（下）

## 类的封装和友元

### 封装

在面向对象编程时，有的时候我们希望写好的类只暴露对应的接口，不暴露其实现细节，这样调用者就只能通过指定的方法来访问和修改类的属性，而不能直接访问和修改类的内部状态。这种机制被称为**封装**。

封装分两部分：`getter` 和 `setter`。前者用于获取类的属性值，后者用于设置类的属性值。通过封装，我们可以控制对类属性的访问权限，从而保护类的内部状态不被随意修改。

<Box type="remark">

`getter` 和 `setter` 来自 C#：

```csharp
public class MyClass {
    public int MyProperty { get; set; }          // 自动实现的属性
    public int MyProperty2 { get; private set; } // 只读属性
}
```

这样就实现了封装，同时又不失优雅。C++ 中没有这个优雅的语法，因此我们只能手动实现。

</Box>

```cpp
#include <algorithm>

class BankAccount {
    int balance;
public:
    BankAccount(int initialBalance) : balance(initialBalance) {} // 构造函数
    int getBalance() const { return balance; } // getter
    void deposit(int amount) { // setter
        balance += std::max(amount, 0); // 只允许存入非负金额
    }
    void withdraw(int amount) { // setter
        if (amount > 0 && amount <= balance) {
            balance -= amount; // 只允许取出不超过余额的金额
        }
    }
};
```

这样可以阻止外部直接修改余额，只能通过存款和取款方法来操作余额。

### 友元

友元函数是封装的例外，允许绕过封装、访问类的私有属性和方法。

```cpp
#include <iostream>

class MyClass {
    int privateData;
public:
    MyClass(int data) : privateData(data) {}
    friend void printPrivateData(const MyClass& obj); // 声明友元函数
};

void printPrivateData(const MyClass& obj) {
    std::cout << obj.privateData << std::endl; // 可以访问私有成员
}
```

友元函数不是类的成员函数；它可以是全局函数，也可以是另一个类的成员函数。友元函数可以在类外定义，也可以直接在类内定义（此时它是隐式 `inline` 的）；常见做法是类内声明、类外定义。一般很少用到友元函数，因为它破坏了类的封装性。但有些时候友元函数在频繁访问类的私有属性时可以简化代码，或者在实现某些操作时更方便。

## 类的继承

继承是面向对象编程的重要特性。它允许我们创建一个子类（也叫派生类），该子类可以继承父类（也叫基类）的属性和方法，从而实现代码的重用和扩展。子类可以添加新的属性和方法，也可以重写父类的方法，以实现不同的行为。父类和子类的关系是，“子类是父类的一个特例”，或者说“子类是父类”，比如“男人和女人都是人”，所以男人和女人都可以继承“人类”，但不能写成“女人类”继承“男人类”，反过来也一样，因为男人不是女人，女人也不是男人。

### 继承的基本语法

继承的基本语法如下：

```cpp
class Base {
    // ...
};
class Derived : public Base { // 继承 Base 类
    // ...
};
```

这是 `public` 继承，表示子类可以访问父类的 `public` 和 `protected` 成员，但不能访问父类的 `private` 成员。除此之外，还有 `protected` 继承和 `private` 继承：`protected` 继承会把父类的 `public` 和 `protected` 成员在子类中变成 `protected`；`private` 继承会把它们变成 `private`。父类的 `private` 成员始终不可直接访问。

必须说明，以下两种代码是不过编译的：

```cpp
class Base;
class Derived : public Base { /* ... */ }; // 错误：Base 类未定义
```

```cpp
class Base { /* ... */ };
class Derived : public Base; // 错误：声明时不能继承
```

前一个代码仅声明父类 `Base`，但没有定义它，这样的类型是“不完整的”，C++ 规定不能继承一个不完整的类，因为编译器需要知道父类的完整定义才能正确地生成子类的代码。后一个代码定义了父类，并试图对子类进行前向声明，但 C++ 规定仅声明时不能继承，因为继承关系是在类定义时（而不是在声明时）明确指定。

继承时，除构造函数、析构函数、赋值运算符等特殊成员外，子类会继承父类的成员函数；子类也可以有自己的新属性和方法，还可以删除父类的某些方法：

```cpp
class Shape {
public:
    double area;
    double calc() { return area; }
    double foo() { return 0; }
};

class Circle : public Shape {
public:
    double radius;
    Circle(double r) : radius(r) {
        area = 3.14 * radius * radius; // Circle 类可以访问 Shape 类的 area 属性
    }
    double foo() = delete; // 在 Circle 作用域内把 foo 标记为 deleted
};

int main() {
    Circle c(1.0); // 创建一个 Circle 对象 c
    c.area = 3.14; // Circle 对象 c 继承了 Shape 类的 area 属性
    c.calc();      // Circle 对象 c 继承了 Shape 类的 calc() 方法
    // c.foo();    // 编译错误：Circle::foo 是 deleted
    return 0;
}
```

这里的 `= delete` 只是让 `Circle::foo` 参与重载决议时被选中就报错，并**隐藏**基类的 `Shape::foo`；它并没有把 `Shape::foo` 从基类里删除。通过 `Shape& s = c; s.foo();` 仍然可以调用基类版本。

### 子类的构造和析构

当一个子类被构造时，会按以下固定顺序执行：

1. 分配足够的内存空间。
2. 调用基类的构造函数。除非基类有默认构造函数，否则必须在子类中显式指明调用哪一个构造函数。
3. 按类中声明的顺序，初始化子类的各成员对象。
4. 执行子类的构造函数体。

因此，写成代码应该是这样的：

```cpp
#include <iostream>

class Base {
public:
    Base(int x) { std::cout << "Base constructor with x=" << x << std::endl; }
};

class Member {
public:
    Member() { std::cout << "Member constructor" << std::endl; }
};

class Derived : public Base {
    Member m;
public:
    Derived(int x) : Base(x) { // 显式调用基类的构造函数
        std::cout << "Derived constructor" << std::endl;
    }
};

int main() {
    Derived d(5); // 创建 Derived 对象 d
    // 输出：
    // Base constructor with x=5
    // Member constructor
    // Derived constructor
    return 0;
}
```

这里 `Derived(int x) : Base(x)` 是必须的，因为 `Base` 类没有默认构造函数，所以必须显式调用它的构造函数。如果基类有多个构造函数，选择一个合适的构造函数来调用即可。

子类的析构过程则与构造严格相反：

1. 执行子类的析构函数体。
2. 按类中声明顺序的逆序，析构子类的各成员对象。
3. 调用基类的析构函数。
4. 释放内存空间。

### 虚方法及其重写

有的时候，希望子类继承父类的方法时，能根据子类的实际情况来重写父类的方法，这时就需要使用**虚方法**。虚方法是指在父类中声明为 `virtual` 的方法，它允许子类重写该方法，从而实现多态性。多态性是面向对象编程的核心特性之一，它允许我们在运行时根据对象的实际类型来调用相应的方法，从而实现灵活的代码设计。

```cpp
class Shape {
public:
    virtual double area() const = 0; // 纯虚方法，表示该方法必须在子类中实现
    virtual ~Shape() {} // 一旦有了虚方法，就必须手动指定虚析构函数
};

class Circle : public Shape {
    double radius;
public:
    Circle(double r) : radius(r) {}
    double area() const override { // 重写父类的 area() 方法
        return 3.14 * radius * radius;
    }
};

class Rectangle : public Shape {
    double width, height;
public:
    Rectangle(double w, double h) : width(w), height(h) {}
    double area() const override { // 重写父类的 area() 方法
        return width * height;
    }
};

int main() {
    Circle c1(5.0);
    [[maybe_unused]] double c1a = c1.area(); // 静态绑定/编译时多态

    Shape* s1 = new Circle(5.0);
    [[maybe_unused]] double s1a = s1->area(); // 动态绑定/运行时多态
    delete s1;
    return 0;
}
```

被重写的方法必须是虚的，否则子类的方法会隐藏父类的方法，而不是重写它。虚方法的声明中可以使用 `override` 关键字，表示该方法是对父类虚方法的重写，这样编译器会检查是否正确地重写了父类的方法。

特别注意：当一个类有虚方法时，通常应把析构函数声明为虚的。如果一个类不继承自有虚析构函数的基类（包含两种类型：一是没有继承任何类，二是继承自一个没有虚析构函数的类），且有虚方法，且不手动定义析构函数时，编译器**不会生成**一个虚的析构函数。此时，当我们通过父类指针删除子类对象时，子类的析构函数不会被调用，从而导致资源泄漏或未定义行为。但如果某个类继承自一个有虚析构函数的类，那么它的析构函数会自动成为虚的，即使没有显式声明。

这个设计的原因是，C++ 的设计哲学是“你不付出就不需要”（You don't pay for what you don't use）。虚函数需要额外的内存开销（虚函数表指针 vptr）和运行时开销。如果将虚方法的存在与析构函数的虚属性强行绑定，会导致所有包含虚函数的类的对象体积变大，而很多情况下用户并不需要通过基类指针来删除派生类对象，因此编译器不会自作主张。

### 虚函数表

虚函数表是 C++ 用来管理虚方法的一种机制，是运行时多态的核心，和编译时多态有根本区别。

虚函数表实际上是一个函数指针数组，它在编译时生成。如果一个类声明了虚函数，编译器会在该类的每一个对象中隐式插入一个名为“虚函数表指针”的成员变量，即 `vptr`。这个指针会占用额外的内存空间。在对象构造时，构造函数会自动将 `vptr` 指向该类的虚函数表。虚函数表中存储了该类的虚函数的地址。当我们通过基类指针调用虚函数时，程序会通过 `vptr` 找到虚函数表，根据函数的固定偏移量找到对应的函数指针，从而调用实际的函数。这种查表—调用的机制确保了即使使用基类指针，程序也能在运行时动态找到并执行属于实际对象类型的正确虚函数。

虚函数表虽然实现了运行时多态，但伴随着性能和设计上的代价。最主要的瓶颈就是运行时的性能开销：通过基类指针进行的虚调用通常不能内联（一种编译时优化），每次调用又需要 `vptr` 和虚函数表的两次寻址，导致程序性能变差。此外还会导致内存的占用增加。

编译时多态则与运行时多态不同，因为编译时就知道特定实例的静态类型，所以完全可以通过对象的调用进行去虚拟化优化。例如上述虚方法的实例中，`Circle c1(5.0);` 的静态类型是 `Circle`，所以编译器可以直接将 `c1.area()` 优化为 `3.14 * 5.0 * 5.0`，而不需要通过虚函数表查找。此时，虚函数表开销不存在。

在 C++ 中，类是否包含虚函数应取决于一个类的设计用途，而不是为了性能考量。“因为这段代码没用到多态，所以基类不该有虚函数”是倒果为因。实际上，将一些方法设计为虚的，可以保障未来所有通过基类指针调用的场景绝对正确，因此千万不要为了“优化”而去掉 `virtual` 关键字，因为这种情况往往是好心办坏事。

此外，虚函数表也可以解释为什么我们在构造或析构期间，运行时多态“只到当前层”。在构造或析构函数内部调用虚函数时，对象的动态类型就是**当前正在构造或析构的那一层**：构造时先基类、后派生类，析构时先派生类、后基类。`vptr` 在每一层构造/析构开始时被设置为该层对应的虚函数表，因此调用的是当前层的版本，而不是最终派生类的 override。它不是“静态决议到基类”：如果当前层是派生类，调用的就是派生类版本；只是不会“越过”当前层去调用更派生的版本。

### 抽象类（接口）

抽象类和接口是面向对象编程中的重要概念。在 C++ 中，接口是抽象类的一个特例。

抽象类，又被叫做“IsA”，用于定义**本质**，通常用于被多个子类继承，如“人类”是“男人”和“女人”的抽象类。只要类包含至少一个纯虚函数，它就是抽象类。

接口，又被叫做“约定”“CanDo”，用于定义**能力**，它关注一个类“能做什么”，而不关心数据来源。一个类即使属于不同的继承体系，只要实现了同一个接口，就能用相同的方式调用其能力。一个接口类要求它不存在任何成员变量，且所有方法都是 `public` 的虚方法。

在 C++ 中，接口常用于多重继承。C++ 允许一个类继承自多个父类，这种机制被称为多重继承。通过多重继承，一个子类可以同时继承多个父类的属性和方法，从而实现更复杂的对象模型。

例如说，假设我们要设计一个“动物”类，并要求“动物”有“会叫”的能力，且能够被画出来：“会叫”是“动物”的一部分，而“能画出来”可以和“动物”无关。因此，设计抽象类、接口与多重继承的子类如下列代码所示：

```cpp
#include <iostream>
#include <string>

class Animal {
private:
    std::string name;
public:
    Animal(const std::string& name) : name(name) {}
    std::string getName() const { return name; }

    virtual void makeSound() const = 0; // 纯虚函数，表示动物会叫
    virtual ~Animal() {} // 虚析构函数
};

class IDrawable { // 一般接口用 I 开头，表示这个是 Interface
public:
    virtual void draw() const = 0; // 纯虚函数，表示能画出来
    virtual ~IDrawable() = default; // 虚析构函数，仅为了析构安全
};

class Cat : public Animal, public IDrawable { // 多重继承
public:
    Cat(const std::string& _name) : Animal(_name) {}

    void makeSound() const override { // 重写 Animal 的 makeSound() 方法
        std::cout << getName() << " says Meow!" << std::endl;
    }

    void draw() const override { // 重写 IDrawable 的 draw() 方法
        std::cout << "Drawing a cat..." << std::endl;
    }
};

int main() {
    Cat cat("cat");
    cat.makeSound();
    cat.draw();
    return 0;
}
```

### 虚继承

虚继承是 C++ 中为了解决多重继承中“菱形继承”问题的方法：一个类同时继承自两个父类，而这两个父类又继承自同一个祖先类，这样会导致子类中存在两个祖先类的副本，从而引发二义性和资源浪费的问题。虚继承通过在继承时使用 `virtual` 关键字，确保在继承链中只有一份祖先类的实例，从而避免了菱形继承问题。

```cpp
#include <iostream>

class A {
public:
    void show() { std::cout << "A" << std::endl; }
};
class B : virtual public A { // 虚继承 A
public:
    void showB() { std::cout << "B" << std::endl; }
};
class C : virtual public A { // 虚继承 A
public:
    void showC() { std::cout << "C" << std::endl; }
};
class D : public B, public C { // D 继承 B 和 C
public:
    void showD() { std::cout << "D" << std::endl; }
};

int main() {
    D d;
    d.show();
    d.showB();
    d.showC();
    d.showD();
    return 0;
}
```

这种多重继承使用时必须慎之又慎。
