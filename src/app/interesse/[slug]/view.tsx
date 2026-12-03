"use client";
import { useEffect } from "react";
import Link from "next/link";
import { getInterest, getItem, ROLE_LABEL, codeFor, interestIndex, type Role } from "@/lib/catalog";
import { useAppState, toggleInterest, visitInterest, lessOf } from "@/lib/store";
import { allowedItem, allowedInterest } from "@/lib/reco";
import { ItemCard } from "@/components/ItemCard";
import { InterestTile } from "@/components/Interest";
import { BackButton, Loading } from "@/components/Loading";
import { SectionTitle, Tape } from "@/components/Brand";

const ROLES: Role[] = ["start", "deepen", "offline"];

export function InterestView({ slug }: { slug: string }) {
  const s = useAppState();
  const i = getInterest(slug)!;
  useEffect(() => { if (s?.onboardedAt) visitInterest(slug); }, [slug, s?.onboardedAt]);
  if (!s) return <Loading />;
  const on = s.interests[slug] !== undefined;
  const kit = i.kit.map((k) => ({ ...k, it: getItem(k.item)! })).filter((k) => allowedItem(k.it, s));
  const hidden = i.kit.length - kit.length;
  const done = kit.filter((k) => s.items[k.it.id]?.status === "done").length;

  if (!allowedInterest(i, s))
    return (<main><BackButton /><p className="text-white/70">Este interesse é recomendado a partir de {i.minAge} anos.</p></main>);

  return (
    <main>
      <BackButton />
      <section className="rise brut-roxo relative p-5 md:p-8 lg:p-10">
        <div className="label flex justify-between text-[10px]">
          <span className="text-black">Kit de Início · Nº {interestIndex(slug)}</span>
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
        {kit.length > 0 && (
          <div className="mt-6 max-w-xl">
            <div className="flex h-3 border-2 border-white bg-black">
              <div className="h-full bg-white transition-all" style={{ width: `${(done / kit.length) * 100}%` }} />
            </div>
            <p className="label mt-1.5 text-[10px]">{done} de {kit.length} concluídos</p>
          </div>
        )}
      </section>

      {/* celular: uma coluna; tablet: em sequência; notebook: as 3 etapas lado a lado */}
      <div className="mt-12 grid gap-12 lg:grid-cols-3 lg:gap-8">
        {ROLES.map((role, idx) => {
          const list = kit.filter((k) => k.role === role);
          if (!list.length) return null;
          return (
            <section key={role}>
              <SectionTitle n={`0${idx + 1}`}>{ROLE_LABEL[role]}</SectionTitle>
              <div className="grid-items lg:!grid-cols-1">{list.map((k) => <ItemCard key={k.it.id} item={k.it} />)}</div>
            </section>
          );
        })}
      </div>
      {hidden > 0 && <p className="mt-3 text-xs text-white/50">{hidden} item(ns) ocultado(s) pela classificação indicativa.</p>}

      <section className="mt-12">
        <Link href={`/tema/?q=${encodeURIComponent(i.name.replace(/\s*\(.*\)$/, ""))}`} className="brut flex min-h-16 items-center justify-between bg-black p-4 md:p-6">
          <span><span className="label block text-roxo">Quer mais?</span><span className="display text-[24px]">Abrir o tema completo</span></span>
          <span className="display text-[28px]">→</span>
        </Link>
      </section>

      <Tape words={i.related.map((r) => getInterest(r)?.name ?? r)} className="my-12" />

      <section>
        <SectionTitle n="04">Se curtir, explore</SectionTitle>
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
