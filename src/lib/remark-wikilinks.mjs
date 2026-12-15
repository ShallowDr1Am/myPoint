/**
 * remark-wikilinks.mjs — 构建期把 Obsidian 的 [[双链]] 转成站内链接（不改写源文件）
 * --------------------------------------------------------------
 * 解析顺序（与 Obsidian 一致）：
 *   1. 目标写成完整相对路径（可省略 .md）→ 直接命中
 *   2. 否则按“文件名”在全库任意目录查找（vault-index）
 *   3. 都找不到 → 仍然生成链接，按 slug 直拼（保持原行为，不丢链接）
 *
 * 输出 URL：{base}/notes/{slug}/，slug 保留目录结构，如 /myPoint/notes/css/css-盒模型/
 *
 * 用法：remarkPlugins: [[remarkWikilinks, { base: "/myPoint", root: "src/content/notes" }]]
 */
import { visit } from "unist-util-visit";
import { buildVaultIndex, resolveNote } from "./vault-index.mjs";

/** 与 src/lib/notes.ts 的 toSlug 保持一致（这里是 JS 版，供 remark 使用） */
function toSlug(input) {
  return input
    .trim()
    .replace(/\.(md|mdx)$/i, "")
    .split("/")
    .filter((seg) => seg && seg !== ".")
    .map((seg) =>
      seg
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^\p{Script=Han}\p{L}\p{N}\-_.~]/gu, "")
        .replace(/-+/g, "-")
        .replace(/^[.-]+|[.-]+$/g, ""),
    )
    .join("/");
}

export function remarkWikilinks(options = {}) {
  const base = (options.base ?? "/").replace(/\/$/, "");
  const index = buildVaultIndex(options.root ?? "src/content/notes");
  const NOTES_PREFIX = `${base}/notes/`;

  return (tree) => {
    visit(tree, "text", (node, index_, parent) => {
      const value = node.value;
      if (!value || !value.includes("[[")) return;

      // 跳过 ![[...]]（嵌入）：它们归 remark-obsidian-assets 处理。
      // 做法：把嵌入替换成同长度的占位符再切分，最后按顺序还原。
      const embeds = value.match(/!\[\[[^\]]+\]\]/g) ?? [];
      let k = 0;
      const masked = value.replace(/!\[\[[^\]]+\]\]/g, () => `\u0000${k++}\u0000`);
      const parts = masked.split(/(\[\[[^\]]+\]\])/g).filter(Boolean);
      if (!parts.some((p) => /^\[\[[^\]]+\]\]$/.test(p))) return;
      const restore = (text) => text.replace(/\u0000(\d+)\u0000/g, (_, i) => embeds[Number(i)] ?? "");

      const newChildren = parts.map((part) => {
        const m = part.match(/^\[\[([^\]]+)\]\]$/);
        if (!m) return { type: "text", value: restore(part) };
        const [target, alias] = m[1].split("|");
        const text = (alias ?? target).trim();
        // Obsidian 专用的附件链接（交互 HTML 等）在网页上不存在：渲染成不可点的文字，而不是坏链接
        if (/\.(html?|pdf|canvas|base)$/i.test(target.trim())) {
          return { type: "text", value: text };
        }
        const resolved = resolveNote(target, index);
        const slug = toSlug(resolved ?? target);
        return {
          type: "link",
          url: `${NOTES_PREFIX}${slug}/`,
          children: [{ type: "text", value: text }],
        };
      });

      parent.children.splice(index_, 1, ...newChildren);
      return index_ + newChildren.length;
    });
  };
}

export default remarkWikilinks;
