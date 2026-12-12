import { INTERESTS, ITEMS, getInterest, getItem, type Interest, type Item, type Kind } from "./catalog";
import { ageFloor, type State } from "./store";
import { calendarDay } from "./day";
import { discipline } from "./rank";

/** item pode ser mostrado para a faixa etária? (classificação indicativa ou indicação da curadoria) */
export function allowedItem(it: Item, s: State): boolean {
  if ((it.minAge ?? 18) > ageFloor(s.ageBand)) return false;
  if (s.ageBand === '18+') return true;
  // YouTube channels, searches and specific uploads have not been individually age-reviewed.
  if (it.kind === 'channel' || (it.kind === 'video' && it.source === 'YouTube')) return false;
  if ((it.kind === 'film' || it.kind === 'series') && it.classind == null) return false;
  if (it.kind === 'activity' && /^(act-marcenaria|act-robotica-1$|act-formula-1-0$|act-corrida-2$|act-mergulho)/.test(it.id)) return false;
  return true;
}
export function allowedInterest(i: Interest, s: State): boolean {
  return i.minAge <= ageFloor(s.ageBand);
}

/** imagens reais do catálogo que representam um interesse, variando o tipo; ilustrações NerdOut só completam */
export function coverItems(i: Interest, s: State, limit: number): Item[] {
  const own = (it: Item) => Number(it.image!.startsWith("art/"));
  const kinds: Kind[] = ["film", "book", "game", "series", "video", "podcast", "activity", "read"];
  const ranked = kinds.flatMap((k) => (i.sections[k] ?? []).map(getItem)
    .filter((it): it is Item => !!it?.image && allowedItem(it, s) && !s.items[it.id]?.dismissed).map((it, n) => ({ it, n })))
    .sort((a, b) => own(a.it) - own(b.it) || a.n - b.n);
  return [...new Map(ranked.map(({ it }) => [it.image, it])).values()].slice(0, limit);
}

export interface Reco { item: Item; score: number; reason: string; via: string }

/** formatos escolhidos no onboarding -> tipos de item */
const FORMAT_KINDS: Record<string, Kind[]> = {
  video: ["video", "channel"], book: ["book"], watch: ["film", "series"], film: ["film"], series: ["series"],
  game: ["game"], podcast: ["podcast"], activity: ["activity"],
};
export const prefersKind = (s: State, k: Kind) => s.formats.some((f) => FORMAT_KINDS[f]?.includes(k));

/** Score determinístico e explicável. Sem IA, sem "trending" disfarçado. */
export function recommend(s: State, opts: { kinds?: Kind[]; limit?: number; seed?: number } = {}): Reco[] {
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
      const i = getInterest(slug);
      if (!i) continue;
      if (chosen[slug] !== undefined && chosen[slug] > best) {
        best = chosen[slug]; via = slug; reason = `Porque você curte ${i.name}`;
      } else if (relatedW[slug] && relatedW[slug].w > best) {
        best = relatedW[slug].w; via = slug;
        reason = `Conecta ${getInterest(relatedW[slug].from)!.name} com ${i.name}`;
      }
    }
    if (!best) continue;
    let score = best;
    if (prefersKind(s, it.kind)) score *= 1.4;
    if (it.lang === "pt") score *= 1.15;
    if (it.image) score *= 1.1;
    if (it.interests.length > 1) score *= 1 + 0.05 * Math.min(4, it.interests.length - 1); // conecta vários interesses
    if (st?.status === "saved") score *= 0.6;
    if (st?.status === "started") score *= 0.3;
    // variação diária leve, para a home não ser sempre igual (determinística por dia)
    const day = opts.seed ?? Math.floor(Date.now() / 86400000);
    score *= 1 + (hash(it.id + day) % 100) / 500;
    out.push({ item: it, score, reason, via });
  }
  out.sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id));
  // diversidade: no máximo 2 itens do mesmo interesse antes de repetir
  const seen: Record<string, number> = {};
  const first: Reco[] = [], rest: Reco[] = [];
  for (const r of out) ((seen[r.via] = (seen[r.via] ?? 0) + 1) <= 2 ? first : rest).push(r);
  return first.concat(rest).slice(0, opts.limit ?? 12);
}

function hash(s: string) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

export function reasonFor(s: State, it: Item): string {
  const r = recommend(s, { limit: 9999 }).find((x) => x.item.id === it.id);
  if (r) return r.reason;
  const i = it.interests.map(getInterest).find(Boolean);
  return i ? `Faz parte do kit de ${i.name}` : "";
}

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
  const day = Date.parse(calendarDay(date.getTime(), s.personalization?.timezone)) / 86400000;
  const pick = list[day % list.length];
  return { interest: pick.i, from: pick.from };
}

export function suggestedInterests(s: State, n = 6): { i: Interest; from: Interest }[] {
  const chosen = new Set(Object.keys(s.interests));
  const count: Record<string, { c: number; from: Interest }> = {};
  for (const slug of chosen) for (const r of getInterest(slug)?.related ?? []) {
    if (chosen.has(r) || !getInterest(r)) continue;
    count[r] = { c: (count[r]?.c ?? 0) + (s.interests[slug] ?? 1), from: count[r]?.from ?? getInterest(slug)! };
  }
  return Object.entries(count)
    .map(([slug, v]) => ({ i: getInterest(slug)!, from: v.from, c: v.c }))
    .filter((x) => allowedInterest(x.i, s))
    .sort((a, b) => b.c - a.c)
    .slice(0, n);
}

export const findAny = (s: State, id: string): Item | undefined => getItem(id) ?? s.ext[id];

export function stats(s: State, sessions?: Parameters<typeof discipline>[3]) {
  const vals = Object.entries(s.items);
  const by = (st: string) => vals.filter(([, v]) => v.status === st).length;
  const doneOf = (k: Kind) => vals.filter(([id, v]) => v.status === "done" && findAny(s, id)?.kind === k).length;
  const weekAgo = Date.now() - 7 * 86400000;
  const streak = discipline(s.log, Date.now(), s.personalization?.timezone, sessions).streak;
  return {
    saved: by("saved"), started: by("started"), done: by("done"),
    // métrica norte: descobertas iniciadas (começou ou concluiu)
    discoveries: by("started") + by("done"),
    activitiesDone: doneOf("activity"), booksDone: doneOf("book"), watched: doneOf("film") + doneOf("series") + doneOf("video"),
    gamesDone: doneOf("game"), podcastsDone: doneOf("podcast"),
    week: s.log.filter((e) => e.at > weekAgo && e.status !== "saved").length,
    streak,
    interests: Object.keys(s.interests).length,
    explored: s.history.length + s.topicHistory.length,
  };
}
