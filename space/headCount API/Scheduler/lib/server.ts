// Entry for the API route steps: POST {action, data, session_token?} → HTTP 200 ApiResult.
import { parseRequest, respond } from "./http";
import { ensureSeeded } from "./store";
import { loadConfig, setting } from "./config";
import { ApiError, timingSafeEqual } from "./rules";
import { guestActions } from "./guest";
import { openOrgActions, orgActions, sessionOrganiser } from "./org";

export type Result = { ok: true; data: unknown } | { ok: false; error: string; status: number };

// Backend-only actions that browsers must never reach (the Web step blocks them).
export const ADMIN_ACTIONS = new Set(["reset_demo", "admin_set_config"]);

export async function dispatch(api: "guest" | "org", action: string, data: Record<string, unknown>, sessionToken?: unknown): Promise<Result> {
  try {
    await ensureSeeded();
    let out: unknown;
    if (api === "guest") {
      const fn = guestActions[action];
      if (!fn) return { ok: false, error: `Unknown action: ${action}`, status: 400 };
      out = await fn(data);
    } else if (openOrgActions[action]) {
      out = await openOrgActions[action](data);
    } else {
      const fn = orgActions[action];
      if (!fn) return { ok: false, error: `Unknown action: ${action}`, status: 400 };
      out = await fn(data, { organiser: await sessionOrganiser(sessionToken) });
    }
    return { ok: true, data: out };
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, error: e.message, status: e.status };
    console.error(`[${api}] ${action} failed:`, e);
    return { ok: false, error: "Something went wrong. Please try again.", status: 500 };
  }
}

export function parseBody(raw: string): { action: string; data: Record<string, unknown>; session_token?: unknown } | null {
  try {
    const b = JSON.parse(raw || "{}");
    return { action: typeof b.action === "string" ? b.action : "", data: b.data && typeof b.data === "object" ? b.data : {}, session_token: b.session_token };
  } catch {
    return null;
  }
}

const COOKIE = "rsvpay_session";
const COOKIE_ATTRS = "Path=/; HttpOnly; Secure; SameSite=Lax";

// Route steps. The web page calls these directly (same site, 3B sign-in via route_auth = "tenant"):
// the organiser session travels in an httpOnly cookie, or as `session_token` for server callers.
export async function serve(api: "guest" | "org"): Promise<never> {
  const req = await parseRequest();
  const fail = (status: number, error: string) => respond(200, { ok: false, error, status });
  if (req.method !== "POST") fail(405, "Use POST");
  await loadConfig();
  const body = parseBody(req.body) ?? fail(400, "Malformed JSON body");
  // Admin actions need the API secret (or the local stand-in); browsers can never reach them.
  const secret = setting("HEADCOUNT_API_SECRET");
  const bearer = (req.headers["authorization"] ?? "").replace(/^Bearer\s+/i, "");
  const trusted = process.env.HEADCOUNT_LOCAL === "1" || (!!secret && timingSafeEqual(bearer, secret));
  if (ADMIN_ACTIONS.has(body.action) && !trusted) fail(400, "Unknown action");
  const cookie = /(?:^|;\s*)rsvpay_session=([^;]+)/.exec(req.headers["cookie"] ?? "")?.[1];
  if (api === "org" && body.action === "logout") respond(200, { ok: true, data: {} }, { "Set-Cookie": `${COOKIE}=; ${COOKIE_ATTRS}; Max-Age=0` });
  const result = await dispatch(api, body.action, body.data, body.session_token ?? cookie);
  const token = api === "org" && result.ok && (body.action === "verify_login" || body.action === "demo_login") ? (result.data as { session_token: string }).session_token : null;
  return respond(200, result, token ? { "Set-Cookie": `${COOKIE}=${token}; ${COOKIE_ATTRS}; Max-Age=604800` } : {});
}
