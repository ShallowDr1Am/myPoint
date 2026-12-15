/**
 * 站内链接工具：统一处理 Astro 的 base（部署在 /myPoint/ 子路径）。
 * 用法：href={href("/design/")} → "/myPoint/design/"
 */
export function href(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, ""); // "/myPoint" 或 ""
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}${p}`;
}
