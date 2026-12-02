# Test checkout — `/pay/[token]?s=…` and `/pay/[token]/success`

**Purpose:** look like a real Stripe checkout, be obviously a test. Neutral styling (not themed) with the event's theme colour as a 4px top bar.

## Wireframe
```
┌─────────────────────────────┐
│▓▓▓▓▓▓▓▓ TEST MODE ▓▓▓▓▓▓▓▓▓▓▓│ diagonal ribbon or top strip, amber bg #B45309, white text
│ ← Back to invite            │
│ headCount                    │
│ Team Christmas Party        │
│ €50.00                      │ 32px bold
│ Covers: Aoife Byrne,        │
│         Cian Byrne          │
├─────────────────────────────┤
│ Email                       │
│ [aoife@rsvpay.test       ]  │ prefilled
│ Card information            │
│ [4242 4242 4242 4242     ]  │ prefilled
│ [12 / 34      ][ 123     ]  │
│ Name on card                │
│ [Aoife Byrne             ]  │
│                             │
│ [        Pay €50.00       ] │ primary #1F2937 (appUi)
│ 🔒 Test payment. No real    │
│ money moves.                │
└─────────────────────────────┘
```
## States
- Submitting: button "Processing…" + spinner, fields disabled, 600ms minimum (feels real on stage).
- Error: inline red box above the button "Payment didn't go through. Try again." + keep the form.
- 409 already paid: go straight to success with "Already paid ✓".
- Invalid session id: "This payment link has expired." + [Back to invite].

## Success page (themed)
```
│      [theme art, small]     │
│           ✓                 │ 64px check in a primary circle, scale-in 200ms (reduced: none)
│ You're paid up!             │ themed: see copy.ts paidHeadline
│ €50 for Aoife and Cian      │
│ Receipt sent to aoife@…     │
│ [   Back to my invite   ]   │ primary
│ [ Add to calendar ]         │ secondary
```
## Accessibility
Card fields use `autocomplete="cc-number"` etc. Ribbon text is real text ("Test mode") not an image. Success heading gets focus on load and is announced (`aria-live="polite"`).
