export const LEGACY_TIMEZONE = "America/Sao_Paulo";
const formatters = new Map<string, Intl.DateTimeFormat>();

export function calendarDay(at: number, timezone = LEGACY_TIMEZONE): string {
  if (!Number.isFinite(at) || Math.abs(at) > 8.64e15) return "";
  let formatter = formatters.get(timezone);
  if (!formatter) {
    try {
      formatter = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" });
    } catch { return calendarDay(at); }
    formatters.set(timezone, formatter);
  }
  const parts = formatter.formatToParts(at);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year").padStart(4, "0")}-${value("month")}-${value("day")}`;
}

export function shiftDay(day: string, offset: number) {
  const [year, month, dateOfMonth] = day.split("-").map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, dateOfMonth);
  date.setUTCDate(date.getUTCDate() + offset);
  return Number.isFinite(date.getTime())
    ? `${String(date.getUTCFullYear()).padStart(4, "0")}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`
    : "";
}

