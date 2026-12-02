// Stand-in for next/navigation in the 3B bundle (hash routing; see scripts/web/mount.tsx).
import { routePath } from "@/lib/params";

const go = (path: string, replace: boolean) => {
  const url = `${location.pathname}${location.search}#${path}`;
  if (replace) location.replace(url);
  else location.hash = path;
};
const router = { push: (p: string) => go(p, false), replace: (p: string) => go(p, true), back: () => history.back(), forward: () => history.forward(), refresh: () => window.dispatchEvent(new HashChangeEvent("hashchange")), prefetch: () => {} };

export const useRouter = () => router;
export const usePathname = () => routePath();
export const useSearchParams = () => new URLSearchParams(location.hash.split("?")[1] ?? "");
export function notFound(): never { throw new Error("Not found"); }
export function redirect(path: string): never { go(path, true); throw new Error("redirect"); }
