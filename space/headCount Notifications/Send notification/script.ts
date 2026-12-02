// "Send notification" — sends (or simulates) an email / SMS / WhatsApp message for headCount.
import { parseRequest, respond } from "./http";
import { timingSafeEqual } from "node:crypto";

const req = await parseRequest();
if (req.method !== "POST") respond(405, { ok: false, error: "method not allowed", status: 405 });

// Optional shared-secret guard on top of the unguessable route URL.
const secret = process.env.HEADCOUNT_NOTIFY_SECRET;
if (secret) {
  const got = Buffer.from(req.headers["authorization"] ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  if (got.length !== want.length || !timingSafeEqual(got, want)) respond(401, { ok: false, error: "unauthorized", status: 401 });
}

let b: any;
try { b = JSON.parse(req.body); } catch { respond(400, { ok: false, error: "invalid JSON", status: 400 }); }

const str = (v: unknown) => typeof v === "string" && v.trim() !== "";
const opt = (v: unknown) => v == null || typeof v === "string";
const bad = (error: string) => respond(400, { ok: false, error, status: 400 });
if (!b || typeof b !== "object") bad("body must be an object");
if (!["email", "sms", "whatsapp"].includes(b.channel)) bad("channel must be email, sms or whatsapp");
if (!b.to || typeof b.to !== "object" || !str(b.to.name) || !opt(b.to.email) || !opt(b.to.phone)) bad("to must be { name, email, phone }");
if (!str(b.text)) bad("text is required");
if (!opt(b.subject) || !opt(b.html)) bad("subject and html must be strings or null");

const { channel, to, subject, text, html } = b;
const result = (status: string, provider_ref: string | null, error: string | null, payload: object | null) =>
  respond(200, { ok: true, data: { channel, status, provider_ref, error, payload } });

if (channel === "email") {
  if (!str(to.email)) result("failed", null, "no email address", null);
  const email = {
    from: process.env.RESEND_FROM || "headCount <onboarding@resend.dev>",
    to: [to.email],
    subject: subject || "headCount notification",
    text,
    ...(html ? { html } : {}),
  };
  const key = process.env.RESEND_API_KEY;
  if (!key) result("simulated", "sim_" + crypto.randomUUID().slice(0, 8), null, email);
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(email),
      signal: AbortSignal.timeout(8000),
    });
    const d: any = await r.json().catch(() => ({}));
    if (r.ok) result("sent", d.id ?? null, null, null);
    result("failed", null, `resend ${r.status}: ${String(d.message ?? "request failed").slice(0, 200)}`, null);
  } catch (e: any) {
    result("failed", null, `resend error: ${String(e?.message ?? e).slice(0, 200)}`, null);
  }
} else {
  if (!str(to.phone)) result("failed", null, "no phone number", null);
  const wa = channel === "whatsapp" ? "whatsapp:" : "";
  const sid = "ACxxxxxxxx";
  const payload = {
    url: `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
    To: wa + to.phone,
    From: wa + (process.env.TWILIO_FROM || "+353870000000"),
    Body: text,
  };
  // Production path is intentionally disabled: Twilio is never called, the payload is only returned.
  result("simulated", "sim_" + crypto.randomUUID().slice(0, 8), null, payload);
}
