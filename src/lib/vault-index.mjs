/**
 * vault-index.mjs — 构建期扫描 src/content/notes，建立 Obsidian 语义的“全库索引”
 * --------------------------------------------------------------
 * Obsidian 解析 [[双链]] 和 ![[附件]] 时是按文件名在整个 vault 里找，不管笔记在哪个目录。
 * 这里提供同样的能力：
 *   - notesByName : "CSS 盒模型"（文件名，不含扩展名，大小写不敏感）→ 相对路径 "css/CSS 盒模型.md"
 *   - assetsByName: "frame_01.png"                                  → 相对路径 "demos/browser-cache-frames/frame_01.png"
 *   - allPaths    : 所有笔记与附件的相对路径集合（用于“相对笔记目录”的快速命中）
 * 纯 node，无 Astro 依赖，可单测。
 */
import { readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, posix } from "node:path";

export const NOTE_EXT = /\.(md|mdx)$/i;
export const ASSET_EXT = /\.(png|jpe?g|gif|webp|svg|avif|mp4|webm|mov)$/i;

/** 跳过的目录：工具配置、备份、生成产物 */
// 与 myObsidian 的 sync-to-astro.yml 保持一致。
// 注意：assets/archify 是笔记真正引用的图表，必须索引；只排除 assets 下的产物子目录。
const SKIP_DIRS = new Set([
  ".git", ".github", ".obsidian", ".claude", ".archify", ".code-analysis-infra", ".trash",
  "scripts", "Users", "node_modules", "astro-repo",
]);
const SKIP_REL = ["assets/video"]; // labs 的预览图是笔记引用的内容，要索引

export function buildVaultIndex(root) {
  const notesByName = new Map();
  const assetsByName = new Map();
  const allPaths = new Set();
  if (!existsSync(root)) return { root, notesByName, assetsByName, allPaths };

  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (name.startsWith(".") || SKIP_DIRS.has(name) || /^\.backup-/.test(name)) continue;
      const full = join(dir, name);
      const st = statSync(full);
      if (st.isDirectory()) {
        const relDir = toPosix(relative(root, full));
        if (!SKIP_REL.includes(relDir)) walk(full);
        continue;
      }
      const rel = toPosix(relative(root, full));
      allPaths.add(rel);
      if (NOTE_EXT.test(name)) {
        push(notesByName, stem(name).toLowerCase(), rel);
      } else if (ASSET_EXT.test(name)) {
        push(assetsByName, name.toLowerCase(), rel);
      }
    }
  };
  walk(root);
  return { root, notesByName, assetsByName, allPaths };
}

function push(map, key, value) {
  const list = map.get(key);
  if (list) list.push(value); else map.set(key, [list ?? value]);
  if (list === undefined) map.set(key, [value]);
}

function stem(name) {
  return name.replace(/\.(md|mdx)$/i, "");
}
function toPosix(p) {
  return p.split("\\").join("/");
}

/**
 * 解析 Obsidian 双链目标 → 笔记相对路径（含扩展名）。找不到返回 null。
 * 优先级：完整相对路径（可省略 .md）> 文件名全库匹配。
 */
export function resolveNote(target, index) {
  const clean = decodeURIComponent(target).trim().replace(/^\.\//, "").split("#")[0].split("?")[0];
  if (!clean) return null;
  if (NOTE_EXT.test(clean) && index.allPaths.has(clean)) return clean;
  const withExt = `${clean}.md`;
  if (index.allPaths.has(withExt)) return withExt;
  const hits = index.notesByName.get(stem(clean).toLowerCase());
  return hits && hits.length ? hits[0] : null;
}

/**
 * 解析附件引用 → 附件相对路径。找不到返回 null。外链返回 { external: true }。
 * 优先级：相对笔记目录 > 相对 root > 文件名全库匹配。
 */
export function resolveAsset(raw, noteDir, index) {
  const clean = decodeURIComponent(raw).trim().replace(/^\.\//, "").split("#")[0].split("?")[0];
  if (!clean) return null;
  if (/^https?:|^data:|^mailto:|^\//.test(clean)) return { external: true };
  const relToNote = posix.normalize(posix.join(noteDir || ".", clean));
  if (index.allPaths.has(relToNote)) return { asset: relToNote };
  if (index.allPaths.has(clean)) return { asset: clean };
  const base = posix.basename(clean).toLowerCase();
  const hits = index.assetsByName.get(base);
  return hits && hits.length ? { asset: hits[0] } : null;
}

/** 笔记文件路径（绝对或含 src/content/notes）→ 相对 root 的目录，如 "browser"、"infra/refactor-lab" */
export function noteDirOf(filePath, rootMarker = "src/content/notes/") {
  const fp = String(filePath ?? "").split("\\").join("/");
  const i = fp.lastIndexOf(rootMarker);
  const rel = i >= 0 ? fp.slice(i + rootMarker.length) : posix.basename(fp);
  const dir = posix.dirname(rel);
  return dir === "." ? "" : dir;
}
