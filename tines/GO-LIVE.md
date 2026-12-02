# Backend go-live checklist (for the BACKEND human)

Secrets and route URLs never go in git or chat. Share them in person; everyone puts them in `.env.local`.

## 0. Put the 3 workflows live and prove Vercel → 3B works (riskiest unknown)

The tenant allows **3 workflows in total, counted across all branches**, so a draft branch can't hold our 3 while
3B's example workflow still exists. The example has been removed from `space/`, so pushing `main` replaces it with
ours. `route_auth = "external_id"` is a real 3B option (from the tenant's `/api/v1/openapi.json`): anyone holding
the unguessable route URL can call it.

```bash
git checkout integration && git pull
scripts/sync-lib.sh                       # copy tines/lib into each step
scripts/space.sh push main --live         # removes the example, puts our 3 workflows live
scripts/space.sh pull                     # bring back any ids/changes 3B committed
```

If 3B still rejects the push with "up to 3 workflows", delete the leftover example branch in 3B
(`example-new-hire-onboarding-portal/filter-the-overview-by-department`) and push again.

In 3B, check each workflow built without errors, then copy the route URLs for `/headcount-guest`, `/headcount-org`
and `/headcount-notify` from the route settings. From any machine outside 3B (this is what Vercel does):

```bash
curl -s -X POST "$GUEST_URL" -H 'content-type: application/json' -d '{"action":"get_invite","data":{"token":"tok_darragh"}}'
```

Pass = `{"ok":true,"data":{"event":{"event_id":"evt_xmas",…`. Then put both URLs in `.env.local` and run:

```bash
npx tsx scripts/contract-test.ts --reset
```

`submit_rsvp` followed by `get_dashboard` passing proves the Guest and Organiser workflows share the volume.

**If a check fails:**
- 401/403/redirect to sign-in → the route isn't `external_id`; check the step's route settings in 3B.
- Dashboard doesn't see the RSVP (volumes not shared across workflows) → move the `Guest API` step folder into `headCount Organiser API/`, delete the now-empty `headCount Guest API/`, sync, push. No code change needed, and it frees a workflow slot.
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
