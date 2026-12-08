import { getItem, getInterest } from "./catalog";
import type { State } from "./store";
import { localDay } from "./rank";

export type Period = "mes" | "mes-passado" | "ano";
export const COLORS = ["#8a02fc", "#ffb21d", "#3ccf7a", "#2aabee"];
const minutesOf = (d?: string) => (d && /^(\d+) min/.test(d) ? parseInt(d) : d && /^(\d+) h/.test(d) ? 60 * parseInt(d) : 0);

function range(p: Period, now = new Date()) {
  if (p === "ano") return { from: new Date(now.getFullYear(), 0, 1), to: new Date(now.getFullYear() + 1, 0, 1), label: `Seu ${now.getFullYear()}` };
  const m = p === "mes" ? now.getMonth() : now.getMonth() - 1;
  const from = new Date(now.getFullYear(), m, 1), to = new Date(now.getFullYear(), m + 1, 1);
  return { from, to, label: from.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) };
}

/** Números reais do período, a partir do diário de concluídos. Nada inventado. */
export function wrappedOf(s: State, p: Period) {
  const { from, to, label } = range(p);
  const inside = s.log.filter((e) => e.status === "done" && e.at >= from.getTime() && e.at < to.getTime());
  const ids = Array.from(new Set(inside.map((e) => e.id))).filter((id) => s.items[id]?.status === "done");
  const items = ids.map((id) => getItem(id) ?? s.ext[id]).filter(Boolean) as NonNullable<ReturnType<typeof getItem>>[];
  const minutes = items.reduce((t, it) => t + (it.kind === "activity" ? minutesOf(it.duration) : it.minutes ?? 0), 0);
  const universes = new Set(items.flatMap((it) => it.interests));
  const byCat = new Map<string, number>();
  items.forEach((it) => { const c = getInterest(it.interests[0])?.category; if (c) byCat.set(c, (byCat.get(c) ?? 0) + 1); });
  const top = [...byCat.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = [...byCat.values()].reduce((t, n) => t + n, 0) || 1;
  return {
    label, done: items.length, activities: items.filter((i) => i.kind === "activity").length,
    hours: Math.round(minutes / 6) / 10, universes: universes.size,
    days: new Set(inside.map((e) => localDay(e.at))).size,
    top: top.map(([name, n]) => ({ name, pct: Math.round((n / sum) * 100) })),
  };
}
export type W = ReturnType<typeof wrappedOf>;

/** Já usa o app há pelo menos 30 dias (desde o onboarding ou o primeiro registro)? */
export function usedForAMonth(s: State, now = Date.now()) {
  const starts = [s.onboardedAt && s.onboardedAt > 1e12 ? s.onboardedAt : Infinity, ...s.log.map((e) => e.at)];
  return now - Math.min(...starts) >= 30 * 86400000;
}
