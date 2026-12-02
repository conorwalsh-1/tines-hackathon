# headCount pitch — slides

**The deck itself is `pitch/slides.html`**: open it in a browser, press F for fullscreen, use →/← or click. This file is the outline and speaker notes.

~3 minutes total, with the live demo in the middle. 7 slides. Visual style: neutral dark slides (#111827 bg, white Inter text), theme art strips as accents, one idea per slide, big type (≥ 40px), no bullet walls.

## 1. Problem (15s)
**"Who's ever chased 30 people for €25 over WhatsApp?"**
Visual: a fake phone screenshot collage: a group chat ("who's paid??"), a Revolut request list, a spreadsheet with red cells. Original mock, no real app logos.
Say: organising anything social means three tools and a lot of awkward messages.

## 2. Who (10s)
**Societies · workplaces · weddings · clubs**
Visual: 4 theme art strips stacked (Christmas, Black Tie, Wedding, Birthday) with one label each.
Say: anyone who collects money for an event, often a volunteer, always short on time.

## 3. Solution + demo cue (10s, then the demo ~1:30)
**"One link. They RSVP, pay, and you stop chasing."**
Visual: the themed invite on a phone next to the dashboard.
Cue: switch to the live demo (`pitch/demo-script.md`).

## 4. How it works (20s)
**"Every arrow is a workflow."**
Visual: BACKEND's diagram in `docs/architecture.md`, simplified to 3 boxes on Tines 3B: **Guest API** · **Organiser API** (+ hourly scheduler, venue finder via Google Places, AI chase drafts) · **Notifications** (real email via Resend, SMS/WhatsApp simulated). Then flash the real Tines workflows.
Say: the app is a thin Next.js front end on Vercel. Tines runs everything behind it: RSVPs, payments, reminders, the AI chase drafts and the AI venue finder.

## 5. Business model (15s)
**Free for free events. 3% + €0.30 per paid ticket.**
Visual: a single worked example: "40 guests × €25 = €1,000 → we earn €42". Then two small chips: "Premium themes" · "Pro plan for societies".
Say: we only earn when the organiser collects money, so we're paid for exactly the pain we remove.

## 6. What's next (10s)
**Stripe Connect payouts · Pro plan · real SMS/WhatsApp via Twilio**
Visual: three icons in a row, "now → next" arrows.
Say: the Stripe and Twilio actions are already in the workflows, switched off. Going live is configuration, not a rebuild.

## 7. Ask (10s)
**"Stop chasing. Start hosting."** + the live URL as text + QR code to Darragh's demo invite.
Say the ask: what we want from the judges/audience (fill in: feedback / pilot society / prize).
