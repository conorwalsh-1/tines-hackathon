"use client";
import { Check } from "lucide-react";
import type { InviteView } from "@/contracts/types";
import { themeCopy } from "@/design/copy";
import { day, money } from "@/lib/format";

type Props = {
  view: InviteView;
  onPay: () => void;
  onCash: () => void;
  onYes: () => void;
  onChange: () => void;
  onCalendar: () => void;
  animate?: boolean;
};

export function StatusCard({ view, onPay, onCash, onYes, onChange, onCalendar, animate }: Props) {
  const { guest: g, event, organiser_name: org, group } = view;
  const copy = themeCopy[event.theme];
  const due = money(g.amount_due_cents);
  const payer = g.paid_by_guest_id && g.paid_by_guest_id !== g.guest_id ? group.find((m) => m.guest_id === g.paid_by_guest_id)?.name.split(" ")[0] : null;

  let icon = "✓", title = copy.statusGoing, line2: string | null = null, next = copy.nextLine.going;
  let pill: { paid: boolean; text: string } | null = null;
  let primary: { label: string; onClick: () => void } | null = null;
  let secondary: { label: string; onClick: () => void } | null = { label: "📅 Add to calendar", onClick: onCalendar };

  if (g.rsvp === "maybe") {
    icon = "?";
    title = copy.statusMaybe;
    next = copy.nextLine.maybe(day(event.rsvp_deadline));
    primary = { label: copy.yes, onClick: onYes };
    secondary = null;
  } else if (g.rsvp === "no") {
    icon = "✕";
    title = copy.statusNo;
    secondary = null;
    if (g.payment_status === "refund_due") {
      pill = { paid: false, text: `Refund due · ${due}` };
      next = `${org} will sort out your refund.`;
    } else next = copy.confirmLine.no(org);
  } else if (g.payment_status === "paid_online") pill = { paid: true, text: payer ? `Paid by ${payer}` : copy.paidBadge.replace(/\s*✓\s*/g, " ").trim() || "Paid" };
  else if (g.payment_status === "paid_cash") pill = { paid: true, text: "Paid in cash" };
  else if (g.payment_status === "not_required") line2 = "Free event";
  else if (g.payment_method === "cash") {
    pill = { paid: false, text: "Paying cash" };
    next = copy.cashLine(due, org);
    secondary = { label: "Pay online instead", onClick: onPay };
  } else {
    pill = { paid: false, text: "Not paid yet" };
    next = copy.owesLine(due, org);
    primary = { label: copy.payButton(due), onClick: onPay };
    secondary = { label: copy.cashButton, onClick: onCash };
  }
  if (g.rsvp === "yes" && g.plus_one) line2 = `${line2 ?? ""}${line2 ? " · " : ""}+1 ${g.plus_one_name ?? ""}`.trim();

  return (
    <section aria-labelledby="status-h" className={`t-surface mx-5 p-5 shadow-md ${animate ? "motion-safe:animate-[rise_300ms_ease-out]" : ""}`}>
      <h2 id="status-h" tabIndex={-1} className="text-xl font-semibold focus:outline-none">
        <span aria-hidden>{icon} </span>
        {title}
      </h2>
      {pill && (
        <p className="mt-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-semibold ${pill.paid ? "bg-[var(--t-primary)] text-[var(--t-on-primary)]" : "bg-black/5"} ${animate ? "motion-safe:animate-[pop-bounce_400ms_ease-out]" : ""}`}
          >
            {pill.paid && <Check size={16} strokeWidth={2.5} aria-hidden />}
            {pill.text}
          </span>
        </p>
      )}
      {line2 && <p className="mt-2 font-medium">{line2}</p>}
      <p className="t-muted mt-2 text-sm">{next}</p>
      <div className="mt-4 flex flex-col gap-2">
        {primary && (
          <button className="t-btn min-h-12 font-semibold" onClick={primary.onClick}>
            {primary.label}
          </button>
        )}
        {secondary && (
          <button className="t-btn-2 min-h-12 font-medium" onClick={secondary.onClick}>
            {secondary.label}
          </button>
        )}
        <button className="t-link min-h-11 text-sm font-semibold underline underline-offset-2" onClick={onChange}>
          Change my answer
        </button>
      </div>
    </section>
  );
}
