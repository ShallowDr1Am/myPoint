/**
 * sketch.ts — 构建期用 rough.js 生成手绘风 SVG path 数据（无 DOM，无客户端 JS）
 * --------------------------------------------------------------
 * 每个函数返回 string[]（SVG path 的 d 属性 + 样式），由 Sketch.astro 渲染成静态 <svg>。
 * seed 固定 → 每次构建结果一致。
 *
 * 新增图形：写一个函数，返回 SvgPath[]。坐标体系按 viewBox 来。
 */
import rough from "roughjs/bundled/rough.esm.js";

export interface SvgPath {
  d: string;
  stroke: string;
  strokeWidth: number;
  fill: string;
}

const rc = rough.generator();
type Opts = Record<string, unknown>;

/** 把一组 Drawable 转成 SvgPath[] */
function toSvg(drawables: unknown[], defaults: Opts): SvgPath[] {
  return drawables.flatMap((d) => {
    if (!d) return [];
    return (rc as any).toPaths(d).map((p: any) => ({
      d: p.d,
      stroke: (p.stroke ?? defaults.stroke ?? "none") as string,
      strokeWidth: (p.strokeWidth ?? defaults.strokeWidth ?? 1.6) as number,
      fill: (p.fill ?? "none") as string,
    }));
  });
}

/* ---------- 调色：全部走 CSS 变量，和站点 token 一致 ---------- */
export const C = {
  ink: "var(--ink)",
  ink2: "var(--ink-2)",
  ink3: "var(--ink-3)",
  accent: "var(--accent)",
  accentSoft: "var(--accent-soft)",
  wall: "var(--wall)",
  white: "rgba(255,255,255,.65)",
};

const B = (seed: number, o: Opts = {}): Opts => ({ roughness: 0.9, bowing: 1.1, strokeWidth: 1.6, seed, stroke: C.ink, ...o });

/* ============================================================
   实验卡图标（viewBox 0 0 120 72）
   ============================================================ */

export function glyphTypeScale(seed = 11): SvgPath[] {
  // Aa（手绘轮廓：用 path 画两个字母的简化形）+ 比例尺
  return toSvg(
    [
      // A：两斜一横
      rc.line(14, 62, 30, 12, B(seed, { stroke: C.ink, strokeWidth: 2.4 })),
      rc.line(30, 12, 46, 62, B(seed + 1, { stroke: C.ink, strokeWidth: 2.4 })),
      rc.line(21, 42, 39, 42, B(seed + 2, { stroke: C.ink, strokeWidth: 2.2 })),
      // a：圆 + 竖
      rc.circle(62, 50, 24, B(seed + 3, { stroke: C.ink, strokeWidth: 2.2 })),
      rc.line(74, 38, 74, 62, B(seed + 4, { stroke: C.ink, strokeWidth: 2.2 })),
      // 比例尺
      rc.curve([[88, 24], [100, 23], [114, 22]], B(seed + 5, { stroke: C.accent, strokeWidth: 2.2 })),
      rc.curve([[88, 40], [98, 39.5], [108, 39]], B(seed + 6, { stroke: C.ink3, strokeWidth: 1.6 })),
      rc.curve([[88, 55], [95, 54.6], [102, 54]], B(seed + 7, { stroke: C.ink3, strokeWidth: 1.4 })),
    ],
    {},
  );
}

export function glyphColor(seed = 21): SvgPath[] {
  const r = (x: number, y: number, s: Opts) => rc.rectangle(x, y, 40, 26, B(seed + x, s));
  return toSvg(
    [
      r(14, 10, { stroke: C.accent, fill: "var(--accent-soft)", fillStyle: "solid", strokeWidth: 2 }),
      r(62, 10, { stroke: C.ink, fill: "rgba(20,23,32,.08)", fillStyle: "solid", strokeWidth: 2 }),
      r(14, 42, { stroke: C.ink3, fill: C.white, fillStyle: "solid", strokeWidth: 2 }),
      r(62, 42, { stroke: C.accent, fill: "rgba(59,130,246,.2)", fillStyle: "solid", strokeWidth: 2 }),
    ],
    {},
  );
}

export function glyphMotion(seed = 31): SvgPath[] {
  return toSvg(
    [
      rc.line(12, 10, 12, 64, B(seed, { stroke: C.ink3, strokeWidth: 1.4 })),
      rc.line(12, 64, 114, 64, B(seed + 1, { stroke: C.ink3, strokeWidth: 1.4 })),
      rc.curve([[14, 62], [40, 58], [66, 36], [110, 12]], B(seed + 2, { stroke: C.accent, strokeWidth: 2.6 })),
      rc.circle(14, 62, 7, B(seed + 3, { stroke: C.ink, fill: C.ink, fillStyle: "solid" })),
      rc.circle(110, 12, 7, B(seed + 4, { stroke: C.accent, fill: C.accent, fillStyle: "solid" })),
    ],
    {},
  );
}

export function glyphLayout(seed = 41): SvgPath[] {
  return toSvg(
    [
      rc.rectangle(12, 8, 56, 58, B(seed, { stroke: C.ink, fill: "rgba(20,23,32,.08)", fillStyle: "solid", strokeWidth: 2 })),
      rc.rectangle(74, 8, 36, 26, B(seed + 1, { stroke: C.ink3, fill: C.white, fillStyle: "solid", strokeWidth: 2 })),
      rc.rectangle(74, 40, 36, 26, B(seed + 2, { stroke: C.accent, fill: "rgba(59,130,246,.14)", fillStyle: "solid", strokeWidth: 2 })),
    ],
    {},
  );
}

export function glyphComponent(seed = 51): SvgPath[] {
  return toSvg(
    [
      // 分段控件
      rc.rectangle(10, 24, 60, 26, B(seed, { stroke: C.ink3, fill: C.white, fillStyle: "solid", strokeWidth: 1.6 })),
      rc.rectangle(14, 28, 16, 18, B(seed + 1, { stroke: C.ink, fill: C.ink, fillStyle: "solid", strokeWidth: 1.6 })),
      rc.rectangle(34, 28, 16, 18, B(seed + 3, { stroke: C.ink3, strokeWidth: 1.4 })),
      // 按钮
      rc.rectangle(80, 26, 30, 22, B(seed + 2, { stroke: C.accent, fill: "var(--accent-soft)", fillStyle: "solid", strokeWidth: 2 })),
    ],
    {},
  );
}

/* 间距对比：两根长短不同的"呼吸"线 */
export function glyphSpacing(seed = 15): SvgPath[] {
  return toSvg(
    [
      rc.line(14, 20, 106, 20, B(seed, { stroke: C.ink, strokeWidth: 2.2 })),
      rc.line(14, 36, 50, 36, B(seed + 1, { stroke: C.accent, strokeWidth: 2.2 })),
      rc.line(62, 36, 106, 36, B(seed + 2, { stroke: C.accent, strokeWidth: 2.2 })),
      rc.line(14, 56, 70, 56, B(seed + 3, { stroke: C.ink3, strokeWidth: 2 })),
      rc.line(14, 64, 70, 64, B(seed + 4, { stroke: C.ink3, strokeWidth: 2 })),
    ],
    {},
  );
}

/* ============================================================
   展厅箭头（viewBox 0 0 64 44）
   ============================================================ */

export function arrow(seed = 61, stroke = C.ink): SvgPath[] {
  return toSvg(
    [
      rc.curve([[4, 22], [30, 18], [54, 22]], B(seed, { stroke, strokeWidth: 1.8 })),
      rc.line(42, 10, 56, 22, B(seed + 1, { stroke, strokeWidth: 1.8 })),
      rc.line(42, 34, 56, 22, B(seed + 2, { stroke, strokeWidth: 1.8 })),
    ],
    {},
  );
}

/* ============================================================
   "即将新增"占位：hachure 排线（viewBox 0 0 120 72）
   ============================================================ */

export function hachureBox(seed = 91): SvgPath[] {
  return toSvg(
    [rc.rectangle(16, 10, 88, 52, B(seed, { stroke: C.ink3, fill: C.accent, fillStyle: "hachure", hachureGap: 7, hachureAngle: -41, fillWeight: 0.8, roughness: 1.2 }))],
    {},
  );
}

/* ============================================================
   Logo 旁的小花（viewBox 0 0 120 120）—— 六瓣，DeepSeek 的弯水滴形
   ============================================================ */
const PETAL_D = "M0,0 C-13,-15 -14,-33 -7,-47 C-4,-53 0,-56 3,-57 C7,-55 10,-53 11,-50 C13,-42 12,-32 9,-24 C6,-14 3,-6 0,0 Z";

/** 返回按出现顺序排好的 path 组：茎 → 6 瓣（描边+填充）→ 花心。每条带 delay 信息 */
export interface SketchStroke { d: string; stroke: string; strokeWidth: number; fill: string; kind: "stroke" | "fill"; delay: number; }

export function logoFlower(seed = 101): { groups: { cls: string; transform: string; paths: SketchStroke[] }[] } {
  const cx = 60, cy = 52;
  const B = (s: number, o: Opts = {}): Opts => ({ roughness: 0.8, bowing: 0.6, strokeWidth: 1.5, seed: s, stroke: C.ink, ...o });
  const conv = (d: unknown, kind: "stroke" | "fill", delay: number): SketchStroke[] =>
    (rc as any).toPaths(d).map((p: any) => ({
      d: p.d,
      stroke: p.stroke && p.stroke !== "none" ? p.stroke : "none",
      strokeWidth: p.strokeWidth ?? 1.5,
      fill: kind === "fill" ? (p.fill ?? "none") : "none",
      kind,
      delay,
    }));
  const groups: { cls: string; transform: string; paths: SketchStroke[] }[] = [];
  // 茎
  groups.push({ cls: "stem", transform: "", paths: conv(rc.path(`M${cx},${cy + 4} L${cx},${cy + 46}`, B(seed, { stroke: C.ink3, strokeWidth: 1.6 })), "stroke", 0) });
  // 六瓣
  for (let i = 0; i < 6; i++) {
    const fill = rc.path(PETAL_D, { ...B(seed + 10 + i), stroke: "none", fill: "#dbe7fe", fillStyle: "solid", fillWeight: 1 });
    const stroke = rc.path(PETAL_D, B(seed + 30 + i));
    groups.push({
      cls: `petal p${i + 1}`,
      transform: `translate(${cx} ${cy}) rotate(${60 * i})`,
      paths: [...conv(fill, "fill", 800 + i * 150), ...conv(stroke, "stroke", 800 + i * 150)],
    });
  }
  // 花心
  const cf = rc.circle(cx, cy, 12, { ...B(seed + 20, { fill: "#3b82f6", fillStyle: "solid", fillWeight: 1 }), stroke: "none", roughness: 0.5 });
  const cs = rc.circle(cx, cy, 12, B(seed + 21, { roughness: 0.6 }));
  groups.push({ cls: "center", transform: "", paths: [...conv(cf, "fill", 1700), ...conv(cs, "stroke", 1700)] });
  return { groups };
}
