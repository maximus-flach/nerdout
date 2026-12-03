"use client";
import { useEffect } from "react";
import Link from "next/link";
import { getInterest, getItem, styleFor, ROLE_LABEL, type Role } from "@/lib/catalog";
import { useAppState, toggleInterest, visitInterest, lessOf } from "@/lib/store";
import { allowedItem, allowedInterest } from "@/lib/reco";
import { ItemCard } from "@/components/ItemCard";
import { InterestTile } from "@/components/Interest";
import { BackButton } from "@/components/BackButton";
import { Loading } from "@/components/Loading";

const ROLES: Role[] = ["start", "deepen", "offline"];

export function InterestView({ slug }: { slug: string }) {
  const s = useAppState();
  const i = getInterest(slug)!;
  useEffect(() => { if (s?.onboardedAt) visitInterest(slug); }, [slug, s?.onboardedAt]);
  if (!s) return <Loading />;
  const st = styleFor(i.category);
  const on = s.interests[slug] !== undefined;
  const kit = i.kit.map((k) => ({ ...k, it: getItem(k.item)! })).filter((k) => allowedItem(k.it, s));
  const hidden = i.kit.length - kit.length;
  const done = kit.filter((k) => s.items[k.it.id]?.status === "done").length;

  if (!allowedInterest(i, s))
    return (<main><BackButton /><p className="text-muted">Este interesse é recomendado a partir de {i.minAge} anos.</p></main>);

  return (
    <main>
      <BackButton />
      <div className="rise relative overflow-hidden rounded-3xl p-6" style={{ background: `linear-gradient(150deg, ${st.from}, ${st.to})` }}>
        <span className="absolute right-5 top-4 text-6xl opacity-70" aria-hidden>{st.emoji}</span>
        <p className="text-xs font-semibold uppercase tracking-wider text-white/75">{i.category} · Kit de Início</p>
        <h1 className="mt-1 max-w-[80%] text-3xl font-extrabold leading-tight text-white">{i.name}</h1>
        <p className="mt-2 text-white/90">{i.why}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => toggleInterest(slug)}
            className={`rounded-full px-4 py-2 text-sm font-bold ${on ? "bg-white/20 text-white" : "bg-verde text-bg"}`}>
            {on ? "✓ Nos meus interesses" : "+ Adicionar aos interesses"}
          </button>
          {on && <button type="button" onClick={() => lessOf(slug)} className="rounded-full bg-black/20 px-3 py-2 text-xs text-white/85">Menos disso</button>}
        </div>
        {kit.length > 0 && (
          <div className="mt-5">
            <div className="h-1.5 overflow-hidden rounded-full bg-black/25">
              <div className="h-full rounded-full bg-verde transition-all" style={{ width: `${(done / kit.length) * 100}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-white/80">{done} de {kit.length} concluídos</p>
          </div>
        )}
      </div>

      {ROLES.map((role) => {
        const list = kit.filter((k) => k.role === role);
        if (!list.length) return null;
        return (
          <section key={role} className="mt-6">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted">{ROLE_LABEL[role]}</h2>
            <div className="space-y-2">{list.map((k) => <ItemCard key={k.it.id} item={k.it} />)}</div>
          </section>
        );
      })}
      {hidden > 0 && <p className="mt-3 text-xs text-muted">{hidden} item(ns) ocultado(s) por classificação indicativa.</p>}

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-bold">Se você curtir isso, explore…</h2>
        <div className="grid grid-cols-2 gap-3">
          {i.related.map(getInterest).filter((r) => r && allowedInterest(r, s)).map((r) => <InterestTile key={r!.slug} i={r!} />)}
        </div>
      </section>

      {!s.onboardedAt && (
        <Link href="/" className="mt-8 block rounded-full bg-verde py-3.5 text-center font-bold text-bg">Montar meus Kits de Início</Link>
      )}
    </main>
  );
}
