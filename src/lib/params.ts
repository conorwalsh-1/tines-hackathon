"use client";
// URL helpers that work in both builds:
// - Next.js (dev / Vercel): normal paths, e.g. /i/tok_aoife
// - Tines 3B bundle (scripts/web/build.ts): one page at /app, routes in the hash, e.g. /app#/i/tok_aoife
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const HASH = process.env.NEXT_PUBLIC_HASH_ROUTER === "1";

/** Current route, e.g. "/i/tok_aoife" (no query). */
export function routePath(): string {
  if (HASH) return (window.location.hash.slice(1) || "/").split("?")[0];
  return window.location.pathname.slice(BASE.length) || "/";
}

/** Link target for an app route ("/i/x?y=1"), for plain <a> tags and new tabs. */
export const appHref = (path: string) => (HASH ? `${BASE}#${path}` : `${BASE}${path}`);

const PATTERNS: [RegExp, string][] = [
  [/^\/i\/([^/]+)/, "token"], [/^\/pay\/([^/]+)/, "token"], [/^\/auth\/([^/]+)/, "token"], [/^\/events\/([^/]+)/, "id"],
];

export function useParams<T extends Record<string, string>>(): T {
  const path = routePath();
  for (const [re, key] of PATTERNS) {
    const m = path.match(re);
    if (m) return { [key]: decodeURIComponent(m[1]) } as T;
  }
  return {} as T;
}

/** Static files (theme art): the 3B bundle embeds them, since its page can't serve files. */
export function assetUrl(path: string): string {
  const embedded = (globalThis as { __HC_ASSETS__?: Record<string, string> }).__HC_ASSETS__?.[path];
  return embedded ?? (path.startsWith("/") ? `${BASE}${path}` : path);
}
