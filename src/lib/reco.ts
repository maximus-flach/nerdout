import { INTERESTS, ITEMS, getInterest, type Interest, type Item, type Kind } from "./catalog";
import { maxAgeFor, ageFloor, type State } from "./store";

/** item pode ser mostrado para a faixa etária? (filmes sem classificação conhecida ficam ocultos para menores) */
export function allowedItem(it: Item, s: State): boolean {
  if (it.kind === "watch") return (it.classind ?? 99) <= maxAgeFor(s.ageBand) || s.ageBand === "18+";
  return it.minAge <= Math.max(ageFloor(s.ageBand), 11);
}
export function allowedInterest(i: Interest, s: State): boolean {
  return i.minAge <= ageFloor(s.ageBand);
}

export interface Reco { item: Item; score: number; reason: string; via: string }

/** Score determinístico e explicável. Sem IA, sem "trending" disfarçado. */
export function recommend(s: State, opts: { kinds?: Kind[]; limit?: number } = {}): Reco[] {
  const chosen = s.interests;
  const relatedW: Record<string, { w: number; from: string }> = {};
  for (const [slug, w] of Object.entries(chosen)) {
    for (const r of getInterest(slug)?.related ?? []) {
      if (chosen[r] !== undefined) continue;
      const v = 0.35 * w;
      if (!relatedW[r] || relatedW[r].w < v) relatedW[r] = { w: v, from: slug };
    }
  }
  const out: Reco[] = [];
  for (const it of ITEMS) {
    const st = s.items[it.id];
    if (st?.dismissed || st?.status === "done" || st?.rating === -1) continue;
    if (opts.kinds && !opts.kinds.includes(it.kind)) continue;
    if (!allowedItem(it, s)) continue;
    let best = 0, reason = "", via = "";
    for (const slug of it.interests) {
      const i = getInterest(slug)!;
      if (chosen[slug] !== undefined && chosen[slug] > best) {
        best = chosen[slug]; via = slug; reason = `Porque você curte ${i.name}`;
      } else if (relatedW[slug] && relatedW[slug].w > best) {
        best = relatedW[slug].w; via = slug;
        reason = `Conecta ${getInterest(relatedW[slug].from)!.name} com ${i.name}`;
      }
    }
    if (!best) continue;
    let score = best;
    if (s.formats.includes(it.kind)) { score *= 1.4; reason += `, e você prefere ${fmt(it.kind)}`; }
    if (it.lang === "pt" && (it.kind === "video" || it.kind === "book")) score *= 1.15;
    if (st?.status === "saved") score *= 0.6; // já está na biblioteca
    if (st?.status === "started") score *= 0.4;
    out.push({ item: it, score, reason, via });
  }
  out.sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id));
  // diversidade: no máximo 2 itens do mesmo interesse antes de repetir
  const seen: Record<string, number> = {};
  const first: Reco[] = [], rest: Reco[] = [];
  for (const r of out) ((seen[r.via] = (seen[r.via] ?? 0) + 1) <= 2 ? first : rest).push(r);
  return first.concat(rest).slice(0, opts.limit ?? 12);
}

const fmt = (k: Kind) => ({ video: "vídeos", book: "livros", watch: "filmes e séries", activity: "mão na massa", podcast: "podcasts", game: "jogos", read: "leituras" })[k];

/** Descoberta do dia: um interesse novo, conectado aos seus, que muda uma vez por dia */
export function dailyDiscovery(s: State, date = new Date()): { interest: Interest; from?: Interest } | null {
  const chosen = new Set(Object.keys(s.interests));
  const pool: { i: Interest; from?: Interest }[] = [];
  for (const slug of chosen) for (const r of getInterest(slug)?.related ?? []) {
    const i = getInterest(r);
    if (i && !chosen.has(r) && allowedInterest(i, s) && !pool.some((p) => p.i.slug === r)) pool.push({ i, from: getInterest(slug) });
  }
  const fallback: { i: Interest; from?: Interest }[] = INTERESTS.filter((i) => !chosen.has(i.slug) && allowedInterest(i, s)).map((i) => ({ i }));
  const list = pool.length ? pool : fallback;
  if (!list.length) return null;
  const day = Math.floor(date.getTime() / 86400000);
  const pick = list[day % list.length];
  return { interest: pick.i, from: pick.from };
}

export function suggestedInterests(s: State, n = 6): { i: Interest; from: Interest }[] {
  const chosen = new Set(Object.keys(s.interests));
  const count: Record<string, { c: number; from: Interest }> = {};
  for (const slug of chosen) for (const r of getInterest(slug)?.related ?? []) {
    if (chosen.has(r)) continue;
    count[r] = { c: (count[r]?.c ?? 0) + (s.interests[slug] ?? 1), from: count[r]?.from ?? getInterest(slug)! };
  }
  return Object.entries(count)
    .map(([slug, v]) => ({ i: getInterest(slug)!, from: v.from, c: v.c }))
    .filter((x) => allowedInterest(x.i, s))
    .sort((a, b) => b.c - a.c)
    .slice(0, n);
}

export function stats(s: State) {
  const vals = Object.entries(s.items);
  const by = (st: string) => vals.filter(([, v]) => v.status === st).length;
  const activitiesDone = vals.filter(([id, v]) => id.startsWith("act-") && v.status === "done").length;
  return {
    saved: by("saved"), started: by("started"), done: by("done"), activitiesDone,
    // métrica norte: descobertas iniciadas (começou ou concluiu)
    discoveries: by("started") + by("done"),
    interests: Object.keys(s.interests).length,
    explored: s.history.length,
    liked: vals.filter(([, v]) => v.rating === 1).length,
  };
}
