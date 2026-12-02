// One JSON file per record in the `rsvpay` volume: /storage/rsvpay/<kind>/<id>.json.
// A write replaces one record atomically (temp file + rename), so two requests touching
// different records never clobber each other. Data is small, so lists just read the folder.
import { mkdir, readdir, rename, rm } from "node:fs/promises";
import { buildSeed } from "./seed";

export const ROOT = process.env.RSVPAY_DATA_DIR ?? "/storage/rsvpay";

export type Kind =
  | "organisers" | "sessions" | "events" | "guests" | "payments" | "polls" | "votes"
  | "venue_searches" | "venue_suggestions" | "messages";

const safe = (id: string) => id.replace(/[^A-Za-z0-9_.@-]/g, "_").slice(0, 120);

export async function get<T>(kind: Kind, id: string): Promise<T | null> {
  const f = Bun.file(`${ROOT}/${kind}/${safe(id)}.json`);
  return (await f.exists()) ? ((await f.json()) as T) : null;
}

export async function put<T>(kind: Kind, id: string, value: T): Promise<T> {
  await mkdir(`${ROOT}/${kind}`, { recursive: true });
  const path = `${ROOT}/${kind}/${safe(id)}.json`;
  const tmp = `${path}.${process.pid}.${Date.now()}.tmp`;
  await Bun.write(tmp, JSON.stringify(value));
  await rename(tmp, path);
  return value;
}

export async function list<T>(kind: Kind, filter?: (x: T) => boolean): Promise<T[]> {
  const names = await readdir(`${ROOT}/${kind}`).catch(() => [] as string[]);
  const out: T[] = [];
  for (const n of names) {
    if (!n.endsWith(".json")) continue;
    try {
      const x = (await Bun.file(`${ROOT}/${kind}/${n}`).json()) as T;
      if (!filter || filter(x)) out.push(x);
    } catch { /* half-written or corrupt file: skip it */ }
  }
  return out;
}

export async function del(kind: Kind, id: string): Promise<void> {
  await rm(`${ROOT}/${kind}/${safe(id)}.json`, { force: true });
}

// First request on an empty volume loads the §8 demo scenario. Seeding is idempotent.
export async function ensureSeeded(): Promise<void> {
  if (await Bun.file(`${ROOT}/.seeded`).exists()) return;
  await writeSeed();
}

export async function resetToSeed(): Promise<void> {
  for (const k of ["organisers", "sessions", "events", "guests", "payments", "polls", "votes", "venue_searches", "venue_suggestions", "messages"])
    await rm(`${ROOT}/${k}`, { recursive: true, force: true });
  await writeSeed();
}

async function writeSeed(): Promise<void> {
  const s = buildSeed();
  for (const [kind, rows] of Object.entries(s.records) as [Kind, Record<string, unknown>[]][])
    for (const row of rows) await put(kind, String(row[s.keys[kind]]), row);
  await mkdir(ROOT, { recursive: true });
  await Bun.write(`${ROOT}/.seeded`, new Date().toISOString());
}
