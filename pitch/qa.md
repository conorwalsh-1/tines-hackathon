# headCount — likely judge questions

**1. How is this different from Eventbrite or Paperless Post?**
Eventbrite sells tickets to strangers; Paperless Post makes pretty invites. We're for private events among people who know each other, where the hard part is getting money in and chasing people politely. RSVP, payment, cash and chasing are one flow.

**2. Is the payment real?**
No. It's a test checkout shaped exactly like Stripe's `checkout.session.completed` event. The real Stripe action is already in the Tines workflow, switched off. Going live is credentials plus Stripe Connect.

**3. Are the SMS and WhatsApp messages real?**
Email is real. SMS and WhatsApp are simulated: we build the exact Twilio payload and show it in the Outbox. The Twilio action is there, disabled.

**4. How do organisers get paid?**
Today, conceptually, into the platform account. Next is Stripe Connect, so money goes straight to the organiser and we take our fee automatically.

**5. Why 3% + €0.30?**
It sits on top of card fees, beats the hours spent chasing, and we earn nothing on free events, so it's fair for small groups.

**6. GDPR and consent?**
Guests choose their channel and tick consent for SMS/WhatsApp. We only message about that one event. Guests don't create accounts; they only use a personal link. Payment status is never shown to other guests.

**7. What if someone forwards their link?**
Each link is personal and only changes that one guest's reply. Next we'd add re-verification by email before payment changes, and let organisers regenerate links.

**8. Why Tines?**
Everything here is a workflow: reminders, chasing, broadcasting changes, AI drafting. Tines gives us retries, scheduling, AI steps and an auditable storyboard, so the app stays thin and the logic is visible.

**9. Does it scale?**
Sends and broadcasts are queued as separate workflow runs, so a 300-guest wedding doesn't block anything. For larger volumes we'd move storage out of Tines into a proper database and keep Tines for orchestration.

**10. What's AI actually doing?**
Two things: drafting chase messages in the event's tone (the organiser always approves them), and ranking venue results from Google Places with a short reason for each. It never sends anything on its own.
