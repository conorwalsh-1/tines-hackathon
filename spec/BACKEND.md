# BACKEND module — brief for the agent on computer 2

You are the **backend/workflow engineer agent** for headCount. The backend **is Tines 3B**: Record types as the database and stories as the API. Two other agents work in the same git repo from other computers: **FRONTEND** (Next.js app) and **UX** (design, copy, email templates, pitch). You cannot talk to them. Coordinate only through git and `changes/`, following **SHARED §5**. Read `SHARED.md` fully first. If this file and SHARED disagree, SHARED wins.

**How the Tines work gets built:** you write precise build sheets, and the human on this computer builds them on the Tines storyboard (or pastes a sheet into **Tines Workbench**). If a Tines API key or the Tines MCP server is configured on this machine, you may use it to create Records and inspect stories, but never store the key in git. Your job is to make the human fast: exact action names, types, configs, formulas and test payloads.

## Your paths (and only these)
`tines/**`, `seed/**`, `scripts/**`, `docs/**`, your own CR/STATUS files. Until FRONTEND pushes the scaffold (~T+0:15), work locally in those folders, then pull and add them.

## Deliverables, in order

### 1. `tines/00-records.md` (needed by T+0:15 — the human creates these first)
One section per Record type (`organisers, sessions, events, guests, payments, polls, votes, venue_suggestions, messages`) with each field, its Tines field type and allowed values, derived exactly from `contracts/types.ts` (SHARED §7). Extra internal fields allowed: `payments.status` includes `pending`; `messages.batch_id`; `venue_suggestions.status` (for search progress) or a separate `venue_searches` type — your choice, but output shapes must match the contract. Arrays/objects are stored as JSON text and **parsed before returning**.

### 2. `tines/C-notification-router.md` (Send to Story) — build first; everything uses it
Input `{guest_id | "organiser", event_id, type: MessageType, vars, force_channel?, message_id?}` → get guest + event + organiser → choose the channel (SHARED §7 rule) → render with templates (v0 plain text now; swap in UX's `emails/<type>.<theme>.html` and `emails/sms/<type>.txt` when they land, mapping `{{var}}` onto Tines formula references) → branch: **Send Email** (real) / **SMS payload** (Event Transform building a Twilio `{To, From, Body}` + a **disabled** HTTP Request to `https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json`) / **WhatsApp** (same, with `whatsapp:` prefixes) → on failure re-send as email with `fallback_of` → create a `messages` record (`sent` / `simulated` / `failed`) → Exit `{message_id, channel, status}`.

### 3. `tines/A-guest-api.md` — webhook story, "Enable webhook API responses" ON, rate-limit by `data.token` (30/60s)
Webhook → validate the Bearer secret (webhook access setting) → **Trigger per `action`** → look up the guest by `token` (missing → Exit `{ok:false,status:404}`) → route logic → Exit `ApiResult`. Routes: `get_invite`, `submit_rsvp`, `cast_vote`, `start_payment`, `complete_payment`, `get_calendar`. Implement the SHARED §7 business rules exactly. In `start_payment`, add a **disabled** HTTP Request "Stripe — create Checkout Session" (`POST https://api.stripe.com/v1/checkout/sessions`, `mode=payment`, `client_reference_id=token`, `metadata[covered_guest_ids]`, success/cancel URLs) with a storyboard note "production path". In `complete_payment`, add a **disabled** "Verify Stripe signature" step plus a note. `get_calendar` builds an ICS with `UID = event_id@rsvpay`, `SEQUENCE = version`.

### 4. `tines/B-organiser-api.md` — webhook story, sync responses ON
Login routes (`request_login`: create organiser if new + magic-link session 15 min + `magic_link` email via C; `verify_login`; `demo_login` → `sess_demo`), then a **session check** for every other route (→ 401). Routes: `list_events`, `create_event`, `update_event` (+ change broadcast), `add_guests` (validate email/phone, dedupe on email/phone within the event, generate `guest_id`, `token` = 24 random URL-safe chars, `group_id` from the `group` label), `send_invites`, `get_dashboard` (compute `Stats`), `mark_cash_paid`, `create_poll`, `close_poll`, `venue_search` / `venue_results` / `set_venue`, `chase_drafts` / `chase_list` / `chase_send`, `get_outbox`, `run_scheduler_now`. Anything that loops over many guests (send, broadcast) **queues via Send to Story and Exits immediately** with the count, staying well under 30s.

**Change broadcast** (sub-story, used by `update_event`, `close_poll`, `set_venue`): diff old vs new → **AI Agent** writes a 1–2 sentence `change_summary` in the theme's tone (fallback template "📍 Venue changed: X → Y") → C `event_update` to yes/maybe guests.

### 5. `tines/D-scheduler.md` — hourly schedule + called by `run_scheduler_now`
RSVP nudge (pending, deadline < 48h, `last_nudged_at` null or > 48h ago) · payment nudge (yes + online + unpaid, same 48h rule) · day-before reminder (event starts in 20–28h, no `event_reminder` message yet for that guest) · daily organiser digest (first run after 08:00 Europe/Dublin, none sent today). Update `last_nudged_at`. Return `{nudges, reminders, digests}`.

### 6. `tines/E-venue-finder.md` — async
`venue_search` creates a search id and Sends to this story → query from the theme (christmas: "Christmas party venue private dining in {area}"; black_tie: "hotel ballroom function room in {area}"; wedding: "wedding venue in {area}"; birthday: "bar private room group dining in {area}") → `POST https://places.googleapis.com/v1/places:searchText` with headers `X-Goog-Api-Key` (credential) and `X-Goog-FieldMask: places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.priceLevel,places.googleMapsUri`, body `{textQuery, maxResultCount: 15}` → **AI Agent**: "Rank the 5 best venues for a {theme} event for {headcount} people, budget {budget}, notes {notes}. Use only the data given. Return JSON [{place_id, rank, reason ≤ 20 words}]" → create 5 `venue_suggestions` → mark the search `done`. On any error → top 5 by rating, with template reasons; if Places itself fails → mark `failed`.

### 7. `tines/F-chase-drafter.md` — async
Select guests: yes + unpaid (online or cash), and pending with a deadline < 72h. Per guest → **AI Agent** drafts a warm, short, never guilt-tripping message in the theme tone, including the amount and personal link (email ≤ 60 words with a subject; SMS/WhatsApp ≤ 300 chars) → `messages` row with status `draft` and `batch_id`. `chase_list` returns the drafts + a computed call list (guests with a phone, sorted by amount owed desc, `tel_link = "tel:" + phone`). `chase_send` applies edits, marks rows `approved` → C with `message_id`.

### 8. `seed/seed.json` + `tines/seed.md`
The SHARED §8 scenario exactly (same IDs and tokens), in a form the human can import (Tines Records supports CSV import: provide one CSV per Record type in `seed/`) plus a reset procedure (delete + re-import) for rehearsals.

### 9. `scripts/contract-test.ts` (`npx tsx scripts/contract-test.ts`)
Reads `.env.local`, calls every action against Tines with the seed data, and checks each response against the contract (Zod schemas mirroring `contracts/types.ts`, kept in `scripts/`). Prints pass/fail per action. Run it before marking anything done.

### 10. `docs/architecture.md`
A one-page diagram (Mermaid) of the stories and data flow, for the pitch's tech slide. UX may link to it.

## Each build sheet must contain
Purpose · trigger · every action in order (type, exact name, full config, formulas) · Records read/written · credentials/resources · Exit payload per route · **sample request JSON** (from the §8 fixtures) · expected response · common failure + fix.

## Sync-point duties
- Mark each action live in `changes/STATUS-BACKEND.md` as soon as it passes the contract test (FRONTEND flips endpoints based on this). Share URLs/secrets privately via the humans, never in git.
- Target order of going live: **Sync 1:** `demo_login`, `get_invite`, `submit_rsvp`, `get_dashboard` · **Sync 2:** `start_payment`, `complete_payment`, `mark_cash_paid`, `update_event` + broadcast, `add_guests`, `send_invites`, `get_calendar`, `run_scheduler_now` · **Sync 3:** chase actions, venue actions, polls, `get_outbox`, `list_events`, `create_event`, magic link.
- If the contract can't be met as written → CR to FRONTEND (additive only), and meanwhile return the closest valid shape. Never return a shape that breaks the contract.
