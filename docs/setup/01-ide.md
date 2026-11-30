---
title: IDE
description: Visual Studio、DevC++ 与 VS Code + Code Runner：几种常见的 C/C++ 开发方式及其取舍
---

# IDE

IDE 在 Windows 下较多，在 Linux 和 macOS 下较少。下面介绍几种常见的方案，任选其一即可。

## Visual Studio Community

微软官方提供的免费 IDE，功能强大，适合 Windows 用户，也是 Windows 下最省事、最权威的 IDE，其扩展性在 IDE 中算是相当良好的。官方网址：[Visual Studio 官网](https://visualstudio.microsoft.com/zh-hans/vs/)。不要下载 Professional 或 Enterprise 版本，它们是收费的。下称 VS。

你将获得一个“Visual Studio Installer”，它是一个安装器，负责下载和安装 VS。安装器会提示你选择工作负载（Workload），请至少选择“**使用 C++ 的桌面开发**”这一项。其他选项可以根据自己的需求选择。

<Box type="remark">

Visual Studio 最大的问题在于“太重”。此外，VS 实际上面向超大软件的开发流程，其开发过程并不适合初学者：VS 把一个工作目录视为一个“项目”，当用户使用编译功能时会把整个项目编译一遍。而在同一个项目中，不能同时存在多个同名的变量和函数，因此即使我们在 VS 中新建了不同的 C++ 文件且它们在逻辑上并无任何关联，VS 依然会把它们视为同一个项目的一部分，从而导致命名冲突的问题。对于初学者来说，这无疑是一个巨大的坑，往往表现为“我这个 `main` 函数怎么出现了重定义的错误？”。

另外，VS 出于安全性考量，禁用了 C 标准库中的一部分函数，例如 `printf`。当我们试图对这些函数进行调用时，VS 会报错并提示我们使用更安全的版本，例如 `printf_s`。这无疑给初学者带来了不必要的困扰。当然这个困扰并非不能解决，只需要在文件开头定义宏 `#define _CRT_SECURE_NO_WARNINGS` 即可，但这无疑增加了学习的难度。另外，`printf_s` 等并不属于 C/C++ 的通用标准，这会导致代码的可移植性变差。

综上所述，我非常建议新手远离 VS。每一年都会有大量的初学者因为使用 VS 而陷入困境，浪费了大量的时间和精力。

</Box>

## DevC++

DevC++ 是一个轻量级的 IDE，适合 Windows 用户。官方版一个可行的下载途径是：[SourceForge 上的 Dev-C++](https://sourceforge.net/projects/orwelldevcpp/)。DevC++ 自带了 MinGW 编译器，因此安装起来非常方便。

DevC++ 的好处是开箱即用，且确实足够轻量，也不会像 VS 一样对编程造成限制。但缺点是非常显然的：

- DevC++ 已经多年没有更新了，不适配新 C++ 标准，且存在一些已知的 bug。但好在它是开源的，可以安装一些其他的社区版，如小熊猫等。
- DevC++ 过于简陋，扩展性差、功能有限，缺乏一些现代 IDE 或编辑器所提供的高级功能，如智能代码补全、调试工具和版本控制集成等。

但如果你的目的仅仅是速成 C/C++ 来应付考试，那这东西确实足够用了。只可惜它不能用来干大活。

## VS Code + Code Runner 插件 {#vs-code}

Visual Studio Code（VS Code）实际上是一个 Editor，它本身并不是 IDE，但通过安装插件可以扩展其功能，使其具备 IDE 的特性。官方网址是：[VS Code 官网](https://code.visualstudio.com/)，下称 Code。

在 Windows 上，我们需要安装的是 System Installer 版本，而不是 User Installer 版本。

::: warning 安装时务必注意
务必选择“Add to PATH”选项！
:::

下载并安装好 Code 之后，我们需要安装一些插件来实现编译和运行 C/C++ 代码的功能：

- `C/C++`、`C/C++ Extension Pack` 和 `C/C++ Themes`：提供语法高亮、智能补全、调试工具等功能。
- `Code Runner`：让我们可以在 Code 中直接运行 C/C++ 代码，而无需手动配置编译器和调试器。

Code Runner 的劣势和 DevC++ 类似，都是缺乏一些高级功能和扩展性，不适合干大活。但它还有一些优势：

- Code 本身是跨平台的，支持 Windows、Linux 和 macOS。Linux 用户用包管理器安装；macOS 用户需要在官网上下载对应架构的版本：Apple Silicon 机型选 arm64，Intel 机型选 amd64。
- Code 的插件生态非常丰富，用户可以根据自己的需求安装各种插件来扩展其功能，如调试工具、版本控制集成、代码格式化等。

Code 也是后文的常客，也是目前最好的 Editor 之一，因此我强烈建议大家安装它。
