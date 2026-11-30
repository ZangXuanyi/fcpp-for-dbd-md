---
title: XMake
description: xmake.lua、target、规则、依赖包、交叉编译与打包
---

# XMake

虽然 CMake 已经很好了，但语法对于部分人而言还是有些复杂，有点像“外星语”。而 XMake 现代得多，使用 Lua 脚本（而非 CMake 特有的脚本），更容易上手。此外，XMake 将 CMake 的许多步骤——configure、generate、build——压缩成了一步，且自带包管理，这使得 XMake 在小型项目中非常方便。但它在大项目中非常乏力，CMake 是事实标准的地位仍然无可撼动。

<Box type="remark">

XMake 对 C 项目的支持不如 C++ 项目成熟；在 Windows 上如果工具链或语言设置不当，可能误用 C++ 编译器来编译 C 代码。构建纯 C 项目时，请显式设置语言（如 `set_languages("c11")`）并检查工具链。是否选用 XMake，应当以项目规模和团队规范为准。

</Box>

## 最小运行实例

XMake 的构建说明文件是 `xmake.lua`。它的过程和 CMake 是反过来的：CMake 只是帮我们进行构建，代码结构什么的都需要我们来写；而 XMake 则一开始就可以帮我们创建一个项目的目录结构，并生成一个 `xmake.lua` 文件。我们可以直接在这个文件中写构建规则。

运行这个命令看看模板：

```bash
xmake create -l c++ hello          # 软件项目 hello
xmake create -l c++ -t static hello_lib # 静态库项目 hello_lib
```

对于软件项目，它给出的构建规则如下：

```lua
add_rules("mode.debug", "mode.release")

target("hello")
    set_kind("binary")
    add_files("src/*.cpp")
```

对于库，它给出的构建规则如下：

```lua
add_rules("mode.debug", "mode.release")

target("foo")
    set_kind("static")
    add_files("src/foo.cpp")

target("hello_lib")
    set_kind("binary")
    add_deps("foo")
    add_files("src/main.cpp")
```

如果希望构建（并运行）这玩意，需要进入对应的目录，并构建（运行）：

```bash
cd hello
xmake          # 构建
xmake run      # 运行
xmake run -d   # 运行并调试
```

## XMake的使用概要

### 基本说明

如果理解 CMake，那么这段 XMake 的 Lua 就不难理解了。其语法相当简单，和 CMake 的思路也如出一辙。首先，需要声明目标，即 `target`；然后在这个目标之下（通过缩进实现）声明目标的类型和对应的源文件；如果有依赖的库，则需要声明依赖关系。最后，XMake 会根据这些规则来构建目标。

一个稍大一点的项目的 `xmake.lua` 文件如下：

```lua
-- xmake.lua
set_project("hello")
set_version("1.0.0")
add_rules("mode.debug", "mode.release") -- 自动生成 debug/release 配置

target("app")                            -- 一个目标
    set_kind("binary")                   -- 可执行文件
    add_files("src/*.cpp")               -- 通配符
    set_languages("c++20")               -- 标准
    add_packages("fmt")                  -- 依赖 fmt 头文件 + 库
```

XMake 会自动根据宿主处理编译过程，并且会自动根据宿主处理器架构、操作系统、编译器等信息，来选择合适的编译器和编译选项。

### 目标和作用域

XMake 的构建也是基于目标的，即 `target`。每一个 `target` 都有自己的属性和依赖关系。XMake 的目标类型有：

- `binary`：可执行文件。
- `static`：静态链接库。
- `shared`：动态链接库。
- `headeronly`：头文件库。
- `phony`：虚拟目标，不生成任何文件，只用于组织其他目标。

XMake 目标的作用域和 CMake 的作用域类似但有些微的不同：

```lua
add_deps("foo", {public = true})  -- 公共依赖
add_deps("foo", {public = false}) -- 私有依赖
```

这里只有两种。XMake 的 `public = true` 相当于 CMake 的 `PUBLIC`，而 `public = false` 相当于 CMake 的 `PRIVATE`。XMake 没有 `INTERFACE`，因为它不区分接口和实现。

### 规则

XMake 的“规则”指的是一些预先定义的构建规则，通过 `add_rules` 来添加。规则可以是内置的，也可以是自定义的。内置规则，我们只需要记住两个：`mode.debug`、`mode.release`，分别对应调试模式和发布模式。自定义规则，我们可以通过 `rule` 来定义，然后通过 `add_rules` 来添加到目标中：

```lua
rule("embed")
    set_extensions(".txt") -- 只处理 .txt 文件
    on_build_file(function (target, sourcefile, opt)
        -- 将文本文件嵌入到目标中
        os.cp(sourcefile, path.join(target:targetdir(), path.basename(sourcefile) .. ".bin"))
    end)

target("app")
    set_kind("binary")
    add_files("src/*.cpp")
    add_files("src/*.txt") -- 规则只作用于加入目标的文件
    add_rules("embed") -- 添加自定义规则
```

这里的规则写法需要遵从 Lua 的函数写法。有兴趣的读者可以参考相关文档。

### 调包

XMake 自带包管理器，可以通过 `add_requires` 来声明依赖的包，然后通过 `add_packages` 来使用这些包。XMake 会自动下载、编译和链接这些包。比如：

```lua
add_requires("fmt", "spdlog") -- 声明依赖的包

target("app")
    set_kind("binary")
    add_files("src/*.cpp")
    add_packages("fmt", "spdlog") -- 使用依赖的包
```

XMake 的官方仓库有着九百多个常用的库。第一次编译的时候，XMake 会先查本地缓存有没有需要的包；如果没有，就自动下载预编译文件或者源码。

### 交叉编译

XMake 也支持交叉编译。我们可以通过 `set_toolchains` 来指定交叉编译工具链，然后通过 `set_arch` 来指定目标架构。比如：

```lua
set_toolchains("arm-linux-gnueabihf") -- 指定交叉编译工具链
set_arch("arm")                       -- 指定目标架构为 arm
```

实际上，XMake 的“跨平台”是它的最大卖点之一。它的交叉编译非常简单，这也是它的底气。

### 打包

XMake 的打包功能是通过 `xmake package` 命令来实现的。它会根据 `xmake.lua` 中的配置，将构建好的文件打包成一个压缩包，方便分发和安装。可以先在 `xmake.lua` 中设置项目元信息：

```lua
set_project("myproject")
set_version("1.0.0")
set_description("My awesome project")
set_license("MIT")
set_homepage("https://github.com/myproject")
```

随后运行：

```bash
xmake package
```

就会生成一个压缩包，里面包含了构建好的文件和相关的元数据。用户可以通过解压缩这个压缩包来安装软件，也可以通过 `xmake install` 命令来安装软件。
