"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { DOCS } from "@/lib/legal";

const KEY = "nerdout:aviso";
const subs = new Set<() => void>();
const read = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return true; } };

/** Aviso único e não bloqueante sobre armazenamento (não há cookies opcionais para aceitar). */
export function StorageNotice() {
  const seen = useSyncExternalStore((l) => { subs.add(l); return () => { subs.delete(l); }; }, read, () => true);
  if (seen) return null;
  return (
    <aside aria-label="Aviso de armazenamento" className="brut mb-6 flex flex-wrap items-center gap-3 p-4 text-sm">
      <p className="min-w-0 flex-1">Sem cookies de rastreamento. Guardamos só o necessário para o app funcionar, neste aparelho. <Link href="/legal/cookies/" className="underline">Saiba mais</Link></p>
      <button className="brut-roxo min-h-11 px-4" onClick={() => { try { localStorage.setItem(KEY, "1"); } catch {} subs.forEach((l) => l()); }}>Entendi</button>
    </aside>
  );
}

export function LegalFooter() {
  return (
    <footer className="mt-16 border-t border-white/30 pt-6 text-sm">
      <nav aria-label="Informações legais" className="flex flex-wrap gap-x-4">
        {DOCS.map((d) => <Link key={d.slug} href={`/legal/${d.slug}/`} className="inline-flex min-h-11 items-center text-white/80 underline">{d.title}</Link>)}
      </nav>
      <p className="mt-2 text-white/70">NerdOut beta · gratuito · sem anúncios e sem rastreamento.</p>
    </footer>
  );
}
