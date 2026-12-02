// SHARED §8 demo scenario. Same IDs and tokens as the frontend mocks.
import type { EventRec, GuestRec, MessageRec, OrganiserRec, PaymentRec, PollRec, SearchRec, SessionRec, SuggestionRec, VoteRec } from "./model";

const INVITED = "2026-11-20T10:00:00Z";

function guest(i: number, g: Partial<GuestRec> & Pick<GuestRec, "guest_id" | "name">): GuestRec {
  const first = g.name.split(" ")[0].toLowerCase().normalize("NFD").replace(/[^a-z]/g, "");
  return {
    event_id: "evt_xmas", token: `tok_${g.guest_id.slice(2)}`, group_id: null,
    email: `${first}@rsvpay.test`, phone: `+35387000000${i}`,
    rsvp: "pending", plus_one: false, plus_one_name: null, dietary: null, answers: {},
    preferred_channel: "email", channel_consent: false,
    payment_method: "none", payment_status: "unpaid", amount_due_cents: 2500, paid_by_guest_id: null,
    invited_at: INVITED, responded_at: null, last_nudged_at: null,
    ...g,
  };
}

export function buildSeed() {
  const organisers: OrganiserRec[] = [{ organiser_id: "org_demo", name: "Demo Organiser", email: "demo@rsvpay.test" }];
  const sessions: SessionRec[] = [{ session_token: "sess_demo", organiser_id: "org_demo", kind: "session", expires_at: null, used: false }];
  const events: EventRec[] = [{
    event_id: "evt_xmas", organiser_id: "org_demo", title: "Team Christmas Party", theme: "christmas",
    description: "Festive food, a DJ and questionable jumpers.",
    starts_at: "2026-12-18T19:30:00Z", ends_at: "2026-12-18T23:30:00Z",
    venue_name: "The Locke Bar", venue_address: "3 George's Quay, Limerick", venue_maps_url: null, area: "Limerick",
    price_cents: 2500, currency: "EUR", capacity: 40, rsvp_deadline: "2026-12-12T23:59:00Z",
    status: "sent", show_guest_list: true,
    custom_questions: [{ id: "q_song", label: "Any song requests?", type: "text" }],
    version: 1, updated_at: INVITED,
  }];
  const answered = "2026-11-21T18:00:00Z";
  const guests: GuestRec[] = [
    guest(1, { guest_id: "g_aoife", name: "Aoife Byrne", group_id: "grp_1", rsvp: "yes", payment_method: "online", payment_status: "paid_online", responded_at: answered }),
    guest(2, { guest_id: "g_cian", name: "Cian Byrne", group_id: "grp_1", rsvp: "yes", payment_method: "online", payment_status: "paid_online", paid_by_guest_id: "g_aoife", responded_at: answered }),
    guest(3, { guest_id: "g_niamh", name: "Niamh Ryan", rsvp: "yes", plus_one: true, plus_one_name: "Tom", preferred_channel: "whatsapp", channel_consent: true, payment_method: "cash", amount_due_cents: 5000, responded_at: answered }),
    guest(4, { guest_id: "g_sean", name: "Seán Murphy", email: null, preferred_channel: "sms", channel_consent: true }),
    guest(5, { guest_id: "g_ciara", name: "Ciara Kelly", rsvp: "maybe", responded_at: answered }),
    guest(6, { guest_id: "g_darragh", name: "Darragh O'Neill", rsvp: "yes", payment_method: "online", dietary: "vegetarian", responded_at: answered }),
    guest(7, { guest_id: "g_oisin", name: "Oisín Walsh", invited_at: null }),
  ];
  const payments: PaymentRec[] = [{
    payment_session_id: "ps_seed_aoife", payment_id: "pay_seed_aoife", event_id: "evt_xmas", payer_guest_id: "g_aoife",
    covered_guest_ids: ["g_aoife", "g_cian"], amount_cents: 5000, status: "completed",
    stripe_session_id: "cs_test_seed_aoife", created_at: answered, completed_at: answered,
  }];
  const polls: PollRec[] = [{
    poll_id: "poll_date", event_id: "evt_xmas", type: "date", question: "Which night works best?",
    options: [
      { option_id: "opt_17", label: "Thu 17 Dec", value: "2026-12-17T19:30:00Z" },
      { option_id: "opt_18", label: "Fri 18 Dec", value: "2026-12-18T19:30:00Z" },
      { option_id: "opt_19", label: "Sat 19 Dec", value: "2026-12-19T19:30:00Z" },
    ],
    closes_at: null, status: "open", winner_option_id: null,
  }];
  const vote = (g: string, o: string[]): VoteRec => ({ vote_id: `poll_date__${g}`, poll_id: "poll_date", guest_id: g, option_ids: o, created_at: answered });
  const votes = [vote("g_aoife", ["opt_18"]), vote("g_cian", ["opt_18", "opt_19"]), vote("g_darragh", ["opt_17"])];
  const venue_searches: SearchRec[] = [{ search_id: "srch_demo", event_id: "evt_xmas", status: "done", area: "Limerick", headcount: 40, budget: "€€", notes: "", created_at: INVITED }];
  const v = (rank: number, name: string, address: string, rating: number, count: number, price: string, reason: string): SuggestionRec => ({
    suggestion_id: `sug_demo_${rank}`, event_id: "evt_xmas", search_id: "srch_demo", place_id: `mock_${rank}`,
    name, address, rating, rating_count: count, price_level: price,
    maps_url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address}`)}`, ai_reason: reason, rank,
  });
  const venue_suggestions = [
    v(1, "The Savoy Hotel", "Henry St, Limerick", 4.6, 1850, "PRICE_LEVEL_EXPENSIVE", "Private function rooms for 40 with festive set menus."),
    v(2, "Dolans Warehouse", "3-4 Dock Rd, Limerick", 4.6, 3200, "PRICE_LEVEL_MODERATE", "Lively venue with a DJ setup, ideal for a party crowd."),
    v(3, "The Locke Bar", "3 George's Quay, Limerick", 4.5, 2900, "PRICE_LEVEL_MODERATE", "Riverside pub with a private upstairs room and good food."),
    v(4, "The Stables Club", "University of Limerick, Castletroy", 4.4, 900, "PRICE_LEVEL_INEXPENSIVE", "Budget-friendly with space for big groups."),
    v(5, "Absolute Hotel", "Sir Harry's Mall, Limerick", 4.3, 2100, "PRICE_LEVEL_MODERATE", "Modern riverside function room within budget."),
  ];
  const msg = (id: string, guest_id: string, guest_name: string, channel: MessageRec["channel"], type: MessageRec["type"], subject: string | null, body: string, status: MessageRec["status"]): MessageRec =>
    ({ message_id: id, event_id: "evt_xmas", guest_id, guest_name, channel, type, subject, body, status, fallback_of: null, created_at: INVITED });
  const messages: MessageRec[] = [
    msg("msg_seed_1", "g_aoife", "Aoife Byrne", "email", "invite", "You're invited: Team Christmas Party", "Hi Aoife, you're invited to Team Christmas Party.", "sent"),
    msg("msg_seed_2", "g_niamh", "Niamh Ryan", "whatsapp", "invite", null, "Hi Niamh, you're invited to Team Christmas Party 🎄", "simulated"),
    msg("msg_seed_3", "g_sean", "Seán Murphy", "sms", "invite", null, "Hi Seán, you're invited to Team Christmas Party.", "simulated"),
  ];
  return {
    records: { organisers, sessions, events, guests, payments, polls, votes, venue_searches, venue_suggestions, messages },
    keys: {
      organisers: "organiser_id", sessions: "session_token", events: "event_id", guests: "guest_id", payments: "payment_session_id",
      polls: "poll_id", votes: "vote_id", venue_searches: "search_id", venue_suggestions: "suggestion_id", messages: "message_id",
    } as Record<string, string>,
  };
}
