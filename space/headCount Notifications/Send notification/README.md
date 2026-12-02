**Send notification** delivers one headCount message by email, SMS or WhatsApp.

**Trigger:** HTTP `POST /headcount-notify` (`route_type = "api"`, `route_auth = "external_id"` — the unguessable route URL is the shared secret). See [`api.json`](api.json).

**Input:** `{ channel: "email"|"sms"|"whatsapp", to: { name, email, phone }, subject, text, html? }`. Bad input returns 400, non-POST 405.

**Output:** always HTTP 200 for valid input: `{ ok: true, data: { channel, status: "sent"|"simulated"|"failed", provider_ref, error, payload } }`.

- **email:** with `RESEND_API_KEY` set, sends through Resend (8s timeout), status `sent`. Without it, status `simulated` and `payload` holds the email that would have been sent.
- **sms / whatsapp:** builds a Twilio-shaped payload (`url`, `To`, `From`, `Body`) and always returns `simulated`; the real Twilio call is disabled.

**Env vars (names only; set in 3B, never in git):** `RESEND_API_KEY`, `RESEND_FROM`, `TWILIO_FROM`, `HEADCOUNT_NOTIFY_SECRET` (optional; when set, requires `Authorization: Bearer <secret>`).
