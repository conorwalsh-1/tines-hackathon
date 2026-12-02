# Delete event

**Purpose:** let an organiser remove an event they no longer need: a test event, a duplicate, or one that's cancelled. Deleting is permanent and can notify guests, so it's the one place in the app that uses a red button and a real confirmation.

Needs the new `delete_event` action: see `changes/CR-UX-02.md`.

## Where it lives
- **Edit event** (`/events/[id]/edit`): a text button at the very bottom, below Save: "Delete event" in `appUi.colors.danger`, with a trash icon. Never next to Save.
- **Dashboard ⋯ menu** (`/events/[id]`): last item, "Delete event", in danger red, separated by a divider.
- Not on the event list cards (too easy to hit by mistake while scrolling).

## Confirm sheet
One sheet whose body depends on the event's state. Title is always a question, and the primary button repeats the verb.

### A. Draft event, no invites sent
```
│ Delete "Hackathon wrap party"?            │
│ It hasn't been sent to anyone yet. This   │
│ can't be undone.                          │
│ [        Delete event        ]            │ danger: bg #B91C1C, white text (6.5:1)
│ [           Cancel           ]            │
```

### B. Invites sent, nobody has paid
```
│ Delete "Team Christmas Party"?            │
│ 7 guests have their invite link. It will  │
│ stop working.                             │
│ ☑ Tell guests it's cancelled              │ default on
│   (4 email · 1 SMS · 1 WhatsApp)          │ muted, counts by channel
│ [   Delete and tell 6 guests   ]          │ label follows the checkbox
│ [           Cancel           ]            │
```
Unticked → button "Delete without telling anyone".
Message sent (as `event_update`, `change_summary`): "❌ {event_title} has been cancelled. Sorry for any trouble, and thanks for replying." Only to guests who were invited (`invited_at` set) and haven't said no.

### C. Someone has paid online
Same as B, plus a warning box above the checkbox (`warning` icon + text, not colour alone):
```
│ ⚠ 2 guests have paid €50 online.          │
│   Refunds aren't automatic. Sort them     │
│   out with each guest before you delete.  │
│   [See who paid]                          │ text link → Guests tab, filter "Paid"
```
Still allowed: the organiser decides. Paid guests also get the cancellation message (if ticked).

## After deleting
- Navigate to `/dashboard` (event list). Toast: "✓ Deleted "Team Christmas Party"" (or "✓ Deleted · 6 guests told"). **No undo:** the messages are already sent.
- The event disappears from the list. If it was the only one, show the list's empty state.

## What guests see
Opening an old invite link (`get_invite` returns **410** for a deleted event):
```
│            🗓                              │ neutral page, like the invalid-link page
│ This event has been cancelled             │
│ "Team Christmas Party" has been           │
│ cancelled.                                │ the 410 error message
│ What is headCount?                        │ text link → /
```
If the backend only returns 404, the normal "This invite link doesn't work" page is an acceptable fallback.

## States
- Deleting: the primary button shows "Deleting…" with a spinner, and both buttons are disabled. The sheet can't be dismissed while the request is in flight.
- Error: the sheet stays open, inline error "Couldn't delete the event. Try again." Nothing changes on screen.
- 404 (already deleted, e.g. in another tab): treat as success, go to the event list.

## Accessibility
- Red is never the only signal: the button text says "Delete", and the paid warning has an icon and words.
- Focus starts on **Cancel**, not Delete, so Enter doesn't delete by accident.
- The sheet title is the dialog's label. The toast is announced (`aria-live="polite"`).
