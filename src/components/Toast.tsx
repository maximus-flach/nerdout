"use client";
import { useEffect } from "react";
import { useToast, clearToast, undoLast, useAppState } from "@/lib/store";
import { statusWords } from "@/lib/catalog";
import { findAny } from "@/lib/reco";

/** confirmação rápida de progresso com "Desfazer" (some sozinha em 4 s) */
export function Toast() {
  const t = useToast();
  const s = useAppState();
  useEffect(() => {
    if (!t) return;
    const h = setTimeout(clearToast, 4000);
    return () => clearTimeout(h);
  }, [t]);
  if (!t || !s) return null;
  const it = findAny(s, t.id);
  if (!it) return null;
  const word = statusWords(it.kind)[t.status];
  return (
    <div role="status" aria-live="polite"
      className="fixed inset-x-3 bottom-[76px] z-50 mx-auto flex max-w-md items-center gap-3 border-2 border-white bg-roxo px-4 py-3 shadow-[5px_5px_0_#fff] md:bottom-6">
      <p className="min-w-0 flex-1 text-sm"><b className="label mr-1 text-[11px]">{word}</b> <span className="line-clamp-1">{it.title}</span></p>
      <button type="button" onClick={undoLast} className="label min-h-10 shrink-0 border-2 border-white px-3 text-[10px] hover:bg-white hover:text-black">Desfazer</button>
    </div>
  );
}
