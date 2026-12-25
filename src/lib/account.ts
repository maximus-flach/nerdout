"use client";
/**
 * Conta NerdOut (Supabase Auth) + sincronização da biblioteca.
 * A chave "publishable" é pública por design; a proteção real está no RLS
 * da tabela nerdout_library (cada conta só lê/escreve a própria linha).
 */
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { currentState, hasLocalProgress, onLocalChange, replaceFromCloud, resetAll, EMPTY, normalizeState, onDoneChange, type State } from "./store";

import { eraseLocalPractice } from './practice-erasure';
import { libraryOwnerMatches, mergeLibrary, stable } from "./library-merge";
const OWNER = "nerdout:owner";
const prepareStore = () => Promise.resolve();
const readLocal = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
function writeLocal(key: string, value: string) {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}



export const SUPABASE_URL = "https://dyoytvyimllmwocsohbh.supabase.co";
export const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR5b3l0dnlpbWxsbXdvY3NvaGJoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgyMjQwNDksImV4cCI6MjExMzgwMDA0OX0.y_3xEp0PGpgE9caMHKH9o46a81HZtLvVW-ulht8tEzA";

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!client) client = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "nerdout:auth" } });
  return client;
}

export type SyncStatus = "off" | "conflict" | "syncing" | "synced" | "error";
interface AccountState { ready: boolean; session: Session | null; sync: SyncStatus; cloudAt: string | null; error: string | null }
let account: AccountState = { ready: false, session: null, sync: "off", cloudAt: null, error: null };
const subs = new Set<() => void>();
const emit = (p: Partial<AccountState>) => { account = { ...account, ...p }; subs.forEach((l) => l()); };
let pending: LibraryRow | undefined;
let timer: ReturnType<typeof setTimeout> | null = null;
let stopLocal: (() => void) | null = null;
let started = false;
let leaving = false; // reset em curso: nenhuma resposta atrasada pode religar a conta

// XP só por ação explícita do usuário; falhas não bloqueiam o progresso local.
onDoneChange((id, done) => {
  if (!account.session || !stopLocal) return;
  void supabase().rpc("nerdout_social", { op: done ? "complete" : "undo_complete", args: { item_id: id } }).then(() => {}, () => {});
});

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  const sb = supabase();
  sb.auth.onAuthStateChange((event, session) => {
    if (leaving && session) return;
    leaving = false;
    const former = account.session?.user.id;
    const next = session?.user.id;
    if (former !== next) detach();
    if (!next && (former || event === "INITIAL_SESSION")) void switchToGuest().then(() => {
      if (!account.session) emit({ ready: true });
    });
    emit({ ready: next ? former === next && account.ready : !former && event !== "INITIAL_SESSION", session, ...(former !== next ? { sync: next ? "syncing" : "off", cloudAt: null, error: null } : {}) });
    if (next && former !== next) setTimeout(() => void attach().catch(syncError), 0);
  });
}

export function useAccount(): AccountState {
  return useSyncExternalStore((l) => { start(); subs.add(l); return () => { subs.delete(l); }; }, () => account, () => account);
}

type LibraryRow = { payload: unknown; updated_at: string };
type SyncScope = { user: string; controller: AbortController; base?: State; inFlight: boolean; dirty: boolean };
let scope: SyncScope | undefined;
const BASE = "nerdout:sync-base:";
const copyKey = (user: string) => "nerdout:library:" + user;
const GUEST = "guest";
let switching = Promise.resolve();

function switchToGuest() {
  switching = switching.then(async () => {
    await prepareStore();
    const former = await readLocal(OWNER);
    if (account.session || !former || former === GUEST) return;
    if (!await writeLocal(copyKey(former), JSON.stringify(currentState()))) return;
    const guest = await readLocal(copyKey(GUEST));
    if (account.session) return;
    if (!await writeLocal(OWNER, GUEST)) return;
    replaceFromCloud(guest ? JSON.parse(guest) : EMPTY);
  }).catch(() => {});
  return switching;
}

async function readRow(active: SyncScope) {
  return supabase().from("nerdout_library").select("payload,updated_at")
    .eq("user_id", active.user).abortSignal(active.controller.signal).maybeSingle<LibraryRow>();
}
const activeScope = (active: SyncScope) => scope === active && account.session?.user.id === active.user;
const syncError = () => emit({ sync: "error", error: "Não foi possível sincronizar. Seu progresso continua neste aparelho." });

async function remember(active: SyncScope, payload: State) {
  if (!activeScope(active)) return;
  active.base = payload;
  await writeLocal(BASE + active.user, JSON.stringify(payload));
}
function watchLocal(active: SyncScope) {
  if (!activeScope(active)) return;
  stopLocal?.();
  stopLocal = onLocalChange(() => {
    active.dirty = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void push(active), 900);
  });
}
function detach() {
  scope?.controller.abort();
  scope = undefined;
  stopLocal?.();
  stopLocal = null;
  if (timer) clearTimeout(timer);
  pending = undefined;
}

async function push(active: SyncScope, replaceAt?: LibraryRow | null) {
  if (!activeScope(active) || active.inFlight) return;
  active.inFlight = true;
  active.dirty = false;
  emit({ sync: "syncing" });
  try {
    for (let attempt = 0; attempt < 3 && activeScope(active); attempt++) {
      const read = await readRow(active);
      if (!activeScope(active)) return;
      if (read.error) break;
      const remote = read.data;
      if (replaceAt !== undefined && replaceAt?.updated_at !== remote?.updated_at) {
        pending = remote ?? { payload: EMPTY, updated_at: "" };
        emit({ sync: "conflict", cloudAt: remote?.updated_at ?? null });
        return;
      }
      const local = currentState();
      const payload = remote && active.base && replaceAt === undefined
        ? mergeLibrary(active.base, local, normalizeState(remote.payload))
        : remote ? { ...local, personalization: local.personalization ?? normalizeState(remote.payload).personalization,
          personalJourney: local.personalJourney ?? normalizeState(remote.payload).personalJourney } : local;
      const previousRevision = remote ? Date.parse(remote.updated_at) : 0;
      const updated_at = new Date(Math.max(Date.now(), (Number.isFinite(previousRevision) ? previousRevision : 0) + 1)).toISOString();
      const table = supabase().from("nerdout_library");
      const update = remote
        ? table.update({ payload, updated_at }).eq("user_id", active.user).eq("updated_at", remote.updated_at)
        : table.insert({ user_id: active.user, payload, updated_at });
      const result = await update.select("updated_at").abortSignal(active.controller.signal).maybeSingle();
      if (!activeScope(active)) return;
      if (result.error && result.error.code !== "23505") break;
      if (!result.data) continue;
      const latest = currentState();
      stopLocal?.();
      replaceFromCloud(mergeLibrary(local, latest, payload));
      await remember(active, payload);
      if (!activeScope(active)) return;
      watchLocal(active);
      active.dirty ||= stable(latest) !== stable(local);
      emit({ sync: "synced", error: null, cloudAt: result.data.updated_at });
      return;
    }
    if (activeScope(active)) syncError();
  } catch { if (activeScope(active)) syncError(); }
  finally {
    active.inFlight = false;
    if (active.dirty && activeScope(active) && account.sync === "synced") void push(active);
  }
}

async function attach() {
  const user = account.session?.user.id;
  if (!user || scope?.user === user) return;
  const active: SyncScope = { user, controller: new AbortController(), inFlight: false, dirty: false };
  scope = active;
  emit({ sync: "syncing", cloudAt: null, error: null });
  await switching;
  await prepareStore();
  const owner = await readLocal(OWNER);
  const localCopy = await readLocal(copyKey(user));
  if (!activeScope(active)) return;
  if (!libraryOwnerMatches(owner, user)) {
    if (!await writeLocal(copyKey(owner!), JSON.stringify(currentState())) || !activeScope(active)) {
      if (activeScope(active)) syncError();
      return;
    }
    if (owner !== GUEST || localCopy) replaceFromCloud(localCopy ? JSON.parse(localCopy) : EMPTY);
  } else if (!owner) {
    if (!await writeLocal(copyKey(GUEST), JSON.stringify(currentState())) || !activeScope(active)) return;
    const legacyRoom = await readLocal("nerdout:room");
    if (!activeScope(active)) return;
    if (legacyRoom && !await readLocal("nerdout:room:guest")) await writeLocal("nerdout:room:guest", legacyRoom);
  }
  if (!activeScope(active)) return;
  if (!await writeLocal(OWNER, user) || !activeScope(active)) return;
  emit({ ready: true });
  const read = await readRow(active);
  if (!activeScope(active)) return;
  if (read.error) { syncError(); return; }
  const row = read.data;
  const baseline = await readLocal(BASE + user);
  if (!activeScope(active)) return;
  if (baseline) { try { active.base = normalizeState(JSON.parse(baseline)); } catch {} }
  if (!row) { watchLocal(active); await push(active, null); return; }
  const local = currentState();
  const cloud = normalizeState(row.payload);
  if (!hasLocalProgress(local) || stable(local) === stable(cloud)) {
    replaceFromCloud(cloud);
    await remember(active, cloud);
    if (!activeScope(active)) return;
    watchLocal(active);
    emit({ sync: "synced", cloudAt: row.updated_at });
  } else if (active.base) {
    watchLocal(active);
    await push(active);
  } else {
    pending = row;
    emit({ sync: "conflict", cloudAt: row.updated_at });
  }
}

export async function resolveConflict(use: "cloud" | "device") {
  const active = scope;
  if (!active || !activeScope(active) || !pending) return;
  const row = pending;
  pending = undefined;
  if (use === "device") { await push(active, row.updated_at ? row : null); return; }
  const read = await readRow(active);
  if (!activeScope(active)) return;
  if (read.error) { pending = row; syncError(); return; }
  const cloud = normalizeState(read.data?.payload ?? EMPTY);
  replaceFromCloud(cloud);
  await remember(active, cloud);
  if (!activeScope(active)) return;
  watchLocal(active);
  emit({ sync: "synced", cloudAt: read.data?.updated_at ?? null, error: null });
}

export const syncText = (a: AccountState) =>
  ({ off: "Desligada", syncing: "Sincronizando…", synced: "Biblioteca salva na conta", error: a.error ?? "Erro ao sincronizar", conflict: "Escolha qual biblioteca manter" })[a.sync];

const origin = () => window.location.origin + (process.env.NEXT_PUBLIC_BASE_PATH ?? "") + "/entrar/";

export async function signUp(email: string, password: string, meta: { age_band: string; consent_version: string; consent_at: string; guardian_consent: boolean }) {
  const { data, error } = await supabase().auth.signUp({ email, password, options: { emailRedirectTo: origin(), data: meta } });
  if (error) throw new Error(translate(error.message));
  return { needsConfirmation: !data.session };
}
export async function signIn(email: string, password: string) {
  const { error } = await supabase().auth.signInWithPassword({ email, password });
  if (error) throw new Error(translate(error.message));
}
export async function signOut() {
  const former = account.session?.user.id;
  detach();
  const { error } = await supabase().auth.signOut({ scope: "local" });
  // Supabase clears the local session before trying to revoke it remotely.
  if (error && account.session?.user.id === former) {
    void attach().catch(syncError);
    throw new Error("Não foi possível sair da conta.");
  }
  if (former) await switching;
}
/**
 * "Apagar tudo e recomeçar": limpa só este aparelho e sai da conta nele.
 * A cópia na conta não é alterada nem baixada de novo; volta apenas se a pessoa entrar outra vez.
 */
export async function resetDevice() {
  await eraseLocalPractice();
  leaving = true;
  detach();
  emit({ session: null, sync: "off", cloudAt: null, error: null });
  resetAll();
  // remove a sessão antes de chamar a biblioteca: não pode depender de rede nem sobreviver a um recarregamento
  try {
    for (const key of Object.keys(localStorage)) {
      if (key === OWNER || key === "nerdout:auth" || key === "nerdout:onboarding-draft" || key.startsWith("nerdout:onboarding-draft:") || key.startsWith(BASE) || key.startsWith(copyKey("")) || key.startsWith("nerdout:room")) localStorage.removeItem(key);
    }
  } catch {}
  void supabase().auth.signOut({ scope: "local" }).catch(() => {}).finally(() => { leaving = false; });
}
export async function deleteAccount() {
  const owner=account.session?.user.id;
  const { error } = await supabase().rpc("delete_my_account");
  if (error) throw new Error("Não foi possível excluir a conta agora.");
  detach(); await supabase().auth.signOut({ scope: "local" });
  if(owner)await eraseLocalPractice(owner);
}

function translate(m: string) {
  if (/invalid login/i.test(m)) return "E-mail ou senha incorretos.";
  if (/already registered|already exists/i.test(m)) return "Este e-mail já tem conta. Use Entrar.";
  if (/password should be|at least/i.test(m)) return "A senha precisa ter pelo menos 8 caracteres.";
  if (/email not confirmed/i.test(m)) return "Confirme o e-mail antes de entrar.";
  if (/rate limit|too many/i.test(m)) return "Muitas tentativas. Aguarde alguns minutos.";
  if (/invalid.*email|email.*invalid/i.test(m)) return "E-mail inválido.";
  return "Não foi possível concluir. Tente de novo.";
}
