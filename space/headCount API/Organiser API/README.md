**Organiser API** answers every organiser action from the headCount web app.

**Trigger:** HTTP route `/headcount-org` (`route_type = "api"`, `route_auth = "external_id"`). Mounts the `headcount` volume read-write. Sessions are checked on every action except login. If `HEADCOUNT_API_SECRET` is set, it also requires `Authorization: Bearer <secret>`.
