"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import Link from "next/link";
import { KIND_ICON, KIND_LABEL, type Item } from "@/lib/catalog";
import { useAppState, setItemStatus } from "@/lib/store";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** capa com as cores originais; sem imagem, vira um bloco tipográfico da marca */
export function Cover({ item, className = "" }: { item: Item; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (item.image && !broken) {
    const src = item.image.startsWith("http") ? item.image : `${base}/${item.image}`;
    return (
      <div className={`overflow-hidden border-2 border-white bg-card2 ${className}`}>
        <img src={src} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} className="h-full w-full object-cover" />
      </div>
    );
  }
  return (
    <div className={`relative flex flex-col justify-between overflow-hidden border-2 border-white bg-roxo p-1.5 ${className}`}>
      <span className="text-lg leading-none text-black" aria-hidden>{KIND_ICON[item.kind]}</span>
      <span className="display line-clamp-4 break-words text-[12px] leading-[1] text-white">{item.title}</span>
    </div>
  );
}

const STATUS_LABEL = { saved: "Salvo", started: "Começado", done: "Feito" } as const;

/** itens do catálogo abrem a página de detalhe; itens de temas abertos abrem o link original */
export function ItemCard({ item, reason, compact, external }: { item: Item; reason?: string; compact?: boolean; external?: boolean }) {
  const s = useAppState();
  const st = s?.items[item.id]?.status;
  const body = (
    <>
      <Cover item={item} className={`${compact ? "h-16 w-12" : "h-[96px] w-[68px]"} shrink-0`} />
      <div className="min-w-0 flex-1">
        <div className="label flex flex-wrap items-center gap-x-2 gap-y-1 text-white/60">
          <span className="text-roxo">{KIND_ICON[item.kind]} {KIND_LABEL[item.kind]}</span>
          {item.kind === "book" && item.hasPt && <span>· tem em PT</span>}
          {st && <span className="bg-white px-1 text-black">{STATUS_LABEL[st]}</span>}
        </div>
        <h3 className="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug md:text-base">{item.title}</h3>
        {item.creator && item.kind !== "activity" && <p className="truncate text-[13px] text-muted">{item.creator}{item.year ? ` · ${item.year}` : ""}</p>}
        {item.kind === "activity" && item.cost && <p className="text-[13px] text-muted">Custo {item.cost}</p>}
        {reason && !compact && <p className="mt-1 line-clamp-2 text-[12px] text-white/80 md:text-[13px]"><span className="text-roxo">→</span> {reason}</p>}
      </div>
      {external && item.url && <span className="sr-only">(abre em nova aba)</span>}
    </>
  );
  const cls = "rise brut flex h-full gap-3 bg-black p-3";
  if (external) {
    return (
      <div className={cls}>
        {item.url ? <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-1 gap-3">{body}</a>
          : <div className="flex min-w-0 flex-1 gap-3">{body}</div>}
        <SaveToggle item={item} />
      </div>
    );
  }
  return <Link href={`/conteudo/${item.id}/`} className={cls}>{body}</Link>;
}

function SaveToggle({ item }: { item: Item }) {
  const s = useAppState();
  const st = s?.items[item.id]?.status;
  const next = item.kind === "activity" ? (st === "done" ? undefined : "done") : st ? undefined : "saved";
  const label = item.kind === "activity" ? (st === "done" ? "Feito" : "Fiz") : st ? "Salvo" : "Salvar";
  return (
    <button type="button" onClick={() => setItemStatus(item.id, next, item)} aria-pressed={!!st}
      aria-label={`${label}: ${item.title}`}
      className={`label min-h-11 min-w-16 shrink-0 self-center border-2 border-white px-2 text-[10px] transition ${st ? "bg-white text-black" : "text-white hover:bg-roxo"}`}>
      {label}
    </button>
  );
}
