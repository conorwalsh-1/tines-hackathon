# B. Organiser API (old Story B)

**Purpose:** everything the organiser does: sign in, create/edit events, manage guests, invites, dashboard, cash payments, polls, venues, chasing, outbox.
**Workflow / step:** headCount Organiser API / `Organiser API` (`lib/server.ts` `serve("org")`, code in `lib/org.ts` and `lib/jobs.ts`).
**Trigger:** `POST /headcount-org`, `route_auth = external_id`. Optional Bearer `HEADCOUNT_API_SECRET` (same rule as the Guest API). Step timeout 60 s.
**Auth model:** `request_login`, `verify_login`, `demo_login` are open. Every other action needs `session_token` (a record in `sessions`, kind `session`, 7 days). The demo session `sess_demo` never expires. Wrong or expired gives `{"ok":false,"error":"Please sign in again","status":401}`. Events and guests are scoped to the organiser (`404` for someone else's).
**Volume kinds:** `organisers sessions events guests polls votes messages venue_searches venue_suggestions payments`.

## Actions

| Action | What it does | Writes |
|---|---|---|
| `request_login {email}` | find or create organiser, make a 15 min magic token, send `magic_link` email | `organisers`, `sessions`, `messages` |
| `verify_login {token}` | burn the magic token (single use), issue a 7 day session | `sessions` |
| `demo_login` | returns `sess_demo` + the demo organiser | none |
| `list_events` | the organiser's events with stats | none |
| `create_event {…EventInput}` | validate all fields, create `draft` v1 | `events` |
| `update_event {event_id, …partial}` | validate, apply; if a broadcast field changed (`starts_at ends_at venue_name venue_address venue_maps_url description`) bump `version`; re-price unpaid guests when the price changed; if status is `sent` send `event_update` to invited yes/maybe guests (AI summary, template fallback) | `events`, `guests`, `messages` |
| `add_guests {event_id, guests[{name,email?,phone?,group?}]}` | validate rows, skip duplicates by email/phone, create guests with 24 char tokens | `guests` |
| `send_invites {event_id, guest_ids?}` | invite listed guests (default: all not yet invited); first send flips `draft` to `sent` | `events`, `guests`, `messages` |
| `get_dashboard {event_id}` | event, stats, guests, polls with counts, 10 latest messages | none |
| `mark_cash_paid {guest_id, paid}` | toggle `paid_cash` (409 if paid online) | `guests` |
| `create_poll {event_id, type date/venue, question, options[]}` | create; if event `sent` send `poll_open` to invited non-"no" guests | `polls`, `messages` |
| `close_poll {poll_id, winner_option_id?}` | pick top option (a tie returns `{tie:[option ids]}` and does nothing, call again with a winner); date winner shifts start and end, venue winner sets venue; goes through the same change broadcast, else sends `poll_result` | `polls`, `events`, `messages` |
| `venue_search`, `venue_results`, `set_venue` | see [E](E-venue-finder.md) | |
| `chase_drafts`, `chase_list`, `chase_send` | see [F](F-chase-drafter.md) | |
| `get_outbox {event_id}` | up to 200 sent messages, newest first (drafts excluded) | none |
| `run_scheduler_now` | runs the hourly job immediately, see [D](D-scheduler.md) | |
| `reset_demo`, `admin_set_config` | backend-internal, see [README](README.md) and [seed.md](seed.md) | |

## Samples (local stand-in, freshly reset; session `sess_demo`)

```jsonc
// list_events
{"action":"list_events","data":{},"session_token":"sess_demo"}
{"ok":true,"data":{"events":[{"event_id":"evt_xmas","title":"Team Christmas Party","theme":"christmas","starts_at":"2026-12-18T19:30:00Z","status":"sent",
 "stats":{"invited":6,"not_invited":1,"yes":4,"no":0,"maybe":1,"pending":2,"headcount":5,"paid_online":2,"paid_cash":0,"owed_cents":7500,"collected_cents":5000,"refund_due":0}}]}}

// add_guests: one new, one duplicate, one bad email
{"action":"add_guests","data":{"event_id":"evt_xmas","guests":[{"name":"Fiona Doyle","email":"fiona@rsvpay.test","group":"doyles"},{"name":"Aoife Byrne","email":"aoife@rsvpay.test"},{"name":"Bad","email":"nope"}]},"session_token":"sess_demo"}
{"ok":true,"data":{"added":[{"guest_id":"g_x2fTWRWcxf4W","name":"Fiona Doyle","group_id":"grp_4AV9yvUXZxbd","rsvp":"pending","payment_status":"unpaid","amount_due_cents":2500,"invited_at":null,"…":"…"}],
 "skipped_duplicates":["Aoife Byrne"],"invalid":[{"row":2,"reason":"Email looks wrong"}]}}

// send_invites
{"action":"send_invites","data":{"event_id":"evt_xmas","guest_ids":["g_oisin"]},"session_token":"sess_demo"}
{"ok":true,"data":{"queued":1}}

// update_event → broadcast
{"action":"update_event","data":{"event_id":"evt_xmas","venue_name":"The Savoy Hotel","venue_address":"Henry St, Limerick"},"session_token":"sess_demo"}
{"ok":true,"data":{"event":{"venue_name":"The Savoy Hotel","version":2,"status":"sent","…":"…"},"broadcast":true}}

// mark_cash_paid
{"action":"mark_cash_paid","data":{"guest_id":"g_niamh","paid":true},"session_token":"sess_demo"}
{"ok":true,"data":{"guest":{"guest_id":"g_niamh","payment_status":"paid_cash","payment_method":"cash","…":"…"}}}

// close_poll (winner opt_18; event time unchanged so no broadcast of time)
{"action":"close_poll","data":{"poll_id":"poll_date"},"session_token":"sess_demo"}
{"ok":true,"data":{"poll":{"poll_id":"poll_date","status":"closed","winner_option_id":"opt_18","counts":{"opt_17":1,"opt_18":3,"opt_19":1},"…":"…"},"tie":null,"event":{"…":"…"}}}

// get_outbox (trimmed): the update that went to SMS guest Seán
{"ok":true,"data":{"messages":[{"type":"event_update","channel":"sms","status":"simulated","to":"+353870000004","body":"Team Christmas Party update: 📍 Venue changed: The Locke Bar → The Savoy Hotel, Henry St, Limerick. http://localhost:3000/i/tok_sean","…":"…"}]}}

// open actions
{"action":"demo_login","data":{}}
{"ok":true,"data":{"session_token":"sess_demo","organiser":{"organiser_id":"org_demo","name":"Demo Organiser","email":"demo@rsvpay.test"}}}
{"action":"request_login","data":{"email":"organiser@example.com"}}
{"ok":true,"data":{"sent":true}}
```

Errors seen: `{"ok":false,"error":"Please sign in again","status":401}`, `{"ok":false,"error":"budget must be € to €€€€","status":400}`.

## Common failure and fix

- **401 "Please sign in again" in the app:** session missing/expired, or the volume was reset and the session record is gone (only `sess_demo` is re-seeded). Use `demo_login`.
- **Magic link goes nowhere:** without `RESEND_API_KEY` the email is `simulated`; read the link from `get_outbox`-style data or the volume, or use `demo_login`.
- **Slow response / step timeout:** AI or Places call hanging. Calls have 8 to 15 s timeouts; remove `ANTHROPIC_API_KEY`/`GOOGLE_PLACES_API_KEY` to force the instant fallbacks.
- **`404 Event not found`:** the event belongs to another organiser.
