/**
 * The cafe runs on Manila time no matter where the browser is, matching the
 * `Asia/Manila` business day that the create_order RPC uses for queue numbers.
 * Manila has no daylight saving, so the offset is constant.
 */
export const BUSINESS_TIME_ZONE = "Asia/Manila";
const BUSINESS_UTC_OFFSET = "+08:00";
const BUSINESS_OFFSET_MS = 8 * 60 * 60 * 1000;

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const HAS_ZONE = /(Z|[+-]\d{2}:?\d{2})$/i;

/** `YYYY-MM-DD` of the business day that contains `date`. */
export function businessDateKey(date: Date) {
  return new Date(date.getTime() + BUSINESS_OFFSET_MS).toISOString().slice(0, 10);
}


export function startOfBusinessDay(dateKey: string) {
  return new Date(`${dateKey}T00:00:00${BUSINESS_UTC_OFFSET}`);
}

export function addDays(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Reads a date or local date-time from the report filters as cafe time. */
export function businessDateTimeToIso(value: string) {
  if (DATE_ONLY.test(value)) {
    return startOfBusinessDay(value).toISOString();
  }

  return new Date(HAS_ZONE.test(value) ? value : `${value}${BUSINESS_UTC_OFFSET}`).toISOString();
}

export function formatBusinessDay(dateKey: string) {
  return new Date(`${dateKey}T00:00:00Z`).toLocaleDateString("en-PH", { month: "short", day: "numeric", timeZone: "UTC" });
}

/** Date and time on the cafe's clock, for screens, receipts and reports. */
export function formatBusinessDateTime(value: Date | string) {
  return new Date(value).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: BUSINESS_TIME_ZONE });
}
