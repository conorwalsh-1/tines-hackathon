| Field | Value |
|-------|-------|
| **Owner** | headCount backend |
| **Description** | Organiser API (login, events, guests, invites, dashboard, cash, polls, venue finder, chase drafts, outbox) and the hourly reminder scheduler. |
| **Trigger** | HTTP route `/headcount-org` (`api`, `route_auth = "external_id"`), plus the `Scheduler` step on cron `7 * * * *` |
| **Integrations / dependencies** | Volume `headcount` (shared with headCount Guest API); headCount Notifications route; Google Places (New) Text Search (optional); Claude via the Anthropic API (optional) |
| **Cron Schedules** | `Scheduler`: hourly at :07 |
| **AI Models** | Optional: ranks venues, drafts chase messages, writes change summaries. Every AI call has a template fallback |

Request `POST {action, data, session_token}`. `request_login`, `verify_login` and `demo_login` need no session; every other action needs a valid `session_token` (else `status: 401`).

- `venue_search` and `chase_drafts` do the work inside the request (bounded by timeouts and fallbacks) and return `status: "pending"` as the contract requires; the first `venue_results` / `chase_list` poll returns `done`.
- Changing `starts_at`, `ends_at`, `venue_*` or `description` bumps `version` and broadcasts `event_update` to yes/maybe guests (`update_event`, `set_venue`, `close_poll`).
- Backend-only actions (not in the contract): `reset_demo` (`{confirm:"RESET"}`, demo organiser only) restores the seed; `admin_set_config` stores settings in the volume.

The code lives in each step's `lib/`, mirrored from `tines/lib/` in the git repo by `scripts/sync-lib.sh`. Edit it there, not here.
