/**
 * node --test src/lib/notes.test.mjs
 * 用 node 内置 test runner 跑；通过 tsc 之外的方式直接验证 lib/notes.ts 的纯函数。
 * 为了不引入测试依赖，这里把 notes.ts 用 tsx 风格的运行时去掉类型……
 * 更简单：直接用 node 的 --experimental-strip-types（Node 22.6+）。
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { toSlug, wikilinkToSlug, extractTitle, fileNameToTitle, noteTitle, categoryOf } from "./notes.ts";

test("toSlug: 中文保留、空格转连字符、小写化", () => {
  assert.equal(toSlug("BFC 块格式化上下文.md"), "bfc-块格式化上下文");
  assert.equal(toSlug("事件循环 - long task问题"), "事件循环---long-task问题".replace(/-+/g, "-"));
  assert.equal(toSlug("CSS 盒模型"), "css-盒模型");
});

test("toSlug: 去掉 URL 非法字符", () => {
  assert.equal(toSlug("什么是 BFC?"), "什么是-bfc");
  assert.equal(toSlug("a/b\\c"), "abc");
  assert.equal(toSlug("  leading and trailing  "), "leading-and-trailing");
});

test("wikilinkToSlug: 取 | 前面的目标", () => {
  assert.equal(wikilinkToSlug("CSS 盒模型"), "css-盒模型");
  assert.equal(wikilinkToSlug("文档流|看文档流"), "文档流");
});

test("extractTitle: 优先 H1，其次 H2/H3，否则 null", () => {
  assert.equal(extractTitle("# 标题一\n\n正文"), "标题一");
  assert.equal(extractTitle("### 只有三级\n\n正文"), "只有三级");
  assert.equal(extractTitle("没有任何标题"), null);
  assert.equal(extractTitle(undefined), null);
});

test("fileNameToTitle: 把分隔符还原为空格", () => {
  assert.equal(fileNameToTitle("事件循环 - long task问题.md"), "事件循环   long task问题");
  assert.equal(fileNameToTitle("readme"), "readme");
});

test("noteTitle: 文件名优先，正文 H1 不覆盖；readme 回退到 H1", () => {
  assert.equal(noteTitle("文档流", "文档流是指…\n\n# 差别"), "文档流");
  assert.equal(noteTitle("事件循环 - long task问题", "### 浏览器事件循环"), "事件循环 - long task问题");
  assert.equal(noteTitle("readme", "# Astro Starter Kit: Minimal"), "Astro Starter Kit: Minimal");
  assert.equal(noteTitle("readme", ""), "readme");
});

test("categoryOf: 关键字同时看文件名与标题", () => {
  assert.equal(categoryOf("跨域", "跨域解决方案"), "browser");
  assert.equal(categoryOf("文档流", "文档流"), "css");
  assert.equal(categoryOf("事件循环 - long task问题", "浏览器事件循环"), "javascript");
});

test("categoryOf: 目录前缀优先，其次关键字", () => {
  assert.equal(categoryOf("css/BFC", "BFC"), "css");
  assert.equal(categoryOf("browser/x", "浏览器"), "browser");
  assert.equal(categoryOf("文档流", "文档流"), "css");
  assert.equal(categoryOf("事件循环", "事件循环 - long task问题"), "javascript");
  assert.equal(categoryOf("readme", "Astro Starter Kit"), "note");
});
