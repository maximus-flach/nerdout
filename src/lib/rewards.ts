/**
 * Fase 4: marcos de prática viram peças do quarto.
 * Só conta sessão confirmada (completed, não excluída, seconds > 0). Sem XP novo; a peça reaproveita o objeto
 * temático do interesse (Futebol → bola), então o catálogo do quarto não cresce.
 * Ref da peça: "pr:<interesse>:<marco>". O servidor (019) confere a mesma regra antes de mostrar a visitantes.
 */
import { mergeSessions, sessionDay, type PracticeSession } from "./practice";
import { interestObject } from "./memories";

export type Tier = "1" | "5s" | "5h" | "10d";
export const TIERS: { k: Tier; name: string; goal: string; reached: (s: { sessions: number; seconds: number; days: number }) => boolean }[] = [
  { k: "1", name: "Primeira prática", goal: "1 sessão confirmada", reached: (s) => s.sessions >= 1 },
  { k: "5s", name: "5 sessões", goal: "5 sessões confirmadas", reached: (s) => s.sessions >= 5 },
  { k: "5h", name: "5 horas", goal: "5 horas de prática", reached: (s) => s.seconds >= 5 * 3600 },
  { k: "10d", name: "10 dias", goal: "prática em 10 dias diferentes", reached: (s) => s.days >= 10 },
];
export interface PracticeReward { ref: string; interest: string; tier: Tier; name: string; goal: string; obj: string; at: string; color: number }

/** nome curto do interesse para peças ("Futebol (além de assistir)" → "Futebol") */
export const shortTopic = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, "");
export const rewardRef = (interest: string, tier: Tier) => `pr:${interest}:${tier}`;
export function parseRewardRef(ref: string | undefined): { interest: string; tier: Tier } | null {
  const m = /^pr:([a-z0-9-]{1,50}):(1|5s|5h|10d)$/.exec(ref ?? "");
  return m ? { interest: m[1], tier: m[2] as Tier } : null;
}

/** marcos alcançados, com o dia (local da sessão) em que cada um foi alcançado; ordem cronológica */
export function practiceRewards(all: PracticeSession[]): PracticeReward[] {
  const rows = mergeSessions([], all).filter((s) => !s.deleted && s.status === "completed" && s.seconds > 0)
    .sort((a, b) => sessionDay(a).localeCompare(sessionDay(b)) || (a.endedAt ?? a.startedAt) - (b.endedAt ?? b.startedAt));
  const acc = new Map<string, { sessions: number; seconds: number; days: Set<string> }>();
  const out: PracticeReward[] = [];
  const got = new Set<string>();
  for (const s of rows) {
    const a = acc.get(s.interest) ?? { sessions: 0, seconds: 0, days: new Set<string>() };
    acc.set(s.interest, a);
    a.sessions++; a.seconds += s.seconds; a.days.add(sessionDay(s));
    TIERS.forEach((t, i) => {
      const ref = rewardRef(s.interest, t.k);
      if (got.has(ref) || !t.reached({ sessions: a.sessions, seconds: a.seconds, days: a.days.size })) return;
      got.add(ref);
      out.push({ ref, interest: s.interest, tier: t.k, name: t.name, goal: t.goal, obj: interestObject(s.interest), at: sessionDay(s), color: i });
    });
  }
  return out;
}

/** marcos alcançados agora que não existiam antes (celebração após confirmar uma sessão) */
export function newRewards(before: PracticeSession[], after: PracticeSession[]) {
  const old = new Set(practiceRewards(before).map((r) => r.ref));
  return practiceRewards(after).filter((r) => !old.has(r.ref));
}

/** visibilidade de uma peça conquistada para visitantes: 0 tudo, 1 peça escondida, 2 só o motivo escondido */
export type Vis = 0 | 1 | 2;
export const VIS: [Vis, string][] = [[0, "Peça e motivo"], [2, "Só a peça"], [1, "Ninguém"]];
