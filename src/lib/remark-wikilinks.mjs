/**
 * remark-wikilinks.mjs — 在构建时把 Obsidian 的 [[双链]] 转成站内链接
 * --------------------------------------------------------------
 * 取代原来的 scripts/preprocess-notes.js：
 *  - 不再改写 src/content/notes 里的文件（那个目录归 Obsidian 同步机器人管）
 *  - 链接目标使用 BASE_URL 前缀，部署在 /myPoint/ 子路径下也不会断
 *
 * 用法（astro.config.mjs）：
 *   markdown: { remarkPlugins: [remarkWikilinks] }
 *
 * 支持的语法：
 *   [[笔记名]]            → <a href="{base}/notes/笔记名-slug/">笔记名</a>
 *   [[笔记名|显示文本]]   → <a href="...">显示文本</a>
 */
import { visit } from "unist-util-visit";

/** 与 src/lib/notes.ts 的 toSlug 保持一致（这里是 JS 版，供 remark 使用） */
function toSlug(input) {
  return input
    .trim()
    .toLowerCase()
    .replace(/\.md$/i, "")
    .replace(/\s+/g, "-")
    .replace(/[^\p{Script=Han}\p{L}\p{N}\-_.~]/gu, "")
    .replace(/-+/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "");
}

/**
 * @param {{ base?: string }} [options]
 *   base: 站点部署前缀（如 "/myPoint"）。由 astro.config.mjs 传入，
 *         因为 content loader 里拿不到 import.meta.env。
 */
export function remarkWikilinks(options = {}) {
  const base = (options.base ?? "/").replace(/\/$/, "");
  const NOTES_PREFIX = `${base}/notes/`;

  return (tree) => {
    visit(tree, "text", (node, index, parent) => {
      const value = node.value;
      if (!value || !value.includes("[[")) return;

      // 把一段文本按 [[...]] 切开，交替生成 text / link 节点
      const parts = value.split(/(\[\[[^\]]+\]\])/g).filter(Boolean);
      if (!parts.some((p) => /^\[\[[^\]]+\]\]$/.test(p))) return;

      const newChildren = parts.map((part) => {
        const m = part.match(/^\[\[([^\]]+)\]\]$/);
        if (!m) return { type: "text", value: part };
        const [target, alias] = m[1].split("|");
        return {
          type: "link",
          url: `${NOTES_PREFIX}${toSlug(target)}/`,
          children: [{ type: "text", value: (alias ?? target).trim() }],
        };
      });

      parent.children.splice(index, 1, ...newChildren);
      return index + newChildren.length; // 跳过刚插入的节点
    });
  };
}

export default remarkWikilinks;
