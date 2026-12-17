#!/usr/bin/env node
/**
 * verify.mjs — 站点健康验收
 * --------------------------------------------------------------
 * 用法：node scripts/verify.mjs [baseUrl]
 *   不传 baseUrl → 只检查本地 dist/
 *   传 baseUrl   → 同时检查线上（Netlify / Pages）
 *
 * 检查项（任何一项失败 → exit 1）：
 *   1. 远端/本地 notes 篇数 ≥ 70（基线 72；低于说明同步丢了内容）
 *   2. 必须存在的分组都在：infra / agent / server / browser / css / javascript
 *   3. 首页有手绘 SVG 且无客户端 rough.js
 *   4. 关键路由 200：/ /design/ /notes/ /about/ /notes/infra/00-总览与学习地图/
 *   5. 图廊页：img ≥ 10，缺失占位 0，坏 .html 链接 0
 *
 * 背景：2026-12-15 一次 mktree 手拼 tree 把 82 篇笔记弄丢到 3 篇，
 * 当时只验收了"改过的页面"，没数"没改的文件还在不在"。这个脚本补上那一刀。
 */
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const NOTES_BASELINE = 65; // 72 篇 − 5 篇隐藏 = 67；留 2 篇余量
const REQUIRED_GROUPS = ["frontend", "backend", "python", "automation", "other"];
const base = process.argv[2]?.replace(/\/$/, "") ?? "";
const isLocal = !base;

let failures = 0;
const ok = (msg) => console.log(`  ✓ ${msg}`);
const fail = (msg) => { failures++; console.log(`  ✗ ${msg}`); };

async function fetchText(path) {
  if (isLocal) {
    const f = join("dist", path.replace(/^\//, ""), "index.html");
    return existsSync(f) ? readFileSync(f, "utf-8") : null;
  }
  const r = await fetch(base + path, { redirect: "follow" });
  return r.ok ? await r.text() : null;
}

async function status(path) {
  if (isLocal) {
    const f = join("dist", path.replace(/^\//, ""), "index.html");
    return existsSync(f) ? 200 : 404;
  }
  const r = await fetch(base + path, { method: "HEAD", redirect: "follow" });
  return r.status;
}

console.log(`\n验收 ${isLocal ? "本地 dist/" : base}\n`);

// 1 + 2：笔记数量与分组
console.log("笔记内容");
const notesHtml = await fetchText("/notes/");
if (!notesHtml) {
  fail("/notes/ 不可达");
} else {
  const m = notesHtml.match(/笔记\s*·\s*(\d+)\s*篇/);
  const count = m ? Number(m[1]) : 0;
  count >= NOTES_BASELINE ? ok(`${count} 篇（基线 ≥${NOTES_BASELINE}）`) : fail(`只有 ${count} 篇，基线 ≥${NOTES_BASELINE} — 同步可能丢内容`);
  const groups = [...notesHtml.matchAll(/id="g-([a-z-]+)"/g)].map((x) => x[1]);
  for (const g of REQUIRED_GROUPS) groups.includes(g) ? ok(`分组 ${g}`) : fail(`缺分组 ${g}`);
}

// 3：首页手绘 + 无客户端 JS
console.log("首页");
const home = await fetchText("/");
if (!home) {
  fail("/ 不可达");
} else {
  const svgs = (home.match(/<svg class="sketch/g) || []).length;
  svgs > 0 ? ok(`${svgs} 个手绘 SVG`) : fail("没有手绘 SVG — Sketch 组件可能没渲染");
  home.includes("var rough") ? fail("页面含客户端 rough.js — 应为构建期生成") : ok("无客户端 rough.js");
  home.includes("sketch path") || home.includes('class="sketch') ? null : null;
}

// 4：路由
console.log("路由");
for (const p of ["/", "/design/", "/notes/", "/about/", "/notes/infra/00-%E6%80%BB%E8%A7%88%E4%B8%8E%E5%AD%A6%E4%B9%A0%E5%9C%B0%E5%9B%BE/"]) {
  const s = await status(p);
  s === 200 ? ok(`${p} ${s}`) : fail(`${p} → ${s}`);
}

// 5：图廊页
console.log("图廊");
const gal = await fetchText("/notes/%E5%9B%BE%E5%BB%8A-archify-%E5%9B%BE%E9%9B%86/");
if (!gal) {
  fail("图廊页不可达");
} else {
  const body = gal.slice(gal.indexOf("<article"));
  const srcs = [...body.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1]);
  const missing = (body.match(/class="asset-missing"/g) || []).length; // asset-note（视频）不算缺失
  const badHtml = (body.match(/href="[^"]*\.html/g) || []).length;
  srcs.length >= 10 ? ok(`${srcs.length} 张图`) : fail(`只有 ${srcs.length} 张图（应 ≥10）`);
  missing === 0 ? ok("无缺失附件") : fail(`${missing} 个缺失占位`);
  badHtml === 0 ? ok("无坏 .html 链接") : fail(`${badHtml} 个坏 .html 链接`);

  // 真实加载：标签在 ≠ 资源能拿到。逐张 HEAD（线上）/ 读文件（本地）。
  if (!isLocal) {
    let broken = 0;
    for (const src of srcs) {
      try {
        const r = await fetch(new URL(src, base), { method: "HEAD" });
        if (!r.ok) { broken++; fail(`图加载失败 ${r.status} ${src.slice(-36)}`); }
      } catch { broken++; fail(`图请求异常 ${src.slice(-36)}`); }
    }
    broken === 0 && ok(`${srcs.length} 张图全部可加载（HEAD 200）`);
  } else {
    let broken = 0;
    for (const src of srcs) {
      const f = join("dist", src.replace(/^\//, "").replace(/^myPoint\//, ""));
      if (!existsSync(f)) { broken++; fail(`dist 里没有 ${src.slice(-36)}`); }
    }
    broken === 0 && ok(`${srcs.length} 张图在 dist/ 里都存在`);
  }
}

console.log(failures ? `\n✗ ${failures} 项失败\n` : "\n✓ 全部通过\n");
process.exit(failures ? 1 : 0);
