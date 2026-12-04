"use client";
import { useEffect } from "react";
import Link from "next/link";
import { getInterest, getItem, codeFor, interestIndex, SECTIONS } from "@/lib/catalog";
import { useAppState, toggleInterest, visitInterest, lessOf } from "@/lib/store";
import { allowedItem, allowedInterest } from "@/lib/reco";
import { SectionRail } from "@/components/SectionRail";
import { InterestTile } from "@/components/Interest";
import { BackButton, Loading } from "@/components/Loading";
import { SectionTitle, Tape } from "@/components/Brand";
import { workshopPicks } from "@/lib/workshop";

export function InterestView({ slug }: { slug: string }) {
  const s = useAppState();
  const i = getInterest(slug)!;
  useEffect(() => { if (s?.onboardedAt) visitInterest(slug); }, [slug, s?.onboardedAt]);
  if (!s) return <Loading />;
  if (!allowedInterest(i, s))
    return (<main><BackButton /><p className="text-white/70">Este interesse é recomendado a partir de {i.minAge} anos.</p></main>);

  const on = s.interests[slug] !== undefined;
  const secs = SECTIONS.map((x) => {
    const all = (i.sections[x.key] ?? []).map(getItem).filter(Boolean);
    const ok = all.filter((it) => allowedItem(it!, s) && !s.items[it!.id]?.dismissed);
    return { ...x, items: ok.map((it) => it!), hidden: all.length - ok.length };
  }).filter((x) => x.items.length);
  const ids = secs.flatMap((x) => x.items.map((it) => it.id));
  const done = ids.filter((id) => s.items[id]?.status === "done").length;
  const started = ids.filter((id) => s.items[id]?.status === "started").length;
  const hidden = secs.reduce((a, x) => a + x.hidden, 0);
  const picks = workshopPicks(s, slug);

  return (
    <main>
      <BackButton />
      <section className="rise brut-roxo relative p-5 md:p-8 lg:p-10">
        <div className="label flex justify-between text-[10px]">
          <span className="text-white">Kit de Início · Nº {interestIndex(slug)}</span>
          <span>{codeFor(i.category)} / {i.category}</span>
        </div>
        <h1 className="display mt-4 text-[56px] leading-[0.86] md:text-[84px] lg:text-[104px]">{i.name}</h1>
        <p className="mt-3 max-w-[60ch] text-[17px] leading-snug md:text-[20px]">{i.why}</p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => toggleInterest(slug)}
            className={`display min-h-12 border-2 border-white px-5 text-[18px] ${on ? "bg-black text-white" : "bg-white text-black"}`}>
            {on ? "✓ Nos meus interesses" : "+ Adicionar aos interesses"}
          </button>
          {on && <button type="button" onClick={() => lessOf(slug)} className="label min-h-12 border-2 border-white/60 px-4 text-[10px]">Menos disso</button>}
        </div>
        <div className="mt-6 max-w-xl">
          <div className="flex h-3 border-2 border-white bg-black">
            <div className="h-full bg-white transition-all" style={{ width: `${ids.length ? (done / ids.length) * 100 : 0}%` }} />
          </div>
          <p className="label mt-1.5 text-[10px]">{done} feitos · {started} em andamento · {ids.length} no kit</p>
        </div>
        {/* atalhos para as seções */}
        <nav aria-label="Seções do kit" className="no-scrollbar -mx-1 mt-6 flex gap-2 overflow-x-auto px-1 md:flex-wrap">
          {secs.map((x) => (
            <a key={x.key} href={`#${x.key}`} className="label flex min-h-10 shrink-0 items-center border-2 border-white/70 bg-black/30 px-3 text-[10px] hover:bg-black">
              {x.short} <span className="ml-1.5 opacity-70">{x.items.length}</span>
            </a>
          ))}
        </nav>
      </section>

      {picks.length > 0 && <section className="mt-10"><SectionRail kind="activity" title="Seleção de IA para começar" sub="Atividades deste tema, ordenadas por afinidade e variedade." items={picks} initial={3} /></section>}
      <div className="mt-12 space-y-14">
        {secs.map((x, idx) => (
          <SectionRail key={x.key} id={x.key} kind={x.key} n={String(idx + 1).padStart(2, "0")} title={x.title} items={x.items}
            initial={x.key === "activity" ? 6 : x.key === "video" ? 6 : 12} />
        ))}
      </div>
      {hidden > 0 && <p className="mt-4 text-xs text-white/50">{hidden} item(ns) ocultado(s) pela classificação indicativa ou por você.</p>}

      <section className="mt-14">
        <Link href={`/trilha/?tema=${slug}`} className="brut-roxo inline-flex min-h-12 items-center px-5">Começar uma trilha introdutória →</Link>
      </section>
      <section className="mt-14">
        <Link href={`/tema/?q=${encodeURIComponent(i.name.replace(/\s*\(.*\)$/, ""))}`} className="brut flex min-h-16 items-center justify-between bg-black p-4 md:p-6">
          <span><span className="label block text-roxo-claro">Quer ainda mais?</span><span className="display text-[24px]">Abrir o tema completo</span></span>
          <span className="display text-[28px]">→</span>
        </Link>
      </section>

      <Tape words={i.related.map((r) => getInterest(r)?.name ?? r)} className="my-12" />

      <section>
        <SectionTitle>Se curtir, explore</SectionTitle>
        <div className="grid-tiles">
          {i.related.map(getInterest).filter((r) => r && allowedInterest(r, s)).map((r) => <InterestTile key={r!.slug} i={r!} />)}
        </div>
      </section>

      {!s.onboardedAt && (
        <Link href="/" className="brut-roxo display mx-auto mt-12 block max-w-md py-4 text-center text-[22px]">Montar meus kits →</Link>
      )}
    </main>
  );
}
