/**
 * node --test src/lib/notes.test.mjs（通过 npm test 运行，需 Node 22.6+ 的 --experimental-strip-types）
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  toSlug, wikilinkToSlug, extractTitle, fileNameToTitle, noteTitle, categoryOf,
  dirOf, fileStemOf, noteIdToSlug, noteCategoryLabel,
} from "./notes.ts";

test("toSlug: 中文保留、空格转连字符、小写化", () => {
  assert.equal(toSlug("BFC 块格式化上下文.md"), "bfc-块格式化上下文");
  assert.equal(toSlug("CSS 盒模型"), "css-盒模型");
  assert.equal(toSlug("事件循环 - long task问题"), "事件循环-long-task问题");
});

test("toSlug: 嵌套路径保留目录分隔符（每段分别规范化）", () => {
  assert.equal(toSlug("infra/00-总览与学习地图.md"), "infra/00-总览与学习地图");
  assert.equal(toSlug("infra/refactor-lab/README.md"), "infra/refactor-lab/readme");
  assert.equal(toSlug("./go/并发/ Main"), "go/并发/main");
});

test("toSlug: 去掉 URL 非法字符", () => {
  assert.equal(toSlug("什么是 BFC?"), "什么是-bfc");
  assert.equal(toSlug("a/b\\c"), "a/bc");
  assert.equal(toSlug("  leading and trailing  "), "leading-and-trailing");
});

test("wikilinkToSlug: 取 | 前面的目标，支持带目录的目标", () => {
  assert.equal(wikilinkToSlug("CSS 盒模型"), "css-盒模型");
  assert.equal(wikilinkToSlug("文档流|看文档流"), "文档流");
  assert.equal(wikilinkToSlug("infra/03-POJO 与 DAO 层"), "infra/03-pojo-与-dao-层");
});

test("extractTitle: 优先 H1，其次 H2/H3，否则 null", () => {
  assert.equal(extractTitle("# 标题一\n\n正文"), "标题一");
  assert.equal(extractTitle("### 只有三级\n\n正文"), "只有三级");
  assert.equal(extractTitle("没有任何标题"), null);
  assert.equal(extractTitle(undefined), null);
});

test("fileNameToTitle / fileStemOf: 只看最后一段", () => {
  assert.equal(fileNameToTitle("事件循环 - long task问题.md"), "事件循环   long task问题");
  assert.equal(fileStemOf("infra/refactor-lab/README.md"), "README");
  assert.equal(fileNameToTitle("infra/03-POJO-与-DAO-层"), "03 POJO 与 DAO 层");
});

test("noteTitle: 文件名优先，正文 H1 不覆盖；readme 回退到 H1；嵌套 id 取文件名", () => {
  assert.equal(noteTitle("文档流", "文档流是指…\n\n# 差别"), "文档流");
  assert.equal(noteTitle("事件循环 - long task问题", "### 浏览器事件循环"), "事件循环 - long task问题");
  assert.equal(noteTitle("readme", "# Astro Starter Kit: Minimal"), "Astro Starter Kit: Minimal");
  assert.equal(noteTitle("infra/refactor-lab/readme", "# 重构实验室"), "重构实验室");
  assert.equal(noteTitle("infra/00-总览与学习地图", ""), "00-总览与学习地图");
});

test("dirOf: 目录部分", () => {
  assert.equal(dirOf("infra/00-x.md"), "infra");
  assert.equal(dirOf("infra/refactor-lab/README.md"), "infra/refactor-lab");
  assert.equal(dirOf("跨域.md"), "");
});

test("categoryOf: 一级目录即分类；顶层文件按关键字兜底", () => {
  assert.equal(categoryOf("infra/03-POJO 与 DAO 层", "POJO"), "infra");
  assert.equal(categoryOf("agent/skill-design", "Skill 设计"), "agent");
  assert.equal(categoryOf("css/BFC", "BFC"), "css");
  assert.equal(categoryOf("跨域", "跨域解决方案"), "browser");
  assert.equal(categoryOf("文档流", "文档流"), "css");
  assert.equal(categoryOf("LeetCode 复盘与语法错题本", "LeetCode 复盘"), "note");
});

test("noteIdToSlug 与 noteCategoryLabel", () => {
  assert.equal(noteIdToSlug("infra/01-术语表.md"), "infra/01-术语表");
  assert.equal(noteCategoryLabel("infra"), "基础设施");
  assert.equal(noteCategoryLabel("unknown-dir"), "unknown-dir");
});
