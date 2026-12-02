# C. Notifications (old Story C)

**Purpose:** choose the channel, render the message, deliver it, record it, and fall back to email when SMS/WhatsApp fails.

## Two parts

1. **Router (code in `lib/messaging.ts`, runs inside the Guest and Organiser workflows).** `notify()`:
   1. Channel: guest's `preferred_channel` if `channel_consent` and a phone exist, else email, else SMS (`chooseChannel`). Organiser messages are always email.
   2. Renders the v0 template for the type (`invite rsvp_confirm payment_receipt rsvp_nudge payment_nudge event_reminder event_update poll_open poll_result chase organiser_digest magic_link`), plain friendly text with the link on its own line. Pre-written `body` (chase drafts) skips templating.
   3. Delivers: `POST` to `HEADCOUNT_NOTIFY_URL` (Bearer `HEADCOUNT_NOTIFY_SECRET`, 10 s timeout) if set; otherwise sends email via Resend directly if keyed, else status `simulated`.
   4. Writes a `messages` record (`sent | simulated | failed | draft | approved`).
   5. If SMS/WhatsApp `failed` and the guest has an email, re-sends as email and writes a second record with `fallback_of` pointing at the first. Never throws.
2. **Delivery workflow headCount Notifications / `Send notification`** (stateless, no volume).
   - **Trigger:** `POST /headcount-notify`, `external_id`; optional `Authorization: Bearer <HEADCOUNT_NOTIFY_SECRET>` (constant-time check, `401` otherwise).
   - **Env (set in 3B on this step):** `RESEND_API_KEY`, `RESEND_FROM`, `TWILIO_FROM`, `HEADCOUNT_NOTIFY_SECRET`.
   - **Email:** Resend if keyed (`sent` with the Resend id), otherwise `simulated` with the would-be email as `payload`. **SMS/WhatsApp:** always `simulated`, `payload` is the Twilio request (`whatsapp:` prefixes added); Twilio is never called.

## Request / response

```jsonc
{"channel":"email","to":{"name":"Niamh Ryan","email":"niamh@rsvpay.test","phone":null},"subject":"Hello","text":"Hi Niamh"}
{"ok":true,"data":{"channel":"email","status":"simulated","provider_ref":"sim_d1006e37","error":null,
 "payload":{"from":"headCount <onboarding@resend.dev>","to":["niamh@rsvpay.test"],"subject":"Hello","text":"Hi Niamh"}}}

{"channel":"whatsapp","to":{"name":"Niamh Ryan","email":null,"phone":"+353870000003"},"subject":null,"text":"Hi Niamh"}
{"ok":true,"data":{"channel":"whatsapp","status":"simulated","provider_ref":"sim_76266cb0","error":null,
 "payload":{"url":"https://api.twilio.com/2010-04-01/Accounts/ACxxxxxxxx/Messages.json","To":"whatsapp:+353870000003","From":"whatsapp:+353870000000","Body":"Hi Niamh"}}}

{"channel":"sms","to":{"name":"X","email":null,"phone":null},"text":"hi"}
{"ok":true,"data":{"channel":"sms","status":"failed","provider_ref":null,"error":"no phone number","payload":null}}

{"channel":"fax"}
{"ok":false,"error":"channel must be email, sms or whatsapp","status":400}
```

A message record as the app sees it (from `get_outbox`):

```json
{"message_id":"msg_S2KjVVCgMKoW","event_id":"evt_xmas","guest_id":"g_sean","guest_name":"Seán Murphy","channel":"sms","type":"rsvp_confirm","subject":null,
 "body":"Thanks Seán, your RSVP for Team Christmas Party is saved. Change it: http://localhost:3000/i/tok_sean","status":"simulated","fallback_of":null,"created_at":"2026-12-02T13:10:08Z","to":"+353870000004","provider_ref":null}
```

Messages are created as side effects of other actions (`submit_rsvp`, `complete_payment`, `send_invites`, `update_event`, scheduler, `chase_send`); there is no direct "send" action in the Guest/Organiser APIs.

## Common failure and fix

- **Everything shows `simulated`:** no Resend key. Set `RESEND_API_KEY` (and `RESEND_FROM`, a verified sender) on the `Send notification` step, or in the volume config if `HEADCOUNT_NOTIFY_URL` is *not* set.
- **`failed` with `notify HTTP 401`:** `HEADCOUNT_NOTIFY_SECRET` differs between router and the Notifications step.
- **`failed` with `resend 403`/`422`:** unverified sender or recipient (test sender only mails the account owner).
- **Notifications workflow not live:** if the Notifications workflow can't be deployed, leave `HEADCOUNT_NOTIFY_URL` unset; the router then sends directly.
