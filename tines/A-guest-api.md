# A. Guest API (old Story A)

**Purpose:** everything a guest does from their personal invite link: view the invite, RSVP, vote, pay (test checkout), download the calendar file.
**Workflow / step:** headCount Guest API / `Guest API` (`lib/server.ts` `serve("guest")`, code in `lib/guest.ts`).
**Trigger:** `POST /headcount-guest`, `route_auth = external_id` (the URL is the secret). If `HEADCOUNT_API_SECRET` is set, also `Authorization: Bearer <secret>` (else `{ok:false,error:"Unauthorized",status:401}`). No session: every action is keyed by the guest's invite `token`.
**Envelope:** request `{action, data}`; response always HTTP 200 `{ok:true,data}` or `{ok:false,error,status}`.
**Volume kinds:** `guests`, `events`, `organisers`, `polls`, `votes`, `payments`, `messages` (via the router).

## Actions

| Action | In order | Reads / writes | Rules |
|---|---|---|---|
| `get_invite` `{token}` | find guest by token, load event, organiser, group, polls | reads `guests events organisers polls votes` | `organiser_id` stripped from event; `going` (first names of `yes` guests) is `null` unless `show_guest_list` |
| `submit_rsvp` `{token, rsvp, plus_one?, plus_one_name?, dietary?, answers?, preferred_channel, channel_consent?, payment_method}` | validate, build guest, price, save, send `rsvp_confirm` | writes `guests`, `messages` | `rsvp` yes/no/maybe; channel email/sms/whatsapp (SMS/WhatsApp need a phone); `plus_one` ignored on `no`; free event gives `not_required`; paid guest who says `no` becomes `refund_due`; amount = price x (plus_one ? 2 : 1) |
| `cast_vote` `{token, poll_id, option_ids[]}` | validate poll and options, upsert vote | writes `votes` (id `<poll>__<guest>`, so re-voting replaces) | poll must be `open` (409 otherwise) and belong to the guest's event |
| `start_payment` `{token, cover_guest_ids?}` | collect payable guests, create payment session | writes `payments` (`pending`) | can only cover guests in the same group, only `unpaid`; payer is included if unpaid; `409 Already paid` when nothing to pay |
| `complete_payment` `{token, payment_session_id, event}` | check Stripe-shaped event, mark guests paid, close session, send `payment_receipt` | writes `guests`, `payments`, `messages` | **idempotent**: a completed session returns the same result without re-sending; `client_reference_id` must equal the payer token and `amount_total` the session amount |
| `get_calendar` `{token}` | build `.ics` from the event | reads only | `SEQUENCE` = event `version`; ends_at defaults to start + 3 h |

Stripe is a disabled production path (`createStripeCheckoutSession`); the demo returns a `pay_url` to the app's test checkout.

## Samples (local stand-in, seed freshly reset)

```jsonc
// get_invite  → request
{"action":"get_invite","data":{"token":"tok_niamh"}}
// response (trimmed)
{"ok":true,"data":{"event":{"event_id":"evt_xmas","title":"Team Christmas Party","price_cents":2500,"status":"sent","version":1,"…":"…"},
 "organiser_name":"Demo Organiser","guest":{"guest_id":"g_niamh","name":"Niamh Ryan","rsvp":"yes","plus_one":true,"payment_status":"unpaid","amount_due_cents":5000,"…":"…"},
 "group":[],"polls":[{"poll_id":"poll_date","counts":{"opt_17":1,"opt_18":2,"opt_19":1},"my_votes":[],"…":"…"}],
 "going":["Darragh","Niamh","Cian","Aoife"]}}

// submit_rsvp (Seán, SMS)
{"action":"submit_rsvp","data":{"token":"tok_sean","rsvp":"yes","plus_one":false,"dietary":null,"answers":{},"preferred_channel":"sms","channel_consent":true,"payment_method":"online"}}
{"ok":true,"data":{"guest":{"guest_id":"g_sean","rsvp":"yes","preferred_channel":"sms","payment_method":"online","payment_status":"unpaid","amount_due_cents":2500,"responded_at":"2026-12-02T13:10:08Z","…":"…"}}}

// cast_vote
{"action":"cast_vote","data":{"token":"tok_sean","poll_id":"poll_date","option_ids":["opt_18"]}}
{"ok":true,"data":{"poll":{"poll_id":"poll_date","status":"open","counts":{"opt_17":1,"opt_18":3,"opt_19":1},"my_votes":["opt_18"],"…":"…"}}}

// start_payment
{"action":"start_payment","data":{"token":"tok_darragh"}}
{"ok":true,"data":{"payment_session_id":"ps_bltkTW3pzxnH","amount_cents":2500,"covers":[{"guest_id":"g_darragh","name":"Darragh O'Neill"}],"pay_url":"http://localhost:3000/pay/tok_darragh?s=ps_bltkTW3pzxnH"}}

// complete_payment (same response if repeated)
{"action":"complete_payment","data":{"token":"tok_darragh","payment_session_id":"ps_bltkTW3pzxnH","event":{"type":"checkout.session.completed","data":{"object":{"id":"cs_test_demo","client_reference_id":"tok_darragh","amount_total":2500}}}}}
{"ok":true,"data":{"payment_id":"pay_HOL7zXRCnhXD","covered_guest_ids":["g_darragh"]}}

// get_calendar
{"action":"get_calendar","data":{"token":"tok_niamh"}}
{"ok":true,"data":{"ics":"BEGIN:VCALENDAR\r\nVERSION:2.0\r\n…UID:evt_xmas@rsvpay\r\nSEQUENCE:1\r\nDTSTART:20261218T193000Z\r\nDTEND:20261218T233000Z\r\nSUMMARY:Team Christmas Party\r\n…END:VCALENDAR\r\n","filename":"team-christmas-party.ics"}}
```

Errors seen: `{"ok":false,"error":"Invite not found","status":404}`, `{"ok":false,"error":"Unknown action: nope","status":400}`, `{"ok":false,"error":"preferred_channel must be email, sms or whatsapp","status":400}`, `{"ok":false,"error":"Already paid","status":409}`.

## Common failure and fix

- **`Invite not found`:** wrong token or the volume was reset. Use `tok_<name>` from the seed, or re-fetch the invite link.
- **`Unauthorized`:** `HEADCOUNT_API_SECRET` is set but the caller (Next.js proxy) sends no or a different Bearer value.
- **Links in messages point at localhost:** `APP_URL` is not set (see [README](README.md)).
- **`amount_total does not match` / `client_reference_id does not match`:** the test checkout posted the wrong event; amount must equal `amount_cents` from `start_payment`.
