# C++基础能力手册（在线版）

《C++基础能力手册》的 Markdown 版本，发布在 GitHub Pages：
<https://book.realkawaiibaka.com/fcpp-for-dbd-md/>。

原始 LaTeX 源码在 [ZangXuanyi/fcpp-for-dbd](https://github.com/ZangXuanyi/fcpp-for-dbd)。

## 本地开发

```bash
npm install
npm run dev      # http://localhost:5173/
npm run build    # 构建到 docs/.vitepress/dist，并生成 Pagefind 搜索索引
npm run preview  # 预览构建产物
```

需要 Node.js 22 或更新版本。

## 目录结构

```
docs/                  站点内容（Markdown）
  .vitepress/          站点配置与主题
    config.mts         导航、侧边栏、搜索、编辑链接
    theme/             Box 组件、giscus 评论、自定义样式
  index.md             首页
  licence.md           版权与许可
  <chapter>/           每章一个目录
    index.md           本章导读与目录
    0N-*.md            各节
    references.md      本章参考文献
.github/workflows/     自动部署到 GitHub Pages
```

## 迁移状态

站点框架、主题、搜索、评论与部署流水线已经搭好；第 1 章已迁移上线，其余章节正在从
LaTeX 源稿逐章迁移。尚未迁移的章节会在首页与侧边栏中标注为「本章正在迁移」。

## 部署

推送到 `main` 后，`.github/workflows/deploy.yml` 会构建并发布到 GitHub Pages。
仓库的 **Settings → Pages → Source** 需要选择 **GitHub Actions**。

本项目是**项目站点**，`base` 固定为 `/fcpp-for-dbd-md/`，不要给仓库设置自定义域名
（自定义域名只属于用户站点 `ZangXuanyi.github.io`）。

## 许可

- 文字与插图：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。
- 站点代码与插图源文件：[AGPL-3.0](./LICENSE)。
- 原始 LaTeX 源码：[AGPL-3.0](https://github.com/ZangXuanyi/fcpp-for-dbd/blob/main/LICENSE)；其中的文字内容同样以 CC BY 4.0 发布。

详见[版权与许可](https://book.realkawaiibaka.com/fcpp-for-dbd-md/licence.html)。
