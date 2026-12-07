/**
 * Dates in Malaysia time (UTC+8), safe on both server and browser.
 * Never use `new Date().toISOString().slice(0, 10)` for "today": that is the
 * UTC date, which is still yesterday between 00:00 and 08:00 in Malaysia.
 */
export function malaysiaDate(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 24 * 3600 * 1000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}
