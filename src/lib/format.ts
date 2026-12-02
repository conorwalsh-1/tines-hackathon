// Money in EUR (en-IE) and dates in Europe/Dublin.
const TZ = "Europe/Dublin";
const eurExact = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
const eurWhole = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", minimumFractionDigits: 0, maximumFractionDigits: 0 });

/** €25 or €25.50 (never €25.5) */
export const money = (cents: number) => (cents % 100 ? eurExact : eurWhole).format(cents / 100);
/** €25.00 */
export const moneyExact = (cents: number) => eurExact.format(cents / 100);

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IE", { timeZone: TZ, ...o });
const dayF = fmt({ weekday: "short", day: "numeric", month: "short" });
const timeF = fmt({ hour: "numeric", minute: "2-digit", hour12: true });

/** Fri 18 Dec */
export const day = (iso: string) => dayF.format(new Date(iso)).replace(",", "");
/** 7:30pm */
export const time = (iso: string) => timeF.format(new Date(iso)).replace(/[\s.]/g, "").toLowerCase().replace(":00", "");
/** Fri 18 Dec · 7:30pm–11:30pm */
export const when = (start: string, end: string | null) => `${day(start)} · ${time(start)}${end ? `–${time(end)}` : ""}`;

export const mapsUrl = (venueName: string, address: string, url: string | null) =>
  url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venueName}, ${address}`)}`;

export const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));

const partsF = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
/** ISO UTC → { date: "2026-12-18", time: "19:30" } in Europe/Dublin. */
export function toDublin(iso: string) {
  const p = Object.fromEntries(partsF.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
/** Europe/Dublin wall time → ISO UTC ("2026-12-18T19:30:00Z"). */
export function fromDublin(date: string, time: string) {
  const guess = new Date(`${date}T${time || "00:00"}:00Z`);
  if (isNaN(guess.getTime())) return "";
  const { date: d, time: t } = toDublin(guess.toISOString());
  const offset = new Date(`${d}T${t}:00Z`).getTime() - guess.getTime();
  return new Date(guess.getTime() - offset).toISOString().replace(".000", "");
}
