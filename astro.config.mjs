// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";
import remarkWikilinks from "./src/lib/remark-wikilinks.mjs";
import remarkObsidianAssets from "./src/lib/remark-obsidian-assets.mjs";

// 部署前缀：GitHub Pages 项目站点传 /myPoint；Netlify（自定义根域名）留空。
// 统一用环境变量 SITE_BASE 控制，两个平台共用一套代码。
const BASE = (process.env.SITE_BASE ?? "/myPoint").replace(/\/$/, "");

// https://astro.build/config
export default defineConfig({
  // 部署在 GitHub Pages 的项目站点：https://shallowdr1am.github.io/myPoint/
  // sitemap / canonical 用；Netlify 上传 SITE_URL 覆盖
  site: process.env.SITE_URL ?? "https://shallowdr1am.github.io",
  base: BASE,
  trailingSlash: "always",
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    remarkPlugins: [[remarkWikilinks, { base: BASE }], [remarkObsidianAssets, { root: "src/content/notes" }]],
    shikiConfig: {
      theme: "github-dark",
      wrap: true,
    },
  },
  // 旧的笔记 URL（/myPoint/<slug>/）→ 新的 /myPoint/notes/<slug>/
  // Astro 的 redirects 不会自动加 base 前缀，且旧 slug 与新 slug 不同（--- vs -），
  // 所以改由 scripts/gen-redirects.mjs 生成静态跳转页到 public/_redirects/。
  integrations: [sitemap()],
});
