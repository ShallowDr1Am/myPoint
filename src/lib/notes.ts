/**
 * notes.ts — 笔记模块的纯函数工具
 * --------------------------------------------------------------
 * 这里的所有函数都不依赖 Astro 运行时，可以在 node 里单测。
 * Astro content loader 用 generateId() 生成 id，页面用 slug 规范化生成 URL。
 */

/** 文件名（不含扩展名）或任意标题 → URL 安全的 slug（保留中文） */
export function toSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\.md$/i, "")
    .replace(/\s+/g, "-") // 空格 → 连字符
    .replace(/[^\p{Script=Han}\p{L}\p{N}\-_.~]/gu, "") // 只保留字母/数字/中文/连字符；去掉 ? : / 等非法字符
    .replace(/-+/g, "-") // 合并连续连字符
    .replace(/^[.-]+|[.-]+$/g, ""); // 去掉首尾的 . 和 -
}

/** [[wikilink]] 文本 → 目标笔记的 slug；用于把 Obsidian 双链转成站内链接 */
export function wikilinkToSlug(linkText: string): string {
  const [target] = linkText.split("|"); // [[目标|显示文本]] → 目标
  return toSlug(target);
}

/**
 * 从 Markdown 正文里提取标题：
 * 1. 第一个 H1；2. 否则第一个 H2/H3；3. 否则 null（由调用方回退到文件名）
 */
export function extractTitle(body: string | undefined): string | null {
  if (!body) return null;
  const h1 = body.match(/^#\s+(.+?)\s*$/m);
  if (h1) return h1[1].trim();
  const h2 = body.match(/^#{2,3}\s+(.+?)\s*$/m);
  if (h2) return h2[1].trim();
  return null;
}

/** 文件名（不含扩展名）作为“人读”的标题：把 - 和 _ 还原为空格 */
export function fileNameToTitle(id: string): string {
  return id
    .replace(/\.(md|mdx)$/i, "")
    .replace(/[-_]+/g, " ")
    .trim();
}

/**
 * 笔记的展示标题。
 * Obsidian 笔记以“文件名”为权威标题（正文里的 H1 可能出现在中间、也可能缺失），
 * 所以：文件名优先；只有文件名是 readme / index 这类泛名时，才回退到正文标题。
 */
export function noteTitle(id: string, body: string | undefined): string {
  const raw = id.replace(/\.(md|mdx)$/i, "").replace(/_/g, " ").replace(/\s+/g, " ").trim();
  if (!/^(readme|index|untitled)$/i.test(raw)) return raw;
  return extractTitle(body) ?? raw;
}

/**
 * 把 Obsidian 笔记 id（通常是文件名）映射到 URL slug。
 * Astro glob loader 的 generateId 默认是“去掉扩展名的相对路径”，
 * 这里和 content.config.ts 的自定义 generateId 保持一致。
 */
export function noteIdToSlug(id: string): string {
  return toSlug(id);
}

/**
 * 笔记分类：根据 Obsidian 目录结构（css/ javascript/ browser/ go/）推断。
 * 同步脚本会把文件平铺到 notes/ 下，但保留目录前缀；没有前缀时按文件名 + 标题关键字兜底。
 */
export function categoryOf(id: string, title: string): string {
  const seg = id.split("/")[0];
  if (/^(css|javascript|browser|go|engineering)$/i.test(seg)) return seg.toLowerCase();
  const stem = fileNameToTitle(id).toLowerCase();
  const t = `${stem} ${title.toLowerCase()}`;
  if (/bfc|盒模型|文档流|css|布局|浮动|定位/.test(t)) return "css";
  if (/事件循环|promise|async|task|js|javascript/.test(t)) return "javascript";
  if (/浏览器|url|跨域|进程|线程|标签|缓存|渲染/.test(t)) return "browser";
  if (/\bgo\b/.test(t)) return "go";
  return "note";
}

/** Craft Lab 实验类型的中文标签（frontmatter 里保留英文枚举值） */
export const LAB_KIND_LABEL: Record<string, string> = {
  typography: "排版",
  color: "色彩",
  motion: "动效",
  layout: "布局",
  component: "组件",
};
export function labKindLabel(kind: string): string {
  return LAB_KIND_LABEL[kind] ?? kind;
}

/** 笔记分类的中文标签（按 Obsidian 目录推断） */
export const NOTE_CATEGORY_LABEL: Record<string, string> = {
  css: "CSS",
  javascript: "JavaScript",
  browser: "浏览器",
  go: "Go",
  engineering: "工程化",
  note: "其他",
};
export const NOTE_CATEGORY_ORDER = ["css", "javascript", "browser", "go", "engineering", "note"];
