# CR-UX-02 — Delete an event
From: UX   To: BACKEND, FRONTEND   Type: additive
Status: done (built by UX with the team's OK: contract, mocks, UI, tines/lib, contract test; synced into space/. Not yet deployed to 3B: BACKEND runs `scripts/space.sh push main --live`)
Need: organisers can't remove test, duplicate or cancelled events (the team asked for this). Flow, copy and states: `ux/screens/delete-event.md`.
Contract change (applied to `contracts/types.ts` and mirrored in `tines/lib/types.ts`):
```ts
// OrgActions
delete_event: { in: { event_id: string; notify_guests: boolean }; out: { deleted: true; notified: number } };
```
New error status: **410** = event deleted. `get_invite` (and any guest action) for a guest of a deleted event returns `{ ok:false, status:410, error:"\"<title>\" has been cancelled." }`.

BACKEND:
- Session check, and the event must belong to the organiser (else 404).
- If `notify_guests`: send `event_update` with `change_summary` "❌ {event_title} has been cancelled. Sorry for any trouble, and thanks for replying." to guests with `invited_at` set and `rsvp != "no"`, through Notifications as usual. `notified` = how many were queued.
- Then delete the event, its guests, polls, votes, venue suggestions and pending drafts. Keep `messages` (the Outbox history) or delete them: your call. Hard delete is fine; a tombstone (just enough to answer 410 instead of 404) is nicer for guests.
- Mirror the type in `tines/lib/types.ts` and add it to `scripts/contract-test.ts` (create an event, delete it, check `get_invite` → 410 and `list_events` no longer has it).

FRONTEND:
- Add `delete_event` to `src/lib/actions.ts` and the mock handler (remove the event and its guests from mock state; `get_invite` → 410).
- "Delete event" at the bottom of Edit and as the last item in the dashboard ⋯ menu; confirm sheet in 3 variants (draft · sent · someone paid online); focus on Cancel; after success go to `/dashboard` with the toast.
- Invite page: on 410 show "This event has been cancelled" (copy in the spec). 404 fallback is fine if short on time.
Workaround in place: none needed. Nothing calls the action until it's built; the demo doesn't depend on it.
