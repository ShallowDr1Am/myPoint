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
   Logo 旁的小星（viewBox 0 0 24 24）
   ============================================================ */

export function star(seed = 71): SvgPath[] {
  return toSvg([rc.polygon([[12, 3], [14.5, 9], [21, 9.5], [16, 13.5], [17.5, 20], [12, 16.5], [6.5, 20], [8, 13.5], [3, 9.5], [9.5, 9]], B(seed, { stroke: C.ink, strokeWidth: 1.5, roughness: 0.6 }))], {});
}

/* ============================================================
   卡角铅笔弧（viewBox 0 0 100 100）——像随手圈出来的重点
   ============================================================ */

export function cornerArc(seed = 81, stroke = C.ink3): SvgPath[] {
  return toSvg([rc.arc(80, 8, 44, 44, 1.6, 3.4, false, B(seed, { stroke, strokeWidth: 1.3, roughness: 1.1 }))], {});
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
