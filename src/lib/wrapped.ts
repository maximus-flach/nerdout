import { getItem, getInterest } from "./catalog";
import type { State } from "./store";
import { calendarDay } from "./day";

export type Period = "mes" | "mes-passado" | "ano" | "ano-passado";
export const COLORS = ["#8a02fc", "#ffb21d", "#3ccf7a", "#2aabee"];
const minutesOf = (d?: string) => (d && /^(\d+) min/.test(d) ? parseInt(d) : d && /^(\d+) h/.test(d) ? 60 * parseInt(d) : 0);

export function wrappedRange(period: Period, now = Date.now(), timezone?: string) {
  const [year, month] = calendarDay(now, timezone).split("-").map(Number);
  if (period === "ano" || period === "ano-passado") {
    const selected = period === "ano" ? year : year - 1;
    return { from: `${selected}-01-01`, to: `${selected + 1}-01-01`, label: `Seu ${selected}` };
  }
  const index = period === "mes" ? month - 1 : month - 2;
  const start = new Date(Date.UTC(year, index, 1));
  const end = new Date(Date.UTC(year, index + 1, 1));
  return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10),
    label: start.toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }) };
}

/** Números reais do período, a partir do diário de concluídos. Nada inventado. */
export function wrappedOf(s: State, p: Period, now = Date.now()) {
  const day = (at: number) => calendarDay(at, s.personalization?.timezone);
  const { from, to, label } = wrappedRange(p, now, s.personalization?.timezone);
  const inside = s.log.filter((event) => {
    const key = day(event.at);
    return event.status === "done" && key >= from && key < to && s.items[event.id]?.status === "done";
  });
  const ids = Array.from(new Set(inside.map((e) => e.id))).filter((id) => s.items[id]?.status === "done");
  const items = ids.map((id) => getItem(id) ?? s.ext[id]).filter(Boolean) as NonNullable<ReturnType<typeof getItem>>[];
  const minutes = items.reduce((t, it) => t + (it.kind === "activity" ? minutesOf(it.duration) : it.minutes ?? 0), 0);
  const universes = new Set(items.flatMap((it) => it.interests));
  const byCat = new Map<string, number>();
  items.forEach((it) => { const c = getInterest(it.interests[0])?.category; if (c) byCat.set(c, (byCat.get(c) ?? 0) + 1); });
  const top = [...byCat.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = [...byCat.values()].reduce((t, n) => t + n, 0) || 1;
  return {
    from, to, label, done: items.length, activities: items.filter((i) => i.kind === "activity").length,
    estimatedHours: Math.round(minutes / 6) / 10, universes: universes.size,
    days: new Set(inside.map((e) => day(e.at))).size,
    top: top.map(([name, n]) => ({ name, pct: Math.round((n / sum) * 100) })),
  };
}
export type W = ReturnType<typeof wrappedOf>;

/** Já usa o app há pelo menos 30 dias (desde o onboarding ou o primeiro registro)? */
export function usedForAMonth(s: State, now = Date.now()) {
  const starts = [s.onboardedAt && s.onboardedAt > 1e12 ? s.onboardedAt : Infinity, ...s.log.map((e) => e.at)];
  return now - Math.min(...starts) >= 30 * 86400000;
}
