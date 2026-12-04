"use client";
/* eslint-disable @next/next/no-img-element */
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { buildKit, cachedKit, preferCatalog, type TopicKit } from "@/lib/engine";
import { useAppState, followTopic, visitTopic } from "@/lib/store";
import { allowedInterest, allowedItem } from "@/lib/reco";
import { getInterest, SECTIONS } from "@/lib/catalog";
import { SectionRail } from "@/components/SectionRail";
import { InterestTile, TopicTile } from "@/components/Interest";
import { BackButton, Loading } from "@/components/Loading";
import { SectionTitle, Glasses } from "@/components/Brand";
import { SearchBox } from "@/components/SearchBox";
import { workshopPicks } from "@/lib/workshop";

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
  if (!s || state === "loading") return <main><BackButton /><Loading label={`Montando o kit de “${q}”: buscando livros, filmes, jogos e podcasts`} /></main>;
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
  if (s.ageBand !== "18+" && kit.adult) {
    return (<main><BackButton /><h1 className="display text-[40px]">Tema indisponível</h1><p className="mt-2 text-white/70">Esse assunto não está disponível para a sua faixa de idade.</p></main>);
  }

  const following = !!s.topics[kit.title];
  const nearest = kit.nearest ? getInterest(kit.nearest) : undefined;
  const picks = kit.exactKit && nearest && allowedInterest(nearest, s) ? workshopPicks(s, nearest.slug) : [];
  const order: (keyof TopicKit["sections"])[] = SECTIONS.map((x) => x.key);
  const titles: Record<string, string> = { ...Object.fromEntries(SECTIONS.map((x) => [x.key, x.title])), read: "Comece pela leitura" };
  const sections = order.map((k) => {
    const all = (kit.sections[k] ?? []).map(preferCatalog);
    const items = k === 'activity' ? [...new Map([...picks, ...all].map(it => [it.id, it])).values()] : all;
    const ok = items.filter((it) => allowedItem(it, s) && !s.items[it.id]?.dismissed);
    return { k, items: ok, hidden: items.length - ok.length };
  });
  const hidden = sections.reduce((total, section) => total + section.hidden, 0);
  const secs = sections.filter((x) => x.items.length);

  return (
    <main>
      <BackButton />
      <section className="rise grid min-w-0 grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start lg:gap-12">
        <div className="min-w-0">
          <div className="label flex items-center gap-2 text-roxo-claro"><Glasses className="h-3 w-8" color="#8a02fc" /> Tema aberto · kit gerado de fontes abertas</div>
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
          <nav aria-label="Seções do kit" className="no-scrollbar -mx-1 mt-6 flex gap-2 overflow-x-auto px-1 md:flex-wrap">
            {secs.map((x) => (
              <a key={x.k} href={`#${x.k}`} className="label flex min-h-10 shrink-0 items-center border-2 border-white/50 px-3 text-[10px] hover:border-white">
                {x.k === "read" ? "Leitura" : SECTIONS.find((y) => y.key === x.k)!.short} <span className="ml-1.5 opacity-70">{x.items.length}</span>
              </a>
            ))}
          </nav>
        </div>
        {kit.image && (
          <figure className="brut order-first overflow-hidden bg-card2 lg:order-none">
            <img src={kit.image} alt={`Imagem ilustrativa: ${kit.title}`} className="aspect-[16/9] h-full w-full object-cover lg:aspect-[4/3]" />
          </figure>
        )}
      </section>

      {nearest && allowedInterest(nearest, s) && (
        <section className="mt-12">
          <SectionTitle n="✦" sub={kit.exactKit ? "Seleção montada à mão para este assunto." : "Para explorar um assunto mais amplo, sem misturar as recomendações dos dois temas."}>
            {kit.exactKit ? "Kit da curadoria" : "Kit relacionado da curadoria"}
          </SectionTitle>
          <div className="grid-tiles"><InterestTile i={nearest} variant="roxo" /></div>
        </section>
      )}

      <div className="mt-12 space-y-14">
        {secs.map((x, i) => (
          <SectionRail key={x.k} id={x.k} kind={x.k} n={String(i + 1).padStart(2, "0")} title={titles[x.k]} items={x.items}
            initial={x.k === "activity" ? 6 : 12} />
        ))}
      </div>
      {hidden > 0 && <p className="mt-4 text-xs text-white/50">{hidden} item(ns) ocultado(s) pela classificação indicativa ou por você.</p>}

      {kit.related.length > 0 && (
        <section className="mt-16">
          <SectionTitle sub="Cada um abre um kit novo. Não tem fim, mas também não tem feed.">Puxe o fio</SectionTitle>
          <div className="grid-tiles">{kit.related.map((t) => <TopicTile key={t} title={t} />)}</div>
        </section>
      )}

      <p className="label mt-14 text-center text-[10px] leading-relaxed text-white/60">
        Fontes: Wikipedia · Wikidata · Apple Books · Apple Podcasts · YouTube<br />Seleção automática de conteúdos reais. Nada é inventado.
      </p>
    </main>
  );
}
