import type { Theme } from "@/contracts/types";
export const themeCopy: Record<Theme, { kicker: string; rsvpQuestion: (first: string) => string; yes: string; maybe: string; no: string; paidBadge: string }> = {
  christmas: { kicker: "You're invited to", rsvpQuestion: f => `Can you make it, ${f}?`, yes: "I'm in 🎄", maybe: "Maybe", no: "Can't make it", paidBadge: "Paid ✓" },
  black_tie: { kicker: "The pleasure of your company is requested at", rsvpQuestion: f => `Will you attend, ${f}?`, yes: "Accept", maybe: "Tentative", no: "Regretfully decline", paidBadge: "Paid" },
  wedding:   { kicker: "Please join us for", rsvpQuestion: f => `Will you celebrate with us, ${f}?`, yes: "Joyfully accept", maybe: "Not sure yet", no: "Sadly can't", paidBadge: "Paid ✓" },
  birthday:  { kicker: "You're invited to", rsvpQuestion: f => `You coming, ${f}?`, yes: "I'm in 🎉", maybe: "Maybe", no: "Can't make it", paidBadge: "Paid ✓" },
};
