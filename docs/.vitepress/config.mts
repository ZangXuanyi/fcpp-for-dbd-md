import { defineConfig } from 'vitepress'
import { chineseSearchOptimize, pagefindPlugin } from 'vitepress-plugin-pagefind'
import footnote from 'markdown-it-footnote'

const repo = 'https://github.com/ZangXuanyi/fcpp-for-dbd-md'
const base = '/fcpp-for-dbd-md/'

/**
 * 全书章节清单。
 *
 * `text` 用于导航栏与侧边栏的章级入口；迁移某一章时，把侧边栏里的这一项
 * 展开成 group，并按 `1.1`、`1.2` 的编号补上各节条目即可。
 */
const chapters = [
  { text: '第 1 章　准备C++开发环境', link: '/setup/' },
  { text: '第 2 章　C语言入门', link: '/c-basics/' },
  { text: '第 3 章　C的进阶', link: '/c-advanced/' },
  { text: '第 4 章　从C到C++', link: '/cpp-transition/' },
  { text: '第 5 章　C++的面向对象编程与泛型编程', link: '/cpp-oop/' },
  { text: '第 6 章　STL、区间和视图', link: '/cpp-stl/' },
  { text: '第 7 章　C++的多线程编程', link: '/cpp-concurrency/' },
  { text: '第 8 章　C++的构建系统', link: '/cpp-build/' },
  { text: '第 9 章　C++的包管理和常用包简介', link: '/cpp-packages/' },
  { text: '第 10 章　算法基础', link: '/cpp-algorithms/' },
]

export default defineConfig({
  lang: 'zh-CN',
  title: 'C++基础能力手册',
  description: '从开发环境、C/C++ 语言到算法基础：一本讲清楚「为什么」的 C++ 讲义',
  base,

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}favicon.svg` }],
    ['meta', { name: 'theme-color', content: '#1f4e79' }],
    ['meta', { name: 'author', content: '臧炫懿' }],
  ],

  markdown: {
    math: true,
    image: { lazyLoading: true },
    config(md) {
      md.use(footnote)
    },
  },

  vite: {
    plugins: [
      pagefindPlugin({
        btnPlaceholder: '搜索',
        placeholder: '搜索文档…',
        emptyText: '没有找到相关内容',
        heading: '共 {{searchResult}} 条结果',
        customSearchQuery: chineseSearchOptimize,
        excludeSelector: ['img', 'a.header-anchor', '.fai-comments'],
        filter: item => !item.route.includes('404'),
      }),
    ],
  },

  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      {
        text: '目录',
        items: chapters.map(({ text, link }) => ({ text, link })),
      },
      { text: '版权', link: '/licence' },
    ],

    sidebar: [
      {
        text: '正文',
        items: [
          {
            text: '第 1 章　准备C++开发环境',
            collapsed: false,
            items: [
              { text: '本章导读', link: '/setup/' },
              { text: '1.1 IDE', link: '/setup/01-ide' },
              { text: '1.2 EC 范式', link: '/setup/02-ec' },
            ],
          },
          {
            text: '第 2 章　C语言入门',
            collapsed: false,
            items: [
              { text: '本章导读', link: '/c-basics/' },
              { text: '2.1 基本语法', link: '/c-basics/01-basic-syntax' },
              { text: '2.2 控制程序的执行过程', link: '/c-basics/02-control-flow' },
              { text: '2.3 复合数据结构', link: '/c-basics/03-compound-data' },
              { text: '2.4 函数', link: '/c-basics/04-functions' },
            ],
          },
          {
            text: '第 3 章　C的进阶',
            collapsed: false,
            items: [
              { text: '本章导读', link: '/c-advanced/' },
              { text: '3.1 C的内存模型', link: '/c-advanced/01-memory-model' },
              { text: '3.2 指针', link: '/c-advanced/02-pointer' },
              { text: '3.3 多文件编程与链接过程', link: '/c-advanced/03-multi-file' },
            ],
          },
          {
            text: '第 4 章　从C到C++',
            collapsed: false,
            items: [
              { text: '本章导读', link: '/cpp-transition/' },
              { text: '4.1 从C到C++的过渡（上）', link: '/cpp-transition/01-cpp-basics' },
              { text: '4.1 从C到C++的过渡（下）', link: '/cpp-transition/02-cpp-modern' },
              { text: '4.2 智能指针和引用', link: '/cpp-transition/03-smart-pointers' },
              { text: '4.3 异常及其处理', link: '/cpp-transition/04-exceptions' },
            ],
          },
          {
            text: '第 5 章　C++的面向对象编程与泛型编程',
            collapsed: false,
            items: [
              { text: '本章导读', link: '/cpp-oop/' },
              { text: '5.1 面向对象编程（上）', link: '/cpp-oop/01-oop-basics' },
              { text: '5.1 面向对象编程（下）', link: '/cpp-oop/02-oop-inheritance' },
              { text: '5.2 泛型编程与概念', link: '/cpp-oop/03-templates' },
            ],
          },
          {
            text: '第 6 章　STL、区间和视图',
            collapsed: false,
            items: [
              { text: '本章导读', link: '/cpp-stl/' },
              { text: '6.1 C++的STL（一）', link: '/cpp-stl/01-stl-basics' },
              { text: '6.1 C++的STL（二）', link: '/cpp-stl/02-sequence-containers' },
              { text: '6.1 C++的STL（三）', link: '/cpp-stl/03-red-black-tree' },
              { text: '6.1 C++的STL（四）', link: '/cpp-stl/04-hash-heap-misc' },
              { text: '6.2 视图和范围', link: '/cpp-stl/05-ranges' },
            ],
          },
          {
            text: '第 7 章　C++的多线程编程',
            collapsed: false,
            items: [
              { text: '本章导读', link: '/cpp-concurrency/' },
              { text: '7.1 多线程基础', link: '/cpp-concurrency/01-threading-basics' },
              { text: '7.2 线程池与锁', link: '/cpp-concurrency/02-thread-pool' },
              { text: '7.3 更多同步原语', link: '/cpp-concurrency/03-sync-primitives' },
              { text: '7.4 无锁数据结构', link: '/cpp-concurrency/04-lock-free' },
            ],
          },
          {
            text: '第 8 章　C++的构建系统',
            collapsed: false,
            items: [
              { text: '本章导读', link: '/cpp-build/' },
              { text: '8.1 CMake', link: '/cpp-build/01-cmake' },
              { text: '8.2 XMake', link: '/cpp-build/02-xmake' },
              { text: '8.3 Meson', link: '/cpp-build/03-meson' },
            ],
          },
          {
            text: '第 9 章　C++的包管理和常用包简介',
            collapsed: false,
            items: [
              { text: '本章导读', link: '/cpp-packages/' },
              { text: '9.1 包管理与常用包', link: '/cpp-packages/01-packages' },
            ],
          },
          {
            text: '第 10 章　算法基础',
            collapsed: false,
            items: [
              { text: '本章导读', link: '/cpp-algorithms/' },
              { text: '10.1 算法基础', link: '/cpp-algorithms/01-algorithm-basics' },
              { text: '10.2 精确算法思想（上）', link: '/cpp-algorithms/02-exact-algorithms' },
              { text: '10.2 精确算法思想（下）', link: '/cpp-algorithms/03-dp-backtracking' },
              { text: '10.3 树和图的算法', link: '/cpp-algorithms/04-tree-graph' },
              { text: '10.4 搜索和排序', link: '/cpp-algorithms/05-sort-search' },
              { text: '10.5 近似算法与在线算法', link: '/cpp-algorithms/06-approx-online' },
            ],
          },
        ],
      },
      {
        text: '关于本站',
        items: [
          { text: '版权与许可', link: '/licence' },
          { text: '原始 LaTeX 源码', link: 'https://github.com/ZangXuanyi/fcpp-for-dbd' },
        ],
      },
    ],

    outline: { level: [2, 3], label: '本页目录' },
    docFooter: { prev: '上一篇', next: '下一篇' },
    sidebarMenuLabel: '菜单',
    returnToTopLabel: '回到顶部',
    darkModeSwitchLabel: '外观',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    externalLinkIcon: true,

    editLink: {
      pattern: `${repo}/edit/main/docs/:path`,
      text: '在 GitHub 上编辑此页',
    },

    lastUpdated: { text: '最后更新' },

    socialLinks: [{ icon: 'github', link: repo }],

    footer: {
      message:
        '文字与插图 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>'
        + ' · 站点代码与插图源文件 <a href="https://www.gnu.org/licenses/agpl-3.0.html" target="_blank" rel="noreferrer">AGPL-3.0</a>',
      copyright: '© 2026 臧炫懿',
    },

    notFound: {
      title: '页面不存在',
      quote: '这一页还没有写，或者已经被移动。',
      linkText: '返回首页',
    },
  },

  sitemap: {
    hostname: 'https://book.realkawaiibaka.com',
    transformItems(items) {
      return items.map(item => ({
        ...item,
        url: item.url.startsWith('http') ? item.url : `${base}${item.url.replace(/^\/+/, '')}`,
      }))
    },
  },
})
