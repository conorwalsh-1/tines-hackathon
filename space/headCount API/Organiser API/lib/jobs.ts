// Organiser jobs: change broadcast, scheduler (old Story D), venue finder (E), chase drafter (F).
import type { Budget, CallListEntry, Theme } from "./types";
import type { EventRec, GuestRec, MessageRec, OrganiserRec, SearchRec, SuggestionRec } from "./model";
import { get, list, put } from "./store";
import { BROADCAST_FIELDS, chooseChannel, euros, firstName, newId, now, prettyDate, prettyTime } from "./rules";
import { inviteUrl, notify } from "./messaging";
import { askJson } from "./ai";
import { setting } from "./config";

const TONE: Record<Theme, string> = { christmas: "warm, festive, playful", black_tie: "formal, elegant, concise", wedding: "romantic, gracious", birthday: "fun, upbeat, emoji-friendly" };

// ---------- change broadcast ----------
export function changedFields(a: EventRec, b: EventRec) {
  return BROADCAST_FIELDS.filter((f) => a[f] !== b[f]);
}

function templateSummary(a: EventRec, b: EventRec): string {
  const parts: string[] = [];
  if (a.venue_name !== b.venue_name || a.venue_address !== b.venue_address) parts.push(`📍 Venue changed: ${a.venue_name} → ${b.venue_name}, ${b.venue_address}.`);
  if (a.starts_at !== b.starts_at) parts.push(`🕒 New time: ${prettyDate(b.starts_at)} at ${prettyTime(b.starts_at)}.`);
  else if (a.ends_at !== b.ends_at && b.ends_at) parts.push(`🕒 Now finishes at ${prettyTime(b.ends_at)}.`);
  if (a.description !== b.description) parts.push(`📝 ${b.description}`);
  return parts.join(" ");
}

// Sends event_update to yes/maybe guests. Returns whether anything was broadcast.
export async function broadcast(before: EventRec, after: EventRec): Promise<boolean> {
  const fields = changedFields(before, after);
  if (!fields.length) return false;
  const ai = await askJson<{ summary: string }>(
    `Write a 1-2 sentence update for guests of "${after.title}" in a ${TONE[after.theme]} tone. Changes (old → new): ` +
      JSON.stringify(Object.fromEntries(fields.map((f) => [f, [before[f], after[f]]]))) + ` Return {"summary": "..."}`, 8_000);
  const change_summary = ai?.summary?.trim() || templateSummary(before, after);
  const guests = await list<GuestRec>("guests", (g) => g.event_id === after.event_id && (g.rsvp === "yes" || g.rsvp === "maybe") && !!g.invited_at);
  const org = await get<OrganiserRec>("organisers", after.organiser_id);
  await Promise.all(guests.map((g) => notify({ event: after, guest: g, organiser: org, type: "event_update", vars: { change_summary } })));
  return true;
}

// ---------- scheduler ----------
const H = 3600_000;
const dublinDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Europe/Dublin" });
const dublinHour = (d: Date) => Number(d.toLocaleString("en-GB", { timeZone: "Europe/Dublin", hour: "2-digit", hour12: false }));

export async function runScheduler(nowDate = new Date(), organiserId?: string) {
  const t = nowDate.getTime();
  const events = await list<EventRec>("events", (e) => e.status === "sent" && Date.parse(e.starts_at) > t && (!organiserId || e.organiser_id === organiserId));
  const messages = await list<MessageRec>("messages");
  let nudges = 0, reminders = 0, digests = 0;
  for (const e of events) {
    const org = await get<OrganiserRec>("organisers", e.organiser_id);
    const guests = await list<GuestRec>("guests", (g) => g.event_id === e.event_id && !!g.invited_at);
    const nudgeable = (g: GuestRec) => !g.last_nudged_at || t - Date.parse(g.last_nudged_at) > 48 * H;
    const deadlineSoon = Date.parse(e.rsvp_deadline) - t < 48 * H && Date.parse(e.rsvp_deadline) > t;
    const startsIn = Date.parse(e.starts_at) - t;
    for (const g of guests) {
      let type: "rsvp_nudge" | "payment_nudge" | null = null;
      if (g.rsvp === "pending" && deadlineSoon && nudgeable(g)) type = "rsvp_nudge";
      else if (g.rsvp === "yes" && g.payment_method === "online" && g.payment_status === "unpaid" && e.price_cents > 0 && nudgeable(g)) type = "payment_nudge";
      if (type) {
        await notify({ event: e, guest: g, organiser: org, type });
        await put("guests", g.guest_id, { ...g, last_nudged_at: now() });
        nudges++;
      }
      if (g.rsvp === "yes" && startsIn >= 20 * H && startsIn <= 28 * H && !messages.some((m) => m.guest_id === g.guest_id && m.type === "event_reminder")) {
        await notify({ event: e, guest: g, organiser: org, type: "event_reminder" });
        reminders++;
      }
    }
    const today = dublinDay(nowDate.toISOString());
    if (dublinHour(nowDate) >= 8 && !messages.some((m) => m.event_id === e.event_id && m.type === "organiser_digest" && dublinDay(m.created_at) === today)) {
      await notify({ event: e, organiser: org, type: "organiser_digest", vars: { digest_html: digest(e, guests) } });
      digests++;
    }
  }
  return { nudges, reminders, digests };
}

function digest(e: EventRec, guests: GuestRec[]): string {
  const c = (f: (g: GuestRec) => boolean) => guests.filter(f).length;
  const owed = guests.filter((g) => g.rsvp === "yes" && g.payment_status === "unpaid").reduce((s, g) => s + g.amount_due_cents, 0);
  return `${e.title} — ${prettyDate(e.starts_at)}\n\nGoing: ${c((g) => g.rsvp === "yes")} · Maybe: ${c((g) => g.rsvp === "maybe")} · No reply: ${c((g) => g.rsvp === "pending")}\nPaid: ${c((g) => g.payment_status === "paid_online" || g.payment_status === "paid_cash")} · Still owed: ${euros(owed)}`;
}

// ---------- venue finder ----------
const QUERY: Record<Theme, string> = {
  christmas: "Christmas party venue private dining in {area}", black_tie: "hotel ballroom function room in {area}",
  wedding: "wedding venue in {area}", birthday: "bar private room group dining in {area}",
};
// Google's PRICE_LEVEL_* enum → the € scale the app shows (and the contract's Budget uses).
const PRICE: Record<string, string> = { PRICE_LEVEL_FREE: "Free", PRICE_LEVEL_INEXPENSIVE: "€", PRICE_LEVEL_MODERATE: "€€", PRICE_LEVEL_EXPENSIVE: "€€€", PRICE_LEVEL_VERY_EXPENSIVE: "€€€€" };
const priceLabel = (level?: string) => (level ? PRICE[level] ?? null : null);
interface Place { id: string; displayName?: { text: string }; formattedAddress?: string; rating?: number; userRatingCount?: number; priceLevel?: string; googleMapsUri?: string }

export async function venueSearch(e: EventRec, area: string, headcount: number, budget: Budget, notes: string): Promise<SearchRec> {
  const s: SearchRec = { search_id: newId("srch"), event_id: e.event_id, status: "pending", area, headcount, budget, notes, created_at: now() };
  await put("venue_searches", s.search_id, s);
  const key = setting("GOOGLE_PLACES_API_KEY");
  let places: Place[] | null = null;
  if (key) {
    try {
      const r = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST", signal: AbortSignal.timeout(8_000),
        headers: {
          "content-type": "application/json", "X-Goog-Api-Key": key,
          "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.priceLevel,places.googleMapsUri",
        },
        body: JSON.stringify({ textQuery: QUERY[e.theme].replace("{area}", area), maxResultCount: 15 }),
      });
      if (r.ok) places = ((await r.json()) as { places?: Place[] }).places ?? [];
    } catch { /* falls through to failed */ }
  }
  let rows: SuggestionRec[];
  if (places && places.length) {
    const ranked = await askJson<{ place_id: string; rank: number; reason: string }[]>(
      `Rank the 5 best venues for a ${e.theme} event for ${headcount} people, budget ${budget}, notes ${notes || "none"}. Use only the data given. ` +
        `Return JSON [{"place_id","rank","reason"}] with reason at most 20 words. Data: ${JSON.stringify(places.map((p) => ({ place_id: p.id, name: p.displayName?.text, address: p.formattedAddress, rating: p.rating, reviews: p.userRatingCount, price: p.priceLevel })))}`, 12_000);
    const byId = new Map(places.map((p) => [p.id, p]));
    const picks = Array.isArray(ranked) ? ranked.filter((x) => byId.has(x.place_id)).sort((a, b) => a.rank - b.rank).slice(0, 5) : [];
    const chosen = picks.length >= 3
      ? picks.map((x) => ({ p: byId.get(x.place_id)!, reason: String(x.reason).slice(0, 160) }))
      : [...places].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)).slice(0, 5).map((p) => ({ p, reason: `Rated ${p.rating ?? "?"}★ by ${p.userRatingCount ?? 0} people, in ${area}.` }));
    rows = chosen.map(({ p, reason }, i) => ({
      suggestion_id: newId("sug"), event_id: e.event_id, search_id: s.search_id, place_id: p.id,
      name: p.displayName?.text ?? "Venue", address: p.formattedAddress ?? area, rating: p.rating ?? null, rating_count: p.userRatingCount ?? null,
      price_level: priceLabel(p.priceLevel), maps_url: p.googleMapsUri ?? `https://www.google.com/maps/place/?q=place_id:${p.id}`, ai_reason: reason, rank: i + 1,
    }));
  } else if (!key) {
    // No Places key configured: serve the demo suggestions so the flow still works.
    rows = (await list<SuggestionRec>("venue_suggestions", (v) => v.search_id === "srch_demo"))
      .map((v) => ({ ...v, suggestion_id: newId("sug"), event_id: e.event_id, search_id: s.search_id }));
  } else {
    return put("venue_searches", s.search_id, { ...s, status: "failed", error: "Places search failed" });
  }
  for (const r of rows) await put("venue_suggestions", r.suggestion_id, r);
  return put("venue_searches", s.search_id, { ...s, status: "done" });
}

// ---------- chase drafter ----------
export function callList(e: EventRec, guests: GuestRec[]): CallListEntry[] {
  const out: CallListEntry[] = [];
  for (const g of guests) {
    if (!g.phone) continue;
    let reason: CallListEntry["reason"] | null = null;
    if (g.rsvp === "yes" && g.payment_status === "unpaid") reason = g.payment_method === "cash" ? "cash_owed" : "unpaid_online";
    else if (g.rsvp === "pending" && g.invited_at) reason = "no_reply";
    if (reason) out.push({ guest_id: g.guest_id, name: g.name, phone: g.phone, tel_link: `tel:${g.phone}`, amount_owed_cents: reason === "no_reply" ? 0 : g.amount_due_cents, reason });
  }
  void e;
  return out.sort((a, b) => b.amount_owed_cents - a.amount_owed_cents);
}

export async function chaseDrafts(e: EventRec): Promise<string> {
  const batch_id = newId("batch");
  const t = Date.now();
  const guests = (await list<GuestRec>("guests", (g) => g.event_id === e.event_id && !!g.invited_at)).filter((g) =>
    (g.rsvp === "yes" && g.payment_status === "unpaid" && e.price_cents > 0) || (g.rsvp === "pending" && Date.parse(e.rsvp_deadline) - t < 72 * H));
  const org = await get<OrganiserRec>("organisers", e.organiser_id);
  const items = guests.map((g) => ({
    guest_id: g.guest_id, first_name: firstName(g.name), channel: chooseChannel(g),
    situation: g.rsvp === "pending" ? "hasn't replied yet" : g.payment_method === "cash" ? "said they'll pay cash, not yet received" : "is coming but hasn't paid yet",
    amount: euros(g.amount_due_cents), link: inviteUrl(g.token),
  }));
  const ai = items.length ? await askJson<{ guest_id: string; subject?: string; body: string }[]>(
    `You are ${org?.name ?? "the organiser"} writing short personal chase messages for "${e.title}" (${prettyDate(e.starts_at)}) in a ${TONE[e.theme]} tone. ` +
      `Warm, short, never guilt-tripping. Include the amount and the personal link. Email: subject + body of at most 60 words. sms/whatsapp: body at most 300 characters, no subject. ` +
      `Return JSON [{"guest_id","subject","body"}]. Guests: ${JSON.stringify(items)}`, 15_000) : null;
  for (const it of items) {
    const d = Array.isArray(ai) ? ai.find((x) => x.guest_id === it.guest_id) : undefined;
    const fallback = it.situation === "hasn't replied yet"
      ? `Hi ${it.first_name}! Just checking if you can make ${e.title} on ${prettyDate(e.starts_at)}. Let me know here: ${it.link}`
      : it.situation.startsWith("said")
        ? `Hi ${it.first_name}! Looking forward to ${e.title}. Just a reminder to bring the ${it.amount} cash on the night, or pay online here: ${it.link}`
        : `Hi ${it.first_name}! So glad you're coming to ${e.title}. When you get a sec, the ${it.amount} can be paid here: ${it.link}`;
    let body = (typeof d?.body === "string" && d.body.trim() ? d.body : fallback).trim();
    if (it.channel !== "email" && body.length > 300) body = body.slice(0, 297) + "…";
    const g = guests.find((x) => x.guest_id === it.guest_id)!;
    const m: MessageRec = {
      message_id: newId("msg"), event_id: e.event_id, guest_id: g.guest_id, guest_name: g.name, channel: it.channel, type: "chase",
      subject: it.channel === "email" ? (typeof d?.subject === "string" && d.subject.trim() ? d.subject.trim().slice(0, 150) : `${e.title}: a quick reminder`) : null, body, status: "draft",
      fallback_of: null, created_at: now(), batch_id,
    };
    await put("messages", m.message_id, m);
  }
  return batch_id;
}
