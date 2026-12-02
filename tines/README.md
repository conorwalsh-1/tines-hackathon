# headCount backend on Tines 3B

`spec/BACKEND.md` assumes classic Tines: Records, six stories, build sheets a human clicks together. We are on **Tines 3B** instead, where workflows are code (Bun/TypeScript steps), storage is a named volume, and at most 3 workflows are allowed. So the backend is **already built**. The sheets in this folder document what the code does and how to deploy and test it. There are no click-steps.

## Story to workflow mapping

| Old story | 3B workflow | Trigger | Sheet |
|---|---|---|---|
| A. Guest API | **headCount API** (step `Guest API`) | `POST /headcount-guest`, `route_auth = external_id` | [A-guest-api.md](A-guest-api.md) |
| B. Organiser API | **headCount API** (step `Organiser API`) | `POST /headcount-org`, `route_auth = external_id` | [B-organiser-api.md](B-organiser-api.md) |
| C. Notification router | Router, templates and message records live in `lib/messaging.ts` (called by the headCount API steps). Delivery is **headCount Notifications** (step `Send notification`) | `POST /headcount-notify`, `external_id` | [C-notifications.md](C-notifications.md) |
| D. Scheduler | Step `Scheduler` in the headCount API workflow | cron `7 * * * *` (hourly) | [D-scheduler.md](D-scheduler.md) |
| E. Venue finder | `venue_search` / `venue_results` actions of the Organiser API | request | [E-venue-finder.md](E-venue-finder.md) |
| F. Chase drafter | `chase_drafts` / `chase_list` / `chase_send` actions | request | [F-chase-drafter.md](F-chase-drafter.md) |

Venue search and chase drafting run **synchronously inside the request** (up to about 20 s, with timeouts and deterministic fallbacks). They still return `status: "pending"` as the contract says, and the first poll returns `done`.

Seed data: [seed.md](seed.md). Pitch diagram: [../docs/architecture.md](../docs/architecture.md).

## Folder layout

```
tines/lib/*.ts              the one source of truth (edit here)
space/headCount API/           workflow.toml + steps "Guest API", "Organiser API", "Scheduler" (lib/ copies)
space/headCount Notifications/ workflow.toml + step "Send notification" (stateless, no lib)
scripts/sync-lib.sh         copies tines/lib into the three steps that need it
scripts/local-3b.ts         local stand-in for 3B (pipes HTTP into each step's script.ts)
scripts/contract-test.ts    contract checks against a running server
seed/seed.json              the SHARED section 8 scenario as JSON (reference only)
```

Never edit the `lib/` copies under `space/`; they are overwritten by the sync.

## Edit, test, deploy

```bash
# 1. edit tines/lib/*.ts
scripts/sync-lib.sh                       # copy lib into the 3 steps
PORT=8787 bun scripts/local-3b.ts &       # local 3B; data in ./.local-3b (or set HEADCOUNT_DATA_DIR)
TINES_GUEST_API_URL=http://localhost:8787/headcount-guest TINES_ORG_API_URL=http://localhost:8787/headcount-org \
  npx tsx scripts/contract-test.ts [--only a,b] [--reset]   # optional TINES_*_API_SECRET for the Bearer secret

scripts/space.sh pull                     # replace space/ with 3B main (review + commit)
scripts/space.sh push <branch>            # runs sync-lib; space/ must be committed; one commit on top of that branch
scripts/space.sh push main --live         # deploy. Only with the team's OK.
```

The backend is live on 3B `main` as 2 workflows: **headCount API** (id `V1dgH7zx3gKW`; steps `Guest API` `/headcount-guest`, `Organiser API` `/headcount-org`, `Scheduler` hourly at :07, one shared `headcount` volume) and **headCount Notifications** (id `XuDPeq_Z2NU7`, `/headcount-notify`). The tenant allows 3 workflows in total and counts every workflow it has ever seen, including ones from deleted branches, so 3 separate workflows were rejected; one slot is spare. A draft branch that adds a NEW workflow is rejected; branches editing these 2 are fine.

## Settings

All are optional. Nothing breaks without them; each has a fallback. Names only here, never put values in git.

| Setting | Used by | Without it |
|---|---|---|
| `APP_URL` | `messaging.ts`: invite, pay and magic-link URLs in messages (Vercel app URL, no trailing slash needed) | `http://localhost:3000` |
| `HEADCOUNT_API_SECRET` | `server.ts`: if set, every API request must send `Authorization: Bearer <secret>` (the Next.js proxy adds it) | only the `external_id` route URL protects the API |
| `HEADCOUNT_NOTIFY_URL` | `messaging.ts`: the Notifications workflow route, e.g. `https://<tenant>.3b.run/headcount-notify` | the router sends email itself (Resend if keyed, else simulated); SMS/WhatsApp simulated |
| `HEADCOUNT_NOTIFY_SECRET` | sent as Bearer by the router, checked by `Send notification` | no check besides the route URL |
| `RESEND_API_KEY` | `Send notification` (or the router's direct path) | email status `simulated` |
| `RESEND_FROM` | sender address | `headCount <onboarding@resend.dev>` |
| `GOOGLE_PLACES_API_KEY` | `jobs.ts` venue search | demo venue list (the 5 seeded suggestions) |
| `ANTHROPIC_API_KEY` | `ai.ts`: venue ranking, chase drafts, change summaries | template text |
| `ANTHROPIC_MODEL` | model for those calls | built-in default in `ai.ts` |
| `HEADCOUNT_ADMIN_SECRET` | `admin_set_config` (3B env only, see below) | no config changes through the API |

Twilio is never called; SMS and WhatsApp are always simulated with a Twilio-shaped payload. Stripe is a disabled production path (test checkout in the demo).

### Two ways to set them

1. **3B step env / connector.** Set the variables on the step in 3B. They win over everything else. `Send notification` reads only its own env (`RESEND_API_KEY`, `RESEND_FROM`, `TWILIO_FROM`, `HEADCOUNT_NOTIFY_SECRET`), so Resend keys for it must be set in 3B on that step.
2. **Backend-internal `admin_set_config`** (Organiser API action, not in the contract). Writes provider keys into `config.json` in the volume (`/storage/headcount/config.json`), read after env, by the Guest/Organiser steps only.
   - Works only when `HEADCOUNT_ADMIN_SECRET` (16+ characters) is set in the `Organiser API` step's 3B env; `data.admin_secret` must match it, otherwise `401 admin only`.
   - Only `RESEND_API_KEY`, `RESEND_FROM`, `GOOGLE_PLACES_API_KEY`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` can be stored. `APP_URL`, `HEADCOUNT_NOTIFY_URL` and all secrets come from 3B env only, so nobody can redirect messages through the API.
   - `null` or `""` removes a key. The response lists key names only, never values.

```bash
curl -s -X POST "$ORG_URL" -H 'content-type: application/json' -d @- <<JSON
{"action":"admin_set_config","session_token":"sess_demo","data":{"admin_secret":"$ADMIN_SECRET","values":{"GOOGLE_PLACES_API_KEY":"$PLACES_KEY"}}}
JSON
# → {"ok":true,"data":{"keys":["GOOGLE_PLACES_API_KEY"]}}
```

### `reset_demo`

Backend-internal Organiser action. Deletes the demo organiser's events and everything under them, then reloads the seed. Other organisers' data and `config.json` are kept. Needs `session_token: "sess_demo"` and `data: {"confirm":"RESET"}`. See [seed.md](seed.md).

## Contract

Every route takes `POST {action, data, session_token?}` and answers HTTP 200 with `{ok:true,data}` or `{ok:false,error,status}` (the real status is in the body). Types: `spec/SHARED.md`. Business rules: SHARED section 7.
