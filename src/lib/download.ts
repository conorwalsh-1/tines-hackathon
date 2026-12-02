import { guestApi } from "./api";

export async function downloadCalendar(token: string): Promise<boolean> {
  const r = await guestApi("get_calendar", { token });
  if (!r.ok) return false;
  const url = URL.createObjectURL(new Blob([r.data.ics], { type: "text/calendar" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: r.data.filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/** pay_url may point at another host (APP_URL); keep navigation inside this deployment. */
export function localPath(url: string) {
  try {
    const u = new URL(url, window.location.origin);
    if (u.hash.startsWith("#/")) return u.hash.slice(1); // 3B bundle links: /app#/pay/<token>?s=…
    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    const path = base && u.pathname.startsWith(base) ? u.pathname.slice(base.length) || "/" : u.pathname;
    return path + u.search; // router.push adds basePath itself
  } catch {
    return url;
  }
}
