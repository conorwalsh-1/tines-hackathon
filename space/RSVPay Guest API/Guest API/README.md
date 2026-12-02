**Guest API** answers every guest action. Each route starts from the guest's invite token; a guest can only read or change their own record (and pay for members of their own group).

**Trigger:** HTTP route `/rsvpay-guest` (`route_type = "api"`, `route_auth = "external_id"`: the unguessable route URL is the secret). Mounts the `rsvpay` volume read-write. If `RSVPAY_API_SECRET` is set, it also requires `Authorization: Bearer <secret>`.

Stripe is a disabled production path: `createStripeCheckoutSession` in `lib/guest.ts` shows the real call, and the test checkout sends a Stripe-shaped `checkout.session.completed` event to `complete_payment` instead.
