# Landing, login, magic link — `/`, `/login`, `/auth/[token]`

## Landing `/`
```
│ headCount                                    │ wordmark
│ Invites that collect the money.             │ h1 (brand.tagline)
│ RSVPs, payments and reminders in one link.  │ sub
│ No more chasing 30 people on WhatsApp.      │
│ [      Try the demo      ]                  │ primary → demo_login → /events/evt_xmas
│ Log in with email                           │ text link → /login
│ [carousel: 4 theme cards, auto-advance 4s]  │ pauses on hover/focus; reduced motion: static grid
│ How it works: 1 Create · 2 Share · 3 Get paid │
│ Free for free events · 3% + €0.30 per paid ticket │
```
"Try the demo" goes straight to the `evt_xmas` dashboard (saves a click on stage).

## Login `/login`
Email field (label "Your email") + [Send me a login link]. After: "Check your email. We sent a link to x@y. It works for 15 minutes." + "Use a different email". Also [Try the demo] below.
Errors: invalid email "That doesn't look like an email address"; server error toast + Retry.

## Magic link `/auth/[token]`
Spinner + "Logging you in…" → redirect to `/dashboard`. Expired/used: "This login link has expired." + [Send a new link] (→ `/login`).
