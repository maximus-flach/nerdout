"use client";
import { useEffect, type CSSProperties } from "react";
import Link from "next/link";
import Image from "next/image";
import { interestMedia } from "@/lib/editorial-media";
import { getInterest, getItem, interestIndex, statusWords, KIND_LABEL, SECTIONS, type Item, type Kind } from "@/lib/catalog";
import { useAppState, toggleInterest, visitInterest, lessOf } from "@/lib/store";
import { allowedItem, allowedInterest, coverItems } from "@/lib/reco";
import { Art } from "@/components/Cards";
import { SectionRail } from "@/components/SectionRail";
import { InterestTile } from "@/components/Interest";
import { BackButton, Loading } from "@/components/Loading";
import { SectionTitle } from "@/components/Brand";
import { KitShop } from "@/components/KitShop";
import { Obj3D } from "@/components/Obj3D";
import { categoryObj } from "@/lib/objetos";
import { workshopPicks } from "@/lib/workshop";

/** inclinação e desnível de cada capa da colagem */
const TILT = [[-7, 10], [4, -4], [-3, 8], [7, -2]];

/** largura (em "em") da maior palavra do nome, na fonte display em caixa alta; o título usa a largura real da coluna (cqi) */
function wordEm(name: string): number {
  const em = (w: string) => [...w.toUpperCase()].reduce((t, ch) => t + (/[MW]/.test(ch) ? 0.75 : /[IJ1]/.test(ch) ? 0.32 : 0.5), 0) * 1.04;
  return Math.max(...name.split(/\s+/).map(em), 1);
}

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
  const covers = coverItems(i, s, 4);
  const items = secs.flatMap((x) => x.items);
  const firstOf = (...kinds: Kind[]) => {
    const list = items.filter((it) => kinds.includes(it.kind));
    return list.find((it) => it.image && !it.image.startsWith("art/")) ?? list[0];
  };
  const steps = [
    { title: "Desperte a curiosidade", item: firstOf("video", "film", "series", "podcast") ?? firstOf("read") },
    { title: "Faça com as mãos", item: picks[0] ?? firstOf("activity") },
    { title: "Vá mais fundo", item: firstOf("book", "game") },
  ].filter((x): x is { title: string; item: Item } => !!x.item);

  return (
    <main>
      <BackButton />
      {interestMedia(slug) && <div className="rise kit-hero-photo brut"><Image alt="" src={interestMedia(slug)!} width={1280} height={720} priority /></div>}
      <section className="rise brut-roxo relative p-5 md:p-8 lg:p-10">
        <div className="label flex justify-between text-[10px]">
          <span className="text-white">Kit de Início · Nº {interestIndex(slug)}</span>
          <span className="inline-flex items-center gap-1.5"><Obj3D name={categoryObj(i.category)} size={28} />{i.category}</span>
        </div>
        <div className={covers.length ? "grid min-w-0 items-center gap-x-10 lg:grid-cols-2" : ""}>
        <div className="min-w-0 [container-type:inline-size]">
        <h1 className="display mt-4 text-[length:min(56px,calc(100cqi/var(--w)))] leading-[0.86] md:text-[length:min(84px,calc(100cqi/var(--w)))] lg:text-[length:min(104px,calc(100cqi/var(--w)))]" style={{ "--w": wordEm(i.name) } as CSSProperties}>{i.name}</h1>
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
        </div>
        {covers.length > 0 && (
          <div role="group" aria-label="Destaques do kit" className="collage mt-6 min-w-0 lg:mt-0">
            {covers.map((it, n) => (
              <Link key={it.id} href={`/conteudo/${it.id}/`} aria-label={`${KIND_LABEL[it.kind]}: ${it.title}`} style={{ "--i": n, "--r": `${TILT[n][0]}deg`, "--dy": `${TILT[n][1]}px` } as CSSProperties}>
                <Art item={it} className="aspect-[2/3] w-full shadow-[0_10px_24px_rgb(29_24_48/.45)]" />
              </Link>
            ))}
          </div>
        )}
        </div>
        {/* atalhos para as seções */}
        <nav aria-label="Seções do kit" className="no-scrollbar -mx-1 mt-6 flex gap-2 overflow-x-auto px-1 md:flex-wrap">
          {secs.map((x) => (
            <a key={x.key} href={`#${x.key}`} className="label flex min-h-10 shrink-0 items-center border-2 border-white/70 bg-black/30 px-3 text-[10px] hover:bg-card">
              {x.short} <span className="ml-1.5 opacity-70">{x.items.length}</span>
            </a>
          ))}
        </nav>
      </section>

      {steps.length > 0 && (
        <section aria-label="Primeiros passos" className="painel mt-10 p-5 md:p-8">
          <h2 className="display text-[34px] md:text-[48px]">Primeiros passos</h2>
          <ol className="mt-5 grid gap-6 md:grid-cols-3">
            {steps.map(({ title, item }, n) => (
              <li key={item.id} className="rise" style={{ animationDelay: `${n * 0.12}s` }}>
                <Link href={`/conteudo/${item.id}/`} className="group grid h-full grid-cols-[112px_1fr] gap-x-4 md:grid-cols-1 md:content-start">
                  <Art item={item} className="aspect-square w-full transition group-hover:-translate-y-1 md:aspect-[16/10]" />
                  <div className="min-w-0 md:mt-3">
                    <p className="display text-[22px] text-roxo">{n + 1}. {title}</p>
                    <p className="mt-1 line-clamp-3 font-semibold leading-snug group-hover:underline">{item.title}</p>
                    <p className="mt-1 text-sm">{s.items[item.id]?.status === "done" ? `✓ ${statusWords(item.kind).done}` : [KIND_LABEL[item.kind], item.duration ?? (item.minutes ? `${item.minutes} min` : "")].filter(Boolean).join(" · ")}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/trilha/?tema=${slug}`} className="btn-tinta cheio">Seguir a trilha introdutória</Link>
            <Link href={`/mapa/?foco=${slug}`} className="btn-tinta">Ver no mapa de interesses</Link>
          </div>
        </section>
      )}

      <KitShop slug={slug} ageBand={s.ageBand} name={i.name} />
      {picks.length > 0 && <section className="mt-10"><SectionRail kind="activity" title="Seleção de IA para começar" sub="Atividades deste tema, ordenadas por afinidade e variedade." items={picks} initial={3} /></section>}
      <div className="mt-12 space-y-14">
        {secs.map((x, idx) => (
          <SectionRail key={x.key} id={x.key} kind={x.key} n={String(idx + 1).padStart(2, "0")} title={x.title} items={x.items}
            initial={x.key === "activity" ? 6 : x.key === "video" ? 6 : 12} />
        ))}
      </div>
      {hidden > 0 && <p className="mt-4 text-xs text-white/50">{hidden} item(ns) ocultado(s) pela classificação indicativa ou por você.</p>}

      <section className="mt-14">
        <Link href={`/tema/?q=${encodeURIComponent(i.name.replace(/\s*\(.*\)$/, ""))}`} className="brut flex min-h-16 items-center justify-between bg-card p-4 md:p-6">
          <span><span className="label block text-roxo-claro">Quer ainda mais?</span><span className="display text-[24px]">Abrir o tema completo</span></span>
          <span className="display text-[28px]">→</span>
        </Link>
      </section>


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
