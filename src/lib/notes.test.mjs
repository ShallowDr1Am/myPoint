/**
 * node --test src/lib/notes.test.mjs（通过 npm test 运行，需 Node 22.6+ 的 --experimental-strip-types）
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  toSlug, wikilinkToSlug, extractTitle, fileNameToTitle, noteTitle, categoryOf, parseHiddenList, isHidden,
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

test("categoryOf: 按阅读主题分五类，关键词优先于目录", () => {
  // 目录直映射
  assert.equal(categoryOf("infra/03-POJO 与 DAO 层", "POJO"), "backend");
  assert.equal(categoryOf("agent/LCEL", "LCEL"), "python");
  assert.equal(categoryOf("css/BFC", "BFC"), "frontend");
  assert.equal(categoryOf("go/import副作用", "import"), "backend");
  // 关键词能把 browser/ 里的工具篇捞出来
  assert.equal(categoryOf("browser/CDP（Chrome DevTools Protocol）", "CDP"), "automation");
  assert.equal(categoryOf("ideas/Playwright Console", "Playwright"), "automation");
  // SSE 归前端
  assert.equal(categoryOf("browser/SSE 流式文本解析", "SSE"), "frontend");
  // TODO / 面试类默认隐藏
  assert.equal(categoryOf("后端框架技能树TODO", "技能树"), "hidden");
  assert.equal(categoryOf("infra/07-技术TODO", "技术TODO"), "hidden");
  assert.equal(categoryOf("infra/13-Nacos 面试题设计与评分卡", "Nacos"), "hidden");
  // 兜底
  assert.equal(categoryOf("LeetCode 复盘与语法错题本", "LeetCode"), "other");
});

test("隐藏名单：解析与匹配", () => {
  const md = `# 不展示的\n\n<!-- 注释 -->\n- 后端框架技能树TODO\n- infra/07-技术TODO\n\`小说RAG — 代码阅读清单\`\n`;
  const h = parseHiddenList(md);
  assert.deepEqual(h, ["后端框架技能树TODO", "infra/07-技术TODO", "小说RAG — 代码阅读清单"]);
  // 按路径、按文件名、按 stem 都能匹配
  assert.ok(isHidden("后端框架技能树TODO.md", h));
  assert.ok(isHidden("infra/07-技术TODO.md", h));
  assert.ok(isHidden("agent/小说RAG — 代码阅读清单.md", h));
  // 不在名单里的不匹配；前缀相似也不误伤
  assert.ok(!isHidden("infra/08-日志治理.md", h));
  assert.ok(!isHidden("infra/07-技术TODO-续.md", h));
  // 空文件 / undefined
  assert.deepEqual(parseHiddenList(undefined), []);
});

test("noteIdToSlug 与 noteCategoryLabel", () => {
  assert.equal(noteIdToSlug("infra/01-术语表.md"), "infra/01-术语表");
  assert.equal(noteCategoryLabel("backend"), "后端");
  assert.equal(noteCategoryLabel("python"), "Python · Agent");
  assert.equal(noteCategoryLabel("unknown-dir"), "unknown-dir");
});
