/**
 * notes.ts — 笔记模块的纯函数工具
 * --------------------------------------------------------------
 * 这里的所有函数都不依赖 Astro 运行时，可以在 node 里单测。
 *
 * 约定：笔记 id = 相对 src/content/notes 的路径（不含扩展名），
 * 例如 "infra/00-总览与学习地图"、"browser/跨域"。
 * 顶层文件 id 没有目录段，例如 "readme"。
 */

/** 一段路径（不含 /）→ URL 安全的 slug：保留中文，空白→连字符 */
function slugSegment(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{Script=Han}\p{L}\p{N}\-_.~]/gu, "") // 去掉 ? : 等非法字符
    .replace(/-+/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "");
}

/**
 * 笔记 id（相对路径）或任意标题 → URL slug。
 * 目录分隔符 "/" 保留，所以 "infra/00-总览" → "infra/00-总览"，对应嵌套路由 /notes/infra/00-总览/。
 */
export function toSlug(input: string): string {
  return input
    .trim()
    .replace(/\.(md|mdx)$/i, "")
    .split("/")
    .filter((seg) => seg && seg !== ".") // 去掉空段和 "./"
    .map(slugSegment)
    .join("/");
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

/** id 的最后一段（文件名，不含扩展名） */
export function fileStemOf(id: string): string {
  return id.replace(/\.(md|mdx)$/i, "").split("/").filter(Boolean).pop() ?? "";
}

/** 文件名（不含扩展名、不含目录）作为“人读”的标题：把 - 和 _ 还原为空格 */
export function fileNameToTitle(id: string): string {
  return fileStemOf(id).replace(/[-_]+/g, " ").trim();
}

/**
 * 笔记的展示标题。
 * Obsidian 笔记以“文件名”为权威标题（正文里的 H1 可能出现在中间、也可能缺失），
 * 所以：文件名优先；只有文件名是 readme / index 这类泛名时，才回退到正文标题。
 * 文件名前面的 "00-" 这类序号前缀保留——它承载了阅读顺序。
 */
export function noteTitle(id: string, body: string | undefined): string {
  const raw = fileStemOf(id).replace(/_/g, " ").replace(/\s+/g, " ").trim();
  if (!/^(readme|index|untitled)$/i.test(raw)) return raw;
  return extractTitle(body) ?? raw;
}

/** id → URL slug（目录结构保留） */
export function noteIdToSlug(id: string): string {
  return toSlug(id);
}

/** id 的目录部分（可能为空串），例如 "infra/refactor-lab/README" → "infra/refactor-lab" */
export function dirOf(id: string): string {
  return id.replace(/\.(md|mdx)$/i, "").split("/").slice(0, -1).filter(Boolean).join("/");
}

/**
 * 笔记分类：按阅读心智分 5 类，不再 1:1 跟 Obsidian 目录。
 * 规则：先按一级目录查表；目录没命中或要细分时，再按标题关键词。
 */
const DIR_CATEGORY: Record<string, NoteCategory> = {
  css: "frontend", javascript: "frontend", browser: "frontend",
  infra: "backend", server: "backend", go: "backend",
  agent: "python",
};
const KEYWORD_CATEGORY: [RegExp, NoteCategory][] = [
  [/cdp|browser-use|playwright|自动化|devtools/i, "automation"],
  [/sse|流式/i, "frontend"],
  [/todo|待办|技能树|面试题|评分卡/i, "hidden"], // 这类默认隐藏，可通过白名单放行
];
export type NoteCategory = "frontend" | "automation" | "backend" | "python" | "other" | "hidden";

export function categoryOf(id: string, title: string): NoteCategory {
  const segs = id.replace(/\.(md|mdx)$/i, "").split("/").filter(Boolean);
  const t = `${fileStemOf(id)} ${title}`;
  // 关键词优先（它能把 browser/ 里的 CDP 精确捞出来）
  for (const [re, cat] of KEYWORD_CATEGORY) if (re.test(t)) return cat;
  if (segs.length > 1) return DIR_CATEGORY[slugSegment(segs[0]).toLowerCase()] ?? "other";
  return "other";
}

/** 笔记分类的中文标签 */
export const NOTE_CATEGORY_LABEL: Record<string, string> = {
  frontend: "前端",
  automation: "浏览器自动化",
  backend: "后端",
  python: "Python · Agent",
  other: "其他",
  hidden: "隐藏",
};
export const NOTE_CATEGORY_ORDER = ["frontend", "automation", "backend", "python", "other"];
export function noteCategoryLabel(category: string): string {
  return NOTE_CATEGORY_LABEL[category] ?? category;
}

/**
 * 隐藏名单：notes/_hidden.md 里每行一个文件名（不含 .md）或一段路径。
 * 匹配到的笔记：列表里不出现、分类计数不含、但直接访问 URL 仍可打开（不是删除）。
 * 想放行某篇：从文件里删掉那行即可。
 */
export function parseHiddenList(md: string | undefined): string[] {
  if (!md) return [];
  return md
    .split("\n")
    .map((l) => l.replace(/^[-*\s]+/, "").replace(/`/g, "").trim())
    .filter((l) => l && !l.startsWith("#") && !l.startsWith("<!--"))
    .map((l) => l.replace(/\.md$/i, ""));
}
export function isHidden(id: string, hidden: string[]): boolean {
  const stem = fileStemOf(id);
  const noExt = id.replace(/\.(md|mdx)$/i, "");
  return hidden.some((h) => noExt === h || noExt.endsWith("/" + h) || stem === h || noExt.startsWith(h + "/"));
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

