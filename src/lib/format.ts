// Money in EUR (en-IE) and dates in Europe/Dublin.
const TZ = "Europe/Dublin";
const eurExact = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
const eurShort = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** €25 or €25.50 */
export const money = (cents: number) => eurShort.format(cents / 100);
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
