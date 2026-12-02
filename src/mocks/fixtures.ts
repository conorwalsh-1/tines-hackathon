// SHARED §8 scenario as typed data. IDs/tokens must match seed/ and the demo exactly.
import type { Event, Guest, Message, Organiser, Poll, VenueSuggestion } from "@/contracts/types";

export const organiser: Organiser = { organiser_id: "org_demo", name: "Demo Organiser", email: "demo@rsvpay.test" };
export const DEMO_SESSION = "sess_demo";

const T0 = "2026-12-01T10:00:00Z";

export const evtXmas: Event = {
  event_id: "evt_xmas",
  organiser_id: "org_demo",
  title: "Team Christmas Party",
  theme: "christmas",
  description: "Festive food, a DJ and questionable jumpers.",
  starts_at: "2026-12-18T19:30:00Z",
  ends_at: "2026-12-18T23:30:00Z",
  venue_name: "The Locke Bar",
  venue_address: "3 George's Quay, Limerick",
  venue_maps_url: null,
  area: "Limerick",
  price_cents: 2500,
  currency: "EUR",
  capacity: 40,
  rsvp_deadline: "2026-12-12T23:59:00Z",
  status: "sent",
  show_guest_list: true,
  custom_questions: [{ id: "q_song", label: "Any song requests?", type: "text" }],
  version: 1,
  updated_at: T0,
};

type G = Partial<Guest> & Pick<Guest, "guest_id" | "name">;
function guest(g: G): Guest {
  const first = g.name.split(" ")[0].toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return {
    event_id: "evt_xmas",
    token: g.guest_id.replace("g_", "tok_"),
    group_id: null,
    email: `${first}@rsvpay.test`,
    phone: null,
    rsvp: "pending",
    plus_one: false,
    plus_one_name: null,
    dietary: null,
    answers: {},
    preferred_channel: "email",
    channel_consent: false,
    payment_method: "none",
    payment_status: "unpaid",
    amount_due_cents: 2500,
    paid_by_guest_id: null,
    invited_at: T0,
    responded_at: null,
    last_nudged_at: null,
    ...g,
  };
}

export const guests: Guest[] = [
  guest({ guest_id: "g_aoife", name: "Aoife Byrne", group_id: "grp_1", phone: "+353870000001", rsvp: "yes", payment_method: "online", payment_status: "paid_online", paid_by_guest_id: "g_aoife", responded_at: "2026-12-01T12:00:00Z" }),
  guest({ guest_id: "g_cian", name: "Cian Byrne", group_id: "grp_1", phone: "+353870000002", rsvp: "yes", payment_method: "online", payment_status: "paid_online", paid_by_guest_id: "g_aoife", responded_at: "2026-12-01T12:05:00Z" }),
  guest({ guest_id: "g_niamh", name: "Niamh Ryan", phone: "+353870000003", rsvp: "yes", plus_one: true, plus_one_name: "Tom", preferred_channel: "whatsapp", channel_consent: true, payment_method: "cash", amount_due_cents: 5000, responded_at: "2026-12-01T14:00:00Z" }),
  guest({ guest_id: "g_sean", name: "Seán Murphy", email: null, phone: "+353870000004", preferred_channel: "sms", channel_consent: true }),
  guest({ guest_id: "g_ciara", name: "Ciara Kelly", phone: "+353870000005", rsvp: "maybe", responded_at: "2026-12-01T15:00:00Z" }),
  guest({ guest_id: "g_darragh", name: "Darragh O'Neill", phone: "+353870000006", rsvp: "yes", payment_method: "online", dietary: "vegetarian", responded_at: "2026-12-01T16:00:00Z" }),
  guest({ guest_id: "g_oisin", name: "Oisín Walsh", phone: "+353870000007", invited_at: null }),
];

export const polls: Poll[] = [
  {
    poll_id: "poll_date",
    event_id: "evt_xmas",
    type: "date",
    question: "Which night works best?",
    options: [
      { option_id: "opt_17", label: "Thu 17 Dec", value: "2026-12-17T19:30:00Z" },
      { option_id: "opt_18", label: "Fri 18 Dec", value: "2026-12-18T19:30:00Z" },
      { option_id: "opt_19", label: "Sat 19 Dec", value: "2026-12-19T19:30:00Z" },
    ],
    closes_at: null,
    status: "open",
    winner_option_id: null,
    counts: {},
  },
];

// guest_id -> poll_id -> option_ids
export const votes: Record<string, Record<string, string[]>> = {
  g_aoife: { poll_date: ["opt_18"] },
  g_cian: { poll_date: ["opt_18", "opt_19"] },
  g_darragh: { poll_date: ["opt_17"] },
};

const v = (n: number, name: string, address: string, rating: number, count: number, price: string, reason: string): VenueSuggestion => ({
  suggestion_id: `sug_${n}`,
  event_id: "evt_xmas",
  search_id: "srch_demo",
  place_id: `mock_${n}`,
  name,
  address,
  rating,
  rating_count: count,
  price_level: price,
  maps_url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${address}`)}`,
  ai_reason: reason,
  rank: n,
});

export const venueSuggestions: VenueSuggestion[] = [
  v(1, "Dolan's Warehouse", "3-4 Dock Rd, Limerick", 4.6, 2100, "€€", "Private upstairs room fits 40, has its own DJ booth and does a set Christmas menu at €€."),
  v(2, "The Stables Club", "University of Limerick, Castletroy", 4.4, 860, "€€", "Big function space with a bar; easy for a group of 40 and well within budget."),
  v(3, "Flannery's Bar", "17 Upper Denmark St, Limerick", 4.5, 1500, "€€", "Central, lively on Fridays, and takes group bookings with finger food."),
  v(4, "Nancy Blake's", "19 Upper Denmark St, Limerick", 4.6, 1900, "€", "Cosy traditional pub with a beer garden; cheapest option, but tighter for 40."),
  v(5, "The Savoy Hotel", "Henry St, Limerick", 4.5, 3200, "€€€", "Most polished option with a private suite; slightly over the €€ budget."),
];

export const messages: Message[] = [
  { message_id: "msg_1", event_id: "evt_xmas", guest_id: "g_aoife", guest_name: "Aoife Byrne", channel: "email", type: "invite", subject: "You're invited: Team Christmas Party", body: "Hi Aoife,\n\nDemo Organiser has invited you to Team Christmas Party on Fri 18 Dec at The Locke Bar.\n\nRSVP here:\nhttps://rsvpay.app/i/tok_aoife", status: "sent", fallback_of: null, created_at: T0 },
  { message_id: "msg_2", event_id: "evt_xmas", guest_id: "g_sean", guest_name: "Seán Murphy", channel: "sms", type: "invite", subject: null, body: "Hi Seán, you're invited to Team Christmas Party, Fri 18 Dec at The Locke Bar. RSVP: https://rsvpay.app/i/tok_sean", status: "simulated", fallback_of: null, created_at: T0 },
  { message_id: "msg_3", event_id: "evt_xmas", guest_id: "g_aoife", guest_name: "Aoife Byrne", channel: "email", type: "payment_receipt", subject: "Paid: Team Christmas Party", body: "Thanks Aoife! We got €50.00 covering you and Cian.", status: "sent", fallback_of: null, created_at: "2026-12-01T12:06:00Z" },
  { message_id: "msg_4", event_id: "evt_xmas", guest_id: "g_niamh", guest_name: "Niamh Ryan", channel: "whatsapp", type: "rsvp_confirm", subject: null, body: "You're in for Team Christmas Party, Niamh 🎄 (+ Tom). Bring €50 cash on the night.", status: "simulated", fallback_of: null, created_at: "2026-12-01T14:00:00Z" },
];
