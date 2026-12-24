/**
 * Single source of truth for static asset paths under GitHub Pages basePath
 * (e.g. `/techassist`). Never hardcode `src="/logo.png"` in components.
 */
const RAW_BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const BASE_PATH = RAW_BASE.replace(/\/+$/, "");

export function withBase(path: string): string {
  if (!path) return BASE_PATH || "/";
  if (/^(https?:|data:|mailto:|tel:|#)/i.test(path)) return path;
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (BASE_PATH && (clean === BASE_PATH || clean.startsWith(`${BASE_PATH}/`))) {
    return clean;
  }
  return `${BASE_PATH}${clean}`;
}
