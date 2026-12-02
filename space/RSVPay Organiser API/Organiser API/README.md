**Organiser API** answers every organiser action from the RSVPay web app.

**Trigger:** HTTP route `/rsvpay-org` (`route_type = "api"`, `route_auth = "external_id"`). Mounts the `rsvpay` volume read-write. Sessions are checked on every action except login. If `RSVPAY_API_SECRET` is set, it also requires `Authorization: Bearer <secret>`.
