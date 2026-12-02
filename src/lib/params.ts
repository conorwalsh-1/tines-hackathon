"use client";
// Route params read from the browser URL. Works both on a Next server and as a static export served
// by the Tines 3B Web step, where every /i/<token> URL is answered with the same /i/_/ page.
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const PATTERNS: [RegExp, string][] = [
  [/^\/i\/([^/]+)/, "token"], [/^\/pay\/([^/]+)/, "token"], [/^\/auth\/([^/]+)/, "token"], [/^\/events\/([^/]+)/, "id"],
];

export function useParams<T extends Record<string, string>>(): T {
  const path = window.location.pathname.slice(BASE.length) || "/";
  for (const [re, key] of PATTERNS) {
    const m = path.match(re);
    if (m) return { [key]: decodeURIComponent(m[1]) } as T;
  }
  return {} as T;
}
