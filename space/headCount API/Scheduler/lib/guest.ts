// Guest API (old Story A). Every route starts from the guest's invite token.
import type { Channel, GroupMember, InviteView, PaymentMethod, StripeCheckoutCompleted } from "./types";
import type { EventRec, GuestRec, OrganiserRec, PaymentRec, PollRec, VoteRec } from "./model";
import { get, list, put } from "./store";
import { amountFor, euros, fail, firstName, newId, now, pollView } from "./rules";
import { notify, payUrl } from "./messaging";

type Data = Record<string, any>;

async function byToken(token: unknown) {
  if (typeof token !== "string" || !token) fail(400, "token is required");
  const guest = (await list<GuestRec>("guests", (g) => g.token === token))[0];
  if (!guest) {
    const gone = await get<{ message: string }>("cancelled", token as string);
    fail(gone ? 410 : 404, gone ? gone.message : "Invite not found");
  }
  const event = (await get<EventRec>("events", guest.event_id)) ?? fail(404, "Event not found");
  return { guest, event };
}

async function getInvite(d: Data): Promise<InviteView> {
  const { guest, event } = await byToken(d.token);
  const [org, guests, polls, votes] = await Promise.all([
    get<OrganiserRec>("organisers", event.organiser_id),
    list<GuestRec>("guests", (g) => g.event_id === event.event_id),
    list<PollRec>("polls", (p) => p.event_id === event.event_id),
    list<VoteRec>("votes"),
  ]);
  const { organiser_id: _, ...pub } = event;
  const group: GroupMember[] = guest.group_id
    ? guests.filter((g) => g.group_id === guest.group_id && g.guest_id !== guest.guest_id)
        .map((g) => ({ guest_id: g.guest_id, name: g.name, payment_status: g.payment_status, amount_due_cents: g.amount_due_cents }))
    : [];
  return {
    event: pub, organiser_name: org?.name ?? "The organiser", guest, group,
    polls: polls.map((p) => pollView(p, votes, guest.guest_id)),
    going: event.show_guest_list ? guests.filter((g) => g.rsvp === "yes").map((g) => firstName(g.name)) : null,
  };
}

const RSVPS = ["yes", "no", "maybe"], CHANNELS: Channel[] = ["email", "sms", "whatsapp"], METHODS: PaymentMethod[] = ["online", "cash", "none"];

async function submitRsvp(d: Data) {
  const { guest: g, event: e } = await byToken(d.token);
  if (!RSVPS.includes(d.rsvp)) fail(400, "rsvp must be yes, no or maybe");
  if (!CHANNELS.includes(d.preferred_channel)) fail(400, "preferred_channel must be email, sms or whatsapp");
  if (!METHODS.includes(d.payment_method)) fail(400, "payment_method must be online, cash or none");
  if (d.preferred_channel !== "email" && !g.phone) fail(400, "No phone number on file for SMS/WhatsApp");
  const str = (v: unknown, max = 500) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
  const answers = Object.fromEntries(Object.entries(d.answers && typeof d.answers === "object" && !Array.isArray(d.answers) ? d.answers : {})
    .filter(([, v]) => typeof v === "string").map(([k, v]) => [k.slice(0, 100), (v as string).slice(0, 1000)]));
  const plusOne = d.rsvp !== "no" && d.plus_one === true;
  const paid = g.payment_status === "paid_online" || g.payment_status === "paid_cash";
  if (paid && d.rsvp !== "no" && plusOne !== g.plus_one) fail(409, "You've already paid, so ask the organiser to change your plus-one");
  const next: GuestRec = {
    ...g, rsvp: d.rsvp, plus_one: plusOne, plus_one_name: plusOne ? str(d.plus_one_name, 100) : null,
    dietary: str(d.dietary), answers,
    preferred_channel: d.preferred_channel, channel_consent: d.channel_consent === true,
    payment_method: d.rsvp === "yes" ? d.payment_method : (paid ? g.payment_method : "none"),
    responded_at: now(),
  };
  if (e.price_cents === 0) Object.assign(next, { payment_status: "not_required", payment_method: "none", amount_due_cents: 0 });
  else if (paid && d.rsvp === "no") next.payment_status = "refund_due";
  else if (g.payment_status === "refund_due" && d.rsvp !== "no") next.payment_status = g.payment_method === "cash" ? "paid_cash" : "paid_online";
  else if (!paid && g.payment_status !== "refund_due") next.amount_due_cents = amountFor(e, plusOne);
  await put("guests", next.guest_id, next);
  await notify({ event: e, guest: next, type: "rsvp_confirm" });
  return { guest: next };
}

async function castVote(d: Data) {
  const { guest, event } = await byToken(d.token);
  const poll = await get<PollRec>("polls", String(d.poll_id ?? ""));
  if (!poll || poll.event_id !== event.event_id) fail(404, "Poll not found");
  if (poll!.status !== "open") fail(409, "This poll is closed");
  const ids = Array.isArray(d.option_ids) ? [...new Set(d.option_ids.map(String))] : fail(400, "option_ids must be an array");
  if (ids.some((id) => !poll!.options.some((o) => o.option_id === id))) fail(400, "Unknown option");
  const vote: VoteRec = { vote_id: `${poll!.poll_id}__${guest.guest_id}`, poll_id: poll!.poll_id, guest_id: guest.guest_id, option_ids: ids, created_at: now() };
  await put("votes", vote.vote_id, vote);
  return { poll: pollView(poll!, await list<VoteRec>("votes", (v) => v.poll_id === poll!.poll_id), guest.guest_id) };
}

async function startPayment(d: Data) {
  const { guest: payer, event } = await byToken(d.token);
  if (event.price_cents === 0) fail(400, "This event is free");
  const coverIds: string[] = Array.isArray(d.cover_guest_ids) ? [...new Set(d.cover_guest_ids.map(String))] : [];
  const guests = await list<GuestRec>("guests", (g) => g.event_id === event.event_id);
  const covers: GuestRec[] = payer.payment_status === "unpaid" ? [payer] : [];
  for (const id of coverIds) {
    if (id === payer.guest_id) continue;
    const g = guests.find((x) => x.guest_id === id);
    if (!g || !payer.group_id || g.group_id !== payer.group_id) fail(400, "You can only pay for people in your group");
    if (g!.payment_status !== "unpaid") fail(409, `${firstName(g!.name)} has already paid`);
    covers.push(g!);
  }
  if (!covers.length) fail(409, "Already paid");
  const p: PaymentRec = {
    payment_session_id: newId("ps"), payment_id: newId("pay"), event_id: event.event_id, payer_guest_id: payer.guest_id,
    covered_guest_ids: covers.map((g) => g.guest_id), amount_cents: covers.reduce((s, g) => s + g.amount_due_cents, 0),
    status: "pending", stripe_session_id: null, created_at: now(), completed_at: null,
  };
  await put("payments", p.payment_session_id, p);
  // Production path (disabled): createStripeCheckoutSession(p, payer.token) and return its url instead.
  return { payment_session_id: p.payment_session_id, amount_cents: p.amount_cents, covers: covers.map((g) => ({ guest_id: g.guest_id, name: g.name })), pay_url: payUrl(payer.token, p.payment_session_id) };
}

async function completePayment(d: Data) {
  const { guest: payer, event } = await byToken(d.token);
  const p = (await get<PaymentRec>("payments", String(d.payment_session_id ?? ""))) ?? fail(404, "Payment session not found");
  if (p.payer_guest_id !== payer.guest_id) fail(404, "Payment session not found");
  if (p.status === "completed") return { payment_id: p.payment_id, covered_guest_ids: p.covered_guest_ids }; // idempotent retry
  // Production path (disabled): verify the Stripe-Signature header with the webhook signing secret here.
  const ev = d.event as StripeCheckoutCompleted | undefined;
  const obj = ev?.data?.object;
  if (ev?.type !== "checkout.session.completed" || !obj) fail(400, "Expected a checkout.session.completed event");
  if (obj!.client_reference_id !== payer.token) fail(400, "client_reference_id does not match");
  if (obj!.amount_total !== p.amount_cents) fail(400, "amount_total does not match");
  // Re-check against the guests as they are now: someone may have paid cash or changed their plus-one since checkout started.
  const covered = await Promise.all(p.covered_guest_ids.map((id) => get<GuestRec>("guests", id)));
  if (covered.some((g) => !g || g.payment_status !== "unpaid") || covered.reduce((s, g) => s + (g?.amount_due_cents ?? 0), 0) !== p.amount_cents)
    fail(409, "Something changed since checkout started. Please start the payment again.");
  for (const g of covered as GuestRec[]) {
    const id = g.guest_id;
    await put("guests", id, { ...g, payment_status: "paid_online", payment_method: "online", paid_by_guest_id: id === payer.guest_id ? null : payer.guest_id });
  }
  await put("payments", p.payment_session_id, { ...p, status: "completed", stripe_session_id: obj!.id ?? null, completed_at: now() });
  await notify({ event, guest: payer, type: "payment_receipt", vars: { amount_pretty: euros(p.amount_cents) } });
  return { payment_id: p.payment_id, covered_guest_ids: p.covered_guest_ids };
}

const icsDate = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

async function getCalendar(d: Data) {
  const { guest, event: e } = await byToken(d.token);
  const end = e.ends_at ?? new Date(Date.parse(e.starts_at) + 3 * 3600_000).toISOString();
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//headCount//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${e.event_id}@rsvpay`, `SEQUENCE:${e.version}`, `DTSTAMP:${icsDate(now())}`,
    `DTSTART:${icsDate(e.starts_at)}`, `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsText(e.title)}`, `DESCRIPTION:${icsText(e.description)}`,
    `LOCATION:${icsText(`${e.venue_name}, ${e.venue_address}`)}`,
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
  void guest;
  return { ics, filename: `${e.title.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "event"}.ics` };
}

export const guestActions: Record<string, (d: Data) => Promise<unknown>> = {
  get_invite: getInvite, submit_rsvp: submitRsvp, cast_vote: castVote,
  start_payment: startPayment, complete_payment: completePayment, get_calendar: getCalendar,
};

// Production path, disabled for the demo (test checkout instead). Kept to show the real integration.
export async function createStripeCheckoutSession(p: PaymentRec, token: string, key: string, appUrl: string) {
  const form = new URLSearchParams({
    mode: "payment", client_reference_id: token, "metadata[covered_guest_ids]": p.covered_guest_ids.join(","),
    success_url: `${appUrl}/pay/${token}/success`, cancel_url: `${appUrl}/i/${token}`,
    "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": String(p.amount_cents), "line_items[0][price_data][product_data][name]": "Event ticket",
  });
  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { authorization: `Bearer ${key}` }, body: form });
  return (await r.json()) as { id: string; url: string };
}
