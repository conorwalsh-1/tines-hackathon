# Screen specs

One file per screen. Each has: purpose · wireframe at 390px · components · states · microcopy · motion · accessibility.
Start from SHARED §10; these only change what clearly helps the demo. Copy keys refer to `ux/copy.md`.

| File | Route | Priority |
|---|---|---|
| `guest-invite.md` | `/i/[token]` | demo-critical |
| `rsvp-sheet.md` | bottom sheet on `/i/[token]` | demo-critical |
| `test-checkout.md` | `/pay/[token]` + `/success` | demo-critical |
| `guest-status.md` | status card + confirmation on `/i/[token]` | demo-critical |
| `dashboard.md` | `/events/[id]` (overview + Needs attention) | demo-critical |
| `dashboard-tabs.md` | Guests · Polls · Venues · Chase · Outbox tabs | demo-critical (Chase, Venues, Outbox) |
| `confirm-sheets.md` | every confirm sheet + toasts | demo-critical |
| `create-wizard.md` | `/events/new`, `/events/[id]/edit` | demo |
| `landing-login.md` | `/`, `/login`, `/auth/[token]` | demo |
| `event-list.md` | `/dashboard` | nice |
| `delete-event.md` | Edit page + dashboard ⋯ menu, guest "cancelled" page | post-demo (CR-UX-02) |

## Rules for every screen
- Mobile first at 390px. Organiser screens centre at max-width 768px for the projector (body font 16px → 18px at ≥ 1200px wide).
- Tap targets ≥ 44px. Visible focus ring: 2px `primary` outline, 2px offset.
- One primary button per screen (filled `primary`). Everything else is secondary (outline) or text.
- Status is never colour alone: icon + word (✓ Paid, ⏳ Owes, 💶 Cash, ✕ Not going, ? No reply).
- Every async action: optimistic UI + toast. Every error: message + Retry. No blank screens.
- Motion ≤ 250ms ease-out. Under `prefers-reduced-motion`: no slide/scale, fade only (or none).
- Money via `Intl.NumberFormat("en-IE", {style:"currency", currency:"EUR"})`; show "€25" not "€25.00" when whole.
- Dates in Europe/Dublin: "Fri 18 Dec · 7:30–11:30pm".
