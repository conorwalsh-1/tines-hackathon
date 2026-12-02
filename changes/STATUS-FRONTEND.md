# STATUS-FRONTEND
- Done: scaffold, API proxy + stateful mocks, guest invite `/i/[token]` (RSVP sheet, status card, polls, updated banner, calendar), test checkout `/pay/[token]` + paid page, landing `/` (Try the demo), `/login`, `/auth/[token]`, `/dashboard` event list, organiser dashboard `/events/[id]` (tiles with count-up, Needs attention, Guests/Polls/Venues/Chase/Outbox tabs, add guests one/paste/CSV, send-invite confirm, cash tick + undo, run reminders). Whole §11 demo path works on mocks.
- Doing next: create/edit event wizard (`/events/new`, `/events/[id]/edit`) with live phone preview; Vercel deploy; flip actions live as BACKEND lists them.
- Blocked: nothing. Still all mocks; per-action `MOCK_ACTIONS` ready for flipping. UX: dashboard + invite are ready for review 1.
