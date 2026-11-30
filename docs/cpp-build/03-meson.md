---
title: Meson
description: meson.build、Ninja 后端、依赖、Wrap、选项与交叉编译
---

# Meson

Meson 是一个开源的构建系统，主要目标是尽可能地提高开发者的生产力。它力求快速、易用，并提供最现代化的软件构建工具。Meson 的设计哲学是“不挡路”（Don't get in your way），致力于让构建过程尽可能简单、快速和可靠。

与使用自定义脚本语言的 CMake 或使用 Lua 的 XMake 不同，Meson 使用一种专门设计的、非图灵完备的领域特定语言（DSL）。这种设计的目的是为了确保构建定义的简洁性、可读性和可预测性，避免在构建脚本中出现过于复杂的逻辑。Meson 的构建定义文件通常命名为 `meson.build`。

Meson 本身并不直接编译代码，而是作为一个元构建系统生成另一套构建系统（Ninja 或 Visual Studio 等）的项目文件，它的默认后端是 Ninja。得益于其出色的设计和性能，Meson 在开源社区获得了广泛的认可，许多大型项目，如 GNOME（包括较底层的 GLib、GTK 以及各应用程序）、GStreamer、Systemd、Mesa 等，都已采用 Meson 作为其官方构建系统[^1]。

## 最小运行实例

Meson 强制要求“外源构建”（out-of-source builds），即构建生成的文件必须位于一个与源码目录分开的独立目录中，保持源码树的整洁。

假设我们有一个简单的 `main.c` 文件。在同级目录下，我们创建一个 `meson.build` 文件：

```text
# meson.build
project('hello_meson', ['c'],
  version : '0.1',
  default_options : ['c_std=c11'])

executable('hello', 'main.c')
```

然后，按以下步骤进行构建：

```bash
# 配置项目，创建构建目录 builddir
# 可以通过 --buildtype 来设置构建类型
meson setup builddir --buildtype=debugoptimized

# 编译，-C 指定构建目录
meson compile -C builddir

# 运行
./builddir/hello
```

整个过程清晰明了。`meson setup` 步骤只会执行一次（除非构建脚本或环境变化），后续的修改只需要运行 `meson compile -C builddir`。其中，`--buildtype` 选项可以指定构建类型，如 `debug` 为调试模式，`release` 为发布模式，`debugoptimized` 为调试优化模式，`plain` 为纯粹的编译模式（使用环境变量中的构建参数），`minsize` 为最小化大小优化模式，`custom` 为自定义模式。对于调试模式，Meson 会自动设置编译器相关选项，添加调试符号。

## 项目和目标

每个 Meson 项目的根目录都必须有一个 `meson.build` 文件，并且第一条命令必须是 `project()`。

```text
project('my_project', ['c', 'cpp']) # 项目名，使用的语言
```

目标（Target）是你想要构建的东西，可以是可执行文件或库等。

```text
# 创建一个可执行文件
exe = executable('my_app', 'main.c', 'utils.c')

# 创建一个静态库
lib = static_library('my_lib', 'lib.c', 'helper.c')

# 创建一个共享库
shared_lib = shared_library('my_shared_lib', 'shared.cpp')
```

Meson 中的变量默认是不可变的，这有助于写出更可预测的构建脚本。上面代码中的 `exe` 和 `lib` 就是持有目标对象引用的变量。

## 依赖项处理

Meson 的依赖项处理是其一大亮点。它提供了一个统一的 `dependency()` 函数来查找外部依赖。

```text
# 查找 fmt 库，如果找不到则构建失败
fmt_dep = dependency('fmt', required: true)

executable('app', 'main.cpp',
  dependencies : [fmt_dep]) # 将依赖项传递给目标
```

`dependency()` 函数会按顺序尝试多种方法来寻找依赖，包括（但不限于）：

- **pkg-config**：这是在 Linux 和类 UNIX 系统上查找库的首选方式。
- **CMake**：Meson 可以调用 `find_package` 来查找 CMake 包。
- **内置查找器**：对于一些常用库（如 Zlib、Threads），Meson 有自己的查找逻辑。

## 子项目与Wrap系统

Meson 拥有一个名为 Wrap 的内置依赖包管理器，类似于 CMake 的 `FetchContent`。当系统上没有安装某个依赖时，Meson 可以通过 Wrap 系统从网上下载并构建它。

最省事的方式是让 Meson 自己生成 Wrap 文件：

```bash
meson wrap install fmt
```

它会在 `subprojects/` 下创建 `fmt.wrap`，其中包含正确的 `source_url`、`source_hash`；如果该项目需要打补丁，还会记录 `patch` 字段。手写 `.wrap` 时，`source_hash` 必须填写实际压缩包的 SHA-256，`patch` 必须指向真实存在的补丁文件；缺了哈希或补丁路径不对，Meson 会拒绝使用或得到错误内容。

然后，在 `meson.build` 中，可以像查找系统库一样查找它：

```text
# Meson 会先尝试系统查找，失败后自动在 subprojects 目录中寻找 fmt
# fallback 的第二个参数是子项目中的依赖变量名
fmt_dep = dependency('fmt', fallback: ['fmt', 'fmt_dep'])
```

## 选项和配置

选项必须写在项目根目录的 `meson_options.txt` 中（新版 Meson 也支持 `meson.options`），不能写在 `meson.build` 里：

```text
# meson_options.txt
option('use_feature_x', type : 'boolean', value : true, description : 'Enable feature X')
```

然后在 `meson.build` 里用 `get_option()` 读取：

```text
if get_option('use_feature_x')
  # ...
endif
```

用户在配置时可以通过 `-D` 参数来修改这些选项的值：

```bash
meson setup builddir -Duse_feature_x=false
```

要查看或修改一个已经配置好的构建目录的选项，可以使用 `meson configure`：

```bash
meson configure builddir                    # 查看所有选项
meson configure builddir -Duse_feature_x=true # 修改选项
```

## 交叉编译

交叉编译是 Meson 的一等公民。所有与交叉编译相关的设置都集中在一个单独的“交叉文件”（cross file）中。一个简单的交叉编译文件示例如下：

```toml
[binaries]
c = 'loongarch64-linux-gnu-gcc'
cpp = 'loongarch64-linux-gnu-g++'
ar = 'loongarch64-linux-gnu-ar'
strip = 'loongarch64-linux-gnu-strip'

[host_machine]
system = 'linux'
cpu_family = 'loongarch64'
cpu = 'loongarch64'
endian = 'little'
```

在配置时使用 `--cross-file` 参数指定此文件：

```bash
meson setup build_loongarch64 --cross-file loongarch64-linux-gnu.txt
meson compile -C build_loongarch64
```

Meson 会处理好所有细节，确保使用正确的编译器和库路径。

## 特点与比较

- **语法和设计哲学**：Meson 的语法是声明式的、非图灵完备的 DSL，虽然这造成了一些限制，但这也使得构建脚本非常简洁且易于分析。它强制实施了许多最佳实践（如外源构建）。
- **性能**：Meson 的配置阶段通常非常快。由于其默认后端是 Ninja，编译速度也极具竞争力。
- **易用性**：对于新项目或初学者来说，Meson 和 XMake 的上手难度通常低于 CMake。Meson 的错误提示非常友好，文档也极为出色。

## 技巧与提示

- **修改配置**：有时候因为 Meson 版本升级或者我们自己需要修改配置中的内容，需要重新配置项目构建目录。此时不必手动删除 `builddir` 目录来重新配置，使用 `meson setup --reconfigure builddir`。
- **调试**：Meson 的输出信息非常清晰。如果遇到问题，仔细阅读它的错误提示与引导通常就能解决问题。
- **官方文档**：[Meson 官方文档](https://mesonbuild.com/)是学习和解决问题的极佳资源，内容详尽且组织良好。

Meson 提供了一种不同的构建体验。如果你正在开始一个新的开源项目，Meson 是一个非常值得考虑的优秀选择。

[^1]: 本章 Meson 部分由周乾康撰写。
