// SHARED §7 business rules, shared by every step.
import type { Channel, Poll, Stats } from "./types";
import type { EventRec, GuestRec, PollRec, VoteRec } from "./model";

export const now = () => new Date().toISOString().replace(/\.\d{3}Z$/, "Z");

const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
export function randomId(len: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => ALPHA[b & 63]).join("");
}
export const newId = (prefix: string) => `${prefix}_${randomId(12).replace(/[-_]/g, "x")}`;

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export const fail = (status: number, message: string): never => { throw new ApiError(status, message); };

export const amountFor = (e: EventRec, plusOne: boolean) => e.price_cents * (plusOne ? 2 : 1);
export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

export function computeStats(guests: GuestRec[]): Stats {
  const s: Stats = { invited: 0, not_invited: 0, yes: 0, no: 0, maybe: 0, pending: 0, headcount: 0, paid_online: 0, paid_cash: 0, owed_cents: 0, collected_cents: 0, refund_due: 0 };
  for (const g of guests) {
    if (g.invited_at) s.invited++; else s.not_invited++;
    s[g.rsvp]++;
    if (g.rsvp === "yes") s.headcount += g.plus_one ? 2 : 1;
    if (g.payment_status === "paid_online") { s.paid_online++; s.collected_cents += g.amount_due_cents; }
    if (g.payment_status === "paid_cash") { s.paid_cash++; s.collected_cents += g.amount_due_cents; }
    if (g.payment_status === "refund_due") s.refund_due++;
    if (g.rsvp === "yes" && g.payment_status === "unpaid") s.owed_cents += g.amount_due_cents;
  }
  return s;
}

export function pollView(p: PollRec, votes: VoteRec[], myGuestId?: string): Poll {
  const counts: Record<string, number> = Object.fromEntries(p.options.map((o) => [o.option_id, 0]));
  for (const v of votes) if (v.poll_id === p.poll_id) for (const o of v.option_ids) if (o in counts) counts[o]++;
  const view: Poll = { ...p, counts };
  if (myGuestId !== undefined) view.my_votes = votes.find((v) => v.poll_id === p.poll_id && v.guest_id === myGuestId)?.option_ids ?? [];
  return view;
}

// Message channel = preferred_channel if consented, else email; no email address → SMS.
export function chooseChannel(g: Pick<GuestRec, "preferred_channel" | "channel_consent" | "email" | "phone">): Channel {
  if (g.channel_consent && g.preferred_channel !== "email" && g.phone) return g.preferred_channel;
  if (g.email) return "email";
  return "sms";
}

const TZ = "Europe/Dublin";
export const prettyDate = (iso: string) => new Date(iso).toLocaleDateString("en-IE", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" }).replace(",", "");
export const prettyTime = (iso: string) => new Date(iso).toLocaleTimeString("en-IE", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).replace(" ", "").toLowerCase();
// Same as the frontend's money(): whole euros unless there are cents (€25, €25.50, €1,250).
const EUR0 = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", minimumFractionDigits: 0, maximumFractionDigits: 0 });
const EUR2 = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
export const euros = (cents: number) => (cents % 100 ? EUR2 : EUR0).format(cents / 100);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9 ()-]{7,20}$/;
export const validEmail = (s: string | null | undefined) => !!s && EMAIL.test(s);
export const normPhone = (s: string | null | undefined) => (s && PHONE.test(s.trim()) ? s.replace(/[\s()-]/g, "") : null);

// Changing any of these bumps `version` and broadcasts `event_update`.
export const BROADCAST_FIELDS = ["starts_at", "ends_at", "venue_name", "venue_address", "venue_maps_url", "description"] as const;

export function timingSafeEqual(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
