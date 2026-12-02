// Zod mirrors of contracts/types.ts (SHARED §7). Objects are passthrough: consumers tolerate extra fields.
import { z } from "zod";

const iso = z.string();
const nullableIso = iso.nullable();
export const Theme = z.enum(["christmas", "black_tie", "wedding", "birthday"]);
export const Rsvp = z.enum(["pending", "yes", "no", "maybe"]);
export const Channel = z.enum(["email", "sms", "whatsapp"]);
export const PaymentMethod = z.enum(["online", "cash", "none"]);
export const PaymentStatus = z.enum(["unpaid", "paid_online", "paid_cash", "refund_due", "not_required"]);
export const MessageType = z.enum([
  "invite", "rsvp_confirm", "payment_receipt", "rsvp_nudge", "payment_nudge", "event_reminder",
  "event_update", "poll_open", "poll_result", "chase", "organiser_digest", "magic_link",
]);
export const MessageStatus = z.enum(["sent", "simulated", "failed", "draft", "approved"]);

const obj = <T extends z.ZodRawShape>(s: T) => z.object(s).passthrough();

export const CustomQuestion = obj({
  id: z.string(), label: z.string(), type: z.enum(["text", "select"]), options: z.array(z.string()).optional(),
});

const eventShape = {
  event_id: z.string(), title: z.string(), theme: Theme, description: z.string(),
  starts_at: iso, ends_at: nullableIso,
  venue_name: z.string(), venue_address: z.string(), venue_maps_url: z.string().nullable(), area: z.string(),
  price_cents: z.number(), currency: z.literal("EUR"), capacity: z.number().nullable(), rsvp_deadline: iso,
  status: z.enum(["draft", "sent", "closed"]), show_guest_list: z.boolean(),
  custom_questions: z.array(CustomQuestion), version: z.number(), updated_at: iso,
};
export const Event = obj({ ...eventShape, organiser_id: z.string() });
export const PublicEvent = obj(eventShape); // Omit<Event,"organiser_id">

export const Guest = obj({
  guest_id: z.string(), event_id: z.string(), token: z.string(), group_id: z.string().nullable(),
  name: z.string(), email: z.string().nullable(), phone: z.string().nullable(),
  rsvp: Rsvp, plus_one: z.boolean(), plus_one_name: z.string().nullable(), dietary: z.string().nullable(),
  answers: z.record(z.string(), z.string()),
  preferred_channel: Channel, channel_consent: z.boolean(),
  payment_method: PaymentMethod, payment_status: PaymentStatus, amount_due_cents: z.number(),
  paid_by_guest_id: z.string().nullable(),
  invited_at: nullableIso, responded_at: nullableIso, last_nudged_at: nullableIso,
});

export const PollOption = obj({ option_id: z.string(), label: z.string(), value: z.string() });
export const Poll = obj({
  poll_id: z.string(), event_id: z.string(), type: z.enum(["date", "venue"]), question: z.string(),
  options: z.array(PollOption), closes_at: nullableIso, status: z.enum(["open", "closed"]),
  winner_option_id: z.string().nullable(), counts: z.record(z.string(), z.number()),
  my_votes: z.array(z.string()).optional(),
});

export const VenueSuggestion = obj({
  suggestion_id: z.string(), event_id: z.string(), search_id: z.string(), place_id: z.string(),
  name: z.string(), address: z.string(), rating: z.number().nullable(), rating_count: z.number().nullable(),
  price_level: z.string().nullable(), maps_url: z.string(), ai_reason: z.string(), rank: z.number(),
});

export const Message = obj({
  message_id: z.string(), event_id: z.string(), guest_id: z.string(), guest_name: z.string().optional(),
  channel: Channel, type: MessageType, subject: z.string().nullable(), body: z.string(),
  status: MessageStatus, fallback_of: z.string().nullable(), created_at: iso,
});

export const Stats = obj({
  invited: z.number(), not_invited: z.number(), yes: z.number(), no: z.number(), maybe: z.number(),
  pending: z.number(), headcount: z.number(), paid_online: z.number(), paid_cash: z.number(),
  owed_cents: z.number(), collected_cents: z.number(), refund_due: z.number(),
});

export const CallListEntry = obj({
  guest_id: z.string(), name: z.string(), phone: z.string(), tel_link: z.string(),
  amount_owed_cents: z.number(), reason: z.enum(["unpaid_online", "cash_owed", "no_reply"]),
});

export const Organiser = obj({ organiser_id: z.string(), name: z.string(), email: z.string() });
export const GroupMember = obj({
  guest_id: z.string(), name: z.string(), payment_status: PaymentStatus, amount_due_cents: z.number(),
});

export const InviteView = obj({
  event: PublicEvent, organiser_name: z.string(), guest: Guest, group: z.array(GroupMember),
  polls: z.array(Poll), going: z.array(z.string()).nullable(),
});
export const DashboardView = obj({
  event: Event, stats: Stats, guests: z.array(Guest), polls: z.array(Poll), recent_messages: z.array(Message),
});
export const EventSummary = obj({
  event_id: z.string(), title: z.string(), theme: Theme, starts_at: iso,
  status: z.enum(["draft", "sent", "closed"]), stats: Stats,
});

/** ok:true + data | ok:false + error + status */
export const apiResult = <T extends z.ZodTypeAny>(data: T) =>
  z.union([
    z.object({ ok: z.literal(true), data }).passthrough(),
    z.object({ ok: z.literal(false), error: z.string(), status: z.number() }).passthrough(),
  ]);

const session = obj({ session_token: z.string(), organiser: Organiser });

/** Output schema per action (the `data` of an ok:true result). */
export const GuestOut = {
  get_invite: InviteView,
  submit_rsvp: obj({ guest: Guest }),
  cast_vote: obj({ poll: Poll }),
  start_payment: obj({
    payment_session_id: z.string(), amount_cents: z.number(),
    covers: z.array(obj({ guest_id: z.string(), name: z.string() })), pay_url: z.string(),
  }),
  complete_payment: obj({ payment_id: z.string(), covered_guest_ids: z.array(z.string()) }),
  get_calendar: obj({ ics: z.string(), filename: z.string() }),
};

export const OrgOut = {
  request_login: obj({ sent: z.literal(true) }),
  verify_login: session,
  demo_login: session,
  list_events: obj({ events: z.array(EventSummary) }),
  create_event: obj({ event: Event }),
  update_event: obj({ event: Event, broadcast: z.boolean() }),
  add_guests: obj({
    added: z.array(Guest), skipped_duplicates: z.array(z.string()),
    invalid: z.array(obj({ row: z.number(), reason: z.string() })),
  }),
  send_invites: obj({ queued: z.number() }),
  get_dashboard: DashboardView,
  mark_cash_paid: obj({ guest: Guest }),
  create_poll: obj({ poll: Poll }),
  close_poll: obj({ poll: Poll, tie: z.array(z.string()).nullable(), event: Event.optional() }),
  venue_search: obj({ search_id: z.string(), status: z.literal("pending") }),
  venue_results: obj({ status: z.enum(["pending", "done", "failed"]), suggestions: z.array(VenueSuggestion) }),
  set_venue: obj({ event: Event, broadcast: z.boolean() }),
  chase_drafts: obj({ batch_id: z.string(), status: z.literal("pending") }),
  chase_list: obj({ status: z.enum(["pending", "done"]), drafts: z.array(Message), call_list: z.array(CallListEntry) }),
  chase_send: obj({ sent: z.number() }),
  get_outbox: obj({ messages: z.array(Message) }),
  run_scheduler_now: obj({ nudges: z.number(), reminders: z.number(), digests: z.number() }),
  delete_event: obj({ deleted: z.literal(true), notified: z.number() }), // CR-UX-02
};
