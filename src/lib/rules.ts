// Business rules from SHARED §7, shared by mocks and UI.
import type { Channel, Guest, Stats } from "@/contracts/types";

export function amountDue(priceCents: number, plusOne: boolean) {
  return priceCents * (plusOne ? 2 : 1);
}

export function channelFor(g: Pick<Guest, "preferred_channel" | "channel_consent" | "email" | "phone">): Channel {
  if (!g.email) return "sms";
  return g.channel_consent ? g.preferred_channel : "email";
}

export function computeStats(guests: Guest[]): Stats {
  const s: Stats = { invited: 0, not_invited: 0, yes: 0, no: 0, maybe: 0, pending: 0, headcount: 0, paid_online: 0, paid_cash: 0, owed_cents: 0, collected_cents: 0, refund_due: 0 };
  for (const g of guests) {
    if (g.invited_at) s.invited++;
    else s.not_invited++;
    s[g.rsvp]++;
    if (g.rsvp === "yes") s.headcount += g.plus_one ? 2 : 1;
    if (g.payment_status === "paid_online") {
      s.paid_online++;
      s.collected_cents += g.amount_due_cents;
    } else if (g.payment_status === "paid_cash") {
      s.paid_cash++;
      s.collected_cents += g.amount_due_cents;
    } else if (g.payment_status === "refund_due") s.refund_due++;
    else if (g.payment_status === "unpaid" && g.rsvp === "yes") s.owed_cents += g.amount_due_cents;
  }
  return s;
}

export const firstName = (name: string) => name.split(" ")[0];
