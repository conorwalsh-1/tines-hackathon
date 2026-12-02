# D. Scheduler (old Story D)

**Purpose:** nudges, day-before reminders and the organiser's daily digest.
**Step:** `Scheduler` in headCount Organiser API (`space/headCount Organiser API/Scheduler/script.ts`, code `runScheduler` in `lib/jobs.ts`).
**Trigger:** cron `7 * * * *` (hourly at :07), timeout 120 s. Manual: Organiser action `run_scheduler_now` (the app's "Run reminders now"), session required. Same code both ways.
**Volume kinds:** reads `events guests messages organisers`; writes `guests.last_nudged_at`, `messages`.

## What one run does (events with status `sent` that have not started)

For each invited guest:
1. **RSVP nudge** (`rsvp_nudge`): guest is `pending`, the RSVP deadline is within 48 h and still in the future.
2. **Payment nudge** (`payment_nudge`): guest said `yes`, chose `online`, is `unpaid`, event costs money.
   Both only if not nudged in the last 48 h; sets `last_nudged_at`. At most one nudge per guest per run, so no spam.
3. **Reminder** (`event_reminder`): guest said `yes`, event starts in 20 to 28 h, and no reminder exists yet for that guest.

Per event: **digest** (`organiser_digest`, email to the organiser with going/maybe/no-reply counts, paid count, euros still owed) once per Dublin day, from 08:00 Europe/Dublin onward.

All messages go through the router ([C](C-notifications.md)), so channel choice and fallback apply.

## Response

```jsonc
{"action":"run_scheduler_now","data":{},"session_token":"sess_demo"}
{"ok":true,"data":{"nudges":0,"reminders":0,"digests":1}}
```
(On 2 Dec 2026 with the seed: the deadline is 10 days away, the event 16 days away, so only the digest fires.) The cron run prints the same counts as JSON to the step log.

## Common failure and fix

- **Zero everything:** by design outside the windows above. To rehearse, move `rsvp_deadline` or `starts_at` with `update_event` (this broadcasts an update; use `reset_demo` afterwards).
- **Digest looks missing:** one per event per Dublin day, and only from 08:00 Dublin. A second run the same day sends none.
- **Cron not firing:** the Organiser workflow is not live (draft branches do not run cron). Check it was pushed to `main`.
