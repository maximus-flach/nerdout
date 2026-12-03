"use client";
import { useState } from "react";
import Link from "next/link";
import { KIND_ICON, KIND_LABEL, getInterest, styleFor, type Item } from "@/lib/catalog";
import { useAppState } from "@/lib/store";

export function Cover({ item, className = "" }: { item: Item; className?: string }) {
  const [broken, setBroken] = useState(false);
  const cat = getInterest(item.interests[0])?.category ?? "";
  const st = styleFor(cat);
  if (item.image && !broken) {
    const src = item.image.startsWith("http") ? item.image : `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/${item.image}`;
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} className={`object-cover bg-card2 ${className}`} />;
  }
  return (
    <div className={`grid place-items-center ${className}`} style={{ background: `linear-gradient(140deg, ${st.from}, ${st.to})` }}>
      <span className="text-3xl drop-shadow" aria-hidden>{KIND_ICON[item.kind]}</span>
    </div>
  );
}

const STATUS_LABEL = { saved: "Salvo", started: "Em andamento", done: "Concluído" } as const;

export function ItemCard({ item, reason, compact }: { item: Item; reason?: string; compact?: boolean }) {
  const s = useAppState();
  const st = s?.items[item.id]?.status;
  return (
    <Link href={`/conteudo/${item.id}/`}
      className="rise flex gap-3 rounded-2xl border border-line bg-card p-3 transition hover:border-roxo/60 active:scale-[.99]">
      <Cover item={item} className={`${compact ? "h-16 w-12" : "h-24 w-16"} shrink-0 rounded-lg`} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-wide text-muted">
          <span>{KIND_ICON[item.kind]} {KIND_LABEL[item.kind]}</span>
          {item.kind !== "watch" && item.kind !== "activity" && item.lang === "pt" && <span className="rounded bg-verde/15 px-1.5 text-verde">{item.kind === "book" ? "Tem em PT" : "PT"}</span>}
          {st && <span className="rounded bg-roxo/25 px-1.5 text-txt">{STATUS_LABEL[st]}</span>}
        </div>
        <h3 className="mt-0.5 line-clamp-2 font-semibold leading-snug">{item.title}</h3>
        {item.creator && item.kind !== "activity" && <p className="truncate text-sm text-muted">{item.creator}{item.year ? ` · ${item.year}` : ""}</p>}
        {item.kind === "activity" && item.cost && <p className="text-sm text-muted">Custo: {item.cost}</p>}
        {reason && !compact && <p className="mt-1 line-clamp-2 text-xs text-verde/90">✦ {reason}</p>}
      </div>
    </Link>
  );
}
