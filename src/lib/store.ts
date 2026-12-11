"use client";
import { sanitizeExternalItems } from "./external-items";
/**
 * Estado do usuário 100% no aparelho (localStorage). Sem conta, sem servidor, sem e-mail.
 * Formato versionado para permitir migrar para o Supabase depois.
 */
import { useSyncExternalStore } from "react";
import type { Item } from "./catalog";
import { sanitizeJourney, sanitizePersonalization, type Personalization, type PersonalJourney } from "./personalization";
import { trimLog } from "./rank";

export type AgeBand = "11-12" | "13-15" | "16-17" | "18+";
export type Status = "saved" | "started" | "done";

export interface ItemState { status?: Status; rating?: 1 | -1; dismissed?: boolean; updatedAt: number; doneAt?: number }
export interface TopicRef { title: string; qid?: string; at: number }
export interface LogEntry { id: string; status: Status; at: number }
export interface State {
  v: 1;
  personalization?: Personalization;
  personalJourney?: PersonalJourney;
  pilotStartedAt?: number;
  guideFeedback?: Record<string, number>;
  onboardedAt: number | null;
  ageBand: AgeBand | null;
  formats: string[]; // video | book | film | series | game | podcast | activity
  freeTime: string | null;
  interests: Record<string, number>; // slug -> peso (1 = escolhido)
  requested: string[]; // interesses digitados (viram temas abertos)
  items: Record<string, ItemState>;
  history: { slug: string; at: number }[]; // interesses visitados/descobertos
  topics: Record<string, TopicRef>; // temas abertos seguidos (chave = título na Wikipedia)
  topicHistory: { title: string; at: number }[];
  ext: Record<string, Item>; // cópia de itens vindos de temas abertos que o usuário salvou
  log: LogEntry[]; // diário de progresso (o que começou/fez e quando)
}

const KEY = "nerdout:v1";
export const EMPTY: State = {
  v: 1, onboardedAt: null, ageBand: null, formats: [], freeTime: null,
  interests: {}, requested: [], items: {}, history: [], topics: {}, topicHistory: [], ext: {}, log: [],
};

let cache: State | null = null;
const listeners = new Set<() => void>();

export function normalizeState(input: unknown): State {
  const s = input && typeof input === 'object' && !Array.isArray(input) ? input as Record<string, unknown> : {};
  const record = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
  const array = (v: unknown): unknown[] => Array.isArray(v) ? v : [];
  const safeKey = (k: string) => !['__proto__','constructor','prototype'].includes(k);
  const objects = (v: unknown) => Object.fromEntries(Object.entries(record(v)).filter(([k,x]) => safeKey(k) && x !== null && typeof x === 'object' && !Array.isArray(x)));
  const age = ['11-12','13-15','16-17','18+'].includes(String(s.ageBand)) ? s.ageBand as AgeBand : null;
  const log = array(s.log).filter((x): x is LogEntry => !!x && typeof x === 'object' && typeof (x as LogEntry).id === 'string' && Number.isFinite((x as LogEntry).at) && ['saved','started','done'].includes((x as LogEntry).status));
  return {
    ...EMPTY,
    personalization: sanitizePersonalization(s.personalization),
    personalJourney: sanitizeJourney(s.personalJourney),
    onboardedAt: typeof s.onboardedAt === 'number' && Number.isFinite(s.onboardedAt) ? s.onboardedAt : null,
    ageBand: age, formats: array(s.formats).filter((x): x is string => typeof x === 'string'),
    freeTime: typeof s.freeTime === 'string' ? s.freeTime : null,
    interests: Object.fromEntries(Object.entries(record(s.interests)).filter(([k,v]) => safeKey(k) && typeof v === 'number' && Number.isFinite(v))) as Record<string, number>,
    requested: array(s.requested).filter((x): x is string => typeof x === 'string'),
    items: objects(s.items) as State['items'], ext: sanitizeExternalItems(s.ext),
    topics: Object.fromEntries(Object.entries(objects(s.topics)).filter(([,v]) => typeof (v as TopicRef).title === 'string')) as State['topics'],
    history: array(s.history).filter((x): x is State['history'][number] => !!x && typeof x === 'object' && typeof (x as State['history'][number]).slug === 'string' && Number.isFinite((x as State['history'][number]).at)),
    topicHistory: array(s.topicHistory).filter((x): x is State['topicHistory'][number] => !!x && typeof x === 'object' && typeof (x as State['topicHistory'][number]).title === 'string' && Number.isFinite((x as State['topicHistory'][number]).at)),
    log,
    pilotStartedAt: typeof s.pilotStartedAt === 'number' && Number.isFinite(s.pilotStartedAt) ? s.pilotStartedAt : undefined,
    guideFeedback: Object.fromEntries(Object.entries(record(s.guideFeedback)).filter(([k,v]) => safeKey(k) && typeof v === 'number' && Number.isFinite(v))) as Record<string,number>,
  };
}

function load(): State {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? normalizeState(JSON.parse(raw)) : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache!;
}

export function setState(fn: (s: State) => State) {
  cache = fn(load());
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* armazenamento cheio/bloqueado */ }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; l(); } };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(l); window.removeEventListener("storage", onStorage); };
}

/** null durante a pré-renderização (sem localStorage) */
export function useAppState(): State | null {
  return useSyncExternalStore(subscribe, load, () => null);
}

// ---------- ações ----------
export const now = () => Date.now();

export function setItemStatus(id: string, status: Status | undefined, snapshot?: Item) {
  const previous = load();
  if (previous.items[id]?.status === status) return;
  const at = now();
  const entry = status ? { id, status, at } : null;
  // desmarcar "feito" retira também o registro (e o dia de disciplina) daquela conclusão
  const before = previous.items[id];
  const removed = before?.status === "done" ? previous.log.find((e) => e.id === id && e.status === "done" && e.at === before.doneAt) : undefined;
  setState((s) => ({
    ...s,
    log: trimLog([...(entry ? [entry] : []), ...s.log.filter((e) => e !== removed)], 500, s.personalization?.timezone),
    ext: snapshot ? { ...s.ext, [id]: snapshot } : s.ext,
    items: { ...s.items, [id]: { ...s.items[id], status, dismissed: false, updatedAt: at, doneAt: status === "done" ? at : undefined } },
  }));
  if (status) toast({ id, status, at, previous: before, removed }); else clearToast();
  if (status === "done") doneHook?.(id, true); else if (before?.status === "done") doneHook?.(id, false);
}

// ---------- aviso rápido com "desfazer" ----------
export interface ToastMsg { id: string; status: Status; at: number; previous?: ItemState; removed?: LogEntry }
let lastToast: ToastMsg | null = null;
const toastListeners = new Set<() => void>();
function toast(t: ToastMsg) {
  lastToast = t;
  toastListeners.forEach((l) => l());
}
export function useToast(): ToastMsg | null {
  return useSyncExternalStore(
    (l) => { toastListeners.add(l); return () => toastListeners.delete(l); },
    () => lastToast,
    () => null,
  );
}
export function clearToast() { lastToast = null; toastListeners.forEach((l) => l()); }
export function undoLast() {
  const t = lastToast;
  if (!t) return;
  setState((s) => {
    const mine = (e: LogEntry) => e.id === t.id && e.at === t.at && e.status === t.status;
    const current = s.items[t.id];
    // avaliar (Curti) muda updatedAt, por isso a conferência é pelo status e pelo registro
    if (current?.status !== t.status || !s.log.some(mine)) return s;
    const items = { ...s.items };
    if (t.previous || current.rating) items[t.id] = { ...(t.previous ?? { updatedAt: now() }), rating: current.rating }; else delete items[t.id];
    const log = s.log.filter((e) => !mine(e));
    if (t.status === "done") doneHook?.(t.id, false);
    return { ...s, items, log: t.removed ? [...log, t.removed].sort((a, b) => b.at - a.at) : log };
  });
  clearToast();
}

export function followTopic(title: string, qid: string | undefined, on: boolean) {
  setState((s) => {
    const topics = { ...s.topics };
    if (on) topics[title] = { title, qid, at: now() }; else delete topics[title];
    return { ...s, topics };
  });
}
export function visitTopic(title: string) {
  setState((s) => {
    if (s.topicHistory[0]?.title === title) return s;
    return { ...s, topicHistory: [{ title, at: now() }, ...s.topicHistory.filter((h) => h.title !== title)].slice(0, 100) };
  });
}

export function rateItem(id: string, rating: 1 | -1, interestSlugs: string[]) {
  setState((s) => {
    const interests = { ...s.interests };
    // feedback influencia o perfil: 👍 reforça os interesses do item; 👎 só registra
    if (rating === 1) for (const slug of interestSlugs) if (interests[slug] !== undefined) interests[slug] = Math.min(2, interests[slug] + 0.2);
    return { ...s, interests, items: { ...s.items, [id]: { ...s.items[id], rating, updatedAt: now() } } };
  });
}

/** "Não me interessa": regra rígida, o item nunca mais é recomendado */
export function dismissItem(id: string, snapshot?: Item) {
  setState((s) => ({ ...s, ext: snapshot ? { ...s.ext, [id]: snapshot } : s.ext, items: { ...s.items, [id]: { ...s.items[id], dismissed: true, status: undefined, updatedAt: now() } } }));
}
export function undismissItem(id: string) {
  setState((s) => ({ ...s, items: { ...s.items, [id]: { ...s.items[id], dismissed: false, updatedAt: now() } } }));
}

export function toggleInterest(slug: string, on?: boolean) {
  setState((s) => {
    const interests = { ...s.interests };
    const isOn = interests[slug] !== undefined;
    if (on ?? !isOn) interests[slug] = interests[slug] ?? 1;
    else delete interests[slug];
    return { ...s, interests };
  });
}

/** "Menos disso": reduz o peso sem remover */
export function lessOf(slug: string) {
  setState((s) => {
    if (s.interests[slug] === undefined) return s;
    return { ...s, interests: { ...s.interests, [slug]: Math.max(0.2, s.interests[slug] / 2) } };
  });
}

export function visitInterest(slug: string) {
  setState((s) => {
    if (s.history[0]?.slug === slug) return s;
    return { ...s, history: [{ slug, at: now() }, ...s.history.filter((h) => h.slug !== slug)].slice(0, 100) };
  });
}

export function restoreBackup(text: string): void {
  if (text.length > 5_000_000) throw new Error('O backup excede 5 MB.');
  const parsed: unknown = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || (parsed as State).v !== 1) throw new Error('Arquivo não é um backup NerdOut compatível.');
  const source = parsed as State;
  if (!source.items || typeof source.items !== 'object' || Array.isArray(source.items) || !source.interests || typeof source.interests !== 'object' || Array.isArray(source.interests)) throw new Error('Estrutura de backup inválida.');
  const normalized = normalizeState(parsed);
  localStorage.setItem(KEY, JSON.stringify(normalized));
  cache = normalized;
  clearToast();
  listeners.forEach(l => l());
}

/** Ouvinte de mudanças locais (usado pela sincronização da conta). */
type DoneHook = (id: string, done: boolean) => void;
let doneHook: DoneHook | null = null;
export function onDoneChange(fn: DoneHook | null) { doneHook = fn; }
export function onLocalChange(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }
export function currentState(): State { return load(); }
/** Substitui o estado do aparelho pela cópia da própria conta (já autenticada). */
export function replaceFromCloud(payload: unknown) {
  const normalized = normalizeState(payload);
  try { localStorage.setItem(KEY, JSON.stringify(normalized)); } catch {}
  cache = normalized;
  listeners.forEach((l) => l());
}
export function hasLocalProgress(s: State = load()) {
  return !!s.onboardedAt || s.log.length > 0 || [s.items, s.interests, s.topics].some((data) => Object.keys(data).length > 0);
}

export function exportData(): string {
  return JSON.stringify(load(), null, 2);
}
export function resetAll() {
  try { localStorage.removeItem(KEY); } catch {}
  cache = EMPTY;
  clearToast();
  listeners.forEach((l) => l());
}

/** idade mínima "efetiva" do usuário para filtrar conteúdo (limite inferior da faixa) */
export function ageFloor(band: AgeBand | null): number {
  return band === "11-12" ? 11 : band === "13-15" ? 13 : band === "16-17" ? 16 : band === "18+" ? 99 : 11;
}
