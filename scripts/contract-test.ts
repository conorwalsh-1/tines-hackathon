// Backend contract test: npx tsx scripts/contract-test.ts [--only a,b] [--reset]
import { readFileSync } from "node:fs";
import { z } from "zod";
import { apiResult, GuestOut, OrgOut } from "./contract-schemas";

// ---- env (local env file if present, else process.env) ----
try {
  for (const line of readFileSync(".env" + ".local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m || line.trim().startsWith("#")) continue;
    process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
  }
} catch { /* no env file */ }

const CFG = {
  guest: { url: process.env.TINES_GUEST_API_URL ?? "", secret: process.env.TINES_GUEST_API_SECRET ?? "" },
  org: { url: process.env.TINES_ORG_API_URL ?? "", secret: process.env.TINES_ORG_API_SECRET ?? "" },
};
if (!CFG.guest.url || !CFG.org.url) {
  console.error("Missing TINES_GUEST_API_URL and/or TINES_ORG_API_URL (set them in .env.local or the environment).");
  process.exit(2);
}

const args = process.argv.slice(2);
const onlyIdx = args.indexOf("--only");
const only = onlyIdx < 0 ? [] : (args[onlyIdx + 1] ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const SESS = "sess_demo";

type Api = "guest" | "org";
type R = { ok: boolean; data?: any; error?: string; status?: number };

async function call(api: Api, action: string, data: unknown = {}, session_token?: string): Promise<{ http: number; body: any }> {
  const { url, secret } = CFG[api];
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (secret) headers.Authorization = `Bearer ${secret}`;
  const res = await fetch(url, {
    method: "POST", headers, body: JSON.stringify({ action, data, session_token }), signal: AbortSignal.timeout(30_000),
  });
  const text = await res.text();
  let body: any;
  try { body = JSON.parse(text); } catch { body = { _raw: text.slice(0, 120) }; }
  return { http: res.status, body };
}

/** Call, require HTTP 200 + envelope match; returns the parsed result. Schema applies to ok:true data. */
async function run(api: Api, action: string, data: unknown, schema: z.ZodTypeAny, token?: string): Promise<R> {
  const { http, body } = await call(api, action, data, token);
  if (http !== 200) throw new Error(`HTTP ${http}`);
  const p = apiResult(schema).safeParse(body);
  if (!p.success) {
    const i: any = p.error.issues[0];
    const deep: any = i.errors?.[0]?.[0] ?? i;
    throw new Error(`schema: ${deep.path?.join(".") || "(root)"} ${deep.message}`);
  }
  return p.data as R;
}
const ok = async (api: Api, action: string, data: unknown, schema: z.ZodTypeAny, token?: string) => {
  const r = await run(api, action, data, schema, token);
  if (!r.ok) throw new Error(`ok:false ${r.status} ${r.error}`);
  return r.data;
};
const fail = async (api: Api, action: string, data: unknown, statuses: number[], token?: string) => {
  const r = await run(api, action, data, z.any(), token);
  if (r.ok) throw new Error("expected ok:false");
  if (!statuses.includes(r.status!)) throw new Error(`expected status ${statuses.join("/")}, got ${r.status}`);
  return `ok:false ${r.status}`;
};
const assert = (c: unknown, msg: string) => { if (!c) throw new Error(msg); };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const poll = async <T>(fn: () => Promise<T>, done: (v: T) => boolean, ms = 40_000) => {
  const end = Date.now() + ms;
  for (;;) { const v = await fn(); if (done(v) || Date.now() > end) return v; await sleep(2000); }
};

// ---- shared state between steps ----
const S: { added?: string; newEvent?: string; poll?: string; pay?: string; drafts?: string[] } = {};
class Skip extends Error {}
const need = <T>(v: T | undefined, from: string): T => { if (v === undefined) throw new Skip(`needs ${from}`); return v; };

const O = OrgOut, G = GuestOut;
const org = (a: keyof typeof O, d: unknown = {}) => ok("org", a, d, O[a], SESS);
const guest = (a: keyof typeof G, d: unknown) => ok("guest", a, d, G[a]);
const uniq = Date.now();

const steps: [string, () => Promise<string | void>][] = [
  ["demo_login", async () => {
    const d = await ok("org", "demo_login", {}, O.demo_login);
    return d.session_token === SESS ? "session sess_demo" : "token differs from sess_demo";
  }],
  ["get_invite", async () => {
    const d = await guest("get_invite", { token: "tok_darragh" });
    assert(d.event.event_id === "evt_xmas", `event_id ${d.event.event_id}`);
    assert(d.guest.guest_id === "g_darragh", `guest_id ${d.guest.guest_id}`);
    assert(Array.isArray(d.going), "going not array");
    assert(!("organiser_id" in d.event), "event leaks organiser_id");
    return `going ${d.going.length}`;
  }],
  ["get_invite_unknown", () => fail("guest", "get_invite", { token: "tok_nope" }, [404])],
  ["submit_rsvp", async () => {
    const d = await guest("submit_rsvp", { token: "tok_ciara", rsvp: "maybe", plus_one: false, plus_one_name: null, dietary: null, answers: {}, preferred_channel: "email", channel_consent: true, payment_method: "none" });
    assert(d.guest.rsvp === "maybe", `rsvp ${d.guest.rsvp}`);
    return `rsvp ${d.guest.rsvp}, ${d.guest.payment_status}`;
  }],
  ["cast_vote", async () => {
    const d = await guest("cast_vote", { token: "tok_ciara", poll_id: "poll_date", option_ids: ["opt_18"] });
    assert(d.poll.my_votes?.includes("opt_18"), "my_votes missing opt_18");
    return `opt_18 count ${d.poll.counts.opt_18}`;
  }],
  ["get_calendar", async () => {
    const d = await guest("get_calendar", { token: "tok_aoife" });
    assert(d.ics.includes("BEGIN:VCALENDAR"), "no BEGIN:VCALENDAR");
    assert(d.ics.includes("UID:evt_xmas@rsvpay"), "no UID:evt_xmas@rsvpay");
    return d.filename;
  }],
  ["start_payment", async () => {
    const d = await guest("start_payment", { token: "tok_darragh", cover_guest_ids: [] });
    S.pay = d.payment_session_id;
    return `${d.amount_cents}c, covers ${d.covers.length}`;
  }],
  ["complete_payment", async () => {
    const id = need(S.pay, "start_payment");
    const d = await guest("complete_payment", { token: "tok_darragh", payment_session_id: id, event: {
      type: "checkout.session.completed",
      data: { object: { id: "cs_test_ct", client_reference_id: "tok_darragh", amount_total: 2500, currency: "eur", metadata: { covered_guest_ids: "g_darragh" } } },
    } });
    assert(d.covered_guest_ids.includes("g_darragh"), "g_darragh not covered");
    return d.payment_id;
  }],
  ["start_payment_not_in_group", () => fail("guest", "start_payment", { token: "tok_aoife", cover_guest_ids: ["g_niamh"] }, [400])],
  ["get_dashboard", async () => {
    const d = await org("get_dashboard", { event_id: "evt_xmas" });
    assert(d.guests.length >= 7, `guests ${d.guests.length}`);
    return `guests ${d.guests.length}, yes ${d.stats.yes}, collected ${d.stats.collected_cents}c`;
  }],
  ["get_dashboard_no_session", () => fail("org", "get_dashboard", { event_id: "evt_xmas" }, [401])],
  ["list_events", async () => { const d = await org("list_events"); return `${d.events.length} events`; }],
  ["mark_cash_paid", async () => {
    const a = await org("mark_cash_paid", { guest_id: "g_niamh", paid: true });
    assert(a.guest.payment_status === "paid_cash", `true -> ${a.guest.payment_status}`);
    const b = await org("mark_cash_paid", { guest_id: "g_niamh", paid: false });
    assert(b.guest.payment_status === "unpaid", `false -> ${b.guest.payment_status}`);
    return "paid_cash then unpaid";
  }],
  ["add_guests", async () => {
    const d = await org("add_guests", { event_id: "evt_xmas", guests: [
      { name: "Contract Test", email: `ct${uniq}@rsvpay.test`, phone: null },
      { name: "Dup Aoife", email: "aoife@rsvpay.test", phone: null },
      { name: "No Contact", email: null, phone: null },
    ] });
    assert(d.added.length === 1, `added ${d.added.length}`);
    assert(d.skipped_duplicates.length === 1, `duplicates ${d.skipped_duplicates.length}`);
    assert(d.invalid.length === 1, `invalid ${d.invalid.length}`);
    S.added = d.added[0].guest_id;
    return "added 1, dup 1, invalid 1";
  }],
  ["send_invites", async () => {
    const d = await org("send_invites", { event_id: "evt_xmas", guest_ids: [need(S.added, "add_guests")] });
    return `queued ${d.queued}`;
  }],
  ["create_event", async () => {
    const d = await org("create_event", {
      title: `Contract Test Birthday ${uniq}`, theme: "birthday", description: "Cake and chaos.",
      starts_at: "2027-03-20T19:00:00Z", ends_at: "2027-03-20T23:00:00Z",
      venue_name: "Test Venue", venue_address: "1 Test St, Limerick", venue_maps_url: null, area: "Limerick",
      price_cents: 1000, currency: "EUR", capacity: 20, rsvp_deadline: "2027-03-15T23:59:00Z",
      show_guest_list: true, custom_questions: [],
    });
    S.newEvent = d.event.event_id;
    return `${d.event.event_id} status ${d.event.status}`;
  }],
  ["update_event", async () => {
    const d = await org("update_event", { event_id: need(S.newEvent, "create_event"), description: "Cake, chaos and balloons." });
    return `version ${d.event.version}, broadcast ${d.broadcast}`;
  }],
  ["create_poll", async () => {
    const d = await org("create_poll", { event_id: need(S.newEvent, "create_event"), type: "date", question: "Which night?", closes_at: null,
      options: [{ label: "Fri 19 Mar", value: "2027-03-19T19:00:00Z" }, { label: "Sat 20 Mar", value: "2027-03-20T19:00:00Z" }] });
    S.poll = d.poll.poll_id;
    return `${d.poll.poll_id}, ${d.poll.options.length} options`;
  }],
  ["close_poll", async () => {
    let d = await org("close_poll", { poll_id: need(S.poll, "create_poll") });
    const tie = d.tie;
    if (tie) d = await org("close_poll", { poll_id: S.poll, winner_option_id: tie[0] }); // organiser picks on a tie
    assert(d.poll.status === "closed", `status ${d.poll.status}`);
    return `closed, tie ${JSON.stringify(tie)}`;
  }],
  ["venue_search", async () => {
    const d = await org("venue_search", { event_id: "evt_xmas", area: "Limerick", headcount: 40, budget: "€€" });
    const r = await poll(() => org("venue_results", { search_id: d.search_id }), (v) => v.status !== "pending");
    return `venue_results ${r.status}, ${r.suggestions.length} suggestions`;
  }],
  ["chase_drafts", async () => {
    const d = await org("chase_drafts", { event_id: "evt_xmas" });
    const r = await poll(() => org("chase_list", { event_id: "evt_xmas", batch_id: d.batch_id }), (v) => v.status === "done");
    assert(r.status === "done", "chase_list still pending after 40s");
    S.drafts = r.drafts.map((m: any) => m.message_id);
    return `${r.drafts.length} drafts, ${r.call_list.length} call list`;
  }],
  ["chase_send", async () => {
    const id = need(S.drafts, "chase_drafts")[0];
    if (!id) throw new Skip("no drafts to send");
    const d = await org("chase_send", { message_ids: [id], edits: { [id]: "Hi! Quick nudge from the contract test." } });
    return `sent ${d.sent}`;
  }],
  ["get_outbox", async () => { const d = await org("get_outbox", { event_id: "evt_xmas" }); return `${d.messages.length} messages`; }],
  ["run_scheduler_now", async () => { const d = await org("run_scheduler_now"); return `nudges ${d.nudges}, reminders ${d.reminders}, digests ${d.digests}`; }],
  ["delete_event", async () => {
    // Throwaway event with one invited guest: delete it, tell the guest, then the old link must answer 410.
    const e = await org("create_event", {
      title: `Contract Test Delete ${uniq}`, theme: "wedding", description: "To be deleted.",
      starts_at: "2027-04-20T19:00:00Z", ends_at: null, venue_name: "Test Venue", venue_address: "1 Test St, Limerick",
      venue_maps_url: null, area: "Limerick", price_cents: 0, currency: "EUR", capacity: null,
      rsvp_deadline: "2027-04-15T23:59:00Z", show_guest_list: false, custom_questions: [],
    });
    const id = e.event.event_id;
    const a = await org("add_guests", { event_id: id, guests: [{ name: "Delete Tester", email: `delete.${uniq}@rsvpay.test`, phone: null }] });
    const token = a.added[0].token;
    await org("send_invites", { event_id: id });
    const d = await org("delete_event", { event_id: id, notify_guests: true });
    assert(d.notified === 1, `notified ${d.notified}, expected 1`);
    const after = await run("guest", "get_invite", { token }, z.any());
    assert(!after.ok && after.status === 410, `get_invite after delete: ${after.ok ? "ok" : after.status}`);
    const l = await org("list_events");
    assert(!l.events.some((x: any) => x.event_id === id), "deleted event still in list_events");
    await fail("org", "delete_event", { event_id: id, notify_guests: false }, [404], SESS);
    return `notified ${d.notified}, old link 410, gone from list, second delete 404`;
  }],
  ["request_login", async () => { await ok("org", "request_login", { email: "demo@rsvpay.test" }, O.request_login); return "sent"; }],
  ["verify_login_bogus", () => fail("org", "verify_login", { token: "bogus_token" }, [401, 404])],
];

(async () => {
  if (args.includes("--reset")) {
    try {
      const r = await run("org", "reset_demo", { confirm: "RESET" }, z.any(), SESS);
      console.log(`${r.ok ? "✓" : "✗"} reset_demo${r.ok ? "" : ` — ${r.error}`}`);
    } catch (e) { console.log(`✗ reset_demo — ${(e as Error).message}`); }
  }
  let failed = 0;
  for (const [name, fn] of steps) {
    if (only.length && !only.some((o) => name === o || name.startsWith(o + "_"))) continue;
    const t = Date.now();
    try {
      const note = (await fn()) ?? "";
      console.log(`✓ ${name} — ${Date.now() - t}ms — ${note}`);
    } catch (e) {
      const msg = (e as Error).message;
      if (e instanceof Skip) console.log(`- ${name} — skipped — ${msg}`);
      else { failed++; console.log(`✗ ${name} — ${Date.now() - t}ms — ${msg}`); }
    }
  }
  console.log(failed ? `\n${failed} failed` : "\nall passed");
  process.exit(failed ? 1 : 0);
})();
