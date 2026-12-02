import type { Theme } from "@/contracts/types";

// Theme-specific copy. General UI strings are in ux/copy.md (FRONTEND applies them).
// v1: additive keys only. Money tone: friendly, factual, never guilt.
// `amount` is pre-formatted ("€25"), `organiser` is the organiser's name, `first` the guest's first name.
export type ThemeCopy = {
  kicker: string; rsvpQuestion: (first: string) => string; yes: string; maybe: string; no: string; paidBadge: string;
  /** Status card heading per RSVP. */
  statusGoing: string; statusMaybe: string; statusNo: string;
  /** Hint under the status card's "€25 to go" line. The amount is already shown above, so it's not repeated (the `amount` param is kept for compatibility). */
  owesLine: (amount: string, organiser: string) => string;
  cashLine: (amount: string, organiser: string) => string;
  /** Pay step heading and button. */
  payHeading: string; payButton: (amount: string) => string; cashButton: string;
  /** Success page after the test checkout. */
  paidHeadline: string;
  /** Toast / confirmation line right after an RSVP. */
  confirmLine: { yes: string; maybe: string; no: (organiser: string) => string };
  /** "What happens next" line under the status card. */
  nextLine: { going: string; maybe: (deadline: string) => string };
  /** Banner when event.version increased since the last visit. `what` e.g. "the venue is now Dolan's". */
  updatedBanner: (what: string) => string;
  /** Who's-going list. */
  goingTitle: (n: number) => string; goingEmpty: string;
  /** Poll card hint. */
  pollHint: string;
};

export const themeCopy: Record<Theme, ThemeCopy> = {
  christmas: {
    kicker: "You're invited to", rsvpQuestion: f => `Can you make it, ${f}?`, yes: "I'm in 🎄", maybe: "Maybe", no: "Can't make it", paidBadge: "Paid ✓",
    statusGoing: "You're going 🎄", statusMaybe: "Maybe", statusNo: "Not going",
    owesLine: (_a, o) => `Pay now or tell ${o} you'll bring cash.`,
    cashLine: (a, o) => `Bring ${a} on the night. ${o} will tick you off.`,
    payHeading: "Your ticket", payButton: a => `Pay ${a} now`, cashButton: "I'll bring cash",
    paidHeadline: "You're paid up! 🎄",
    confirmLine: { yes: "Brilliant, see you there!", maybe: "No bother, we'll check in closer to the time.", no: o => `Thanks for letting ${o} know. You'll be missed!` },
    nextLine: { going: "We'll send a reminder the day before.", maybe: d => `We'll check in before RSVPs close on ${d}.` },
    updatedBanner: w => `Heads up: ${w}`,
    goingTitle: n => `Who's going (${n})`, goingEmpty: "Be the first to say yes!",
    pollHint: "Tap all that work for you",
  },
  black_tie: {
    kicker: "The pleasure of your company is requested at", rsvpQuestion: f => `Will you attend, ${f}?`, yes: "Accept", maybe: "Tentative", no: "Regretfully decline", paidBadge: "Paid",
    statusGoing: "You are attending", statusMaybe: "Tentative", statusNo: "Declined with regret",
    owesLine: (_a, o) => `Kindly pay online, or let ${o} know you will settle in cash.`,
    cashLine: (a, o) => `Please bring ${a} on the evening. ${o} will record it.`,
    payHeading: "Your place", payButton: a => `Pay ${a}`, cashButton: "I will pay in cash",
    paidHeadline: "Payment received",
    confirmLine: { yes: "Thank you. We look forward to your company.", maybe: "Thank you. We will be in touch before replies close.", no: o => `Thank you. ${o} has been informed.` },
    nextLine: { going: "A reminder will follow the day before.", maybe: d => `Kindly confirm by ${d}.` },
    updatedBanner: w => `Please note: ${w}`,
    goingTitle: n => `Attending (${n})`, goingEmpty: "No replies yet.",
    pollHint: "Select all that suit you",
  },
  wedding: {
    kicker: "Please join us for", rsvpQuestion: f => `Will you celebrate with us, ${f}?`, yes: "Joyfully accept", maybe: "Not sure yet", no: "Sadly can't", paidBadge: "Paid ✓",
    statusGoing: "You're celebrating with us", statusMaybe: "Not sure yet", statusNo: "Sadly can't make it",
    owesLine: (_a, o) => `Pay online, or let ${o} know you'll bring cash.`,
    cashLine: (a, o) => `Bring ${a} on the day. ${o} will tick you off.`,
    payHeading: "Your place", payButton: a => `Pay ${a}`, cashButton: "I'll bring cash",
    paidHeadline: "Thank you, you're all set",
    confirmLine: { yes: "We can't wait to celebrate with you.", maybe: "Thank you. We'll check in before replies close.", no: o => `Thank you for letting ${o} know. You'll be missed.` },
    nextLine: { going: "We'll send a reminder the day before.", maybe: d => `Please let us know by ${d}.` },
    updatedBanner: w => `A small change: ${w}`,
    goingTitle: n => `Celebrating with us (${n})`, goingEmpty: "Replies are just starting to come in.",
    pollHint: "Choose all that work for you",
  },
  birthday: {
    kicker: "You're invited to", rsvpQuestion: f => `You coming, ${f}?`, yes: "I'm in 🎉", maybe: "Maybe", no: "Can't make it", paidBadge: "Paid ✓",
    statusGoing: "You're in! 🎉", statusMaybe: "Maybe", statusNo: "Can't make it",
    owesLine: (_a, o) => `Pay now or tell ${o} you'll bring cash.`,
    cashLine: (a, o) => `Bring ${a} on the night. ${o} will tick you off.`,
    payHeading: "Your ticket", payButton: a => `Pay ${a} now`, cashButton: "I'll bring cash",
    paidHeadline: "You're paid up! 🎉",
    confirmLine: { yes: "Woohoo, see you there!", maybe: "Cool, we'll check in closer to the day.", no: o => `No worries, we'll tell ${o}.` },
    nextLine: { going: "We'll send a reminder the day before.", maybe: d => `We'll check in before ${d}.` },
    updatedBanner: w => `Heads up: ${w}`,
    goingTitle: n => `Who's coming (${n})`, goingEmpty: "Be the first to say yes!",
    pollHint: "Tap all that work for you",
  },
};
