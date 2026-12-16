/**
 * remark-obsidian-assets.mjs — 让 Obsidian 风格的图片/附件引用在 Astro 里成立
 * --------------------------------------------------------------
 * Obsidian 里写 ![[frame_01.png]] 或 ![](browser-cache-frames/frame_01.png)，
 * 它会在整个 vault 按文件名找附件，不管笔记在哪个目录。标准 Markdown 只认相对路径，
 * Astro 的 content 资源插件找不到文件会让整个构建失败。
 *
 * 三类改写（构建期，不改源文件）：
 *   a. ![[xxx.png]] / ![[xxx.png|300]]  Obsidian 嵌入语法 → 标准 ![](path)
 *   b. ![](相对路径) 解析不到           → 用 vault-index 全库找；找到则改写为相对笔记的正确路径
 *   c. 全库都没有                       → <span class="asset-missing">alt</span> 占位，不阻断构建
 *   外链（http/https/data:）原样放行。
 *
 * 用法：remarkPlugins: [[remarkObsidianAssets, { root: "src/content/notes" }]]
 */
import { visit } from "unist-util-visit";
import { buildVaultIndex, resolveAsset, noteDirOf } from "./vault-index.mjs";

const EMBED_RE = /!\[\[([^\]]+)\]\]/;

export function remarkObsidianAssets(options = {}) {
  const root = options.root ?? "src/content/notes";
  const index = buildVaultIndex(root);

  return (tree, file) => {
    const noteDir = noteDirOf(typeof file === "string" ? file : file?.history?.[0]);

    const resolve = (url) => resolveAsset(url, noteDir, index);
    const toAstroPath = (assetRel) => {
      const rel = noteDir ? relativePosix(noteDir, assetRel) : assetRel;
      return rel || assetRel;
    };
    const missing = (src, alt) => {
      // 视频（mp4/webm/mov）不同步进网页：Obsidian 内用 html 播放器看。给一句人话，不算"缺失"
      if (/\.(mp4|webm|mov|m4v)$/i.test(src)) {
        return { type: "html", value: `<span class="asset-note" data-src="${escapeAttr(src)}">视频 ${escapeHtml(src)} —— 在 Obsidian 内查看</span>` };
      }
      return {
        type: "html",
        value: `<span class="asset-missing" data-src="${escapeAttr(src)}">${escapeHtml(alt || src || "附件缺失")}</span>`,
      };
    };

    // ---- b/c：标准 Markdown 图片 ![](src) ----
    visit(tree, "image", (node) => {
      const r = resolve(node.url || "");
      if (!r) { Object.assign(node, missing(node.url ?? "", node.alt)); return; }
      if (r.external) return;
      node.url = toAstroPath(r.asset);
    });

    // ---- a：Obsidian 嵌入 ![[xxx.png]] / ![[xxx.png|300]]（留在 text 节点里） ----
    visit(tree, "text", (node, idx, parent) => {
      if (!parent || !node.value || !EMBED_RE.test(node.value)) return;
      const parts = node.value.split(/(!\[\[[^\]]+\]\])/g).filter(Boolean);
      if (!parts.some((part) => /^!\[\[[^\]]+\]\]$/.test(part))) return;

      const out = parts.map((part) => {
        const m = part.match(/^!\[\[([^\]]+)\]\]$/);
        if (!m) return { type: "text", value: part };
        const [target, size] = m[1].split("|");
        const src = target.trim();
        const alt = src.replace(/\.[^.]+$/, "").split("/").pop();
        const r = resolve(src);
        if (!r) return missing(src, alt);
        if (r.external) return { type: "image", url: src, alt };
        const node2 = { type: "image", url: toAstroPath(r.asset), alt };
        const w = parseInt(size, 10);
        if (w) node2.title = String(w);
        return node2;
      });
      parent.children.splice(idx, 1, ...out);
      return idx + out.length;
    });
  };
}

function relativePosix(from, to) {
  const a = from.split("/").filter(Boolean);
  const b = to.split("/").filter(Boolean);
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return [...Array(a.length - i).fill(".."), ...b.slice(i)].join("/") || ".";
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}
function escapeAttr(s) {
  return escapeHtml(s).replace(/'/g, "&#39;");
}

export default remarkObsidianAssets;
