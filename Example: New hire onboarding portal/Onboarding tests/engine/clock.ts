export const SEED_CLOCK = "2024-06-03T08:00:00.000Z"; // Monday, fixed demo "now"
export const SEED_VERSION = "seed-2024-06-03.v1";
export const POLICY_VERSION = "onboarding-policy-2024.2";

export function addHours(iso: string, hours: number): string {
  return new Date(new Date(iso).getTime() + hours * 3600_000).toISOString();
}
export function addDays(iso: string, days: number): string {
  return addHours(iso, days * 24);
}
export function diffHours(a: string, b: string): number {
  return (new Date(b).getTime() - new Date(a).getTime()) / 3600_000;
}

// ISO week cohort label, e.g. "2024-W23".
export function cohort(iso: string): string {
  const d = new Date(iso);
  const day = (d.getUTCDay() + 6) % 7;
  const thursday = new Date(d);
  thursday.setUTCDate(d.getUTCDate() - day + 3);
  const firstThursday = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 4));
  const week =
    1 +
    Math.round(
      ((thursday.getTime() - firstThursday.getTime()) / 86400_000 -
        3 +
        ((firstThursday.getUTCDay() + 6) % 7)) /
        7,
    );
  return `${thursday.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}
