// Stateful in-memory mock of the Tines Guest + Organiser APIs (SHARED §7).
// State lives on globalThis so it survives dev hot reloads. It resets on server restart.
import type {
  ApiResult, CallListEntry, DashboardView, Event, Guest, GuestActions, InviteView, Message, MessageType, OrgActions, Poll, VenueSuggestion,
} from "@/contracts/types";
import { amountDue, channelFor, computeStats, firstName } from "@/lib/rules";
import * as fx from "./fixtures";

type PaySession = { id: string; payer: string; covers: string[]; amount: number; done: boolean };
type State = {
  events: Event[];
  guests: Guest[];
  polls: Poll[];
  votes: Record<string, Record<string, string[]>>;
  messages: Message[];
  suggestions: VenueSuggestion[];
  searches: Record<string, { at: number; event_id: string }>;
  chases: Record<string, { at: number; event_id: string }>;
  pay: Record<string, PaySession>;
  seq: number;
  /** token → message for guests of deleted events (get_invite answers 410). */
  cancelled?: Record<string, string>;
};

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const g = globalThis as unknown as { __rsvpayMock?: State };
function fresh(): State {
  return {
    events: [clone(fx.evtXmas)],
    guests: clone(fx.guests),
    polls: clone(fx.polls),
    votes: clone(fx.votes),
    messages: clone(fx.messages),
    suggestions: [],
    searches: {},
    chases: {},
    pay: {},
    seq: 100,
  };
}
const st = (): State => (g.__rsvpayMock ??= fresh());
export function resetMocks() {
  g.__rsvpayMock = fresh();
}

const now = () => new Date().toISOString();
const id = (p: string) => `${p}_${++st().seq}`;
const ok = <T,>(data: T): ApiResult<T> => ({ ok: true, data });
const err = (status: number, error: string): ApiResult<never> => ({ ok: false, status, error });
let requestOrigin = "";
/** Route handlers call this so mock links point at whatever host served the request. */
export const setMockOrigin = (o: string) => (requestOrigin = o);
const appUrl = () => process.env.APP_URL || requestOrigin || "http://localhost:3000";
const eur = (c: number) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(c / 100);
const ASYNC_MS = 3000;

function pollView(p: Poll, guestId?: string): Poll {
  const counts: Record<string, number> = Object.fromEntries(p.options.map((o) => [o.option_id, 0]));
  for (const byPoll of Object.values(st().votes)) for (const o of byPoll[p.poll_id] ?? []) counts[o] = (counts[o] ?? 0) + 1;
  const out: Poll = { ...p, counts };
  if (guestId) out.my_votes = st().votes[guestId]?.[p.poll_id] ?? [];
  return out;
}

function log(guest: Guest | null, type: MessageType, subject: string | null, body: string, status?: Message["status"]): Message {
  const channel = guest ? channelFor(guest) : "email";
  const m: Message = {
    message_id: id("msg"),
    event_id: guest?.event_id ?? "evt_xmas",
    guest_id: guest?.guest_id ?? "organiser",
    guest_name: guest?.name ?? fx.organiser.name,
    channel,
    type,
    subject: channel === "email" ? subject : null,
    body,
    status: status ?? (channel === "email" ? "sent" : "simulated"),
    fallback_of: null,
    created_at: now(),
  };
  st().messages.unshift(m);
  return m;
}

const byToken = (token: string) => st().guests.find((x) => x.token === token);
const eventOf = (eventId: string) => st().events.find((e) => e.event_id === eventId);
const inviteUrl = (gu: Guest) => `${appUrl()}/i/${gu.token}`;

function prettyWhen(e: Event) {
  return new Intl.DateTimeFormat("en-IE", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Europe/Dublin" }).format(new Date(e.starts_at));
}

function broadcast(e: Event, summary: string) {
  for (const gu of st().guests.filter((x) => x.event_id === e.event_id && (x.rsvp === "yes" || x.rsvp === "maybe"))) {
    log(gu, "event_update", `Update: ${e.title}`, `Hi ${firstName(gu.name)}, ${summary}\n\n${e.title} · ${prettyWhen(e)} · ${e.venue_name}\n\n${inviteUrl(gu)}`);
  }
}

// ---------------- Guest API ----------------
type GIn<A extends keyof GuestActions> = GuestActions[A]["in"];
export function mockGuest(action: keyof GuestActions, data: unknown): ApiResult<unknown> {
  const d = data as Record<string, unknown>;
  const token = String(d?.token ?? "");
  const gone = st().cancelled?.[token];
  if (gone) return err(410, gone);
  const gu = byToken(token);
  if (!gu) return err(404, "Unknown invite link");
  const ev = eventOf(gu.event_id)!;

  switch (action) {
    case "get_invite": {
      const { organiser_id: _o, ...event } = ev; // eslint-disable-line @typescript-eslint/no-unused-vars
      const group = gu.group_id
        ? st().guests.filter((x) => x.group_id === gu.group_id).map((x) => ({ guest_id: x.guest_id, name: x.name, payment_status: x.payment_status, amount_due_cents: x.amount_due_cents }))
        : [];
      const going = ev.show_guest_list ? st().guests.filter((x) => x.event_id === ev.event_id && x.rsvp === "yes").map((x) => firstName(x.name)) : null;
      const view: InviteView = { event, organiser_name: fx.organiser.name, guest: gu, group, polls: st().polls.filter((p) => p.event_id === ev.event_id).map((p) => pollView(p, gu.guest_id)), going };
      return ok(view);
    }
    case "submit_rsvp": {
      const i = d as GIn<"submit_rsvp">;
      const wasPaid = gu.payment_status === "paid_online" || gu.payment_status === "paid_cash";
      Object.assign(gu, {
        rsvp: i.rsvp, plus_one: i.plus_one, plus_one_name: i.plus_one ? i.plus_one_name : null, dietary: i.dietary, answers: i.answers ?? {},
        preferred_channel: i.preferred_channel, channel_consent: i.channel_consent, payment_method: i.rsvp === "yes" ? i.payment_method : "none", responded_at: now(),
      });
      if (!wasPaid) gu.amount_due_cents = amountDue(ev.price_cents, gu.plus_one);
      if (ev.price_cents === 0) gu.payment_status = "not_required";
      else if (wasPaid && i.rsvp === "no") gu.payment_status = "refund_due";
      log(gu, "rsvp_confirm", `RSVP received: ${ev.title}`, `Thanks ${firstName(gu.name)}, we've got you down as "${i.rsvp}" for ${ev.title}.`);
      return ok({ guest: gu });
    }
    case "cast_vote": {
      const i = d as GIn<"cast_vote">;
      const p = st().polls.find((x) => x.poll_id === i.poll_id);
      if (!p) return err(404, "Unknown poll");
      if (p.status === "closed") return err(409, "This poll is closed");
      (st().votes[gu.guest_id] ??= {})[p.poll_id] = i.option_ids.filter((o) => p.options.some((x) => x.option_id === o));
      return ok({ poll: pollView(p, gu.guest_id) });
    }
    case "start_payment": {
      const i = d as GIn<"start_payment">;
      const allowed = new Set([gu.guest_id, ...(gu.group_id ? st().guests.filter((x) => x.group_id === gu.group_id).map((x) => x.guest_id) : [])]);
      const covers = st().guests.filter((x) => i.cover_guest_ids.includes(x.guest_id) && allowed.has(x.guest_id) && x.payment_status === "unpaid");
      if (!covers.length) return err(409, "Nothing left to pay");
      const s: PaySession = { id: id("cs_test"), payer: gu.guest_id, covers: covers.map((x) => x.guest_id), amount: covers.reduce((a, x) => a + x.amount_due_cents, 0), done: false };
      st().pay[s.id] = s;
      return ok({ payment_session_id: s.id, amount_cents: s.amount, covers: covers.map((x) => ({ guest_id: x.guest_id, name: x.name })), pay_url: `${appUrl()}/pay/${gu.token}?s=${s.id}` });
    }
    case "complete_payment": {
      const i = d as GIn<"complete_payment">;
      const s = st().pay[i.payment_session_id];
      if (!s) return err(404, "Unknown payment session");
      if (s.done) return err(409, "Already paid");
      s.done = true;
      for (const x of st().guests.filter((x) => s.covers.includes(x.guest_id))) Object.assign(x, { payment_status: "paid_online", payment_method: "online", paid_by_guest_id: gu.guest_id });
      log(gu, "payment_receipt", `Paid: ${ev.title}`, `Thanks ${firstName(gu.name)}! We got ${eur(s.amount)} for ${ev.title}.`);
      return ok({ payment_id: id("pay"), covered_guest_ids: s.covers });
    }
    case "get_calendar": {
      const stamp = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
      const ics = [
        "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//headCount//EN", "BEGIN:VEVENT",
        `UID:${ev.event_id}-${gu.guest_id}@rsvpay`, `DTSTAMP:${stamp(now())}`, `DTSTART:${stamp(ev.starts_at)}`,
        ...(ev.ends_at ? [`DTEND:${stamp(ev.ends_at)}`] : []),
        `SUMMARY:${ev.title}`, `LOCATION:${ev.venue_name}\\, ${ev.venue_address.replace(/,/g, "\\,")}`, `DESCRIPTION:${ev.description}\\n${inviteUrl(gu)}`,
        "END:VEVENT", "END:VCALENDAR",
      ].join("\r\n");
      return ok({ ics, filename: `${ev.title.replace(/\W+/g, "-").toLowerCase()}.ics` });
    }
  }
  return err(400, `Unknown action ${action}`);
}

// ---------------- Organiser API ----------------
type OIn<A extends keyof OrgActions> = OrgActions[A]["in"];
const BROADCAST_FIELDS = ["starts_at", "ends_at", "venue_name", "venue_address", "venue_maps_url", "description"] as const;

function callList(eventId: string): CallListEntry[] {
  const out: CallListEntry[] = [];
  for (const x of st().guests.filter((x) => x.event_id === eventId && x.phone)) {
    const reason: CallListEntry["reason"] | null =
      x.rsvp === "yes" && x.payment_status === "unpaid" ? (x.payment_method === "cash" ? "cash_owed" : "unpaid_online") : x.rsvp === "pending" && x.invited_at ? "no_reply" : null;
    if (reason) out.push({ guest_id: x.guest_id, name: x.name, phone: x.phone!, tel_link: `tel:${x.phone}`, amount_owed_cents: reason === "no_reply" ? 0 : x.amount_due_cents, reason });
  }
  return out;
}

export function mockOrg(action: keyof OrgActions, data: unknown, session: string | undefined): ApiResult<unknown> {
  const d = (data ?? {}) as Record<string, unknown>;
  const login = ok({ session_token: fx.DEMO_SESSION, organiser: fx.organiser });
  if (action === "demo_login" || action === "verify_login") return login;
  if (action === "request_login") return ok({ sent: true });
  if (session !== fx.DEMO_SESSION) return err(401, "Please log in");

  const evOr404 = (eventId: unknown) => eventOf(String(eventId));
  switch (action) {
    case "list_events":
      return ok({ events: st().events.map((e) => ({ event_id: e.event_id, title: e.title, theme: e.theme, starts_at: e.starts_at, status: e.status, stats: computeStats(st().guests.filter((x) => x.event_id === e.event_id)) })) });
    case "create_event": {
      const e: Event = { ...(d as OIn<"create_event">), event_id: id("evt"), organiser_id: fx.organiser.organiser_id, status: "draft", version: 1, updated_at: now() };
      st().events.push(e);
      return ok({ event: e });
    }
    case "update_event": {
      const i = d as OIn<"update_event">;
      const e = evOr404(i.event_id);
      if (!e) return err(404, "Unknown event");
      const changed = BROADCAST_FIELDS.filter((k) => k in i && i[k] !== e[k]);
      Object.assign(e, i, { updated_at: now() });
      const doBroadcast = changed.length > 0 && e.status === "sent";
      if (changed.length) e.version++;
      if (doBroadcast) broadcast(e, `there's an update: ${changed.map((c) => c.replace(/_/g, " ")).join(", ")} changed.`);
      return ok({ event: e, broadcast: doBroadcast });
    }
    case "add_guests": {
      const i = d as OIn<"add_guests">;
      const e = evOr404(i.event_id);
      if (!e) return err(404, "Unknown event");
      const added: Guest[] = [], skipped: string[] = [], invalid: { row: number; reason: string }[] = [];
      const groups: Record<string, string> = {};
      i.guests.forEach((r, row) => {
        if (!r.name?.trim()) return invalid.push({ row, reason: "Missing name" });
        if (!r.email && !r.phone) return invalid.push({ row, reason: "Needs an email or phone" });
        if (r.email && !/^\S+@\S+\.\S+$/.test(r.email)) return invalid.push({ row, reason: "Invalid email" });
        if (st().guests.some((x) => x.event_id === e.event_id && ((r.email && x.email === r.email) || (r.phone && x.phone === r.phone)))) return skipped.push(r.name);
        const gid = id("g");
        const ng: Guest = {
          guest_id: gid, event_id: e.event_id, token: id("tok"), group_id: r.group ? (groups[r.group] ??= id("grp")) : null, name: r.name.trim(), email: r.email || null, phone: r.phone || null,
          rsvp: "pending", plus_one: false, plus_one_name: null, dietary: null, answers: {}, preferred_channel: r.email ? "email" : "sms", channel_consent: !r.email, payment_method: "none",
          payment_status: e.price_cents ? "unpaid" : "not_required", amount_due_cents: e.price_cents, paid_by_guest_id: null, invited_at: null, responded_at: null, last_nudged_at: null,
        };
        st().guests.push(ng);
        added.push(ng);
      });
      return ok({ added, skipped_duplicates: skipped, invalid });
    }
    case "send_invites": {
      const i = d as OIn<"send_invites">;
      const e = evOr404(i.event_id);
      if (!e) return err(404, "Unknown event");
      const targets = st().guests.filter((x) => x.event_id === e.event_id && !x.invited_at && (!i.guest_ids || i.guest_ids.includes(x.guest_id)));
      for (const x of targets) {
        x.invited_at = now();
        log(x, "invite", `You're invited: ${e.title}`, `Hi ${firstName(x.name)},\n\n${fx.organiser.name} has invited you to ${e.title} on ${prettyWhen(e)} at ${e.venue_name}.\n\nRSVP here:\n${inviteUrl(x)}`);
      }
      e.status = "sent";
      return ok({ queued: targets.length });
    }
    case "get_dashboard": {
      const e = evOr404(d.event_id);
      if (!e) return err(404, "Unknown event");
      const gs = st().guests.filter((x) => x.event_id === e.event_id);
      const view: DashboardView = { event: e, stats: computeStats(gs), guests: gs, polls: st().polls.filter((p) => p.event_id === e.event_id).map((p) => pollView(p)), recent_messages: st().messages.filter((m) => m.event_id === e.event_id).slice(0, 10) };
      return ok(view);
    }
    case "mark_cash_paid": {
      const i = d as OIn<"mark_cash_paid">;
      const x = st().guests.find((x) => x.guest_id === i.guest_id);
      if (!x) return err(404, "Unknown guest");
      x.payment_status = i.paid ? "paid_cash" : "unpaid";
      if (i.paid) x.payment_method = "cash";
      return ok({ guest: x });
    }
    case "create_poll": {
      const i = d as OIn<"create_poll">;
      const p: Poll = { poll_id: id("poll"), event_id: i.event_id, type: i.type, question: i.question, options: i.options.map((o) => ({ ...o, option_id: id("opt") })), closes_at: i.closes_at, status: "open", winner_option_id: null, counts: {} };
      st().polls.push(p);
      return ok({ poll: pollView(p) });
    }
    case "close_poll": {
      const i = d as OIn<"close_poll">;
      const p = st().polls.find((x) => x.poll_id === i.poll_id);
      if (!p) return err(404, "Unknown poll");
      const view = pollView(p);
      const max = Math.max(0, ...Object.values(view.counts));
      const top = p.options.filter((o) => view.counts[o.option_id] === max).map((o) => o.option_id);
      const winner = i.winner_option_id ?? (top.length === 1 ? top[0] : null);
      if (!winner) return ok({ poll: view, tie: top });
      p.status = "closed";
      p.winner_option_id = winner;
      const e = eventOf(p.event_id)!;
      const opt = p.options.find((o) => o.option_id === winner)!;
      if (p.type === "date") {
        const dur = e.ends_at ? new Date(e.ends_at).getTime() - new Date(e.starts_at).getTime() : 0;
        e.starts_at = opt.value;
        if (e.ends_at) e.ends_at = new Date(new Date(opt.value).getTime() + dur).toISOString().replace(".000", "");
      } else {
        const s = st().suggestions.find((x) => x.suggestion_id === opt.value);
        if (s) Object.assign(e, { venue_name: s.name, venue_address: s.address, venue_maps_url: s.maps_url });
      }
      e.version++;
      e.updated_at = now();
      broadcast(e, `the vote is in: ${opt.label}.`);
      return ok({ poll: pollView(p), tie: null, event: e });
    }
    case "venue_search": {
      const i = d as OIn<"venue_search">;
      const sid = "srch_demo";
      st().searches[sid] = { at: Date.now(), event_id: i.event_id };
      return ok({ search_id: sid, status: "pending" });
    }
    case "venue_results": {
      const s = st().searches[String(d.search_id)];
      if (!s) return err(404, "Unknown search");
      if (Date.now() - s.at < ASYNC_MS) return ok({ status: "pending", suggestions: [] });
      const sugg = fx.venueSuggestions.map((v) => ({ ...v, event_id: s.event_id }));
      st().suggestions = sugg;
      return ok({ status: "done", suggestions: sugg });
    }
    case "set_venue": {
      const i = d as OIn<"set_venue">;
      const e = evOr404(i.event_id);
      const s = st().suggestions.find((x) => x.suggestion_id === i.suggestion_id) ?? fx.venueSuggestions.find((x) => x.suggestion_id === i.suggestion_id);
      if (!e || !s) return err(404, "Unknown event or venue");
      Object.assign(e, { venue_name: s.name, venue_address: s.address, venue_maps_url: s.maps_url, version: e.version + 1, updated_at: now() });
      broadcast(e, `the venue has changed to ${s.name}, ${s.address}.`);
      return ok({ event: e, broadcast: true });
    }
    case "chase_drafts": {
      const e = evOr404(d.event_id);
      if (!e) return err(404, "Unknown event");
      const bid = id("batch");
      st().chases[bid] = { at: Date.now(), event_id: e.event_id };
      st().messages = st().messages.filter((m) => !(m.type === "chase" && m.status === "draft" && m.event_id === e.event_id));
      for (const x of st().guests.filter((x) => x.event_id === e.event_id && x.rsvp === "yes" && x.payment_status === "unpaid" && x.payment_method !== "cash")) {
        log(x, "chase", `Quick one about ${e.title}`, `Hey ${firstName(x.name)}! Really looking forward to seeing you at ${e.title} 🎄 Whenever you get a sec, your ${eur(x.amount_due_cents)} can be paid here (takes 20 seconds):\n${inviteUrl(x)}\nThanks a million!`, "draft");
      }
      return ok({ batch_id: bid, status: "pending" });
    }
    case "chase_list": {
      const e = evOr404(d.event_id);
      if (!e) return err(404, "Unknown event");
      const b = d.batch_id ? st().chases[String(d.batch_id)] : undefined;
      if (b && Date.now() - b.at < ASYNC_MS) return ok({ status: "pending", drafts: [], call_list: callList(e.event_id) });
      return ok({ status: "done", drafts: st().messages.filter((m) => m.event_id === e.event_id && m.type === "chase" && m.status === "draft"), call_list: callList(e.event_id) });
    }
    case "chase_send": {
      const i = d as OIn<"chase_send">;
      let sent = 0;
      for (const m of st().messages.filter((m) => i.message_ids.includes(m.message_id) && m.status === "draft")) {
        if (i.edits?.[m.message_id]) m.body = i.edits[m.message_id];
        m.status = m.channel === "email" ? "sent" : "simulated";
        m.created_at = now();
        const x = st().guests.find((x) => x.guest_id === m.guest_id);
        if (x) x.last_nudged_at = now();
        sent++;
      }
      return ok({ sent });
    }
    case "get_outbox": {
      const e = evOr404(d.event_id);
      if (!e) return err(404, "Unknown event");
      return ok({ messages: st().messages.filter((m) => m.event_id === e.event_id && m.status !== "draft") });
    }
    case "delete_event": {
      const i = d as OIn<"delete_event">;
      const e = evOr404(i.event_id);
      if (!e) return err(404, "Unknown event");
      const guests = st().guests.filter((x) => x.event_id === e.event_id);
      let notified = 0;
      if (i.notify_guests) {
        for (const gu of guests.filter((x) => x.invited_at && x.rsvp !== "no")) {
          log(gu, "event_update", `Cancelled: ${e.title}`, `Hi ${firstName(gu.name)}, ❌ ${e.title} has been cancelled. Sorry for any trouble, and thanks for replying.`);
          notified++;
        }
      }
      const cancelled = (st().cancelled ??= {});
      for (const gu of guests) cancelled[gu.token] = `"${e.title}" has been cancelled.`;
      const pollIds = new Set(st().polls.filter((p) => p.event_id === e.event_id).map((p) => p.poll_id));
      st().events = st().events.filter((x) => x.event_id !== e.event_id);
      st().guests = st().guests.filter((x) => x.event_id !== e.event_id);
      st().polls = st().polls.filter((p) => !pollIds.has(p.poll_id));
      st().suggestions = st().suggestions.filter((s) => s.event_id !== e.event_id);
      st().messages = st().messages.filter((m) => !(m.event_id === e.event_id && m.status === "draft"));
      return ok({ deleted: true as const, notified });
    }
    case "run_scheduler_now": {
      let nudges = 0;
      for (const x of st().guests.filter((x) => x.rsvp === "yes" && x.payment_status === "unpaid" && x.payment_method === "online")) {
        const e = eventOf(x.event_id)!;
        log(x, "payment_nudge", `Reminder: ${e.title}`, `Hi ${firstName(x.name)}, a friendly reminder that ${eur(x.amount_due_cents)} is due for ${e.title}.\n${inviteUrl(x)}`);
        x.last_nudged_at = now();
        nudges++;
      }
      log(null, "organiser_digest", "Your daily headCount digest", "Here's where things stand across your events.");
      return ok({ nudges, reminders: 0, digests: 1 });
    }
  }
  return err(400, `Unknown action ${action}`);
}
