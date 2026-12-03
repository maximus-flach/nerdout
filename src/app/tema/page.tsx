"use client";
/* eslint-disable @next/next/no-img-element */
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { buildKit, cachedKit, type TopicKit } from "@/lib/engine";
import { useAppState, followTopic, visitTopic } from "@/lib/store";
import { allowedItem } from "@/lib/reco";
import { searchInterests } from "@/lib/catalog";
import { ItemCard } from "@/components/ItemCard";
import { InterestTile, TopicTile } from "@/components/Interest";
import { BackButton, Loading } from "@/components/Loading";
import { SectionTitle, Glasses } from "@/components/Brand";
import { SearchBox } from "@/components/SearchBox";

export default function TemaPage() {
  return <Suspense fallback={<Loading label="Montando o kit" />}><Tema /></Suspense>;
}

function Tema() {
  const q = useSearchParams().get("q")?.trim() ?? "";
  const s = useAppState();
  const [res, setRes] = useState<{ q: string; kit: TopicKit | null; status: "ok" | "empty" | "error" } | null>(null);

  useEffect(() => {
    let alive = true;
    if (!q || cachedKit(q)) return;
    buildKit(q).then((k) => { if (alive) setRes({ q, kit: k, status: k ? "ok" : "empty" }); })
      .catch(() => { if (alive) setRes({ q, kit: null, status: "error" }); });
    return () => { alive = false; };
  }, [q]);

  const cached = q ? cachedKit(q) : null;
  const kit = cached ?? (res?.q === q ? res.kit : null);
  const state = cached ? "ok" : res?.q === q ? res.status : "loading";

  useEffect(() => { if (kit && s?.onboardedAt) visitTopic(kit.title); }, [kit?.title, s?.onboardedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!q) return <main><BackButton /><h1 className="display text-[44px] md:text-[72px]">Explore qualquer assunto</h1><div className="mt-4 max-w-2xl"><SearchBox /></div></main>;
  if (!s || state === "loading") return <main><BackButton /><Loading label={`Montando o kit de “${q}”`} /></main>;
  if (state !== "ok" || !kit) {
    return (
      <main>
        <BackButton />
        <h1 className="display text-[44px]">Nada encontrado</h1>
        <p className="mt-2 text-white/70">{state === "error" ? "Sem conexão com as fontes agora. Tente de novo em instantes." : `Não achei “${q}” na Wikipedia em português. Tente outra palavra.`}</p>
        <div className="mt-5 max-w-2xl"><SearchBox initial={q} /></div>
      </main>
    );
  }

  const minor = s.ageBand !== "18+";
  if (minor && kit.adult) {
    return (<main><BackButton /><h1 className="display text-[40px]">Tema indisponível</h1><p className="mt-2 text-white/70">Esse assunto não está disponível para a sua faixa de idade.</p></main>);
  }

  const following = !!s.topics[kit.title];
  const visible = kit.items.filter((it) => allowedItem(it, s) && !s.items[it.id]?.dismissed);
  const hidden = kit.items.length - visible.length;
  const start = visible.filter((i) => i.role === "start");
  const deepen = visible.filter((i) => i.role === "deepen");
  const offline = visible.filter((i) => i.role === "offline");
  const curated = searchInterests(kit.title).slice(0, 2);

  return (
    <main>
      <BackButton />
      <section className="rise grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-start lg:gap-12">
        <div>
          <div className="label flex items-center gap-2 text-roxo"><Glasses className="h-3 w-8" color="#8a02fc" /> Tema aberto · kit gerado de fontes abertas</div>
          <h1 className="display mt-2 break-words text-[56px] leading-[0.86] md:text-[80px] lg:text-[96px]">{kit.title}</h1>
          <p className="mt-5 line-clamp-6 max-w-[65ch] leading-relaxed text-white/85 md:text-[17px]">{kit.extract}</p>
          <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
            <button type="button" onClick={() => followTopic(kit.title, kit.qid, !following)}
              className={`${following ? "brut bg-black" : "brut-roxo"} display min-h-12 flex-1 px-6 py-3 text-[20px] md:flex-none`}>
              {following ? "✓ Nos meus temas" : "+ Seguir este tema"}
            </button>
            <a href={kit.url} target="_blank" rel="noopener noreferrer" className="label flex min-h-12 items-center justify-center border-2 border-white/40 px-4 hover:border-white">Ler na Wikipedia ↗</a>
          </div>
          {kit.alternatives.length > 0 && (
            <p className="mt-4 text-[13px] text-white/60">Não era isso? {kit.alternatives.map((a, i) => (
              <a key={a} href={`?q=${encodeURIComponent(a)}`} className="text-white underline decoration-roxo decoration-2 underline-offset-2">{a}{i < kit.alternatives.length - 1 ? ", " : ""}</a>
            ))}</p>
          )}
        </div>
        {kit.image && (
          <figure className="brut order-first overflow-hidden bg-card2 lg:order-none">
            <img src={kit.image} alt={`Imagem ilustrativa: ${kit.title}`} className="aspect-[16/9] h-full w-full object-cover lg:aspect-[4/3]" />
          </figure>
        )}
      </section>

      {curated.length > 0 && (
        <section className="mt-12">
          <SectionTitle n="00" sub="Este assunto também tem um kit montado à mão pela curadoria.">Kit da curadoria</SectionTitle>
          <div className="grid-tiles">{curated.map((i) => <InterestTile key={i.slug} i={i} variant="roxo" />)}</div>
        </section>
      )}

      <div className="mt-12 grid gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="space-y-12 lg:col-span-8">
          {start.length > 0 && (
            <section>
              <SectionTitle n="01">Comece</SectionTitle>
              <div className="grid-items">{start.map((it) => <ItemCard key={it.id} item={it} external />)}</div>
            </section>
          )}
          {deepen.length > 0 && (
            <section>
              <SectionTitle n="02" sub="Livros, filmes, séries, jogos e podcasts encontrados nas fontes.">Aprofunde</SectionTitle>
              <div className="grid-items">{deepen.map((it) => <ItemCard key={it.id} item={it} external />)}</div>
            </section>
          )}
        </div>
        <aside className="lg:col-span-4">
          {offline.length > 0 && (
            <section>
              <SectionTitle n="03">Faça fora da tela</SectionTitle>
              <div className="grid-items lg:!grid-cols-1">{offline.map((it) => <ItemCard key={it.id} item={it} external />)}</div>
            </section>
          )}
          {hidden > 0 && <p className="mt-4 text-xs text-white/50">{hidden} item(ns) ocultado(s) pela classificação indicativa ou por você.</p>}
        </aside>
      </div>

      {kit.related.length > 0 && (
        <section className="mt-16">
          <SectionTitle n="04" sub="Cada um abre um kit novo. Não tem fim, mas também não tem feed.">Puxe o fio</SectionTitle>
          <div className="grid-tiles">{kit.related.map((t) => <TopicTile key={t} title={t} />)}</div>
        </section>
      )}

      <p className="label mt-14 text-center text-[10px] leading-relaxed text-white/40">
        Fontes: Wikipedia · Wikidata · Open Library · Apple Podcasts · YouTube<br />Seleção automática de conteúdos reais. Nada é inventado.
      </p>
    </main>
  );
}
