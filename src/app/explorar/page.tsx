"use client";
import { useMemo, useState } from "react";
import { INTERESTS, CATEGORIES, searchInterests, searchItems, KIND_LABEL, type Kind } from "@/lib/catalog";
import { useAppState } from "@/lib/store";
import { allowedInterest, allowedItem } from "@/lib/reco";
import { InterestTile } from "@/components/Interest";
import { ItemCard } from "@/components/ItemCard";
import { Loading } from "@/components/Loading";

const KINDS: (Kind | "all")[] = ["all", "video", "book", "watch", "activity"];

export default function Explorar() {
  const s = useAppState();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<Kind | "all">("all");
  const [lang, setLang] = useState<"all" | "pt">("all");
  const [cat, setCat] = useState<string | null>(null);

  const ints = useMemo(() => (q.trim() ? searchInterests(q) : INTERESTS), [q]);
  const items = useMemo(() => (q.trim() ? searchItems(q) : []), [q]);
  if (!s) return <Loading />;

  const iList = ints.filter((i) => allowedInterest(i, s) && (!cat || i.category === cat));
  const itList = items.filter((it) => allowedItem(it, s) && (kind === "all" || it.kind === kind) && (lang === "all" || it.lang === "pt"));
  const filtering = q.trim().length > 0;

  const pill = (on: boolean) => `shrink-0 rounded-full border px-3 py-1.5 text-sm ${on ? "border-roxo bg-roxo" : "border-line bg-card"}`;

  return (
    <main>
      <h1 className="mb-4 text-2xl font-extrabold tracking-tight">Explorar</h1>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Qualquer assunto: vikings, Python, espaço…"
        className="w-full rounded-xl border border-line bg-card px-4 py-3 outline-none focus:border-roxo" aria-label="Buscar" />

      {filtering && (
        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
          {KINDS.map((k) => <button key={k} type="button" className={pill(kind === k)} onClick={() => setKind(k)}>{k === "all" ? "Tudo" : KIND_LABEL[k]}</button>)}
          <button type="button" className={pill(lang === "pt")} onClick={() => setLang(lang === "pt" ? "all" : "pt")}>Só em português</button>
        </div>
      )}
      {!filtering && (
        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
          <button type="button" className={pill(!cat)} onClick={() => setCat(null)}>Todos</button>
          {CATEGORIES.map((c) => <button key={c} type="button" className={pill(cat === c)} onClick={() => setCat(c)}>{c}</button>)}
        </div>
      )}

      <section className="mt-6">
        {filtering && <h2 className="mb-3 text-lg font-bold">Interesses</h2>}
        {iList.length ? (
          <div className="grid grid-cols-2 gap-3">{iList.map((i) => <InterestTile key={i.slug} i={i} note={s.interests[i.slug] !== undefined ? "✓ seu interesse" : undefined} />)}</div>
        ) : filtering ? (
          <p className="text-sm text-muted">Nenhum interesse com esse nome ainda.</p>
        ) : null}
      </section>

      {filtering && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-bold">Conteúdos</h2>
          <div className="space-y-2">{itList.map((it) => <ItemCard key={it.id} item={it} />)}</div>
          {!itList.length && <p className="text-sm text-muted">Nada encontrado com esses filtros.</p>}
        </section>
      )}
    </main>
  );
}
