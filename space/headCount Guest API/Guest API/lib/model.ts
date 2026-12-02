// Internal record shapes stored in the volume. Contract types come from ./types (SHARED §7).
import type { Budget, Event, Guest, Message, Organiser, Poll, VenueSuggestion } from "./types";

export type OrganiserRec = Organiser;
export type EventRec = Event;
export type GuestRec = Guest;
export type PollRec = Omit<Poll, "counts" | "my_votes">;
export type SuggestionRec = VenueSuggestion;
export interface SessionRec { session_token: string; organiser_id: string; kind: "session" | "magic"; expires_at: string | null; used: boolean }
export interface VoteRec { vote_id: string; poll_id: string; guest_id: string; option_ids: string[]; created_at: string }
export interface PaymentRec {
  payment_session_id: string; payment_id: string; event_id: string; payer_guest_id: string;
  covered_guest_ids: string[]; amount_cents: number; status: "pending" | "completed";
  stripe_session_id: string | null; created_at: string; completed_at: string | null;
}
export interface SearchRec {
  search_id: string; event_id: string; status: "pending" | "done" | "failed";
  area: string; headcount: number; budget: Budget; notes: string; created_at: string; error?: string;
}
export type MessageRec = Message & { batch_id?: string | null; to?: string | null; provider_ref?: string | null };
