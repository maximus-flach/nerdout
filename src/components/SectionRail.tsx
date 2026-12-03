"use client";
import { useState } from "react";
import type { Item, Section } from "@/lib/catalog";
import { ItemTile } from "./Cards";
import { SectionTitle } from "./Brand";

const RAIL: Record<string, { cls: string; w: string }> = {
  video: { cls: "rail rail-video", w: "w-64" },
  channel: { cls: "rail rail-channel", w: "w-40" },
  activity: { cls: "grid-items wide", w: "" },
  read: { cls: "grid-items", w: "" },
  poster: { cls: "rail rail-poster", w: "w-36" },
};

/** uma seção de um kit (Livros, Filmes, Jogos...): trilho no celular, grade no notebook.
 *  Mostra um número inicial de itens e "Ver todos" para o resto (sem rolagem infinita). */
export function SectionRail({ kind, title, n, sub, items, reasons, initial = 6, id }: {
  kind: Section | "read"; title: string; n?: string; sub?: string; items: Item[]; reasons?: Record<string, string>; initial?: number; id?: string;
}) {
  const [all, setAll] = useState(false);
  if (!items.length) return null;
  const r = RAIL[kind] ?? RAIL.poster;
  const shown = all ? items : items.slice(0, initial);
  return (
    <section id={id} aria-label={title}>
      <SectionTitle n={n} sub={sub}
        action={items.length > initial ? (
          <button type="button" onClick={() => setAll(!all)} className="label min-h-11 shrink-0 border-2 border-white/40 px-3 text-[10px] hover:border-white">
            {all ? "Mostrar menos" : `Ver todos (${items.length})`}
          </button>
        ) : <span className="label shrink-0 text-[10px] text-white/50">{items.length}</span>}>
        {title}
      </SectionTitle>
      <div className={r.cls}>
        {shown.map((it) => <div key={it.id} className={`${r.w} flex`}><ItemTile item={it} reason={reasons?.[it.id]} className="w-full" /></div>)}
      </div>
    </section>
  );
}
