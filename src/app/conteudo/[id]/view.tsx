"use client";
import Link from "next/link";
import { getItem, getInterest, KIND_ICON, KIND_LABEL } from "@/lib/catalog";
import { useAppState, setItemStatus, rateItem, dismissItem, undismissItem, type Status } from "@/lib/store";
import { recommend, allowedItem } from "@/lib/reco";
import { Cover } from "@/components/ItemCard";
import { BackButton, Loading } from "@/components/Loading";

const STEPS: { v: Status; label: string }[] = [
  { v: "saved", label: "Salvar" },
  { v: "started", label: "Comecei" },
  { v: "done", label: "Concluí" },
];

export function ItemView({ id }: { id: string }) {
  const s = useAppState();
  const it = getItem(id)!;
  if (!s) return <Loading />;
  const st = s.items[id];
  const interests = it.interests.map(getInterest).filter(Boolean);
  const reason = recommend(s, { limit: 999 }).find((r) => r.item.id === id)?.reason
    ?? (interests[0] ? `Faz parte do Kit de Início de ${interests[0]!.name}` : "");

  if (!allowedItem(it, s))
    return (<main><BackButton /><p className="text-white/70">Este conteúdo não está disponível para a sua faixa de idade.</p></main>);

  const cta = it.kind === "book" ? "Ver o livro" : it.kind === "watch" ? "Saiba mais e onde assistir" : "Abrir o canal";

  return (
    <main className="max-w-4xl">
      <BackButton />
      <div className="rise flex gap-5 md:gap-10">
        <Cover item={it} className="h-44 w-[124px] shrink-0 shadow-[6px_6px_0_#8a02fc] md:h-[300px] md:w-[210px]" />
        <div className="min-w-0 pt-1 md:pt-4">
          <p className="label text-roxo">{KIND_ICON[it.kind]} {KIND_LABEL[it.kind]}</p>
          <h1 className="display mt-2 break-words text-[38px] leading-[0.9] md:text-[60px] lg:text-[72px]">{it.title}</h1>
          {it.originalTitle && it.originalTitle !== it.title && <p className="mt-1 text-sm text-white/60">{it.originalTitle}</p>}
          {it.creator && it.kind !== "activity" && <p className="mt-1 text-sm text-white/70">{it.creator}{it.year ? ` · ${it.year}` : ""}</p>}
          <div className="label mt-3 flex flex-wrap gap-1.5 text-[10px]">
            {it.kind === "video" && <span className="border border-white px-1.5 py-0.5">Em português</span>}
            {it.kind === "book" && <span className="border border-white/50 px-1.5 py-0.5">{it.hasPt ? "Tem edição em PT" : "Edição PT não encontrada"}</span>}
            {it.kind === "watch" && it.classindKnown && <span className="border border-white/50 px-1.5 py-0.5">{it.classind === 0 ? "Livre" : `${it.classind} anos`}</span>}
            {it.cost && <span className="border border-white/50 px-1.5 py-0.5">Custo {it.cost}</span>}
          </div>
        </div>
      </div>

      {reason && <p className="mt-6 border-2 border-roxo px-4 py-3 text-sm"><span className="label mr-2 text-roxo">Por quê</span>{reason}</p>}
      {it.description && (
        <div className="mt-5">
          {it.kind === "book" && <p className="label mb-1 text-[10px] text-white/50">Sinopse da Open Library (idioma original)</p>}
          <p className="max-w-[65ch] leading-relaxed text-white/85 md:text-[17px]">{it.description}</p>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        {interests.map((i) => (
          <Link key={i!.slug} href={`/interesse/${i!.slug}/`} className="label flex min-h-10 items-center border-2 border-white/40 px-3 text-[10px] hover:border-white">#{i!.name}</Link>
        ))}
      </div>

      {it.url && (
        <a href={it.url} target="_blank" rel="noopener noreferrer" className="brut-roxo display mt-7 block py-4 text-center text-[22px] md:inline-block md:px-10">{cta} ↗</a>
      )}

      <section className="mt-8">
        <p className="label mb-2 text-white/60">Onde isso está para você?</p>
        <div className="grid max-w-xl grid-cols-3 gap-2">
          {STEPS.map((x) => (
            <button key={x.v} type="button" aria-pressed={st?.status === x.v}
              onClick={() => setItemStatus(id, st?.status === x.v ? undefined : x.v)}
              className={`display min-h-12 border-2 text-[18px] transition ${st?.status === x.v ? "border-white bg-white text-black" : "border-white/40 hover:border-white"}`}>
              {x.label}
            </button>
          ))}
        </div>
      </section>

      {(st?.status === "done" || st?.status === "started") && (
        <section className="mt-4 max-w-xl border-2 border-white/40 p-4">
          <p className="label text-white/70">Foi uma boa recomendação?</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => rateItem(id, 1, it.interests)} aria-pressed={st.rating === 1}
              className={`display min-h-12 flex-1 border-2 text-[18px] ${st.rating === 1 ? "border-white bg-roxo" : "border-white/40"}`}>Curti</button>
            <button type="button" onClick={() => rateItem(id, -1, it.interests)} aria-pressed={st.rating === -1}
              className={`display min-h-12 flex-1 border-2 text-[18px] ${st.rating === -1 ? "border-white bg-white text-black" : "border-white/40"}`}>Não curti</button>
          </div>
        </section>
      )}

      <div className="mt-8 max-w-xl border-t-2 border-white/15 pt-5 text-center md:text-left">
        {st?.dismissed ? (
          <p className="text-sm text-white/60">Ocultado das recomendações. <button type="button" className="underline decoration-roxo decoration-2" onClick={() => undismissItem(id)}>Desfazer</button></p>
        ) : (
          <button type="button" onClick={() => dismissItem(id)} className="min-h-11 px-2 text-sm text-white/60 underline hover:text-white">Não me interessa (não mostrar mais)</button>
        )}
      </div>
      <p className="label mt-8 text-center text-[10px] text-white/40">Fonte: {it.source}. O NerdOut não hospeda este conteúdo.</p>
    </main>
  );
}
