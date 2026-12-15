# myPoint — Design Engineer Portfolio

Zhou Yongqiang 的个人站：**作品 / 实验 / 笔记** 三个模块，部署在 GitHub Pages（<https://shallowdr1am.github.io/myPoint/>）。

```text
/                     首页：Hero · 两间展厅（01 Design / 02 Notes）· Selected Works · Craft Lab · Notes 清单
/design/              设计模块入口：Selected Works + Craft Lab
/design/work/[slug]/  精选案例（Markdown + frontmatter，src/content/works/）
/design/lab/          Craft Lab 实验墙
/design/lab/[slug]/   单个实验（src/content/lab/）
/notes/               笔记索引（按 Obsidian 目录分类）
/notes/[...slug]/     单篇笔记（src/content/notes/，由 Obsidian 同步机器人维护）
/about/               关于
/_redirects/<slug>/   旧 URL → /notes/<slug>/ 的静态跳转页（构建时生成）
```

## 开发

```sh
npm install
npm run dev        # http://localhost:4321/myPoint/
npm test           # lib/notes 纯函数单测（node --test）
npm run build      # 先生成跳转页，再 astro build
```

- 部署：push 到 `main` 触发 `.github/workflows/deploy.yml`（Node 22 → test → build → GitHub Pages）。
- 技术栈：Astro 6 · Tailwind v4（只做 reset + typography）· 纯 CSS design tokens（`src/styles/tokens.css`）。

## 内容维护

| 内容 | 位置 | 谁维护 |
| --- | --- | --- |
| 笔记 | `src/content/notes/` | **只由 `myObsidian` 的 sync-to-astro workflow 写入**，不要手改 |
| 精选案例 | `src/content/works/*.md` | 手写，frontmatter 见 `src/content.config.ts` |
| Craft Lab | `src/content/lab/*.md` | 手写，每周 +1 |

Obsidian 的 `[[wikilinks]]` 在构建时由 `src/lib/remark-wikilinks.mjs` 转为站内链接，不改写源文件。

## 设计语言

方向：“暖白纸感 × 衬线 × 朱砂红”（编辑式/画廊式）。所有颜色、字号、间距、动效曲线只定义在 `src/styles/tokens.css`，页面与组件只消费变量。
