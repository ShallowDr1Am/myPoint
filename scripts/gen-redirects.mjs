#!/usr/bin/env node
/**
 * gen-redirects.mjs — 为旧版笔记 URL 生成静态跳转页
 * --------------------------------------------------------------
 * 背景：重构前笔记挂在 /myPoint/<slug>/，重构后统一到 /myPoint/notes/<slug>/。
 *       GitHub Pages 不支持服务器端跳转，Astro 的 redirects 又不会加 base 前缀，
 *       且部分旧 slug（含连续空格 → ---）与新 slug（合并为 -）不同。
 * 做法：对现有每篇笔记，在 public/_redirects/<旧slug>/index.html 生成一个
 *       meta-refresh + canonical 的跳转页，目标为新 slug（带 base 前缀）。
 *
 * 运行时机：npm run build 之前（package.json 的 prebuild）。
 */
import { readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE = (process.env.SITE_BASE ?? "/myPoint").replace(/\/$/, "");
const NOTES_DIR = "src/content/notes";
const OUT_DIR = "public/_redirects";

/** 旧版 slug 规则（原 scripts/preprocess-notes.js 的 textToSlug）：小写、空白→-、去掉非法字符但不合并 */
function legacySlug(text) {
  return text
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\w一-鿿-]/g, "");
}

/** 新版 slug 规则（src/lib/notes.ts 的 toSlug）：在旧规则基础上合并连续连字符 */
function newSlug(text) {
  return legacySlug(text).replace(/-+/g, "-").replace(/^[.-]+|[.-]+$/g, "");
}

const files = readdirSync(NOTES_DIR).filter((f) => /\.(md|mdx)$/i.test(f));
const entries = files.map((f) => ({
  file: f,
  from: legacySlug(f.replace(/\.(md|mdx)$/i, "")),
  to: newSlug(f.replace(/\.(md|mdx)$/i, "")),
}));

let count = 0;
for (const { from, to } of entries) {
  const dir = join(OUT_DIR, from);
  mkdirSync(dir, { recursive: true });
  const target = `${BASE}/notes/${to}/`;
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>已迁移 → ${target}</title>
<meta http-equiv="refresh" content="0;url=${target}" />
<link rel="canonical" href="${process.env.SITE_URL ?? "https://shallowdr1am.github.io"}${target}" />
<meta name="robots" content="noindex" />
<style>body{font:15px/1.6 -apple-system,"PingFang SC",sans-serif;color:#1c1a17;background:#f7f4ee;margin:0;padding:48px}a{color:#c8452c}</style>
</head>
<body>
<p>这篇笔记已迁移到 <a href="${target}">${target}</a>。</p>
</body>
</html>
`;
  writeFileSync(join(dir, "index.html"), html);
  count++;
}

console.log(`✓ generated ${count} redirect pages in ${OUT_DIR}/`);
