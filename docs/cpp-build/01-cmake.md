---
title: CMake
description: CMakeLists、目标与作用域、依赖、安装、打包与交叉编译
---

# CMake

在 2000 年左右，CMake 作为一个跨平台的构建工具被提出。它的主要目标是提供一个简单的方式来管理大型项目的构建过程。在当时，autotools 难写，Makefile 难以跨平台，而 CMake“描述意图”代替“描述过程”，使得构建过程变得更简单。

好风凭借力。随着 CMake 渐渐进入人们的视野，KDE、LLVM、OpenCV、Qt6、ROS2 等项目全都开始使用 CMake 作为构建工具，社区生态空前繁荣，直接将 CMake 推上了构建工具的顶峰。直到现在，CMake 依然是面向生产环境的“事实标准”，VS、CLion、QtCreator、VS Code 全部将 CMake 作为一级公民，GitHub Actions、Docker、Conan、vcpkg 无需装包，默认识别 CMake 项目。

因此，不学会 CMake，你在今日的开发世界中寸步难行：除非你愿意用 Makefile 这种玩意为每个 IDE 和平台写一大堆构建脚本。

## 最小运行实例

CMake 的构建说明文件是 `CMakeLists.txt`，它的语法非常简单，下面是两个最小的运行实例。

### 单一文件

现在有一个文件 `main.cpp`，其中写了一个简单的 Hello World 程序。在同一个目录下新建一个 `CMakeLists.txt`：

```cmake
cmake_minimum_required(VERSION 3.10)
project(HelloWorld LANGUAGES CXX) # 声明项目名称和语言
add_executable(hello main.cpp)    # 声明可执行文件和源文件
```

然后构建：

```bash
mkdir build
cd build
cmake ..
make
```

之后会在 `build` 目录下生成一个可执行文件 `hello`，运行它，就能看到相应的输出。

### 多个文件

现在有这样的一个目录结构：

```text
project/
- main.cc
- math/
    - add.cc
    - add.hh
- io/
    - print.cc
    - print.hh
```

其中 `main.cc` 是主程序，`math/add.cc` 和 `io/print.cc` 是两个模块的实现文件，`math/add.hh` 和 `io/print.hh` 是两个模块的头文件。我们希望将 `math` 和 `io` 作为两个库来编译，然后再将它们链接到主程序中。在 `project` 目录下新建 `CMakeLists.txt`：

```cmake
cmake_minimum_required(VERSION 3.10)
project(MyProject LANGUAGES CXX)
add_library(math math/add.cc) # 默认生成静态库
add_library(io io/print.cc)
add_executable(main main.cc)
target_link_libraries(main PRIVATE math io)
```

然后构建：

```bash
mkdir build
cd build
cmake ..
make
```

之后会在 `build` 目录下生成一个可执行文件 `main`，运行它，就能看到相应的执行结果。

## 发生了什么？

这两个 CMake 的构建说明文件展示了 CMake 的基本用法。

第一个实例展示了如何构建一个单一文件的项目：首先要声明 CMake 的最低接受版本要求，然后声明项目名称和语言（防止用 C++ 编译器去编译 C 代码），最后声明可执行文件对应的源文件。

第二个实例则稍微复杂一些，涉及到库的概念。在这里，我们声明了两个静态库，分别对应 `math/add.cc` 和 `io/print.cc`，然后声明了一个可执行文件 `main` 对应 `main.cc`，最后将两个库链接到可执行文件中。

当我们打开第二个构建实例的 `build` 目录时会发现，对比第一个实例的对应目录，里面多了两个文件：`libmath.a` 和 `libio.a`，它们是**静态**的库文件。这些库会在链接一步（CMake 的 `target_link_libraries` 命令）中被链接到可执行文件中。

由于它们是静态链接库，所以在运行时不需要依赖这些库文件，所有的代码都已经被打包到可执行文件中。我们如果要分发软件，只需要分发这个可执行文件即可，而不需要分发这些静态链接库文件。实际工程中，程序通常还依赖 `libstdc++`、`libgcc` 和 `glibc`。`-static-libstdc++ -static-libgcc` 只会把前两者静态链接进来，**不会**静态链接 glibc；要让 glibc 也静态链接，需要 `-static`，并注意 glibc 在 NSS、`dlopen` 等场景下的限制。也可以在 CMake 中对这些库的版本提出要求或检查，保证运行时不会因为版本不匹配而出错。

有时候，我们想写的是库而不是可执行文件。此时，有以下几种情况：

- **单头文件库**：所有代码全集成在一个头文件中，用户只需要包含这个头文件即可使用库的功能。这个功能不需要 CMake 的参与。
- **静态链接库**：将代码编译成一个静态链接库。这时候需要 CMake 的参与：我们需要把源代码编译成静态链接库，并分发头文件和静态链接库文件给使用者。同时，我们需要告诉使用者，他们在编译自己的程序时，应该链接这个 `.a` 文件。
- **动态链接库**：这种情况我们分发的是 SDK。这时候，也需要分发库和头文件。此时的 CMake 更复杂一些：不仅需要编译，还需要给动态链接库带上版本号：

```cmake
add_library(mylib SHARED mylib.cc) # 声明动态链接库
set_target_properties(mylib PROPERTIES
    VERSION 1.2.3 # 完整版本号
    SOVERSION 1   # 主版本号，接口兼容性
)
```

一般的，主版本号发生变动的时候，就意味着接口发生了不兼容的变化，使用者需要重新编译自己的程序；而次版本号和修订号的变动，则意味着接口没有发生不兼容的变化，使用者可以继续使用原来的库文件。如此构建之后，会生成三个文件：

- `libmylib.so.1.2.3`：完整版本号的动态链接库文件，供其他开发者使用。
- `libmylib.so.1`：一个指向上述真实文件的软链接，供运行时 `ld.so` 使用。
- `libmylib.so`：一个指向上述真实文件的软链接，供本地编译时 `ld` 使用。

要分发时，需要分发所有的文件，或者只分发 `libmylib.so.1.2.3`，然后让使用者自己创建软链接。

实际上这个过程就是 CMake 控制构建的流程：它会根据构建说明文件，生成一套构建文件（常见的是 Makefile，也可以生成 Ninja、Visual Studio 工程等），然后调用对应的构建工具执行构建过程：将哪些源文件生成的目标文件链接成库或可执行文件，以及将哪些库链接到更高层的库或最终的可执行文件中。CMake 的优势在于，它可以根据不同的平台和编译器，生成不同的构建文件，从而实现跨平台的构建：只要代码相同，就能构建出功能基本相同的可执行文件。

至于下面的内容，都是怎样让 CMake 更好地工作。

## 让CMake更好地工作

### 目标和作用域

在构建时，每一个 `add_*` 实际上都是创建了一个“目标”。在链接目标的时候，CMake 会根据目标的作用域来决定链接哪些库。

目标的作用域分三种：

- `PRIVATE`：只在当前目标中使用，不向依赖它的目标传播。
- `PUBLIC`：自己使用，同时向依赖它的目标传播。
- `INTERFACE`：自己不用，只向依赖它的目标传播。

一般情况下，除非显式传递，否则子目录自动继承父目录的作用域；而对于一个特定目标，属性自动跟随，跨目录也能传递。

### 变量、缓存变量

我们知道，如果一个库（可执行文件）由多个源文件组成，那么可以这么写：

```cmake
add_library(mylib a.cc b.cc c.cc)
```

但是如果源文件很多，写起来就很麻烦，这一行会大大膨胀。此时，我们可以使用变量来存储源文件列表。变量用 `set` 命令来定义，使用 `${}` 来引用：

```cmake
set(SOURCES a.cc b.cc c.cc)
add_library(mylib ${SOURCES})
```

这样能够省去不少重复的代码。

上面的这个变量是一个列表。除了列表，CMake 还支持字符串、布尔值、路径等类型的变量。变量的作用域是局部的，只有在当前目录及其子目录中可见。

CMake 的变量分两种：一种就是上面这样的普通变量，用户不能通过修改构建说明文件以外的手段修改它们；另一种是缓存变量，它们可以通过命令行参数传递给 CMake，从而影响构建过程。缓存变量的定义是用 `set` 命令加上 `CACHE` 关键字，或使用 `option` 命令。缓存变量的作用域是全局的，所有的目录都可以访问它们。

```cmake
option(USE_MYLIB "Use mylib" ON) # 定义一个布尔缓存变量
set(MYLIB_PATH "/path/to/mylib" CACHE PATH "Path to mylib") # 路径缓存变量

if(USE_MYLIB)
    # ...
endif()
```

在构建中，我们可以通过命令行参数来修改缓存变量的值：

```bash
cmake -DUSE_MYLIB=OFF ..
cmake -DMYLIB_PATH="/new/path/to/mylib" ..
```

### 条件判断

CMake 支持条件判断语句 `if`，可以根据不同的条件来执行不同的构建操作：

```cmake
if(CONDITION)
    # 条件为真时执行的操作
elseif(OTHER_CONDITION)
    # 其他条件为真时执行的操作
else()
    # 条件都不为真时执行的操作
endif()
```

这里必须使用 `endif()` 来结束条件判断语句。条件判断语句可以嵌套使用，也可以使用逻辑运算符 `AND`、`OR`、`NOT` 来组合多个条件。此外，还有一些其他的算符：

- `EQUAL`、`LESS`、`GREATER`：比较两个数值的大小。
- `EXISTS`：判断一个文件或目录是否存在。
- `DEFINED`：判断一个变量是否被定义。
- `COMMAND`：判断后面的命令是否存在并能执行。

### 执行外部命令

CMake 使用 `execute_process` 命令来执行外部命令，完成一些构建前或构建后的操作，并获取其输出：

```cmake
execute_process(COMMAND git rev-parse --short HEAD OUTPUT_VARIABLE GIT_HASH)
message(STATUS "Current git hash: ${GIT_HASH}")
```

`execute_process` 在**配置阶段**运行，不是构建阶段。一个 `execute_process` 里的多个 `COMMAND` 是管道关系：前一个命令的标准输出会接到后一个命令的标准输入，按顺序执行，不是并行。若希望多个外部任务并行，应当交给构建系统（如 `ExternalProject`、自定义目标）或分别启动进程，而不是指望 `execute_process` 自动并行。

### 输出信息到控制台上

为了方便调试，CMake 提供了 `message` 命令来输出信息到控制台上。它有四种类型：

- `STATUS`：普通信息，输出到控制台上。
- `WARNING`：警告信息，输出到控制台上。
- `AUTHOR_WARNING`：作者警告信息，输出到控制台上。
- `FATAL_ERROR`：致命错误信息，输出到控制台上，并终止构建过程。

```cmake
message(STATUS "This is a status message")
message(WARNING "This is a warning message")
message(AUTHOR_WARNING "This is an author warning")
message(FATAL_ERROR "This is a fatal error message")
```

### 调用外部库

CMake 可以使用 `find_package` 命令来查找外部库，并将其包含到构建过程中，比如经典的 Boost 库：

```cmake
find_package(Boost 1.71 REQUIRED COMPONENTS filesystem system)
if(Boost_FOUND)
    include_directories(${Boost_INCLUDE_DIRS})
    target_link_libraries(my_target ${Boost_LIBRARIES})
else()
    message(FATAL_ERROR "Boost library not found")
endif()
```

如果这个库没有安装，则需要当场下载。此时需要引入 `FetchContent` 模块：

```cmake
include(FetchContent)
FetchContent_Declare(googletest
    GIT_REPOSITORY https://github.com/google/googletest.git
    GIT_TAG release-1.11.0
)
FetchContent_MakeAvailable(googletest)
```

这样构建的好处是不需要预先安装库，使得构建过程更加灵活和便捷。缺点：首次编译时需要联网下载，会比较慢。

除此之外，CMake 还支持其他的包管理器，比如 `vcpkg`、`Conan` 等。它们可以帮助我们更方便地管理依赖库，自动下载和安装所需的库，并生成相应的构建文件：

```bash
vcpkg install boost-filesystem boost-system
cmake -DCMAKE_TOOLCHAIN_FILE=$VCPKG_ROOT/scripts/buildsystems/vcpkg.cmake ..
```

例如这个命令就会安装 Boost 库的 `filesystem` 和 `system` 组件，并在构建时使用 `vcpkg` 的工具链文件将库链接到当前项目，以供 CMake 使用。

### 安装

CMake 可以使用 `install` 命令来将构建好的文件安装到指定的目录中。可被安装的内容包括可执行文件、库、头文件或目录等。

```cmake
install(TARGETS foo EXPORT fooTargets
    RUNTIME DESTINATION bin
    LIBRARY DESTINATION lib
    ARCHIVE DESTINATION lib
)
install(FILES foo.h DESTINATION include)
install(DIRECTORY include/ DESTINATION include)
```

被导出（`EXPORT`）的目标可以被其他项目使用。安装的路径可以是绝对路径，也可以是相对路径，相对路径是相对于 CMake 的安装前缀（`CMAKE_INSTALL_PREFIX`）的。

### 打包

CPack 是 CMake 自带的跨平台打包工具，可以生成 `.deb`、`.rpm`、`.zip`、`.tar.gz`、Windows 的 NSIS 安装包、macOS 的 DragNDrop 等多种格式，并不只针对 Linux。使用 `cpack` 命令生成安装包，需要在 CMake 中指定打包配置；其中 DEB 生成器要求提供维护者联系方式，否则会报错：

```cmake
set(CPACK_GENERATOR "DEB;RPM")
set(CPACK_PACKAGE_NAME "myproject")
set(CPACK_PACKAGE_VERSION "1.0.0")
set(CPACK_PACKAGE_CONTACT "you@example.com") # DEB 生成器需要
include(CPack) # 让 CPack 读取上面的变量
```

然后在构建目录下运行 `cpack` 命令，就会生成相应的安装包。

## 交叉编译工具链

交叉编译，指的是在一个平台上编译出另一个平台的可执行文件，比如在 x86-64 CPU 上的 Windows 系统上编译出 arm64 CPU 上的 Linux 系统的可执行文件。CMake 需要一个工具链文件，来指定我们使用什么交叉编译器、什么系统、什么架构等信息：

```cmake
set(CMAKE_SYSTEM_NAME Linux)
set(CMAKE_SYSTEM_PROCESSOR arm64)
set(CMAKE_C_COMPILER aarch64-linux-gnu-gcc)
set(CMAKE_CXX_COMPILER aarch64-linux-gnu-g++)
set(CMAKE_FIND_ROOT_PATH /path/to/sysroot)
set(CMAKE_FIND_ROOT_PATH_MODE_PROGRAM NEVER)
set(CMAKE_FIND_ROOT_PATH_MODE_LIBRARY ONLY)
set(CMAKE_FIND_ROOT_PATH_MODE_INCLUDE ONLY)
```

之后编译，CMake 会使用工具链文件中指定的编译器和路径来编译代码。编译出的文件就可以直接被拷贝到目标平台上运行，而不需要在目标平台上进行编译。

## 常见问题与提示

CMake 纵然强大，但也有一些常见的问题：

- **缓存残留**：CMake 会在构建目录中生成一个 `CMakeCache.txt` 文件，记录一些缓存变量和构建信息。如果我们修改了构建说明文件或者切换了编译器，可能会导致缓存不一致，从而引发各种奇怪的问题。此时，我们可以删除 `CMakeCache.txt` 文件，或者直接删除整个构建目录，然后重新运行 `cmake` 命令。
- **找不到头/库文件**：检查对应的 include 目录是否正确。如果对，检查作用域是否被错设成了 `PRIVATE`，导致下游目标无法链接到它。
- **找不到 DLL**：这是 Windows 平台上独有的错误。这时候，需要检查 DLL 是否在 `PATH` 中，或者是否在可执行文件所在目录中。

以上内容仅仅是给 CMake 的一个概览。要深入使用 CMake，还是需要阅读官方文档和相关教程。CMake 的命令非常多，而且每个命令都有很多选项和用法。有兴趣的读者可以进一步阅读 [CMake 官方教程](https://cmake.org/cmake/help/latest/guide/tutorial/)。
