| Field | Value |
|-------|-------|
| **Owner** | RSVPay backend |
| **Description** | Guest-facing API for personal invite links: invite view, RSVP, poll votes, test payments, calendar file. |
| **Trigger** | HTTP route `/rsvpay-guest` (`api`, `route_auth = "external_id"`), called only by the RSVPay Next.js server |
| **Integrations / dependencies** | Volume `rsvpay` (shared with RSVPay Organiser API); RSVPay Notifications route for confirmations and receipts |
| **Cron Schedules** | None |
| **AI Models** | None |

Request `POST {action, data}` → always HTTP 200 with `{ok:true,data}` or `{ok:false,error,status}`.
Actions: `get_invite`, `submit_rsvp`, `cast_vote`, `start_payment`, `complete_payment`, `get_calendar` (contract: `contracts/types.ts`, SHARED §7).

The code lives in `Guest API/lib/`, mirrored from `tines/lib/` in the git repo by `scripts/sync-lib.sh`. Edit it there, not here.
