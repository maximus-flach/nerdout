"use client";
import { useEffect } from "react";
import { useToast, clearToast, undoLast, useAppState, type State, type ToastMsg } from "@/lib/store";
import { statusWords, type Item } from "@/lib/catalog";
import { findAny } from "@/lib/reco";
import { discipline } from "@/lib/rank";
import { usePractice } from "@/lib/practice-store";
import { Torch } from "./Torch";

/** confirmação rápida de progresso com "Desfazer"; concluir algo acende a tocha */
export function Toast() {
  const t = useToast();
  const s = useAppState();
  useEffect(() => {
    if (!t) return;
    const h = setTimeout(clearToast, t.status === "done" ? 7000 : 4000);
    return () => clearTimeout(h);
  }, [t]);
  const it = t && s ? findAny(s, t.id) : undefined;
  // a região fica sempre montada para o leitor de tela anunciar o que entra nela
  return (
    <div role="status" aria-live="polite" className="no-print fixed inset-x-3 bottom-[76px] z-50 mx-auto max-w-md md:bottom-6">
      {t && s && it && (t.status === "done" ? <Done key={t.at} t={t} s={s} it={it} /> : (
        <div className="flex items-center gap-3 border-2 border-white bg-roxo px-4 py-3 shadow-[5px_5px_0_#fff]">
          <p className="min-w-0 flex-1 text-sm"><b className="label mr-1 text-[11px]">{statusWords(it.kind)[t.status]}</b> <span className="line-clamp-1">{it.title}</span></p>
          <button type="button" onClick={undoLast} className="label min-h-11 shrink-0 border-2 border-white px-3 text-[10px] hover:bg-white hover:text-black">Desfazer</button>
        </div>
      ))}
    </div>
  );
}

function Done({ t, s, it }: { t: ToastMsg; s: State; it: Item }) {
  const { sessions } = usePractice();
  const d = discipline(s.log, t.at, s.personalization?.timezone, sessions);
  const before = discipline(s.log.filter((e) => !(e.id === t.id && e.at === t.at)), t.at, s.personalization?.timezone, sessions);
  const promoted = before.rank !== d.rank;
  return (
    <div className="rise painel flex items-center gap-4 p-4">
      <Torch lit burst className="h-24 w-16" />
      <div className="min-w-0 flex-1">
        <p className="display text-[26px] text-roxo">{promoted ? `Nova conquista: ${d.rank.name}` : before.lit ? "Mais uma feita hoje" : "Tocha acesa!"}</p>
        <p className="line-clamp-2 text-sm"><b>{statusWords(it.kind).done}</b> {it.title}</p>
        <p className="mt-1 text-sm">{d.days} {d.days === 1 ? "dia" : "dias"} de exploração · {d.rank.name}</p>
      </div>
      <button type="button" onClick={undoLast} className="min-h-11 shrink-0 self-end font-semibold underline">Desfazer</button>
    </div>
  );
}
