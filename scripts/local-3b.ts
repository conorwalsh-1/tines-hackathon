// Local stand-in for 3B: serves each headCount route by piping the raw HTTP request into the step's
// script.ts, exactly as 3B does. Data goes to HEADCOUNT_DATA_DIR (default ./.local-3b, git-ignored).
//   bun scripts/local-3b.ts        → http://localhost:8787/headcount-guest, /headcount-org, /headcount-notify
import { resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const steps: Record<string, string> = {
  "/headcount-guest": "space/headCount Guest API/Guest API",
  "/headcount-org": "space/headCount Organiser API/Organiser API",
  "/headcount-notify": "space/headCount Notifications/Send notification",
};
const env = { ...process.env, HEADCOUNT_DATA_DIR: process.env.HEADCOUNT_DATA_DIR ?? resolve(root, ".local-3b") };
const port = Number(process.env.PORT ?? 8787);

Bun.serve({
  port,
  async fetch(req) {
    const url = new URL(req.url);
    const dir = steps[url.pathname];
    if (!dir) return new Response("Not found", { status: 404 });
    const head = [`${req.method} ${url.pathname}${url.search} HTTP/1.1`, ...[...req.headers].map(([k, v]) => `${k}: ${v}`)].join("\r\n");
    const proc = Bun.spawn(["bun", "./script.ts"], { cwd: resolve(root, dir), env, stdin: "pipe", stdout: "pipe", stderr: "inherit" });
    proc.stdin.write(`${head}\r\n\r\n${await req.text()}`);
    proc.stdin.end();
    const raw = await new Response(proc.stdout).text();
    await proc.exited;
    const sep = raw.indexOf("\r\n\r\n");
    const status = Number(raw.slice(9, 12)) || 502;
    return new Response(sep === -1 ? raw : raw.slice(sep + 4), { status, headers: { "content-type": "application/json" } });
  },
});
console.log(`local 3B on http://localhost:${port} (${Object.keys(steps).join(", ")})`);
