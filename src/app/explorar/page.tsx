"use client";
import { useMemo, useState } from "react";
import { INTERESTS, CATEGORIES, searchInterests } from "@/lib/catalog";
import { OPEN_TOPICS } from "@/lib/engine";
import { useAppState } from "@/lib/store";
import { allowedInterest } from "@/lib/reco";
import { InterestTile, TopicTile } from "@/components/Interest";
import { Loading } from "@/components/Loading";
import { SectionTitle, Tape } from "@/components/Brand";
import { SearchBox } from "@/components/SearchBox";

export default function Explorar() {
  const s = useAppState();
  const [cat, setCat] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const ints = useMemo(() => (filter.trim() ? searchInterests(filter) : INTERESTS), [filter]);
  if (!s) return <Loading />;
  const iList = ints.filter((i) => allowedInterest(i, s) && (!cat || i.category === cat));
  const pill = (on: boolean) => `label shrink-0 border-2 px-3 py-1.5 text-[11px] ${on ? "border-white bg-roxo" : "border-white/35"}`;

  return (
    <main>
      <h1 className="display text-[64px] leading-[0.86]">Explorar<br /><span className="text-roxo">qualquer coisa</span></h1>
      <p className="mt-3 text-white/70">Digite um assunto e o NerdOut monta um kit na hora, com conteúdos reais da Wikipedia, de livros, filmes, jogos e podcasts.</p>
      <div className="mt-5"><SearchBox /></div>

      <Tape words={OPEN_TOPICS.flatMap((g) => g.topics).slice(0, 14)} className="my-10" />

      <section>
        <SectionTitle n="A" sub="Toque em qualquer um para abrir o kit.">Temas para puxar o fio</SectionTitle>
        <div className="space-y-6">
          {OPEN_TOPICS.map((g) => (
            <div key={g.group}>
              <p className="label mb-2 text-white/50">{g.group}</p>
              <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 pt-1">
                {g.topics.map((t) => <div key={t} className="w-40 shrink-0"><TopicTile title={t} /></div>)}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <SectionTitle n="B" sub="Kits montados à mão, com curadoria e classificação indicativa.">Kits da curadoria</SectionTitle>
        <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filtrar kits (ex.: python, vikings)" aria-label="Filtrar kits"
          className="mb-3 w-full border-2 border-white/35 bg-black px-4 py-2.5 text-white outline-none placeholder:text-white/40 focus:border-white" />
        <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
          <button type="button" className={pill(!cat)} onClick={() => setCat(null)}>Todos</button>
          {CATEGORIES.map((c) => <button key={c} type="button" className={pill(cat === c)} onClick={() => setCat(c)}>{c}</button>)}
        </div>
        {iList.length ? (
          <div className="grid grid-cols-2 gap-4">{iList.map((i) => <InterestTile key={i.slug} i={i} note={s.interests[i.slug] !== undefined ? "✓ seu interesse" : undefined} />)}</div>
        ) : <p className="text-sm text-white/60">Nenhum kit com esse nome. Use a busca lá em cima: ela funciona para qualquer assunto.</p>}
      </section>
    </main>
  );
}
