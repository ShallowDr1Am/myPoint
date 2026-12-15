# myPoint 重构设计：设计模块 × 文档模块

- 日期：2026-12-15
- 状态：已实现（分支 `refactor/design-notes-portfolio`）
- 范围：把原“纯笔记站”重构为 **作品集门户**：首页双入口 → `/design/*`（Selected Works + Craft Lab）与 `/notes/*`（Obsidian 同步笔记）。

## 1. 目标与非目标

**目标**
1. 首页成为个人门面：Hero + 两间展厅（01 Design / 02 Notes）+ 三个板块预览（Selected Works / Craft Lab / Notes）。
2. `/design/` 分两层：深度案例（works）与每周小实验（lab），内容用 Markdown + frontmatter 管理。
3. `/notes/` 保留 Obsidian 自动同步链路，**不碰** `src/content/notes/` 下任何文件。
4. 全站一套 design tokens，摆脱原站的 Tailwind 默认审美（渐变大圆角卡片 + cyan 配色）。
5. 旧 URL 不失效：`/myPoint/<slug>/` → `/myPoint/notes/<slug>/`。

**非目标（本轮不做）**
- 暗色模式（留到第 2 周色彩练习）。
- React Island / MDX 嵌入活 Demo（等 Lab 里出现第一个可复用交互再引入）。
- Monorepo 拆包（第 5–6 周再评估）。
- 全文搜索（Obsidian 同步的 `search-index.json` 仍在 `public/`，UI 后补）。

## 2. 视觉方向（已通过样板间 A/B/C/D 四轮确认）

**D = C 的构造 × A 的气质**。

| 层 | 决策 |
| --- | --- |
| 色彩 | 暖米白纸 `#f7f4ee`、炭黑 `#1c1a17`、朱砂红 `#c8452c` 为唯一强调色；深炭面板 `#1a1917` 仅用于 Lab/代码块 |
| 字体 | 标题 Fraunces（衬线）+ Noto Serif SC；正文 PingFang 系统栈；元信息 JetBrains Mono |
| 构造 | 巨型超轻字 Hero（第二行缩进）；展厅大行（幽灵编号 + 衬线大标题 + 圆形/箭头）；作品一墙一件 21:9 + 右侧展签；Lab 接触印样方格；Notes 多栏展览清单 |
| 质感 | 1px 发丝线分组（不画卡片框）、全站极轻 SVG 噪点、`prefers-reduced-motion` 尊重 |
| 尺度 | 字号 1.25 模数 8 档；间距 8pt 基线；版心 1360px |

所有值只定义在 `src/styles/tokens.css`，组件只消费变量。

## 3. 信息架构与路由

见 README 的路由表。关键决策：

- **路由前缀**：所有笔记进 `/notes/`，释放根路径给作品集；`[...slug].astro` 从根移入 `notes/`。
- **首页职责**：门户 + 预览，不放长文。
- **about** 重写为极简履历（原内容是 Astro 教程占位）。

## 4. 内容模型（`src/content.config.ts`）

| collection | 来源 | schema 要点 |
| --- | --- | --- |
| `notes` | Obsidian 同步（只读） | 无 schema；`generateId` = slug 规范化（中文保留、空白→`-`、合并连字符） |
| `works` | 手写 | title / summary / year / tags / cover? / coverStyle(light·dark) / order / draft |
| `lab` | 手写 | title / week / kind(typography·color·motion·layout·component) / summary / date / draft |

`draft: true` 的条目不会出现在任何列表和路由中。

## 5. Obsidian 兼容（最重要的约束）

同步 workflow（在 `myObsidian` 仓库）会 `rm -rf src/content/notes/*` 后重新拷贝并直接 push 到 `main`。因此：

1. **不改写笔记源文件**：原 `scripts/preprocess-notes.js` 会物理改写 `[[wikilink]]`，已删除；改为构建期 remark 插件 `src/lib/remark-wikilinks.mjs`。
2. **链接带 base**：插件通过 `astro.config.mjs` 显式传入 `{ base: "/myPoint" }`（content loader 里拿不到 `import.meta.env`），生成 `/myPoint/notes/<slug>/`。原站线上双链是断的（指向域名根），本次顺手修复。
3. **旧 URL 跳转**：Astro `redirects` 不加 base 前缀、且旧 slug（连续空格→`---`）与新 slug（`-`）不同，所以改为 `scripts/gen-redirects.mjs` 在 `prebuild` 生成静态 meta-refresh 页到 `public/_redirects/<旧slug>/`。`sync-to-astro.yml` **零改动**。
4. **标题以文件名为准**：Obsidian 笔记的 H1 可能缺失或出现在正文中间（`文档流.md` 的 H1 是 `# 差别`），所以 `noteTitle()` 文件名优先，仅 `readme/index` 回退到正文标题。

## 6. 组件边界

| 文件 | 职责 | 依赖 |
| --- | --- | --- |
| `layouts/BaseLayout.astro` | 唯一 `<html>` 骨架：SEO/OG/字体/导航/页脚 | SiteHeader, SiteFooter, href |
| `components/SiteHeader.astro` | 导航 + 当前项高亮 | href |
| `components/SiteFooter.astro` | 页脚 | href |
| `components/Prose.astro` | 笔记/案例正文排版（typography 插件 + tokens 覆盖） | — |
| `components/WorkCover.astro` | 无截图时的 CSS 封面占位 | — |
| `components/LabGlyph.astro` | Lab 列表的迷你可视化（按 kind） | — |
| `lib/notes.ts` | 纯函数：slug / 标题 / 分类（有单测） | — |
| `lib/href.ts` | 统一 base 前缀 | — |
| `lib/remark-wikilinks.mjs` | 构建期双链转换 | unist-util-visit |
| `scripts/gen-redirects.mjs` | 旧 URL 跳转页生成 | — |

## 7. 构建与 CI

- `npm run build` = `prebuild`（生成跳转页）→ `astro build`。
- `deploy.yml`：Node 22、`npm ci`、`npm test`、`npm run build`、`deploy-pages@v4`；移除了无意义的 `npm cache clean --force`，加了 `cache: npm`。
- 移除 `postcss.config.cjs`（引用了未安装的 `@tailwindcss/postcss`；实际走 `@tailwindcss/vite`）。
- 新增 `@astrojs/sitemap`；构建时 3MB GIF 自动优化为 webp。

## 8. 验证

- `npm test`：8 个纯函数用例通过。
- `npm run build`：16 页，0 错误。
- 浏览器逐页核对（桌面 1440 / 移动 390）：首页、design、design/work、design/lab、notes、notes 文章、about。
- 旧 URL 跳转页、双链 `/myPoint/notes/...` 前缀均已核对。
- 已知：`astro check` 在本机因 `@astrojs/language-server` 与 Volar 版本冲突无法运行（与业务代码无关），类型门禁以 build 为准。

## 9. 后续（与 6 周学习计划对齐）

- 第 1 周：补满 Craft Lab 的 5 个实验卡；案例 1 补 Before/After 图。
- 第 2 周：OKLCH 暖中性灰阶替换 tokens 中的手填灰阶；暗色模式。
- 第 4 周：第一个 React Island（Token 实时换肤）嵌入案例页，此时再引入 MDX。
