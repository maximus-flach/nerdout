"use client";
import Link from "next/link";
import { codeFor, interestIndex, type Interest } from "@/lib/catalog";
import { useAppState, toggleInterest } from "@/lib/store";

/** bloco-etiqueta de um interesse: número de série + código + nome em letra de cartaz */
export function InterestTile({ i, note, variant = "dark", big }: { i: Interest; note?: string; variant?: "dark" | "roxo"; big?: boolean }) {
  const roxo = variant === "roxo";
  return (
    <Link href={`/interesse/${i.slug}/`}
      className={`rise ${roxo ? "brut-roxo" : "brut bg-card"} relative flex h-full flex-col justify-between gap-3 p-3 md:p-4 ${big ? "min-h-[170px] md:min-h-[210px]" : "min-h-[124px] md:min-h-[140px]"}`}>
      <div className="label flex justify-between text-[10px]">
        <span className={roxo ? "text-white" : "text-roxo-claro"}>Nº {interestIndex(i.slug)}</span>
        <span className={roxo ? "text-white" : "text-white/60"}>{codeFor(i.category)}</span>
      </div>
      <div>
        {note && <p className={`mb-1 text-[11px] leading-tight md:text-[12px] ${roxo ? "text-white" : "text-white/60"}`}>{note}</p>}
        <p className={`display break-words leading-[0.95] ${big ? "text-[40px] md:text-[52px]" : "text-[24px] md:text-[26px]"}`}>{i.name}</p>
      </div>
    </Link>
  );
}

/** tema aberto (gerado na hora a partir de fontes abertas) */
export function TopicTile({ title, note }: { title: string; note?: string }) {
  return (
    <Link href={`/tema/?q=${encodeURIComponent(title)}`} className="rise brut relative flex h-full min-h-[110px] flex-col justify-between gap-3 bg-card p-3 md:min-h-[132px] md:p-4">
      <span className="label text-[10px] text-roxo-claro">Tema aberto</span>
      <div>
        {note && <p className="mb-1 text-[11px] leading-tight text-white/60">{note}</p>}
        <p className="display break-words text-[22px] leading-[0.95] md:text-[24px]">{title}</p>
      </div>
    </Link>
  );
}

export function InterestChip({ i }: { i: Interest }) {
  const s = useAppState();
  const on = !!s && s.interests[i.slug] !== undefined;
  return (
    <button type="button" onClick={() => toggleInterest(i.slug)} aria-pressed={on}
      className={`min-h-11 border-2 px-3.5 text-sm font-medium transition ${on ? "border-white bg-roxo text-white" : "border-white/40 text-white hover:border-white"}`}>
      {on ? "✓ " : "+ "}{i.name}
    </button>
  );
}
