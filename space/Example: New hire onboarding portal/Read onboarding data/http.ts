// Minimal RFC 7230 request parsing + JSON response helpers for route steps.
export interface ParsedRequest {
  method: string;
  path: string;
  query: URLSearchParams;
  headers: Record<string, string>;
  body: string;
}

export async function parseRequest(): Promise<ParsedRequest> {
  const raw = await Bun.stdin.text();
  const sep = raw.indexOf("\r\n\r\n");
  const head = sep === -1 ? raw : raw.slice(0, sep);
  const body = sep === -1 ? "" : raw.slice(sep + 4);
  const lines = head.split("\r\n");
  const [method = "GET", target = "/"] = (lines[0] ?? "").split(" ");
  const headers: Record<string, string> = {};
  for (const line of lines.slice(1)) {
    const i = line.indexOf(":");
    if (i > 0) headers[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
  }
  const url = new URL(target, "http://localhost");
  return { method: method.toUpperCase(), path: url.pathname, query: url.searchParams, headers, body };
}

export function json(status: number, data: unknown, extraHeaders: Record<string, string> = {}): string {
  const payload = JSON.stringify(data);
  const headers = [
    `HTTP/1.1 ${status} ${statusText(status)}`,
    "Content-Type: application/json; charset=utf-8",
    "Cache-Control: no-store",
    `Content-Length: ${Buffer.byteLength(payload)}`,
    ...Object.entries(extraHeaders).map(([k, v]) => `${k}: ${v}`),
    "",
    "",
  ].join("\r\n");
  return headers + payload;
}

export function text(status: number, body: string, contentType: string, extraHeaders: Record<string, string> = {}): string {
  const headers = [
    `HTTP/1.1 ${status} ${statusText(status)}`,
    `Content-Type: ${contentType}`,
    "Cache-Control: no-store",
    `Content-Length: ${Buffer.byteLength(body)}`,
    ...Object.entries(extraHeaders).map(([k, v]) => `${k}: ${v}`),
    "",
    "",
  ].join("\r\n");
  return headers + body;
}

export function consentScreen(headers: Record<string, string>): string | null {
  const challenge = headers["x-3b-consent-challenge"];
  if (!challenge) return null;
  const esc = Bun.escapeHTML;
  const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Globex onboarding portal</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f4f6fb;font-family:system-ui,sans-serif;color:#1d2433}
form{background:#fff;border-radius:12px;padding:32px;max-width:400px;box-shadow:0 4px 16px rgba(29,36,51,.08)}
h1{margin:0 0 12px;font-size:20px}
p{margin:0 0 24px;line-height:1.5;color:#4b5563}
.actions{display:flex;gap:8px}
button{flex:1;border:0;border-radius:999px;padding:12px;font:inherit;cursor:pointer}
.allow{background:#2563eb;color:#fff}
.deny{background:#e5e7eb}
</style>
</head>
<body>
<form method="post" action="${esc(headers["x-3b-consent-decision-url"])}">
<h1>Globex onboarding portal</h1>
<p><strong>${esc(headers["x-3b-consent-client"])}</strong> wants to access the onboarding demo as <strong>${esc(headers["x-3b-consent-email"])}</strong>.</p>
<input type="hidden" name="challenge" value="${esc(challenge)}">
<div class="actions">
<button class="allow" type="submit" name="decision" value="approve">Allow</button>
<button class="deny" type="submit" name="decision" value="deny">Deny</button>
</div>
</form>
</body>
</html>`;
  return text(200, page, "text/html; charset=utf-8", { "x-3b-consent": "rendered" });
}

function statusText(s: number): string {
  return ({ 200: "OK", 400: "Bad Request", 404: "Not Found", 409: "Conflict", 422: "Unprocessable Entity", 500: "Internal Server Error" } as Record<number, string>)[s] ?? "OK";
}
