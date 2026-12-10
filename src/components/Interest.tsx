"use client";
import Image from "next/image";
import { interestMedia } from "@/lib/editorial-media";
import Link from "next/link";
import { type Interest } from "@/lib/catalog";
import { useAppState, toggleInterest } from "@/lib/store";

/** bloco-etiqueta de um interesse: número de série + código + nome em letra de cartaz */
export function InterestTile({ i, note, variant = "dark", big }: { i: Interest; note?: string; variant?: "dark" | "roxo"; big?: boolean }) {
  const image = interestMedia(i.slug);
  return (
    <Link href={`/interesse/${i.slug}/`} className={`kit-card ${variant === "roxo" ? "kit-accent" : ""} ${big ? "kit-large" : ""}`}>
      {image && <Image alt="" src={image} width={640} height={360} className="kit-photo" />}
      <div className="kit-copy">
        <span className="label text-[10px] text-roxo-claro">{i.category}</span>
        <span className="display kit-name">{i.name}</span>
        {note && <span className="text-xs leading-snug text-white/75">{note}</span>}
      </div>
      <span className="kit-arrow" aria-hidden>↗</span>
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
