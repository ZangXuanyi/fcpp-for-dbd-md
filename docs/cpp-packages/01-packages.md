---
title: C++的包管理和常用包简介
description: 手动安装、系统包管理器、vcpkg、Conan、conda 与常用 C++ 库
---

# C++的包管理和常用包简介

C++ 由于没有官方的运行时，所以 C++ 的包管理和依赖管理并不像 Python、Java 等语言那样有一个统一的标准。除了上一章提到的用 CMake、XMake 等来下载并管理包之外，C++ 还有一些常用的包管理工具和包仓库可以帮助开发者管理依赖，并与上述构建工具链深度集成，从而简化 C++ 项目的依赖管理和构建过程。

每一个包都有自己推荐的安装方式，建议同学们优先使用官方推荐的方式安装包。C++ 的上限极高，下限也极低，因此实际上许多包的质量是堪忧的，我们还是建议使用一些经过社区验证的包来辅助开发。

## C++的包管理

C++ 没有官方的运行时（Runtime）。这导致 C++ 的 ABI 随着编译器、版本、编译选项而变化，导致二进制包必须严丝合缝。

简单说来，C++ 装库主要任务有三项：找到头文件、找到库文件、让构建系统知道它们在哪。头文件指的是 C++ 的头文件（`.h`、`.hpp` 等），库文件指的是编译好的二进制文件（`.so`、`.dll`、`.a` 等）。由于二十多年来没有一个官方组织来统一 C++ 的包管理、大家习惯自己编译，因此逐渐形成了两种互相不重叠的技术路线：要么手动装，要么利用包管理器。

### 手动装

这是最原始的方式：要么从源代码编译，要么从二进制包安装。手动装的好处是可以完全控制安装的版本和配置，坏处是需要手动处理依赖关系和路径问题，并且容易出错。不过，其他的方式最终还是依赖于手动装的过程，只不过脏活累活有自动化工具帮你做了；另一方面，手动装包也是最通用的方式，在包管理器上没有找到包时，手动装包几乎是唯一的选择。

#### 单一头文件库

以著名的结构化数据序列化库 `nlohmann/json` 为例。它是一个单头文件库，只有一个 `json.hpp` 文件。使用的时候，只需要将头文件放在项目目录下，通常是 `third_party` 或者 `vendor` 目录下，然后在代码中包含它即可：

```cpp
#include "third_party/json.hpp"
```

并在 CMake 中添加头文件搜索路径：

```cmake
target_include_directories(my_project PRIVATE third_party)
```

#### 手动编译

有的库需要编译才能使用，这是因为库太大了，或者需要根据不同的编译选项生成不同的二进制文件。以 C++20 之前承担起格式化数据任务的 `fmt` 为例，我们首先要下载源代码并编译：

```bash
git clone https://github.com/fmtlib/fmt.git
cmake -S fmt -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_POSITION_INDEPENDENT_CODE=ON
cmake --build build --config Release
sudo cmake --install build --prefix /usr/local
```

然后在 CMake 中查找并链接：

```cmake
find_package(fmt REQUIRED)
target_link_libraries(my_project PRIVATE fmt::fmt)
```

### 利用包管理器

包管理器实际上是一种自动化的手动装方式。它们通常会提供一个统一的命令行工具，来管理包的安装、卸载、更新等操作。许多包都可以使用这种方式安装，且包管理器通常会处理依赖关系和路径问题。

#### 系统级别包管理器

对于特定的操作系统或开发环境，使用自带的包管理工具是安装 C++ 库最直接的方式。比如在 Linux 上，使用 `apt`、`yum`、`dnf` 等包管理器；在 macOS 上，使用 `brew`；在 Windows 上，使用 `vcpkg` 或者 `choco`。这些工具通常会提供一个统一的命令行工具，来管理包的安装、卸载、更新等操作。

安装后，这些库常常会放置在系统的标准路径下。构建系统会通过 `find_package` 来轻易找到它们。

这样装的优势有以下几点：

- 一条命令即可完成安装，自动处理复杂的依赖关系。
- 库文件和头文件被安装到标准位置，构建系统可以自动发现，无需手动配置路径。
- 可以与其他系统软件一同通过包管理器进行更新和维护。
- 发行版仓库中的库经过测试，通常与系统中的其他组件（如编译器）兼容性良好。

缺点也很明显：

- 仓库中的库版本未必能满足所有需求。如果你的项目需要某个库的最新特性，或者依赖于一个非常特定的旧版本，某些包管理器可能无法满足需求。
- 不同平台、不同发行版的包管理器命令和包名各不相同，往往需要手动核验与对应。
- 不是所有的 C++ 库都被收录到了官方仓库中，尤其是那些比较小众或新兴的库。

#### vcpkg

vcpkg 是微软开发的 C++ 包管理器。我们建议在 Windows 使用这个包管理器，因为它可以很好地与 Visual Studio 集成。vcpkg 的使用方式非常简单，首先应当安装 vcpkg（过程略）。

然后在项目中添加 vcpkg 的 CMake 配置（把示例路径替换为你自己安装 vcpkg 的实际路径）：

```bash
cmake -S . -B build -DCMAKE_TOOLCHAIN_FILE=/path/to/vcpkg/scripts/buildsystems/vcpkg.cmake
```

下一步声明依赖 `vcpkg.json` 文件：

```json
{
  "name": "demo",
  "version": "0.1.0",
  "dependencies": [
    "fmt",
    "nlohmann-json"
  ]
}
```

这样，在 CMake 构建的时候就会自动下载源码并编译出 `.a` 或 `.so` 等文件，并且将它们放在 build 的相关目录下。

vcpkg 的好处是源码优先（可以切换 triplet）、不和系统冲突；坏处是它主要面向 CMake 项目，其他构建系统需要额外的导出/集成步骤。

#### Conan

Conan 是一个跨平台的 C++ 包管理器，支持多种构建系统，包括 CMake、Make 等。Conan 的使用方式也很简单：

```bash
pip install conan
conan profile detect --force
```

然后在项目中添加 Conan 的配置文件（`conanfile.txt`）：

```text
[requires]
fmt/9.0.0
nlohmann_json/3.11.2

[generators]
CMakeDeps
CMakeToolchain
```

然后构建：

```bash
conan install . --output-folder=build --build=missing -s build_type=Release
cmake -S . -B build -DCMAKE_TOOLCHAIN_FILE=build/conan_toolchain.cmake -DCMAKE_BUILD_TYPE=Release
```

Conan 的好处是支持多种构建系统和平台，包括 Make、Meson、Bazel 等；二进制包仓库丰富；支持版本锁定等。缺点是 `conanfile` 和 `CMakeLists.txt` 需要手动维护和同步，比较麻烦。

#### conda

conda 虽然是一个虚拟环境管理器，但它也能用于 C++ 包管理：

```bash
conda create -n myenv
conda activate myenv
conda install -c conda-forge fmt nlohmann_json
```

## 常用C++包简介

下面列出一些工业界和开源社区中常见的 C++ 库，作为选型索引。具体 API、版本和安装方式以各项目官方文档为准；不要因为“有名”就盲目引入，先确认许可证、维护状态和与当前编译器的兼容性。

| 包 | 主要用途 | 常见安装方式 |
| --- | --- | --- |
| `fmt` | 现代格式化输出，C++20 `std::format` 的先驱 | vcpkg / Conan / 源码 |
| `nlohmann/json` | 单头文件 JSON 解析与生成 | 单头文件 / vcpkg / Conan |
| `spdlog` | 高性能日志库 | vcpkg / Conan / 源码 |
| Boost | 准标准库：智能指针、容器、图、网络、序列化等 | 系统包 / vcpkg / Conan |
| Eigen | 线性代数、矩阵与向量运算 | 纯头文件 / 系统包 |
| OpenCV | 计算机视觉与图像处理 | 系统包 / vcpkg / 源码 |
| protobuf | 结构化数据序列化与 RPC 基础 | 系统包 / vcpkg / Conan |
| gRPC | 高性能 RPC 框架 | vcpkg / Conan / 源码 |
| GoogleTest / Catch2 | 单元测试框架 | vcpkg / Conan / 源码 |
| SQLite | 嵌入式关系型数据库 | 系统包 / 源码 |
| yaml-cpp | YAML 解析与生成 | vcpkg / Conan / 源码 |

选型时建议优先考虑：

- **维护状态**：最近是否还在更新，issue 是否有人处理；
- **许可证**：是否与你的项目/公司政策兼容；
- **ABI 与编译器兼容性**：尤其是 Windows/MSVC 与 Linux/GCC 之间；
- **依赖规模**：一个“小库”可能拖进来一长串传递依赖；
- **构建方式**：是否支持 CMake 的 `find_package`，是否提供 `xxx::xxx` 目标。

C++ 的包管理没有“唯一正确答案”。小项目可以直接使用单头文件库或系统包；跨平台项目可以用 vcpkg/Conan；对构建可复现性要求高的项目，则应锁定版本并保存锁文件。

> 本章由臧炫懿撰写，周乾康修改；常用库表格为迁移时补充的选型索引。
