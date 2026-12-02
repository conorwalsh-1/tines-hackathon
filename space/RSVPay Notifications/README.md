| Field | Value |
|-------|-------|
| **Purpose** | Notification gateway for RSVPay: email, SMS and WhatsApp |
| **Trigger** | `POST /rsvpay-notify` (external_id route; the URL is the secret) |
| **Integrations** | Resend (email, optional), Twilio (simulated only) |
| **Env vars** | `RESEND_API_KEY`, `RESEND_FROM`, `TWILIO_FROM`, `RSVPAY_NOTIFY_SECRET` — set in 3B, never in git |

One step, [`Send notification`](<Send notification/script.ts>), takes `{ channel, to, subject, text, html? }` and returns `{ ok, data: { channel, status, provider_ref, error, payload } }`. Without credentials everything is simulated, so the app works end to end in a demo.
