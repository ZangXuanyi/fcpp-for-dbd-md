---
layout: home
titleTemplate: false

hero:
  name: C++基础能力手册
  text: 从开发环境到算法基础
  tagline: 一本讲清楚「为什么」的 C/C++ 讲义
  actions:
    - theme: brand
      text: 从第 1 章开始
      link: /setup/
    - theme: alt
      text: 章节目录
      link: '#章节目录'

features:
  - title: 从环境到工程
    details: 不只教语法：从 IDE 与编译器怎么配合讲起，一路讲到 CMake、XMake、Meson 与包管理。
  - title: 语言细节讲透
    details: 内存模型、指针、对象生命周期、模板与 STL，尽量把「为什么这样设计」说清楚。
  - title: 算法落在代码上
    details: 复杂度分析、精确与近似算法、树与图、排序与搜索，配可运行的 C++ 示例。
  - title: 开放与协作
    details: 文字与插图以 CC BY 4.0 发布，站点代码以 AGPL-3.0 发布；每页底部都可以用 GitHub 账号评论。
---

## 关于本书

这本书面向已经会一点编程、想把 C/C++ 真正学扎实的读者。它从准备开发环境开始，依次经过 C 语言、C++ 的语言特性与标准库、多线程、构建系统与包管理，最后落到算法基础。每一部分都尽量回答两个问题：**它在解决什么问题**，以及**为什么是这样设计的**。

书中的代码以 C++ 为主，早期章节为了讲清底层机制会使用 C。示例可以在本地直接编译运行；遇到依赖第三方库的地方，会说明怎么用包管理器装好。

> **全书已迁移上线。** 第 1–10 章均已转换为 Markdown，可以正常阅读、搜索和评论。后续会根据反馈继续校对代码、补充插图和修订表述。

## 章节目录

1. [准备C++开发环境](./setup/) —— IDE、编辑器与编译器，写出并运行第一个程序
2. [C语言入门](./c-basics/) —— 变量、控制流、数组、字符串、结构体与函数
3. [C的进阶](./c-advanced/) —— 内存模型、指针、多文件编程与链接
4. [从C到C++](./cpp-transition/) —— 命名空间、流式 I/O、引用、智能指针与异常
5. [C++的面向对象编程与泛型编程](./cpp-oop/) —— 类、拷贝与移动、继承、模板与概念
6. [STL、区间和视图](./cpp-stl/) —— 容器、迭代器、算法、视图与范围库
7. [C++的多线程编程](./cpp-concurrency/) —— 线程、线程池、同步原语与无锁数据结构
8. [C++的构建系统](./cpp-build/) —— CMake、XMake 与 Meson
9. [C++的包管理和常用包简介](./cpp-packages/) —— 手动安装、包管理器与常用生态库
10. [算法基础](./cpp-algorithms/) —— 算法分析、精确与近似算法、树与图、排序与搜索

## 怎么读

- **初学**：按章节顺序读，先把第 1～4 章的环境、C 语言与指针打牢，再进入 C++ 特性。
- **有 C 基础**：可以从第 4 章开始，遇到不熟的内存与链接细节再回第 3 章。
- **只关心算法**：第 10 章相对独立，但示例默认读者能看懂 C++ 的容器与迭代器，建议先补第 6 章。

每页右上角有「本页目录」，顶部可以全文搜索；页面底部的评论区基于 GitHub Discussions，需要登录 GitHub 账号。

## 反馈与修订

书稿的 LaTeX 源码在 [ZangXuanyi/fcpp-for-dbd](https://github.com/ZangXuanyi/fcpp-for-dbd)，本站的 Markdown 与站点配置在 [ZangXuanyi/fcpp-for-dbd-md](https://github.com/ZangXuanyi/fcpp-for-dbd-md)。发现错误时，可以直接在对应页面的评论区指出，或者在仓库里提 Issue / Pull Request。
