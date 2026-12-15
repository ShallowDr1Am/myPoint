import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
import { toSlug } from "./lib/notes";

/**
 * notes：由 myObsidian 的 sync-to-astro workflow 自动同步，禁止手改目录内容。
 * id 用 slug 规范化（中文保留、空格→连字符），这样 URL 和 id 一致，不必再做映射。
 */
const notes = defineCollection({
  loader: glob({
    pattern: ["**/*.md", "**/*.mdx"],
    base: "./src/content/notes",
    generateId: ({ entry }) => toSlug(entry.replace(/\.(md|mdx)$/i, "").replace(/^\.\//, "")),
  }),
});

/**
 * works：精选案例（手写）。一篇案例 = 一个 Markdown 文件 + frontmatter。
 * 后续若需嵌入 React Demo，可平滑升级为 .mdx（只需在 pattern 加 mdx）。
 */
const works = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/works" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    year: z.number(),
    tags: z.array(z.string()).default([]),
    cover: z.string().optional(),        // /public 下的路径，如 /covers/theme.svg
    coverStyle: z.enum(["light", "dark"]).default("light"),
    order: z.number().default(0),
    draft: z.boolean().default(false),
  }),
});

/**
 * lab：Craft Lab 小实验（手写，每周 +1）。
 * kind 决定列表里的“迷你可视化”类型；详见 components/LabCell.astro。
 */
const lab = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/lab" }),
  schema: z.object({
    title: z.string(),
    week: z.number(),
    kind: z.enum(["typography", "color", "motion", "layout", "component"]),
    summary: z.string(),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { notes, works, lab };
