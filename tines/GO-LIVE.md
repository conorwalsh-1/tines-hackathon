# Backend go-live checklist (for the BACKEND human)

Secrets and route URLs never go in git or chat. Share them in person; everyone puts them in `.env.local`.

## 0. First 30 minutes: prove Vercel → 3B works (riskiest unknown)

What we know from the tenant's own API spec (`/api/v1/openapi.json`): `route_auth` accepts
`public | external_id | tenant | sso | connected_app | space`, and `external_id` means "anyone holding the
unguessable URL". All three headCount routes use `external_id`. Still unproven: the exact URL shape, whether a
draft branch serves routes, the `cron` key name, and whether two workflows share the `headcount` volume.

```bash
scripts/space.sh pull                 # take 3B's latest first
scripts/sync-lib.sh                   # copy tines/lib into each step
scripts/space.sh push headcount-probe    # draft branch: no live slot used
```

In 3B, open each headCount workflow on the `headcount-probe` branch and copy each route's URL from its route settings. Then from any machine outside 3B (this is what Vercel does):

```bash
curl -s -X POST "$GUEST_URL" -H 'content-type: application/json' -d '{"action":"get_invite","data":{"token":"tok_darragh"}}'
```

Pass = `{"ok":true,"data":{"event":{"event_id":"evt_xmas",…`. Then run the full contract test with the four `TINES_*` vars in `.env.local`:

```bash
npx tsx scripts/contract-test.ts --reset
```

`submit_rsvp` followed by `get_dashboard` passing proves the Guest and Organiser workflows share the volume.

**If a check fails:**
- 401/403/redirect to sign-in → the route isn't `external_id`; check the step's route settings in 3B.
- Routes only work on `main` → ask the team before pushing live (`scripts/space.sh push main --live` uses live slots: we need 3).
- Dashboard doesn't see the RSVP (volume not shared across workflows) → move the `Guest API` step folder into `headCount Organiser API/` (2 routes in one workflow; Notifications stays separate). No code change needed.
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
| `APP_URL` | Guest API, Organiser API | the Vercel URL (links in messages) |
| `HEADCOUNT_NOTIFY_URL` | Guest API, Organiser API | the Notifications route URL |
| `RESEND_API_KEY`, `RESEND_FROM` | Notifications | from Resend |
| `GOOGLE_PLACES_API_KEY`, `ANTHROPIC_API_KEY` | Organiser API | from the providers |
| `HEADCOUNT_API_SECRET` (optional) | Guest API, Organiser API | extra Bearer check; must equal `TINES_*_SECRET` in `.env.local` |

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
