"use client";
import { useMemo, useState } from "react";
import { INTERESTS, CATEGORIES, searchInterests, searchItems } from "@/lib/catalog";
import { OPEN_TOPICS } from "@/lib/engine";
import { useAppState } from "@/lib/store";
import { allowedInterest, allowedItem } from "@/lib/reco";
import { InterestTile, TopicTile } from "@/components/Interest";
import { ItemRow } from "@/components/Cards";
import { Loading } from "@/components/Loading";
import { SearchBox } from "@/components/SearchBox";
import { Obj3D } from "@/components/Obj3D";
import { categoryObj } from "@/lib/objetos";

export default function Explorar() {
  const s = useAppState();
  const [cat, setCat] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const ints = useMemo(() => (filter.trim() ? searchInterests(filter) : INTERESTS), [filter]);
  const its = useMemo(() => (filter.trim().length >= 3 ? searchItems(filter) : []), [filter]);
  if (!s) return <Loading />;
  const iList = ints.filter((i) => allowedInterest(i, s) && (!cat || i.category === cat));
  const itList = its.filter((i) => allowedItem(i, s)).slice(0, 12);
  const featured = cat || filter.trim() ? [] : ["astronomia", "arqueologia", "fotografia", "xadrez"]
    .flatMap((slug) => iList.filter((interest) => interest.slug === slug));
  const groups = (cat ? [cat] : CATEGORIES).map((category) => ({ category, kits: iList.filter((interest) => interest.category === category) }));
  const pill = (on: boolean) => `label inline-flex min-h-11 shrink-0 items-center gap-1.5 border-2 pl-2 pr-3.5 text-[11px] transition ${on ? "border-white bg-roxo" : "border-white/35 hover:border-white"}`;

  return (
    <main className="space-y-10">
      <header className="editorial-header">
      <h1 className="editorial-title display">Explorar</h1>
      <p className="mt-3 max-w-[60ch] text-white/70 md:text-[17px]">
        {INTERESTS.length} kits montados à mão e uma busca que monta um kit novo para qualquer assunto, na hora.
      </p>
      <div className="mt-4 max-w-2xl"><SearchBox /></div>
      </header>
      {featured.length > 0 && <section aria-labelledby="featured-kits">
        <h2 id="featured-kits" className="editorial-heading display">Em destaque</h2>
        <div className="kit-featured">{featured.slice(0, 3).map((i) => <InterestTile key={i.slug} i={i} big note={i.why} />)}</div>
      </section>}

      <section>
        <h2 className="editorial-heading display">Kits da curadoria</h2>
        <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filtrar kits e títulos (ex.: vikings, Hobbit, xadrez)" aria-label="Filtrar kits"
          className="mb-3 min-h-12 w-full max-w-xl border-2 border-white/35 bg-card px-4 text-white outline-none placeholder:text-white/60 focus:border-white" />
        <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
          <button type="button" aria-pressed={!cat} className={pill(!cat)} onClick={() => setCat(null)}><Obj3D name="estrela" size={26} />Todos</button>
          {CATEGORIES.map((c) => <button key={c} type="button" aria-pressed={cat === c} className={pill(cat === c)} onClick={() => setCat(c)}><Obj3D name={categoryObj(c)} size={26} />{c}</button>)}
        </div>
        {iList.length ? (
          <div className="space-y-8">{groups.filter(({ kits }) => kits.length).map(({ category, kits }) => (
            <section key={category} aria-label={category}>
              <h3 className="display mb-3 flex items-center gap-2 text-2xl"><Obj3D name={categoryObj(category)} size={44} />{category}</h3>
              <div className="kit-gallery">
                {kits.map((i) => <InterestTile key={i.slug} i={i} note={s.interests[i.slug] !== undefined ? "Seu interesse" : undefined} />)}
              </div>
            </section>
          ))}</div>
        ) : <p className="text-sm text-white/60">Nenhum kit com esse nome. Use a busca lá em cima: ela funciona para qualquer assunto.</p>}
        {itList.length > 0 && (
          <div className="mt-8">
            <p className="label mb-3 text-white/60">Títulos encontrados</p>
            <div className="grid-items wide">{itList.map((it) => <ItemRow key={it.id} item={it} sub={it.creator ?? undefined} />)}</div>
          </div>
        )}
      </section>


      <section>
        <h2 className="editorial-heading display">Temas para puxar o fio</h2>
        <div className="space-y-6">
          {OPEN_TOPICS.map((g) => (
            <div key={g.group}>
              <p className="label mb-2 text-white/50">{g.group}</p>
              <div className="rail rail-6">
                {g.topics.map((t) => <div key={t} className="w-40"><TopicTile title={t} /></div>)}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
