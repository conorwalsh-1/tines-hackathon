# UX review 2 (full demo path)

Reviewed: `integration` @ 55afb14 (wizard @ 2fcf47f), **production build** (`next build && next start`), mocks on. Walked SHARED §11 at 390×844 and 1920×1080: landing → Try the demo → dashboard → send Oisín → Darragh pays on the test checkout → dashboard €125 → Niamh cash + undo → Chase drafts → Venue finder → Set venue + broadcast → guest "Updated" banner → Outbox. No console errors.

**Overall: the whole demo runs end to end on mocks.** The checkout, paid page, count-up tile, undo toast, venue cards with AI reasons, broadcast preview and the WhatsApp bubbles in the Outbox all look demo-ready. The remaining items are small.

FRONTEND: tick each item or write "deferred: reason". Ordered by demo impact. Max ~15 min each.

- [x] **1. Still open from review 1 (#2): the Pay button opens a second Pay step.** This is demo step 5. Darragh taps "Pay €25" on the status card, gets the sheet, then has to tap "Pay €25 now". Go straight to `pay([])` when there are no unpaid group members. — FE: done (same fix as review 1 #2).

- [x] **2. Demo-breaking on the real backend: links point to `localhost:3000`.** The chase draft and the WhatsApp bubbles contain `http://localhost:3000/i/tok_…`. Set `APP_URL` to the Vercel URL on Vercel **and** in the Tines config (BACKEND), or Oisín's real invite email will link to localhost. — FE: done on the frontend side: mock links now use the request's host. BACKEND must set APP_URL in 3B to the hosted URL.

- [x] **3. Confusing: two dark primary buttons on the Chase tab.** The sticky "Send 1 message" sits on top of the bottom bar's "Chase", and both are dark. It also covers the end of the draft text. — FE: done, action bar hidden on the Chase tab; Send N messages takes its place.
  Fix: hide the sticky action bar while the Chase tab is open, so "Send N messages" takes its place. Add bottom padding to the list equal to the sticky button's height.

- [x] **4. Confusing at 390px: the tab bar cuts off "Outbox"**, which demo step 10 needs, and "Overview" when scrolled. — FE: done, all 6 tabs fit at 390px; active tab scrolls into view.
  Fix: tighten the tab padding (`px-2.5 text-[13px]`) so all 6 fit at 390px, or add a right-edge fade so people know it scrolls. Scroll the active tab into view on select.

- [x] **5. Ugly: "€25.00" in the checkout and the mock chase draft.** Stripe style is fine on the checkout itself. In message text, use "€25" (whole euros), matching the rest of the app. BACKEND: same for `amount_pretty`. — FE: done in mocks (whole euros). Checkout keeps €25.00 Stripe-style. BACKEND: amount_pretty.

- [x] **6. Projector readability.** At 1920×1080 the dashboard is clean, but the text is small from the back of a room. Either apply `html { font-size: 18px }` at `min-width: 1200px` (spec: `ux/screens/dashboard.md`), or we zoom to 125% on stage. The demo script already says to zoom. Your call. — FE: done, html font-size 18px at ≥1200px.

- [x] **7. Nice: the toast covers rows and follows you across tabs.** "Venue updated · 5 guests told" sat over Guests and Polls rows after switching tabs. Dismiss toasts on tab change, or move the toast above the sticky bar with a bottom margin. — FE: done, toast is dismissed on tab change.

- [ ] **8. Demo-blocking for step 2: the wizard won't reach the Theme step until Basics is complete.** On stage we want "type a title → Next → tap through the 4 themes". Today Next stops on "Pick a date" and "Enter a price". — FE: done, /events/new and /events/[id]/edit with live phone preview.
  Fix (`/events/new`): prefill sensible defaults (date = 2 weeks out, price = 0, reply-by = 6 days before), **or** only validate Basics on Create, not on Next. The spec says the Theme step must work before Basics is complete.

- [ ] **9. Ugly at 390px: the wizard's Basics form overflows sideways.** The End time and Area fields are cut off at the right edge.
  Fix: `min-w-0` on the grid children (or `grid-cols-[1fr_1fr]` for Start/End, and put Date on its own row).

(Desktop wizard checked: the live phone preview is excellent. That's the money shot for step 2.)

## Checked and fine
- Landing: clear headline, "Try the demo" goes straight to `evt_xmas`, the theme cards look great, and pricing is visible.
- The status card's "€25 to go" and the success page "You're paid up! 🎄" both use the v1 copy and theme.
- Dashboard: tiles count up, "All paid ✓" uses word + icon, Needs attention updates live, and Undo works.
- Venue finder: ranked cards, rating, "✨ AI" reason, and the broadcast confirm sheet with the preview and "Goes to 5 guests who are going or maybe" all match the spec.
- Guest invite after the venue change: the "🔔 Updated: the venue is now The Stables Club" banner is perfect for demo step 10.
- Outbox: the WhatsApp bubble in a phone frame with "Simulated" makes the "simulated" point honest and clear.

## Re-check @ 04a9739 (production build, mocks)
Verified in the browser, not just from the ticks:
- ✅ Pay on the status card goes straight to the checkout (review-1 #2 / review-2 #1). Payment → success → dashboard all work.
- ✅ Sheet close button, poll bars, themed status copy and toasts.
- ✅ All 6 tabs fit at 390px (Outbox ends at 370px). Chase tab is fine. No `localhost:3000` and no "€25.00" in the chase text.
- ✅ Projector: root font is 18px at 1920px.
- ❌ **#8 is not fixed** (I've unticked it): the commit didn't touch the wizard. With only a title, Next still stops on "Pick a date" and "Enter a price". Demo step 2 needs this.
- ❌ **#9 still open:** the wizard page is 468px wide at 390px (End time and Area are cut off).
- UX fixed in `src/design/copy.ts`: the status card said "€25 to go" twice (line 2 + the hint). `owesLine` no longer repeats the amount. Nothing for FRONTEND to do.
