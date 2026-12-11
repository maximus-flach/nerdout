/** Patentes e tocha: contam dias do calendário LOCAL com algo marcado como feito. Sem sequência: faltar um dia não tira nada. */
import { calendarDay, shiftDay } from "./day";
import type { LogEntry } from "./store";

export const RANKS = [
  { name: "Centelha", days: 0 }, { name: "Curioso", days: 3 }, { name: "Explorador", days: 7 }, { name: "Desbravador", days: 14 },
  { name: "Investigador", days: 30 }, { name: "Conector", days: 60 }, { name: "Inventor", days: 100 }, { name: "Pioneiro", days: 180 },
  { name: "Farol", days: 270 }, { name: "Lenda NerdOut", days: 365 },
];

export const localDay = calendarDay;

const doneDays = (log: LogEntry[], timezone?: string) => new Set(log.filter((e) => e.status === "done").map((e) => localDay(e.at, timezone)));

export function discipline(log: LogEntry[], now = Date.now(), timezone?: string) {
  const set = doneDays(log, timezone);
  const days = set.size;
  const index = RANKS.findLastIndex((r) => days >= r.days);
  const rank = RANKS[index], next = RANKS[index + 1];
  return {
    days, rank, next, lit: set.has(localDay(now, timezone)), streak: streakOf(set, now, timezone),
    missing: next ? next.days - days : 0,
    progress: next ? (days - rank.days) / (next.days - rank.days) : 1,
  };
}

/** Ofensiva: dias seguidos com algo FEITO. Continua viva até o fim de hoje se ontem teve algo feito. */
export function streakOf(set: Set<string>, now = Date.now(), timezone?: string): number {
  let day = localDay(now, timezone);
  if (!set.has(day)) day = shiftDay(day, -1);
  let n = 0;
  while (set.has(day)) { n++; day = shiftDay(day, -1); }
  return n;
}

/** Placar único (mesma regra do servidor em nerdout_social_score): 20 XP por conteúdo concluído. */
export function scoreOf(log: LogEntry[], items: Record<string, { status?: string }>, now = Date.now(), timezone?: string) {
  const d = discipline(log, now, timezone);
  const xp = 20 * Object.values(items).filter((v) => v?.status === "done").length;
  return { xp, days: d.days, streak: d.streak, lit: d.lit, rank: d.rank.name, next: d.next, missing: d.missing, progress: d.progress };
}

/** Limita o diário sem apagar dias conquistados: dos registros antigos, guarda um "feito" por dia. */
export function trimLog(log: LogEntry[], max = 500, timezone?: string): LogEntry[] {
  const kept = log.slice(0, max);
  const days = doneDays(kept, timezone);
  return kept.concat(log.slice(max).filter((e) => {
    if (e.status !== "done" || days.has(localDay(e.at, timezone))) return false;
    days.add(localDay(e.at, timezone));
    return true;
  }));
}
