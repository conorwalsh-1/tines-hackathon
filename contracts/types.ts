// contracts/types.ts — FROZEN v1. Additive changes only, via a CR (SHARED §5).
export type ISODate = string; // ISO 8601 UTC, e.g. "2026-12-18T19:30:00Z"
export type Theme = "christmas" | "black_tie" | "wedding" | "birthday";
export type Rsvp = "pending" | "yes" | "no" | "maybe";
export type Channel = "email" | "sms" | "whatsapp";
export type PaymentMethod = "online" | "cash" | "none";
export type PaymentStatus = "unpaid" | "paid_online" | "paid_cash" | "refund_due" | "not_required";
export type MessageType =
  | "invite" | "rsvp_confirm" | "payment_receipt" | "rsvp_nudge" | "payment_nudge"
  | "event_reminder" | "event_update" | "poll_open" | "poll_result" | "chase"
  | "organiser_digest" | "magic_link";
export type MessageStatus = "sent" | "simulated" | "failed" | "draft" | "approved";
export type Budget = "€" | "€€" | "€€€" | "€€€€";

export interface CustomQuestion { id: string; label: string; type: "text" | "select"; options?: string[] }

export interface Event {
  event_id: string; organiser_id: string; title: string; theme: Theme; description: string;
  starts_at: ISODate; ends_at: ISODate | null;
  venue_name: string; venue_address: string; venue_maps_url: string | null; area: string;
  price_cents: number; currency: "EUR"; capacity: number | null; rsvp_deadline: ISODate;
  status: "draft" | "sent" | "closed"; show_guest_list: boolean;
  custom_questions: CustomQuestion[]; version: number; updated_at: ISODate;
}

export interface Guest {
  guest_id: string; event_id: string; token: string; group_id: string | null;
  name: string; email: string | null; phone: string | null;
  rsvp: Rsvp; plus_one: boolean; plus_one_name: string | null; dietary: string | null;
  answers: Record<string, string>;
  preferred_channel: Channel; channel_consent: boolean;
  payment_method: PaymentMethod; payment_status: PaymentStatus; amount_due_cents: number;
  paid_by_guest_id: string | null;
  invited_at: ISODate | null; responded_at: ISODate | null; last_nudged_at: ISODate | null;
}

export interface PollOption { option_id: string; label: string; value: string } // date poll: ISODate; venue poll: suggestion_id
export interface Poll {
  poll_id: string; event_id: string; type: "date" | "venue"; question: string;
  options: PollOption[]; closes_at: ISODate | null; status: "open" | "closed";
  winner_option_id: string | null; counts: Record<string, number>; my_votes?: string[];
}

export interface VenueSuggestion {
  suggestion_id: string; event_id: string; search_id: string; place_id: string;
  name: string; address: string; rating: number | null; rating_count: number | null;
  price_level: string | null; maps_url: string; ai_reason: string; rank: number;
}

export interface Message {
  message_id: string; event_id: string; guest_id: string; // "organiser" for organiser messages
  guest_name?: string; channel: Channel; type: MessageType;
  subject: string | null; body: string; status: MessageStatus;
  fallback_of: string | null; created_at: ISODate;
}

export interface Stats {
  invited: number; not_invited: number; yes: number; no: number; maybe: number; pending: number;
  headcount: number; // yes + their plus-ones
  paid_online: number; paid_cash: number; owed_cents: number; collected_cents: number; refund_due: number;
}

export interface CallListEntry {
  guest_id: string; name: string; phone: string; tel_link: string;
  amount_owed_cents: number; reason: "unpaid_online" | "cash_owed" | "no_reply";
}

export interface Organiser { organiser_id: string; name: string; email: string }
export interface GroupMember { guest_id: string; name: string; payment_status: PaymentStatus; amount_due_cents: number }

export interface InviteView {
  event: Omit<Event, "organiser_id">; organiser_name: string;
  guest: Guest; group: GroupMember[]; polls: Poll[];
  going: string[] | null; // first names; null if show_guest_list is false
}
export interface DashboardView { event: Event; stats: Stats; guests: Guest[]; polls: Poll[]; recent_messages: Message[] }
export interface EventSummary { event_id: string; title: string; theme: Theme; starts_at: ISODate; status: Event["status"]; stats: Stats }

export interface StripeCheckoutCompleted {
  type: "checkout.session.completed";
  data: { object: { id: string; client_reference_id: string; amount_total: number; currency: "eur";
    metadata: { covered_guest_ids: string } } }; // comma-separated (Stripe metadata values are strings)
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; status: number };

type EventInput = Omit<Event, "event_id" | "organiser_id" | "status" | "version" | "updated_at">;

export interface GuestActions {
  get_invite:       { in: { token: string }; out: InviteView };
  submit_rsvp:      { in: { token: string; rsvp: Exclude<Rsvp, "pending">; plus_one: boolean; plus_one_name: string | null;
                            dietary: string | null; answers: Record<string, string>; preferred_channel: Channel;
                            channel_consent: boolean; payment_method: PaymentMethod };
                      out: { guest: Guest } };
  cast_vote:        { in: { token: string; poll_id: string; option_ids: string[] }; out: { poll: Poll } };
  start_payment:    { in: { token: string; cover_guest_ids: string[] };
                      out: { payment_session_id: string; amount_cents: number; covers: { guest_id: string; name: string }[]; pay_url: string } };
  complete_payment: { in: { token: string; payment_session_id: string; event: StripeCheckoutCompleted };
                      out: { payment_id: string; covered_guest_ids: string[] } };
  get_calendar:     { in: { token: string }; out: { ics: string; filename: string } };
}

export interface OrgActions {
  request_login:     { in: { email: string }; out: { sent: true } };
  verify_login:      { in: { token: string }; out: { session_token: string; organiser: Organiser } };
  demo_login:        { in: Record<string, never>; out: { session_token: string; organiser: Organiser } };
  list_events:       { in: Record<string, never>; out: { events: EventSummary[] } };
  create_event:      { in: EventInput; out: { event: Event } };
  update_event:      { in: Partial<EventInput> & { event_id: string }; out: { event: Event; broadcast: boolean } };
  add_guests:        { in: { event_id: string; guests: { name: string; email: string | null; phone: string | null; group?: string }[] };
                       out: { added: Guest[]; skipped_duplicates: string[]; invalid: { row: number; reason: string }[] } };
  send_invites:      { in: { event_id: string; guest_ids?: string[] }; out: { queued: number } };
  get_dashboard:     { in: { event_id: string }; out: DashboardView };
  mark_cash_paid:    { in: { guest_id: string; paid: boolean }; out: { guest: Guest } };
  create_poll:       { in: { event_id: string; type: Poll["type"]; question: string; options: { label: string; value: string }[]; closes_at: ISODate | null };
                       out: { poll: Poll } };
  close_poll:        { in: { poll_id: string; winner_option_id?: string }; out: { poll: Poll; tie: string[] | null; event?: Event } };
  venue_search:      { in: { event_id: string; area: string; headcount: number; budget: Budget; notes?: string };
                       out: { search_id: string; status: "pending" } };
  venue_results:     { in: { search_id: string }; out: { status: "pending" | "done" | "failed"; suggestions: VenueSuggestion[] } };
  set_venue:         { in: { event_id: string; suggestion_id: string }; out: { event: Event; broadcast: boolean } };
  chase_drafts:      { in: { event_id: string }; out: { batch_id: string; status: "pending" } };
  chase_list:        { in: { event_id: string; batch_id?: string };
                       out: { status: "pending" | "done"; drafts: Message[]; call_list: CallListEntry[] } };
  chase_send:        { in: { message_ids: string[]; edits: Record<string, string> }; out: { sent: number } };
  get_outbox:        { in: { event_id: string }; out: { messages: Message[] } };
  run_scheduler_now: { in: Record<string, never>; out: { nudges: number; reminders: number; digests: number } };
  // CR-UX-02 (additive): permanent delete. notify_guests sends a "cancelled" event_update to invited guests who haven't said no.
  // Afterwards every guest action for that event returns { ok:false, status:410, error:"\"<title>\" has been cancelled." }.
  delete_event:      { in: { event_id: string; notify_guests: boolean }; out: { deleted: true; notified: number } };
}
