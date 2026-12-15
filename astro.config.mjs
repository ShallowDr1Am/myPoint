// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";
import remarkWikilinks from "./src/lib/remark-wikilinks.mjs";
import remarkObsidianAssets from "./src/lib/remark-obsidian-assets.mjs";

const BASE = "/myPoint";

// https://astro.build/config
export default defineConfig({
  // 部署在 GitHub Pages 的项目站点：https://shallowdr1am.github.io/myPoint/
  site: "https://shallowdr1am.github.io",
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
