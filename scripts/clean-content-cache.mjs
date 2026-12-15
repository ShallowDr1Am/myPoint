#!/usr/bin/env node
/**
 * clean-content-cache.mjs — 构建前清理 Astro 的 content 渲染缓存
 * --------------------------------------------------------------
 * Astro 的 glob loader 会把 Markdown 渲染结果缓存在 node_modules/.astro/data-store.json，
 * 源文件不变就不重新渲染。于是改了 remark 插件（双链、附件解析）之后构建仍用旧结果，
 * 而且 CI 里每次都是干净环境不需要，但本地非常容易被误导。
 * 这里在 build 之前删掉它，保证插件改动总是生效。代价只是多几秒重新渲染。
 */
import { rmSync, existsSync } from "node:fs";

const targets = ["node_modules/.astro", ".astro"];
let removed = 0;
for (const t of targets) {
  if (existsSync(t)) {
    rmSync(t, { recursive: true, force: true });
    removed++;
  }
}
console.log(`✓ content cache cleared (${removed} dir(s))`);
