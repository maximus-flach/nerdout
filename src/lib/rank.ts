/** Patentes e tocha: contam dias do calendário LOCAL com algo marcado como feito. Sem sequência: faltar um dia não tira nada. */
import type { LogEntry } from "./store";

export const RANKS = [
  { name: "Centelha", days: 0 }, { name: "Curioso", days: 3 }, { name: "Explorador", days: 7 }, { name: "Desbravador", days: 14 },
  { name: "Investigador", days: 30 }, { name: "Conector", days: 60 }, { name: "Inventor", days: 100 }, { name: "Pioneiro", days: 180 },
  { name: "Farol", days: 270 }, { name: "Lenda NerdOut", days: 365 },
];

export function localDay(at: number): string {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const doneDays = (log: LogEntry[]) => new Set(log.filter((e) => e.status === "done").map((e) => localDay(e.at)));

export function discipline(log: LogEntry[], now = Date.now()) {
  const set = doneDays(log);
  const days = set.size;
  const index = RANKS.findLastIndex((r) => days >= r.days);
  const rank = RANKS[index], next = RANKS[index + 1];
  return {
    days, rank, next, lit: set.has(localDay(now)),
    missing: next ? next.days - days : 0,
    progress: next ? (days - rank.days) / (next.days - rank.days) : 1,
  };
}

/** Limita o diário sem apagar dias conquistados: dos registros antigos, guarda um "feito" por dia. */
export function trimLog(log: LogEntry[], max = 500): LogEntry[] {
  const kept = log.slice(0, max);
  const days = doneDays(kept);
  return kept.concat(log.slice(max).filter((e) => {
    if (e.status !== "done" || days.has(localDay(e.at))) return false;
    days.add(localDay(e.at));
    return true;
  }));
}
