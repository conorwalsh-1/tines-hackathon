// Web step: serves the headCount web app (Next.js static export in ./site, built by scripts/build-web.sh)
// and answers its /api/guest and /api/org calls in-process with the shared backend code. The browser
// only ever talks to this route; the organiser session lives in an httpOnly cookie, as on Vercel.
import { parseRequest } from "./lib/http";
import { loadConfig } from "./lib/config";
import { ADMIN_ACTIONS, dispatch, parseBody } from "./lib/server";

const BASE = "/app"; // must match `route` in config.toml and NEXT_PUBLIC_BASE_PATH at build time
const SITE = `${import.meta.dir}/site`;
const COOKIE = "rsvpay_session";
const TYPES: Record<string, string> = {
  html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", json: "application/json", txt: "text/plain; charset=utf-8",
  svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", ico: "image/x-icon", woff2: "font/woff2", woff: "font/woff", webmanifest: "application/manifest+json",
};

function send(status: number, body: string | Uint8Array, headers: Record<string, string>): never {
  const bytes = typeof body === "string" ? new TextEncoder().encode(body) : body;
  const head = [`HTTP/1.1 ${status} ${status === 200 ? "OK" : status === 404 ? "Not Found" : "Error"}`, `Content-Length: ${bytes.byteLength}`,
    "X-Content-Type-Options: nosniff", ...Object.entries(headers).map(([k, v]) => `${k}: ${v}`), "", ""].join("\r\n");
  const out = new Uint8Array(Buffer.byteLength(head) + bytes.byteLength);
  out.set(new TextEncoder().encode(head));
  out.set(bytes, Buffer.byteLength(head));
  process.stdout.write(out);
  process.exit(0);
}
const sendJson = (data: unknown, extra: Record<string, string> = {}) =>
  send(200, JSON.stringify(data), { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra });

const req = await parseRequest();
// Links in invites/emails point back at this page unless APP_URL is set in 3B.
if (!process.env.APP_URL && req.headers["host"]) process.env.APP_URL = `https://${req.headers["host"]}${BASE}`;
// 3B may or may not strip the route prefix (and a branch-preview prefix); handle both.
let path = req.path.replace(/^\/__3b\/branch\/[^/]+/, "");
if (path === BASE || path.startsWith(`${BASE}/`)) path = path.slice(BASE.length);
path = path || "/";

if (path === "/api/guest" || path === "/api/org") {
  if (req.method !== "POST") sendJson({ ok: false, error: "Use POST", status: 405 });
  await loadConfig();
  const body = parseBody(req.body) ?? sendJson({ ok: false, error: "Malformed JSON body", status: 400 });
  if (ADMIN_ACTIONS.has(body.action)) sendJson({ ok: false, error: "Unknown action", status: 400 });
  const cookie = /(?:^|;\s*)rsvpay_session=([^;]+)/.exec(req.headers["cookie"] ?? "")?.[1];
  const cookieAttrs = `Path=${BASE}; HttpOnly; Secure; SameSite=Lax`;
  if (path === "/api/org" && body.action === "logout") sendJson({ ok: true, data: {} }, { "Set-Cookie": `${COOKIE}=; ${cookieAttrs}; Max-Age=0` });
  const result = await dispatch(path === "/api/guest" ? "guest" : "org", body.action, body.data, cookie);
  const login = path === "/api/org" && result.ok && (body.action === "verify_login" || body.action === "demo_login");
  const token = login ? (result.data as { session_token: string }).session_token : null;
  sendJson(result, token ? { "Set-Cookie": `${COOKIE}=${token}; ${cookieAttrs}; Max-Age=604800` } : {});
}

// Static files. Dynamic segments were exported once as "_" (see src/app/*/[param]/layout.tsx).
const clean = decodeURIComponent(path).replace(/\\/g, "/").split("/").filter((s) => s && s !== "." && s !== "..").join("/");
const routed = clean
  .replace(/^(i|pay|auth|events)\/[^/]+(?=\/|$)/, (_, seg) => `${seg}/_`);
for (const candidate of [clean, `${clean}/index.html`, routed, `${routed}/index.html`]) {
  const f = Bun.file(`${SITE}/${candidate}`);
  if (candidate && (await f.exists())) {
    const ext = candidate.split(".").pop() ?? "";
    const immutable = candidate.startsWith("_next/static/");
    send(200, new Uint8Array(await f.arrayBuffer()), {
      "Content-Type": TYPES[ext] ?? "application/octet-stream",
      "Cache-Control": immutable ? "public, max-age=31536000, immutable" : "no-cache",
    });
  }
}
const home = Bun.file(`${SITE}/${clean ? "404.html" : "index.html"}`);
if (await home.exists()) send(clean ? 404 : 200, new Uint8Array(await home.arrayBuffer()), { "Content-Type": TYPES.html, "Cache-Control": "no-cache" });
send(404, "Not found", { "Content-Type": "text/plain; charset=utf-8" });
