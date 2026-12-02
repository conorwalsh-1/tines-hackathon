// Entry for the API route steps: POST {action, data, session_token?} → HTTP 200 ApiResult.
import { parseRequest, respond } from "./http";
import { ensureSeeded } from "./store";
import { loadConfig, setting } from "./config";
import { ApiError, timingSafeEqual } from "./rules";
import { guestActions } from "./guest";
import { openOrgActions, orgActions, sessionOrganiser } from "./org";

const fail = (status: number, error: string) => respond(200, { ok: false, error, status });

export async function serve(api: "guest" | "org"): Promise<never> {
  const req = await parseRequest();
  if (req.method !== "POST") fail(405, "Use POST");
  await loadConfig();
  // The external_id route URL is the main secret. A Bearer secret is checked too when one is configured.
  const secret = setting("HEADCOUNT_API_SECRET");
  const bearer = (req.headers["authorization"] ?? "").replace(/^Bearer\s+/i, "");
  if (secret && !timingSafeEqual(bearer, secret)) fail(401, "Unauthorized");

  let body: { action?: unknown; data?: unknown; session_token?: unknown };
  try { body = JSON.parse(req.body || "{}"); } catch { return fail(400, "Malformed JSON body"); }
  const action = typeof body.action === "string" ? body.action : "";
  const data = (body.data && typeof body.data === "object" ? body.data : {}) as Record<string, unknown>;

  try {
    await ensureSeeded();
    let out: unknown;
    if (api === "guest") {
      const fn = guestActions[action] ?? fail(400, `Unknown action: ${action}`);
      out = await fn(data);
    } else if (openOrgActions[action]) {
      out = await openOrgActions[action](data);
    } else {
      const fn = orgActions[action] ?? fail(400, `Unknown action: ${action}`);
      out = await fn(data, { organiser: await sessionOrganiser(body.session_token) });
    }
    return respond(200, { ok: true, data: out });
  } catch (e) {
    if (e instanceof ApiError) return fail(e.status, e.message);
    console.error(`[${api}] ${action} failed:`, e);
    return fail(500, "Something went wrong. Please try again.");
  }
}
