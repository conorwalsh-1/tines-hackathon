import type { GuestActions, OrgActions } from "@/contracts/types";

export const GUEST_ACTIONS = ["get_invite", "submit_rsvp", "cast_vote", "start_payment", "complete_payment", "get_calendar"] as const satisfies readonly (keyof GuestActions)[];
export const ORG_ACTIONS = [
  "request_login", "verify_login", "demo_login", "list_events", "create_event", "update_event", "add_guests", "send_invites", "get_dashboard", "mark_cash_paid",
  "create_poll", "close_poll", "venue_search", "venue_results", "set_venue", "chase_drafts", "chase_list", "chase_send", "get_outbox", "run_scheduler_now", "delete_event",
] as const satisfies readonly (keyof OrgActions)[];
