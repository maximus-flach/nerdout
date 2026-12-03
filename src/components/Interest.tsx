"use client";
import Link from "next/link";
import { codeFor, interestIndex, type Interest } from "@/lib/catalog";
import { useAppState, toggleInterest } from "@/lib/store";

/** bloco-etiqueta de um interesse: número de série + código + nome em letra de cartaz */
export function InterestTile({ i, note, variant = "dark" }: { i: Interest; note?: string; variant?: "dark" | "roxo" }) {
  const roxo = variant === "roxo";
  return (
    <Link href={`/interesse/${i.slug}/`}
      className={`rise ${roxo ? "brut-roxo" : "brut bg-black"} relative flex min-h-[124px] flex-col justify-between p-3`}>
      <div className="label flex justify-between text-[10px]">
        <span className={roxo ? "text-black" : "text-roxo"}>Nº {interestIndex(i.slug)}</span>
        <span className="text-white/60">{codeFor(i.category)}</span>
      </div>
      <div>
        {note && <p className={`mb-1 text-[11px] leading-tight ${roxo ? "text-white" : "text-white/60"}`}>{note}</p>}
        <p className="display text-[26px] leading-[0.95]">{i.name}</p>
      </div>
    </Link>
  );
}

/** tema aberto (gerado na hora a partir da Wikipedia) */
export function TopicTile({ title, note }: { title: string; note?: string }) {
  return (
    <Link href={`/tema/?q=${encodeURIComponent(title)}`} className="rise brut relative flex min-h-[110px] flex-col justify-between bg-black p-3">
      <span className="label text-[10px] text-roxo">Tema aberto</span>
      <div>
        {note && <p className="mb-1 text-[11px] leading-tight text-white/60">{note}</p>}
        <p className="display text-[24px] leading-[0.95]">{title}</p>
      </div>
    </Link>
  );
}

export function InterestChip({ i }: { i: Interest }) {
  const s = useAppState();
  const on = !!s && s.interests[i.slug] !== undefined;
  return (
    <button type="button" onClick={() => toggleInterest(i.slug)} aria-pressed={on}
      className={`border-2 px-3 py-1.5 text-sm font-medium transition ${on ? "border-roxo bg-roxo text-white" : "border-white/40 text-white"}`}>
      {on ? "✓ " : "+ "}{i.name}
    </button>
  );
}
