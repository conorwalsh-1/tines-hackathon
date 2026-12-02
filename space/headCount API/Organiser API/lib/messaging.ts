// Notification router (old Story C): pick the channel, render the template, hand the message to the
// "headCount Notifications" workflow, fall back to email on failure, and record every message.
import type { Channel, MessageType } from "./types";
import type { EventRec, GuestRec, MessageRec, OrganiserRec } from "./model";
import { get, put } from "./store";
import { chooseChannel, euros, firstName, newId, now, prettyDate, prettyTime } from "./rules";
import { setting } from "./config";

export type Vars = Record<string, string>;

const appUrl = () => (setting("APP_URL") ?? "http://localhost:3000").replace(/\/$/, "");
export const inviteUrl = (token: string) => `${appUrl()}/i/${token}`;
export const payUrl = (token: string, ps: string) => `${appUrl()}/pay/${token}?s=${ps}`;

export function baseVars(e: EventRec, org: OrganiserRec | null, g?: GuestRec): Vars {
  const maps = e.venue_maps_url ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${e.venue_name}, ${e.venue_address}`)}`;
  return {
    app_url: appUrl(), organiser_name: org?.name ?? "The organiser", event_title: e.title,
    event_date_pretty: prettyDate(e.starts_at), event_time_pretty: prettyTime(e.starts_at),
    venue_name: e.venue_name, venue_address: e.venue_address, maps_url: maps,
    deadline_pretty: prettyDate(e.rsvp_deadline),
    ...(g ? { guest_first_name: firstName(g.name), invite_url: inviteUrl(g.token), pay_url: inviteUrl(g.token), calendar_url: inviteUrl(g.token), amount_pretty: euros(g.amount_due_cents) } : {}),
  };
}

// v0 templates (SHARED §9 rule: plain, friendly text, link on its own line). [subject, email body, sms body]
const T: Record<MessageType, [string, string, string]> = {
  invite: ["You're invited: {{event_title}}", "Hi {{guest_first_name}},\n\n{{organiser_name}} has invited you to {{event_title}} on {{event_date_pretty}} at {{event_time_pretty}}, {{venue_name}}.\n\nRSVP here:\n{{invite_url}}", "{{organiser_name}} invited you to {{event_title}}, {{event_date_pretty}} {{event_time_pretty}}. RSVP: {{invite_url}}"],
  rsvp_confirm: ["You're on the list: {{event_title}}", "Hi {{guest_first_name}},\n\nThanks, your answer for {{event_title}} is saved. You can change it any time:\n{{invite_url}}", "Thanks {{guest_first_name}}, your RSVP for {{event_title}} is saved. Change it: {{invite_url}}"],
  payment_receipt: ["Payment received: {{event_title}}", "Hi {{guest_first_name}},\n\nWe got your payment of {{amount_pretty}} for {{event_title}}. See you on {{event_date_pretty}}!\n\n{{invite_url}}", "Paid {{amount_pretty}} for {{event_title}}. See you {{event_date_pretty}}! {{invite_url}}"],
  rsvp_nudge: ["Can you make {{event_title}}?", "Hi {{guest_first_name}},\n\nQuick reminder to RSVP for {{event_title}} by {{deadline_pretty}}:\n{{invite_url}}", "Hi {{guest_first_name}}, can you make {{event_title}}? Please RSVP by {{deadline_pretty}}: {{invite_url}}"],
  payment_nudge: ["Your spot at {{event_title}}", "Hi {{guest_first_name}},\n\nA friendly reminder that {{amount_pretty}} is due for {{event_title}}. You can pay here:\n{{pay_url}}", "Hi {{guest_first_name}}, {{amount_pretty}} is due for {{event_title}}. Pay here: {{pay_url}}"],
  event_reminder: ["Tomorrow: {{event_title}}", "Hi {{guest_first_name}},\n\nSee you tomorrow at {{event_time_pretty}}, {{venue_name}}, {{venue_address}}.\n\nDirections:\n{{maps_url}}", "See you tomorrow {{event_time_pretty}} at {{venue_name}}! {{maps_url}}"],
  event_update: ["Update: {{event_title}}", "Hi {{guest_first_name}},\n\n{{change_summary}}\n\nLatest details:\n{{invite_url}}", "{{event_title}} update: {{change_summary}} {{invite_url}}"],
  poll_open: ["Quick vote: {{poll_question}}", "Hi {{guest_first_name}},\n\n{{poll_question}} Vote here:\n{{invite_url}}", "Vote: {{poll_question}} {{invite_url}}"],
  poll_result: ["It's decided: {{poll_winner}}", "Hi {{guest_first_name}},\n\nThe vote is in: {{poll_winner}}.\n\n{{invite_url}}", "The vote is in: {{poll_winner}}. {{invite_url}}"],
  chase: ["{{event_title}}", "{{body}}", "{{body}}"],
  organiser_digest: ["Your daily summary: {{event_title}}", "{{digest_html}}", "{{digest_html}}"],
  magic_link: ["Your headCount sign-in link", "Hi,\n\nTap to sign in (valid for 15 minutes):\n{{invite_url}}", "Sign in to headCount: {{invite_url}}"],
};

export const render = (tpl: string, vars: Vars) => tpl.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => vars[k] ?? "");
export function renderMessage(type: MessageType, channel: Channel, vars: Vars) {
  const [s, email, sms] = T[type];
  return channel === "email" ? { subject: render(vars.subject ?? s, vars), body: render(email, vars) } : { subject: null, body: render(sms, vars) };
}

type Delivery = { status: "sent" | "simulated" | "failed"; provider_ref: string | null; error: string | null };
interface To { name: string; email: string | null; phone: string | null }

async function deliver(channel: Channel, to: To, subject: string | null, text: string): Promise<Delivery> {
  const url = setting("HEADCOUNT_NOTIFY_URL");
  try {
    if (url) {
      const secret = setting("HEADCOUNT_NOTIFY_SECRET");
      const r = await fetch(url, {
        method: "POST", signal: AbortSignal.timeout(10_000),
        headers: { "content-type": "application/json", ...(secret ? { authorization: `Bearer ${secret}` } : {}) },
        body: JSON.stringify({ channel, to, subject, text }),
      });
      const j = (await r.json()) as { ok: boolean; data?: Delivery; error?: string };
      return j.ok && j.data ? j.data : { status: "failed", provider_ref: null, error: j.error ?? `notify HTTP ${r.status}` };
    }
    // No notifications workflow configured: send email straight from here, or simulate.
    if (channel !== "email") return { status: to.phone ? "simulated" : "failed", provider_ref: null, error: to.phone ? null : "no phone number" };
    if (!to.email) return { status: "failed", provider_ref: null, error: "no email address" };
    const key = setting("RESEND_API_KEY");
    if (!key) return { status: "simulated", provider_ref: null, error: null };
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(8_000),
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from: setting("RESEND_FROM") ?? "headCount <onboarding@resend.dev>", to: [to.email], subject, text }),
    });
    const j = (await r.json().catch(() => ({}))) as { id?: string; message?: string };
    return r.ok ? { status: "sent", provider_ref: j.id ?? null, error: null } : { status: "failed", provider_ref: null, error: j.message ?? `resend HTTP ${r.status}` };
  } catch (e) {
    return { status: "failed", provider_ref: null, error: (e as Error).message };
  }
}

export interface SendOpts {
  event: EventRec; type: MessageType; guest?: GuestRec; organiser?: OrganiserRec | null; vars?: Vars;
  force_channel?: Channel; message_id?: string; subject?: string | null; body?: string; batch_id?: string | null;
}

// Sends one message (guest, or the organiser when no guest is given) and records it. Never throws.
export async function notify(o: SendOpts): Promise<MessageRec> {
  const org = o.organiser !== undefined ? o.organiser : await get<OrganiserRec>("organisers", o.event.organiser_id);
  const to: To = o.guest ? { name: o.guest.name, email: o.guest.email, phone: o.guest.phone } : { name: org?.name ?? "Organiser", email: org?.email ?? null, phone: null };
  const channel = o.force_channel ?? (o.guest ? chooseChannel(o.guest) : "email");
  const vars = { ...baseVars(o.event, org, o.guest), ...o.vars };
  const r = o.body !== undefined ? { subject: channel === "email" ? (o.subject ?? o.event.title) : null, body: o.body } : renderMessage(o.type, channel, vars);
  const base = {
    event_id: o.event.event_id, guest_id: o.guest?.guest_id ?? "organiser", guest_name: to.name, type: o.type,
    batch_id: o.batch_id ?? null,
  };
  let d = await deliver(channel, to, r.subject, r.body);
  const msg: MessageRec = {
    ...base, message_id: o.message_id ?? newId("msg"), channel, subject: r.subject, body: r.body,
    status: d.status, fallback_of: null, created_at: now(), to: channel === "email" ? to.email : to.phone, provider_ref: d.provider_ref,
  };
  await put("messages", msg.message_id, msg);
  // Failure on SMS/WhatsApp → re-send as email, linked by fallback_of.
  if (d.status === "failed" && channel !== "email" && to.email) {
    const er = renderMessage(o.type, "email", vars);
    const subject = o.body !== undefined ? (o.subject ?? o.event.title) : er.subject;
    const body = o.body !== undefined ? o.body : er.body;
    d = await deliver("email", to, subject, body);
    const fb: MessageRec = { ...base, message_id: newId("msg"), channel: "email", subject, body, status: d.status, fallback_of: msg.message_id, created_at: now(), to: to.email, provider_ref: d.provider_ref };
    await put("messages", fb.message_id, fb);
    return fb;
  }
  return msg;
}
