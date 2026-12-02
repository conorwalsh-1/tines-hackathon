| Field | Value |
|-------|-------|
| **Owner** | headCount backend |
| **Description** | Guest API (`/headcount-guest`) and Organiser API (`/headcount-org`) for headCount, plus the hourly reminder scheduler. Shared volume `headcount`. |
| **Trigger** | HTTP routes `/headcount-guest` and `/headcount-org` (`api`, `route_auth = "external_id"`), `Scheduler` on cron `7 * * * *` |
| **Integrations / dependencies** | headCount Notifications route; Google Places (optional); Anthropic API (optional) |
| **Cron Schedules** | `Scheduler`: hourly at :07 |
| **AI Models** | Optional, with template fallbacks |
