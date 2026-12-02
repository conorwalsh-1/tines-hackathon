// Local stand-in for 3B: serves each headCount route by piping the raw HTTP request into the step's
// script.ts, exactly as 3B does. Data goes to HEADCOUNT_DATA_DIR (default ./.local-3b, git-ignored).
//   bun scripts/local-3b.ts        → http://localhost:8787/headcount-guest, /headcount-org, /headcount-notify
import { resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const steps: Record<string, string> = {
  "/headcount-guest": "space/headCount API/Guest API",
  "/headcount-org": "space/headCount API/Organiser API",
  "/headcount-notify": "space/headCount Notifications/Send notification",
};
const prefixes: Record<string, string> = { "/app": "space/headCount API/Web" }; // webpage routes own their sub-paths
const env = { HEADCOUNT_LOCAL: "1", APP_URL: `http://localhost:${process.env.PORT ?? 8787}/app`, ...process.env, HEADCOUNT_DATA_DIR: process.env.HEADCOUNT_DATA_DIR ?? resolve(root, ".local-3b") };
const port = Number(process.env.PORT ?? 8787);

Bun.serve({
  port,
  async fetch(req) {
    const url = new URL(req.url);
    const dir = steps[url.pathname] ?? Object.entries(prefixes).find(([p]) => url.pathname === p || url.pathname.startsWith(`${p}/`))?.[1];
    if (!dir) return new Response("Not found", { status: 404 });
    const head = [`${req.method} ${url.pathname}${url.search} HTTP/1.1`, ...[...req.headers].map(([k, v]) => `${k}: ${v}`)].join("\r\n");
    const proc = Bun.spawn(["bun", "./script.ts"], { cwd: resolve(root, dir), env, stdin: "pipe", stdout: "pipe", stderr: "inherit" });
    proc.stdin.write(`${head}\r\n\r\n${await req.text()}`);
    proc.stdin.end();
    const rawBuf = Buffer.from(await new Response(proc.stdout).arrayBuffer());
    const raw = rawBuf.toString("latin1");
    await proc.exited;
    // Webpage steps print plain HTML (like 3B's example); API steps print a raw HTTP response.
    if (!raw.startsWith("HTTP/")) return new Response(rawBuf, { headers: { "content-type": "text/html; charset=utf-8" } });
    const sep = raw.indexOf("\r\n\r\n");
    const status = Number(raw.slice(9, 12)) || 502;
    const headers = new Headers();
    for (const line of raw.slice(0, sep).split("\r\n").slice(1)) { const i = line.indexOf(":"); if (i > 0 && !/^content-length$/i.test(line.slice(0, i))) headers.append(line.slice(0, i), line.slice(i + 1).trim()); }
    return new Response(sep === -1 ? rawBuf : rawBuf.subarray(sep + 4), { status, headers });
  },
});
console.log(`local 3B on http://localhost:${port} (${Object.keys(steps).join(", ")})`);
