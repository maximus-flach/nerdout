"use client";
/**
 * Estado do usuário 100% no aparelho (localStorage). Sem conta, sem servidor, sem e-mail.
 * Formato versionado para permitir migrar para o Supabase depois.
 */
import { useSyncExternalStore } from "react";
import type { Item } from "./catalog";

export type AgeBand = "11-12" | "13-15" | "16-17" | "18+";
export type Status = "saved" | "started" | "done";

export interface ItemState { status?: Status; rating?: 1 | -1; dismissed?: boolean; updatedAt: number; doneAt?: number }
export interface TopicRef { title: string; qid?: string; at: number }
export interface LogEntry { id: string; status: Status; at: number }
export interface State {
  v: 1;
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

function load(): State {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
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
  setState((s) => ({
    ...s,
    log: entry ? [entry, ...s.log].slice(0, 500) : s.log,
    ext: snapshot ? { ...s.ext, [id]: snapshot } : s.ext,
    items: { ...s.items, [id]: { ...s.items[id], status, dismissed: false, updatedAt: at, doneAt: status === "done" ? at : undefined } },
  }));
  if (status) toast(id, status, at, previous.items[id]); else clearToast();
}

// ---------- aviso rápido com "desfazer" ----------
export interface ToastMsg { id: string; status: Status; at: number; previous?: ItemState }
let lastToast: ToastMsg | null = null;
const toastListeners = new Set<() => void>();
function toast(id: string, status: Status, at: number, previous?: ItemState) {
  lastToast = { id, status, at, previous };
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
    if (s.items[t.id]?.updatedAt !== t.at) return s;
    const items = { ...s.items };
    if (t.previous) items[t.id] = t.previous; else delete items[t.id];
    return { ...s, items, log: s.log.filter((e) => e.id !== t.id || e.at !== t.at || e.status !== t.status) };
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

export function exportData(): string {
  return JSON.stringify(load(), null, 2);
}
export function resetAll() {
  try { localStorage.removeItem(KEY); } catch {}
  cache = EMPTY;
  listeners.forEach((l) => l());
}

/** idade mínima "efetiva" do usuário para filtrar conteúdo (limite inferior da faixa) */
export function ageFloor(band: AgeBand | null): number {
  return band === "11-12" ? 11 : band === "13-15" ? 13 : band === "16-17" ? 16 : band === "18+" ? 99 : 11;
}
