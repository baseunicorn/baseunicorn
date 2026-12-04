/** Calendar days in the brand's timezone, without a date library. */

/** "YYYY-MM-DD" of an instant in a timezone. */
export function localDay(at: Date, timezone: string): string {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(at);
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return `${g("year")}-${g("month")}-${g("day")}`;
}

/** Offset of the timezone from UTC at an instant, in ms (IST = +19 800 000). */
function offsetMs(at: Date, timezone: string) {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: timezone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).formatToParts(at);
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value);
  const asUtc = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second"));
  return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/** UTC instant of local midnight starting `day`. */
export function dayStart(day: string, timezone: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d);
  let t = guess - offsetMs(new Date(guess), timezone);
  t = guess - offsetMs(new Date(t), timezone); // second pass settles DST edges
  return new Date(t);
}

export const addDays = (day: string, n: number) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

/** [start, end) of `days` whole local days ending with (and including) `lastDay`. */
export function dayRange(lastDay: string, days: number, timezone: string) {
  return { from: dayStart(addDays(lastDay, 1 - days), timezone), to: dayStart(addDays(lastDay, 1), timezone) };
}
