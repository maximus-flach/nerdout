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

  if (!q) return <main><BackButton /><h1 className="display text-[44px]">Explore qualquer assunto</h1><div className="mt-4"><SearchBox /></div></main>;
  if (!s || state === "loading") return <main><BackButton /><Loading label={`Montando o kit de “${q}”`} /></main>;
  if (state !== "ok" || !kit) {
    return (
      <main>
        <BackButton />
        <h1 className="display text-[44px]">Nada encontrado</h1>
        <p className="mt-2 text-white/70">{state === "error" ? "Sem conexão com as fontes agora. Tente de novo em instantes." : `Não achei “${q}” na Wikipedia em português. Tente outra palavra.`}</p>
        <div className="mt-5"><SearchBox initial={q} /></div>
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
      <section className="rise">
        <div className="label flex items-center gap-2 text-roxo"><Glasses className="h-3 w-8" color="#8a02fc" /> Tema aberto · kit gerado de fontes abertas</div>
        <h1 className="display mt-2 break-words text-[60px] leading-[0.86]">{kit.title}</h1>
        {kit.image && (
          <div className="duo brut mt-5 aspect-[16/10] w-full"><img src={kit.image} alt="" /></div>
        )}
        <p className="mt-5 line-clamp-6 leading-relaxed text-white/85">{kit.extract}</p>
        <div className="mt-5 flex gap-3">
          <button type="button" onClick={() => followTopic(kit.title, kit.qid, !following)}
            className={`${following ? "brut bg-black" : "brut-roxo"} display flex-1 py-3 text-[20px]`}>
            {following ? "✓ Nos meus temas" : "+ Seguir este tema"}
          </button>
        </div>
        {kit.alternatives.length > 0 && (
          <p className="mt-3 text-[13px] text-white/60">Não era isso? {kit.alternatives.map((a, i) => (
            <a key={a} href={`?q=${encodeURIComponent(a)}`} className="text-white underline decoration-roxo decoration-2 underline-offset-2">{a}{i < kit.alternatives.length - 1 ? ", " : ""}</a>
          ))}</p>
        )}
      </section>

      {curated.length > 0 && (
        <section className="mt-10">
          <SectionTitle n="00" sub="Este assunto também tem um kit montado à mão pela curadoria.">Kit da curadoria</SectionTitle>
          <div className="grid grid-cols-2 gap-4">{curated.map((i) => <InterestTile key={i.slug} i={i} variant="roxo" />)}</div>
        </section>
      )}

      {start.length > 0 && (
        <section className="mt-10">
          <SectionTitle n="01">Comece</SectionTitle>
          <div className="space-y-3">{start.map((it) => <ItemCard key={it.id} item={it} external />)}</div>
        </section>
      )}
      {deepen.length > 0 && (
        <section className="mt-10">
          <SectionTitle n="02" sub="Livros, filmes, séries, jogos e podcasts encontrados nas fontes.">Aprofunde</SectionTitle>
          <div className="space-y-3">{deepen.map((it) => <ItemCard key={it.id} item={it} external />)}</div>
        </section>
      )}
      {offline.length > 0 && (
        <section className="mt-10">
          <SectionTitle n="03">Faça fora da tela</SectionTitle>
          <div className="space-y-3">{offline.map((it) => <ItemCard key={it.id} item={it} external />)}</div>
        </section>
      )}
      {hidden > 0 && <p className="mt-4 text-xs text-white/50">{hidden} item(ns) ocultado(s) pela classificação indicativa ou por você.</p>}

      {kit.related.length > 0 && (
        <section className="mt-12">
          <SectionTitle n="04" sub="Cada um abre um kit novo. Não tem fim, mas também não tem feed.">Puxe o fio</SectionTitle>
          <div className="grid grid-cols-2 gap-4">{kit.related.map((t) => <TopicTile key={t} title={t} />)}</div>
        </section>
      )}

      <p className="label mt-12 text-center text-[10px] leading-relaxed text-white/40">
        Fontes: Wikipedia · Wikidata · Open Library · Apple Podcasts · YouTube<br />Seleção automática de conteúdos reais. Nada é inventado.
      </p>
    </main>
  );
}
