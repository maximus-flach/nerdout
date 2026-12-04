"use client";
/**
 * Conta NerdOut (Supabase Auth) + sincronização da biblioteca.
 * A chave "publishable" é pública por design; a proteção real está no RLS
 * da tabela nerdout_library (cada conta só lê/escreve a própria linha).
 */
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { currentState, hasLocalProgress, onLocalChange, replaceFromCloud } from "./store";

export const SUPABASE_URL = "https://rzelhrnqraeosbdhnwka.supabase.co";
export const SUPABASE_KEY = "sb_publishable_kpCziwJCODdEvnVu5GYJXg_miT5x_CK";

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
let pending: unknown = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let stopLocal: (() => void) | null = null;
let started = false;

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  const sb = supabase();
  sb.auth.getSession().then(({ data }) => { emit({ ready: true, session: data.session }); if (data.session) void attach(); });
  sb.auth.onAuthStateChange((_e, session) => {
    const changed = session?.user.id !== account.session?.user.id;
    emit({ ready: true, session });
    if (!session) { detach(); emit({ sync: "off" }); } else if (changed) void attach();
  });
}

export function useAccount(): AccountState {
  return useSyncExternalStore((l) => { start(); subs.add(l); return () => { subs.delete(l); }; }, () => account, () => account);
}

async function push() {
  const s = account.session; if (!s) return;
  emit({ sync: "syncing" });
  const { error } = await supabase().from("nerdout_library").upsert({ user_id: s.user.id, payload: currentState(), updated_at: new Date().toISOString() });
  emit(error ? { sync: "error", error: "Não foi possível salvar na conta. Seu progresso continua neste aparelho." } : { sync: "synced", error: null, cloudAt: new Date().toISOString() });
}

function watchLocal() {
  stopLocal?.();
  stopLocal = onLocalChange(() => { if (timer) clearTimeout(timer); timer = setTimeout(() => void push(), 1500); });
}
function detach() { stopLocal?.(); stopLocal = null; if (timer) clearTimeout(timer); pending = null; }

async function attach() {
  const s = account.session; if (!s) return;
  emit({ sync: "syncing" });
  const { data, error } = await supabase().from("nerdout_library").select("payload,updated_at").eq("user_id", s.user.id).maybeSingle();
  if (error) { emit({ sync: "error", error: "Não foi possível ler sua biblioteca na conta." }); return; }
  if (!data) { await push(); watchLocal(); return; }
  const local = currentState();
  if (!hasLocalProgress(local) || JSON.stringify(local) === JSON.stringify(data.payload)) {
    replaceFromCloud(data.payload); emit({ sync: "synced", cloudAt: data.updated_at }); watchLocal(); return;
  }
  pending = data.payload;
  emit({ sync: "conflict", cloudAt: data.updated_at });
}

/** Resolve o conflito entre este aparelho e a conta. */
export async function resolveConflict(use: "cloud" | "device") {
  if (use === "cloud" && pending) replaceFromCloud(pending);
  pending = null;
  await push();
  watchLocal();
}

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
export async function signOut() { detach(); await supabase().auth.signOut(); }
export async function deleteAccount() {
  const { error } = await supabase().rpc("delete_my_account");
  if (error) throw new Error("Não foi possível excluir a conta agora.");
  detach(); await supabase().auth.signOut({ scope: "local" });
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
