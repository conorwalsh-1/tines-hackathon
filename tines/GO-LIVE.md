# Backend go-live checklist (for the BACKEND human)

Secrets and route URLs never go in git or chat. Share them in person; everyone puts them in `.env.local`.

## 0. Prove Vercel → 3B works (riskiest unknown)

1. **Done:** the workflows are live on 3B `main` as 2: **headCount API** (steps `Guest API`, `Organiser API`,
   `Scheduler`; id `V1dgH7zx3gKW`) and **headCount Notifications** (id `XuDPeq_Z2NU7`). The tenant allows 3 workflows
   in total and counts every workflow it has ever seen (including ones from deleted branches), so 3 separate
   workflows were rejected; one slot is spare. `route_auth = "external_id"` is a real 3B option: anyone holding the
   unguessable route URL can call it.
2. **To do:** copy the 3 route URLs (`/headcount-guest`, `/headcount-org`, `/headcount-notify`) from the route
   settings in 3B. They are not yet copied or tested from outside.
3. Curl check from any machine outside 3B (this is what Vercel does), then the contract test.

To redeploy after a code change:

```bash
git checkout integration && git pull
scripts/space.sh pull                     # replaces space/ with 3B main; review and commit
scripts/sync-lib.sh                       # copy tines/lib into each step; commit
scripts/space.sh push <branch>            # one commit on top of that branch (space/ must be committed)
scripts/space.sh push main --live         # deploy
```

A draft branch that adds a NEW workflow is rejected by the limit; branches editing these 2 are fine.

Curl check:

```bash
curl -s -X POST "$GUEST_URL" -H 'content-type: application/json' -d '{"action":"get_invite","data":{"token":"tok_darragh"}}'
```

Pass = `{"ok":true,"data":{"event":{"event_id":"evt_xmas",…`. Then put both URLs in `.env.local` and run:

```bash
npx tsx scripts/contract-test.ts --reset
```

Guest API and Organiser API are steps of one workflow, so they share the `headcount` volume (no cross-workflow sharing risk).

**If a check fails:**
- 401/403/redirect to sign-in → the route isn't `external_id`; check the step's route settings in 3B.
- Scheduler never runs → check the cron key in 3B's step settings. The demo uses the "Run reminders now" button anyway.

## 1. Outside services (sign up in the project tenant's name, not personal accounts if avoidable)

| Service | What for | Setting |
|---|---|---|
| Resend (resend.com, free tier) | Real email. Without a verified domain it only delivers to the account owner's address, so verify a domain or use teammates' addresses that are on the account | `RESEND_API_KEY`, optional `RESEND_FROM` |
| Google Cloud → Places API (New) | Venue finder. Restrict the key to "Places API (New)" and set a low quota | `GOOGLE_PLACES_API_KEY` |
| Anthropic API (or 3B's model connector if it exposes `ANTHROPIC_API_KEY`) | AI venue ranking, chase drafts, change summaries | `ANTHROPIC_API_KEY`, optional `ANTHROPIC_MODEL` |

Everything works without these keys: email shows as `simulated`, the venue finder serves the demo list, AI text falls back to templates.

## 2. Settings

| Setting | Where | Value |
|---|---|---|
| `APP_URL` | headCount API | the Vercel URL (links in messages) |
| `HEADCOUNT_NOTIFY_URL` | headCount API | the Notifications route URL |
| `RESEND_API_KEY`, `RESEND_FROM` | Notifications | from Resend |
| `GOOGLE_PLACES_API_KEY`, `ANTHROPIC_API_KEY` | Organiser API | from the providers |
| `HEADCOUNT_API_SECRET` (optional) | headCount API | extra Bearer check; must equal `TINES_*_SECRET` in `.env.local` |

Set them as step environment variables or connectors in 3B. `APP_URL`, `HEADCOUNT_NOTIFY_URL` and every secret must come from 3B env.

If 3B can't hold the provider keys as env, set `HEADCOUNT_ADMIN_SECRET` (16+ characters) on the Organiser API step and store the keys in the volume. Run this from a terminal, never paste it into chat or git:

```bash
curl -s -X POST "$ORG_URL" -H 'content-type: application/json' -d @- <<JSON
{"action":"admin_set_config","session_token":"sess_demo","data":{"admin_secret":"$ADMIN_SECRET","values":{"GOOGLE_PLACES_API_KEY":"$PLACES_KEY","ANTHROPIC_API_KEY":"$AI_KEY"}}}
JSON
```

Volume-stored keys are read by the Guest and Organiser APIs only. The Notifications step reads only its own env, so `RESEND_API_KEY` must be set there in 3B. If that's impossible, leave `HEADCOUNT_NOTIFY_URL` unset and store `RESEND_API_KEY` with `admin_set_config`: the APIs then send email directly.

## 3. Hand to FRONTEND (in person)

`TINES_GUEST_API_URL`, `TINES_ORG_API_URL` (+ `TINES_*_SECRET` only if `HEADCOUNT_API_SECRET` is set). They go in `.env.local` and in Vercel's project env.

## 4. Before each rehearsal

```bash
npx tsx scripts/contract-test.ts --reset   # resets the seed and checks every action
```

`reset_demo` again right before the pitch: the test run adds test guests and events.
