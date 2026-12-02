// Organiser API (old Story B). Login routes are open; every other route needs a session.
import type { CustomQuestion, Event, Message, EventSummary, Guest, Organiser, Poll, Theme } from "./types";
import type { EventRec, GuestRec, MessageRec, OrganiserRec, PollRec, SearchRec, SessionRec, SuggestionRec, VoteRec } from "./model";
import { del, get, list, put, resetDemoData } from "./store";
import { amountFor, ApiError, computeStats, fail, firstName, newId, normPhone, now, pollView, randomId, validEmail } from "./rules";
import { notify } from "./messaging";
import { broadcast, callList, changedFields, chaseDrafts, runScheduler, venueSearch } from "./jobs";
import { appLink, saveConfig } from "./config";
import { timingSafeEqual } from "./rules";

type Data = Record<string, any>;
type Ctx = { organiser: OrganiserRec };

// ---------- auth ----------
async function requestLogin(d: Data) {
  const email = String(d.email ?? "").trim().toLowerCase();
  if (!validEmail(email)) fail(400, "Enter a valid email address");
  let org = (await list<OrganiserRec>("organisers", (o) => o.email.toLowerCase() === email))[0];
  if (!org) { const id = newId("org"); org = await put("organisers", id, { organiser_id: id, name: email.split("@")[0], email }); }
  const token = randomId(32);
  await put<SessionRec>("sessions", token, { session_token: token, organiser_id: org.organiser_id, kind: "magic", expires_at: new Date(Date.now() + 15 * 60_000).toISOString(), used: false });
  const link = appLink(`/auth/${token}`);
  const fakeEvent = { event_id: "", organiser_id: org.organiser_id, title: "headCount", starts_at: now(), rsvp_deadline: now(), venue_name: "", venue_address: "", venue_maps_url: null } as unknown as EventRec;
  await notify({ event: fakeEvent, organiser: org, type: "magic_link", vars: { invite_url: link } });
  return { sent: true as const };
}

async function newSession(org: OrganiserRec) {
  const token = `sess_${randomId(32)}`;
  await put<SessionRec>("sessions", token, { session_token: token, organiser_id: org.organiser_id, kind: "session", expires_at: new Date(Date.now() + 7 * 86400_000).toISOString(), used: false });
  return token;
}
const pubOrg = (o: OrganiserRec): Organiser => ({ organiser_id: o.organiser_id, name: o.name, email: o.email });

async function verifyLogin(d: Data) {
  const s = await get<SessionRec>("sessions", String(d.token ?? ""));
  if (!s || s.kind !== "magic" || s.used || (s.expires_at && Date.parse(s.expires_at) < Date.now())) fail(401, "This sign-in link has expired. Request a new one.");
  await put("sessions", s!.session_token, { ...s!, used: true });
  const org = (await get<OrganiserRec>("organisers", s!.organiser_id)) ?? fail(401, "Unknown organiser");
  return { session_token: await newSession(org), organiser: pubOrg(org) };
}

async function demoLogin() {
  const org = (await get<OrganiserRec>("organisers", "org_demo")) ?? fail(500, "Demo organiser missing");
  return { session_token: "sess_demo", organiser: pubOrg(org) };
}

export async function sessionOrganiser(token: unknown): Promise<OrganiserRec> {
  const s = typeof token === "string" && token ? await get<SessionRec>("sessions", token) : null;
  if (!s || s.kind !== "session" || (s.expires_at && Date.parse(s.expires_at) < Date.now())) throw new ApiError(401, "Please sign in again");
  return (await get<OrganiserRec>("organisers", s.organiser_id)) ?? fail(401, "Please sign in again");
}

// ---------- helpers ----------
const pubMsg = ({ batch_id: _b, to: _t, provider_ref: _p, ...m }: MessageRec): Message => m;
async function ownEvent(ctx: Ctx, id: unknown): Promise<EventRec> {
  const e = await get<EventRec>("events", String(id ?? ""));
  if (!e || e.organiser_id !== ctx.organiser.organiser_id) fail(404, "Event not found");
  return e!;
}
async function ownGuest(ctx: Ctx, id: unknown) {
  const g = (await get<GuestRec>("guests", String(id ?? ""))) ?? fail(404, "Guest not found");
  return { guest: g, event: await ownEvent(ctx, g.event_id) };
}
const eventGuests = (id: string) => list<GuestRec>("guests", (g) => g.event_id === id);
const byCreated = <T extends { created_at: string }>(a: T, b: T) => b.created_at.localeCompare(a.created_at);
const THEMES: Theme[] = ["christmas", "black_tie", "wedding", "birthday"];
const isIso = (s: unknown) => typeof s === "string" && !Number.isNaN(Date.parse(s));

// Validates the EventInput fields present in d (all required when `full`).
function eventFields(d: Data, full: boolean): Partial<Event> {
  const out: Partial<Event> = {};
  const has = (k: string) => full || k in d;
  const str = (k: keyof Event, req = true) => { if (has(k)) { if (typeof d[k] !== "string" || (req && !d[k].trim())) fail(400, `${k} is required`); (out as any)[k] = d[k].trim(); } };
  str("title"); str("description", false); str("venue_name", false); str("venue_address", false); str("area", false);
  if (has("theme")) { if (!THEMES.includes(d.theme)) fail(400, "Unknown theme"); out.theme = d.theme; }
  if (has("starts_at")) { if (!isIso(d.starts_at)) fail(400, "starts_at must be a date"); out.starts_at = d.starts_at; }
  if (has("rsvp_deadline")) { if (!isIso(d.rsvp_deadline)) fail(400, "rsvp_deadline must be a date"); out.rsvp_deadline = d.rsvp_deadline; }
  if (has("ends_at")) { if (d.ends_at != null && !isIso(d.ends_at)) fail(400, "ends_at must be a date"); out.ends_at = d.ends_at ?? null; }
  if (has("venue_maps_url")) out.venue_maps_url = d.venue_maps_url || null;
  if (has("price_cents")) { if (!Number.isInteger(d.price_cents) || d.price_cents < 0) fail(400, "price_cents must be a whole number ≥ 0"); out.price_cents = d.price_cents; }
  if (has("capacity")) { if (d.capacity != null && (!Number.isInteger(d.capacity) || d.capacity < 1)) fail(400, "capacity must be a positive number"); out.capacity = d.capacity ?? null; }
  if (has("show_guest_list")) out.show_guest_list = d.show_guest_list === true;
  if (has("custom_questions")) out.custom_questions = Array.isArray(d.custom_questions) ? (d.custom_questions as CustomQuestion[]).filter((q) => q && q.id && q.label) : [];
  if (has("currency")) out.currency = "EUR";
  return out;
}

// ---------- events ----------
async function listEvents(_: Data, ctx: Ctx) {
  const events = await list<EventRec>("events", (e) => e.organiser_id === ctx.organiser.organiser_id);
  const out: EventSummary[] = [];
  for (const e of events.sort((a, b) => a.starts_at.localeCompare(b.starts_at)))
    out.push({ event_id: e.event_id, title: e.title, theme: e.theme, starts_at: e.starts_at, status: e.status, stats: computeStats(await eventGuests(e.event_id)) });
  return { events: out };
}

async function createEvent(d: Data, ctx: Ctx) {
  const f = eventFields(d, true);
  const e = { ...f, event_id: newId("evt"), organiser_id: ctx.organiser.organiser_id, currency: "EUR", status: "draft", version: 1, updated_at: now() } as EventRec;
  return { event: await put("events", e.event_id, e) };
}

// Applies a change, bumps version on broadcast fields, re-prices guests, and broadcasts.
async function applyEventChange(before: EventRec, patch: Partial<Event>) {
  const after: EventRec = { ...before, ...patch, updated_at: now() };
  if (changedFields(before, after).length) after.version = before.version + 1;
  await put("events", after.event_id, after);
  if (after.price_cents !== before.price_cents)
    for (const g of await eventGuests(after.event_id))
      if (g.payment_status === "unpaid" || g.payment_status === "not_required")
        await put("guests", g.guest_id, { ...g, amount_due_cents: amountFor(after, g.plus_one), payment_status: after.price_cents === 0 ? "not_required" : "unpaid" });
  const sent = after.status === "sent" ? await broadcast(before, after) : false;
  return { event: after, broadcast: sent };
}

async function updateEvent(d: Data, ctx: Ctx) {
  const before = await ownEvent(ctx, d.event_id);
  return applyEventChange(before, eventFields(d, false));
}

// ---------- guests ----------
async function addGuests(d: Data, ctx: Ctx) {
  const e = await ownEvent(ctx, d.event_id);
  if (!Array.isArray(d.guests)) fail(400, "guests must be an array");
  const existing = await eventGuests(e.event_id);
  const seen = new Set(existing.flatMap((g) => [g.email?.toLowerCase(), g.phone].filter(Boolean) as string[]));
  const added: Guest[] = [], skipped: string[] = [], invalid: { row: number; reason: string }[] = [];
  for (const [i, row] of (d.guests as Data[]).entries()) {
    const name = String(row?.name ?? "").trim();
    const email = row?.email ? String(row.email).trim().toLowerCase() : null;
    const phone = row?.phone ? normPhone(String(row.phone)) : null;
    if (!name) { invalid.push({ row: i, reason: "Name is missing" }); continue; }
    if (email && !validEmail(email)) { invalid.push({ row: i, reason: "Email looks wrong" }); continue; }
    if (row?.phone && !phone) { invalid.push({ row: i, reason: "Phone looks wrong" }); continue; }
    if (!email && !phone) { invalid.push({ row: i, reason: "Needs an email or a phone" }); continue; }
    if ((email && seen.has(email)) || (phone && seen.has(phone))) { skipped.push(name); continue; }
    let group_id: string | null = null;
    // Same label in the same event → same group, across calls.
    if (row?.group) group_id = `grp_${Bun.hash(`${e.event_id}:${String(row.group).trim().toLowerCase()}`).toString(36)}`;
    const g: GuestRec = {
      guest_id: newId("g"), event_id: e.event_id, token: randomId(24), group_id, name, email, phone,
      rsvp: "pending", plus_one: false, plus_one_name: null, dietary: null, answers: {},
      preferred_channel: email ? "email" : "sms", channel_consent: !email, payment_method: "none",
      payment_status: e.price_cents === 0 ? "not_required" : "unpaid", amount_due_cents: amountFor(e, false), paid_by_guest_id: null,
      invited_at: null, responded_at: null, last_nudged_at: null,
    };
    await put("guests", g.guest_id, g);
    [email, phone].forEach((k) => k && seen.add(k));
    added.push(g);
  }
  return { added, skipped_duplicates: skipped, invalid };
}

async function sendInvites(d: Data, ctx: Ctx) {
  const e = await ownEvent(ctx, d.event_id);
  const ids: string[] | null = Array.isArray(d.guest_ids) ? d.guest_ids.map(String) : null;
  const targets = (await eventGuests(e.event_id)).filter((g) => (ids ? ids.includes(g.guest_id) : !g.invited_at));
  const ev = e.status === "draft" ? await put("events", e.event_id, { ...e, status: "sent" as const, updated_at: now() }) : e;
  await Promise.all(targets.map(async (g) => {
    await put("guests", g.guest_id, { ...g, invited_at: g.invited_at ?? now() });
    await notify({ event: ev, guest: g, organiser: ctx.organiser, type: "invite" });
  }));
  return { queued: targets.length };
}

async function polls(eventId: string): Promise<Poll[]> {
  const [ps, votes] = await Promise.all([list<PollRec>("polls", (p) => p.event_id === eventId), list<VoteRec>("votes")]);
  return ps.map((p) => pollView(p, votes));
}

async function getDashboard(d: Data, ctx: Ctx) {
  const e = await ownEvent(ctx, d.event_id);
  const [guests, ps, msgs] = await Promise.all([eventGuests(e.event_id), polls(e.event_id), list<MessageRec>("messages", (m) => m.event_id === e.event_id && m.status !== "draft")]);
  return { event: e, stats: computeStats(guests), guests: guests.sort((a, b) => a.name.localeCompare(b.name)), polls: ps, recent_messages: msgs.sort(byCreated).slice(0, 10).map(pubMsg) };
}

async function markCashPaid(d: Data, ctx: Ctx) {
  const { guest: g } = await ownGuest(ctx, d.guest_id);
  if (d.paid === true && g.payment_status !== "unpaid") fail(409, g.payment_status === "paid_cash" ? "Already marked as paid" : "This guest doesn't owe anything");
  if (d.paid !== true && g.payment_status !== "paid_cash") fail(409, "This guest isn't marked as paid in cash");
  const next: GuestRec = d.paid === true ? { ...g, payment_status: "paid_cash", payment_method: "cash" } : { ...g, payment_status: "unpaid" };
  return { guest: await put("guests", g.guest_id, next) };
}

// ---------- polls ----------
async function createPoll(d: Data, ctx: Ctx) {
  const e = await ownEvent(ctx, d.event_id);
  if (d.type !== "date" && d.type !== "venue") fail(400, "type must be date or venue");
  if (!String(d.question ?? "").trim()) fail(400, "question is required");
  const opts = Array.isArray(d.options) ? (d.options as unknown[]).filter((o): o is Data => !!o && typeof o === "object" && (typeof (o as Data).label === "string" || typeof (o as Data).value === "string")) : [];
  if (opts.length < 2) fail(400, "A poll needs at least 2 options");
  const p: PollRec = {
    poll_id: newId("poll"), event_id: e.event_id, type: d.type, question: String(d.question).trim(),
    options: opts.map((o) => ({ option_id: newId("opt"), label: String(o.label ?? o.value), value: String(o.value ?? o.label) })),
    closes_at: isIso(d.closes_at) ? d.closes_at : null, status: "open", winner_option_id: null,
  };
  await put("polls", p.poll_id, p);
  if (e.status === "sent") {
    const guests = (await eventGuests(e.event_id)).filter((g) => g.invited_at && g.rsvp !== "no");
    await Promise.all(guests.map((g) => notify({ event: e, guest: g, organiser: ctx.organiser, type: "poll_open", vars: { poll_question: p.question } })));
  }
  return { poll: pollView(p, []) };
}

async function closePoll(d: Data, ctx: Ctx) {
  const p = (await get<PollRec>("polls", String(d.poll_id ?? ""))) ?? fail(404, "Poll not found");
  const e = await ownEvent(ctx, p.event_id);
  const view = pollView(p, await list<VoteRec>("votes", (v) => v.poll_id === p.poll_id));
  if (p.status === "closed") return { poll: view, tie: null };
  let winner: string | undefined = d.winner_option_id;
  if (winner && !p.options.some((o) => o.option_id === winner)) fail(400, "Unknown option");
  if (!winner) {
    const max = Math.max(...Object.values(view.counts));
    const top = Object.keys(view.counts).filter((k) => view.counts[k] === max);
    if (top.length > 1) return { poll: view, tie: top }; // organiser picks, then calls again with winner_option_id
    winner = top[0];
  }
  const closed: PollRec = { ...p, status: "closed", winner_option_id: winner! };
  await put("polls", p.poll_id, closed);
  const opt = p.options.find((o) => o.option_id === winner)!;
  let patch: Partial<Event> = {};
  if (p.type === "date" && isIso(opt.value)) {
    const shift = Date.parse(opt.value) - Date.parse(e.starts_at);
    patch = { starts_at: opt.value, ends_at: e.ends_at ? new Date(Date.parse(e.ends_at) + shift).toISOString().replace(/\.\d{3}Z$/, "Z") : null };
  } else if (p.type === "venue") {
    const s = await get<SuggestionRec>("venue_suggestions", opt.value);
    if (s) patch = { venue_name: s.name, venue_address: s.address, venue_maps_url: s.maps_url };
  }
  const changed = Object.keys(patch).length ? await applyEventChange(e, patch) : null;
  if (!changed?.broadcast && e.status === "sent") {
    const guests = (await eventGuests(e.event_id)).filter((g) => g.invited_at && (g.rsvp === "yes" || g.rsvp === "maybe"));
    await Promise.all(guests.map((g) => notify({ event: changed?.event ?? e, guest: g, organiser: ctx.organiser, type: "poll_result", vars: { poll_question: p.question, poll_winner: opt.label } })));
  }
  return { poll: { ...view, status: "closed" as const, winner_option_id: winner! }, tie: null, ...(changed ? { event: changed.event } : {}) };
}

// ---------- venues ----------
const BUDGETS = ["€", "€€", "€€€", "€€€€"];
async function venueSearchAction(d: Data, ctx: Ctx) {
  const e = await ownEvent(ctx, d.event_id);
  const area = String(d.area ?? e.area ?? "").trim();
  if (!area) fail(400, "area is required");
  if (!BUDGETS.includes(d.budget)) fail(400, "budget must be € to €€€€");
  const s = await venueSearch(e, area, Number(d.headcount) || e.capacity || 20, d.budget, String(d.notes ?? ""));
  return { search_id: s.search_id, status: "pending" as const }; // contract: always "pending"; poll venue_results
}

async function venueResults(d: Data, ctx: Ctx) {
  const s = (await get<SearchRec>("venue_searches", String(d.search_id ?? ""))) ?? fail(404, "Search not found");
  await ownEvent(ctx, s.event_id);
  const suggestions = s.status === "done" ? (await list<SuggestionRec>("venue_suggestions", (v) => v.search_id === s.search_id)).sort((a, b) => a.rank - b.rank) : [];
  return { status: s.status, suggestions };
}

async function setVenue(d: Data, ctx: Ctx) {
  const e = await ownEvent(ctx, d.event_id);
  const s = await get<SuggestionRec>("venue_suggestions", String(d.suggestion_id ?? ""));
  if (!s || s.event_id !== e.event_id) fail(404, "Venue suggestion not found");
  return applyEventChange(e, { venue_name: s!.name, venue_address: s!.address, venue_maps_url: s!.maps_url });
}

// ---------- chase ----------
async function chaseDraftsAction(d: Data, ctx: Ctx) {
  const e = await ownEvent(ctx, d.event_id);
  return { batch_id: await chaseDrafts(e), status: "pending" as const };
}

async function chaseList(d: Data, ctx: Ctx) {
  const e = await ownEvent(ctx, d.event_id);
  const chase = await list<MessageRec>("messages", (m) => m.event_id === e.event_id && m.type === "chase" && !!m.batch_id);
  const batch = d.batch_id ?? chase.sort(byCreated)[0]?.batch_id;
  const drafts = chase.filter((m) => m.batch_id === batch && m.status === "draft").map(pubMsg);
  return { status: "done" as const, drafts, call_list: callList(e, await eventGuests(e.event_id)) };
}

async function chaseSend(d: Data, ctx: Ctx) {
  const ids: string[] = Array.isArray(d.message_ids) ? d.message_ids.map(String) : fail(400, "message_ids must be an array");
  const edits: Record<string, string> = d.edits && typeof d.edits === "object" ? d.edits : {};
  let sent = 0;
  for (const id of ids) {
    const m = await get<MessageRec>("messages", id);
    if (!m || m.type !== "chase" || m.status !== "draft") continue;
    const e = await ownEvent(ctx, m.event_id);
    const g = await get<GuestRec>("guests", m.guest_id);
    if (!g) continue;
    const body = typeof edits[id] === "string" && edits[id].trim() ? edits[id].trim() : m.body;
    await put("messages", id, { ...m, body, status: "approved" });
    await notify({ event: e, guest: g, organiser: ctx.organiser, type: "chase", force_channel: m.channel, message_id: id, subject: m.subject, body, batch_id: m.batch_id ?? null });
    await put("guests", g.guest_id, { ...g, last_nudged_at: now() });
    sent++;
  }
  return { sent };
}

async function getOutbox(d: Data, ctx: Ctx) {
  const e = await ownEvent(ctx, d.event_id);
  const messages = await list<MessageRec>("messages", (m) => m.event_id === e.event_id && m.status !== "draft");
  return { messages: messages.sort(byCreated).slice(0, 200).map(pubMsg) };
}

// ---------- delete (CR-UX-02) ----------
// Tells invited guests who haven't said no (if asked), leaves a tombstone per token so old links answer 410,
// then removes the event and everything hanging off it. Sent messages stay as history.
async function deleteEvent(d: Data, ctx: Ctx) {
  const e = await ownEvent(ctx, d.event_id);
  const guests = await eventGuests(e.event_id);
  let notified = 0;
  if (d.notify_guests === true) {
    const targets = guests.filter((g) => g.invited_at && g.rsvp !== "no");
    await Promise.all(targets.map((g) => notify({
      event: e, guest: g, organiser: ctx.organiser, type: "event_update", subject: `Cancelled: ${e.title}`,
      body: `Hi ${firstName(g.name)},\n\n❌ ${e.title} has been cancelled. Sorry for any trouble, and thanks for replying.\n\n${ctx.organiser.name}`,
    })));
    notified = targets.length;
  }
  const message = `"${e.title}" has been cancelled.`;
  for (const g of guests) await put("cancelled", g.token, { token: g.token, event_id: e.event_id, message });
  const pollIds = new Set((await list<PollRec>("polls", (p) => p.event_id === e.event_id)).map((p) => p.poll_id));
  for (const v of await list<VoteRec>("votes", (v) => pollIds.has(v.poll_id))) await del("votes", v.vote_id);
  for (const id of pollIds) await del("polls", id);
  for (const s of await list<SuggestionRec>("venue_suggestions", (s) => s.event_id === e.event_id)) await del("venue_suggestions", s.suggestion_id);
  for (const s of await list<SearchRec>("venue_searches", (s) => s.event_id === e.event_id)) await del("venue_searches", s.search_id);
  for (const m of await list<MessageRec>("messages", (m) => m.event_id === e.event_id && m.status === "draft")) await del("messages", m.message_id);
  for (const g of guests) await del("guests", g.guest_id);
  await del("events", e.event_id);
  return { deleted: true as const, notified };
}

// ---------- admin (backend-internal, not in the contract) ----------
async function resetDemo(d: Data, ctx: Ctx) {
  if (d.confirm !== "RESET" || ctx.organiser.organiser_id !== "org_demo") fail(400, 'Send {"confirm":"RESET"} as the demo organiser');
  await resetDemoData();
  return { reset: true };
}
async function adminSetConfig(d: Data, ctx: Ctx) {
  // Only works when the admin secret is set in the step's 3B environment (never through the API),
  // and only for provider keys: URLs that messages go to can't be changed from outside.
  const secret = process.env.HEADCOUNT_ADMIN_SECRET;
  const given = typeof d.admin_secret === "string" ? d.admin_secret : "";
  if (!secret || secret.length < 16 || !timingSafeEqual(given, secret)) fail(401, "admin only");
  void ctx;
  return { keys: await saveConfig(d.values ?? {}) };
}

export const openOrgActions: Record<string, (d: Data) => Promise<unknown>> = { request_login: requestLogin, verify_login: verifyLogin, demo_login: demoLogin };
export const orgActions: Record<string, (d: Data, ctx: Ctx) => Promise<unknown>> = {
  list_events: listEvents, create_event: createEvent, update_event: updateEvent, add_guests: addGuests, send_invites: sendInvites,
  get_dashboard: getDashboard, mark_cash_paid: markCashPaid, create_poll: createPoll, close_poll: closePoll,
  venue_search: venueSearchAction, venue_results: venueResults, set_venue: setVenue,
  chase_drafts: chaseDraftsAction, chase_list: chaseList, chase_send: chaseSend, get_outbox: getOutbox,
  run_scheduler_now: async (_d, ctx) => runScheduler(new Date(), ctx.organiser.organiser_id), delete_event: deleteEvent,
  reset_demo: resetDemo, admin_set_config: adminSetConfig,
};
