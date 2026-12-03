"use client";
import { useRouter } from "next/navigation";
import { Glasses } from "./Brand";

export function Loading({ label = "Carregando" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-20" aria-busy="true" aria-label={label}>
      <Glasses className="h-6 w-16 animate-pulse" color="#8a02fc" />
      <p className="label text-white/60">{label}…</p>
    </div>
  );
}

export function BackButton() {
  const r = useRouter();
  return (
    <button type="button" onClick={() => (history.length > 1 ? r.back() : r.push("/"))}
      className="label mb-5 min-h-11 border-2 border-white/30 px-3 text-white/80 hover:border-white">← Voltar</button>
  );
}
