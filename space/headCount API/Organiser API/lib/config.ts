// Settings come from the step's environment (3B env vars / connectors) first, then from
// <volume>/config.json, which the `admin_set_config` action writes. Never from git.
import { ROOT } from "./store";

// Keys admin_set_config may store. APP_URL, the notify URL and secrets come from the 3B environment only.
export const CONFIG_KEYS = ["RESEND_API_KEY", "RESEND_FROM", "GOOGLE_PLACES_API_KEY", "ANTHROPIC_API_KEY", "ANTHROPIC_MODEL"] as const;
const ENV_ONLY = new Set(["APP_URL", "HEADCOUNT_API_SECRET", "HEADCOUNT_ADMIN_SECRET", "HEADCOUNT_NOTIFY_URL", "HEADCOUNT_NOTIFY_SECRET"]);

let file: Record<string, string> = {};

// Where the web app is hosted (the Web step on 3B). Links in every message use it; APP_URL in 3B env overrides.
export const DEFAULT_APP_URL = "https://general--smooth-maize.3b.run/app";
export const appUrl = () => (process.env.APP_URL || DEFAULT_APP_URL).replace(/\/$/, "");
// The 3B page routes in the hash: /app#/i/<token>. Every link in a message is built with this.
export const appLink = (path: string) => `${appUrl()}#${path}`;

export async function loadConfig(): Promise<void> {
  const f = Bun.file(`${ROOT}/config.json`);
  file = (await f.exists()) ? await f.json().catch(() => ({})) : {};
}

export const setting = (k: string): string | undefined => process.env[k] || (ENV_ONLY.has(k) ? undefined : file[k]) || undefined;

export async function saveConfig(patch: Record<string, string | null>): Promise<string[]> {
  await loadConfig();
  for (const [k, v] of Object.entries(patch)) {
    if (!(CONFIG_KEYS as readonly string[]).includes(k)) continue;
    if (v === null || v === "") delete file[k]; else file[k] = String(v);
  }
  await Bun.write(`${ROOT}/config.json`, JSON.stringify(file));
  return Object.keys(file); // names only, never values
}
