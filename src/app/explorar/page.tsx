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
  const pill = (on: boolean) => `label min-h-11 shrink-0 border-2 px-3.5 text-[11px] transition ${on ? "border-white bg-roxo" : "border-white/35 hover:border-white"}`;

  return (
    <main>
      <h1 className="display text-[64px] leading-[0.86] md:text-[96px] lg:text-[120px]">Explorar<br /><span className="text-roxo">qualquer coisa</span></h1>
      <p className="mt-3 max-w-[60ch] text-white/70 md:text-[17px]">Digite um assunto e o NerdOut monta um kit na hora, com conteúdos reais da Wikipedia, de livros, filmes, jogos e podcasts.</p>
      <div className="mt-6 max-w-2xl"><SearchBox /></div>

      <Tape words={OPEN_TOPICS.flatMap((g) => g.topics).slice(0, 14)} className="my-10" />

      <section>
        <SectionTitle n="A" sub="Toque em qualquer um para abrir o kit.">Temas para puxar o fio</SectionTitle>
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

      <section className="mt-12">
        <SectionTitle n="B" sub="Kits montados à mão, com curadoria e classificação indicativa.">Kits da curadoria</SectionTitle>
        <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filtrar kits (ex.: python, vikings)" aria-label="Filtrar kits"
          className="mb-3 min-h-12 w-full max-w-xl border-2 border-white/35 bg-black px-4 text-white outline-none placeholder:text-white/40 focus:border-white" />
        <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
          <button type="button" className={pill(!cat)} onClick={() => setCat(null)}>Todos</button>
          {CATEGORIES.map((c) => <button key={c} type="button" className={pill(cat === c)} onClick={() => setCat(c)}>{c}</button>)}
        </div>
        {iList.length ? (
          <div className="grid-tiles">{iList.map((i) => <InterestTile key={i.slug} i={i} note={s.interests[i.slug] !== undefined ? "✓ seu interesse" : undefined} />)}</div>
        ) : <p className="text-sm text-white/60">Nenhum kit com esse nome. Use a busca lá em cima: ela funciona para qualquer assunto.</p>}
      </section>
    </main>
  );
}
