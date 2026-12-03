"use client";
import Link from "next/link";
import { getItem, getInterest, KIND_ICON, KIND_LABEL, styleFor } from "@/lib/catalog";
import { useAppState, setItemStatus, rateItem, dismissItem, undismissItem, type Status } from "@/lib/store";
import { recommend, allowedItem } from "@/lib/reco";
import { Cover } from "@/components/ItemCard";
import { BackButton } from "@/components/BackButton";
import { Loading } from "@/components/Loading";

const STEPS: { v: Status; label: string; icon: string }[] = [
  { v: "saved", label: "Salvar", icon: "🔖" },
  { v: "started", label: "Comecei", icon: "▶" },
  { v: "done", label: "Concluí", icon: "✅" },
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
    return (<main><BackButton /><p className="text-muted">Este conteúdo não está disponível para a sua faixa de idade.</p></main>);

  const cta = it.kind === "book" ? "Ver o livro na Open Library" : it.kind === "watch" ? "Saiba mais e onde assistir" : "Abrir o canal no YouTube";

  return (
    <main>
      <BackButton />
      <div className="rise flex gap-4">
        <Cover item={it} className="h-40 w-28 shrink-0 rounded-xl shadow-2xl shadow-roxo/20" />
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wider text-muted">{KIND_ICON[it.kind]} {KIND_LABEL[it.kind]}</p>
          <h1 className="mt-1 text-2xl font-extrabold leading-tight">{it.title}</h1>
          {it.originalTitle && it.originalTitle !== it.title && <p className="text-sm text-muted">{it.originalTitle}</p>}
          {it.creator && it.kind !== "activity" && <p className="mt-1 text-sm text-muted">{it.creator}{it.year ? ` · ${it.year}` : ""}</p>}
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
            {it.kind === "video" && <span className="rounded bg-verde/15 px-1.5 py-0.5 text-verde">Em português</span>}
            {it.kind === "book" && (it.hasPt ? <span className="rounded bg-verde/15 px-1.5 py-0.5 text-verde">Tem edição em português</span>
              : <span className="rounded bg-card2 px-1.5 py-0.5 text-muted">Edição em português não encontrada</span>)}
            {it.kind === "watch" && it.classindKnown && <span className="rounded bg-card2 px-1.5 py-0.5 text-muted">Classificação: {it.classind === 0 ? "Livre" : `${it.classind} anos`}</span>}
            {it.cost && <span className="rounded bg-card2 px-1.5 py-0.5 text-muted">Custo: {it.cost}</span>}
          </div>
        </div>
      </div>

      {reason && <p className="mt-5 rounded-xl border border-verde/25 bg-verde/10 px-4 py-3 text-sm text-verde">✦ {reason}</p>}
      {it.description && (
        <div className="mt-4">
          {it.kind === "book" && <p className="mb-1 text-[11px] uppercase tracking-wider text-muted">Sinopse da Open Library (no idioma original)</p>}
          <p className="leading-relaxed text-txt/90">{it.description}</p>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        {interests.map((i) => (
          <Link key={i!.slug} href={`/interesse/${i!.slug}/`} className="rounded-full border border-line bg-card px-3 py-1 text-xs">
            {styleFor(i!.category).emoji} {i!.name}
          </Link>
        ))}
      </div>

      {it.url && (
        <a href={it.url} target="_blank" rel="noopener noreferrer"
          className="mt-6 block rounded-full bg-verde py-3.5 text-center font-bold text-bg">{cta} ↗</a>
      )}

      <section className="mt-6">
        <p className="mb-2 text-sm font-semibold text-muted">Onde isso está para você?</p>
        <div className="grid grid-cols-3 gap-2">
          {STEPS.map((x) => (
            <button key={x.v} type="button" aria-pressed={st?.status === x.v}
              onClick={() => setItemStatus(id, st?.status === x.v ? undefined : x.v)}
              className={`rounded-xl border py-3 text-sm font-semibold ${st?.status === x.v ? "border-roxo bg-roxo" : "border-line bg-card"}`}>
              {x.icon} {x.label}
            </button>
          ))}
        </div>
      </section>

      {(st?.status === "done" || st?.status === "started") && (
        <section className="mt-4 rounded-2xl border border-line bg-card p-4">
          <p className="text-sm font-semibold">Foi uma boa recomendação?</p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => rateItem(id, 1, it.interests)} aria-pressed={st.rating === 1}
              className={`flex-1 rounded-xl border py-2.5 ${st.rating === 1 ? "border-verde bg-verde/20" : "border-line"}`}>👍 Curti</button>
            <button type="button" onClick={() => rateItem(id, -1, it.interests)} aria-pressed={st.rating === -1}
              className={`flex-1 rounded-xl border py-2.5 ${st.rating === -1 ? "border-red-400 bg-red-400/15" : "border-line"}`}>👎 Não curti</button>
          </div>
        </section>
      )}

      <div className="mt-6 border-t border-line pt-4 text-center">
        {st?.dismissed ? (
          <p className="text-sm text-muted">Ocultado das recomendações. <button type="button" className="text-verde underline" onClick={() => undismissItem(id)}>Desfazer</button></p>
        ) : (
          <button type="button" onClick={() => dismissItem(id)} className="text-sm text-muted underline">Não me interessa (não mostrar mais)</button>
        )}
      </div>
      <p className="mt-6 text-center text-[11px] text-muted">Fonte: {it.source}. O NerdOut não hospeda este conteúdo.</p>
    </main>
  );
}
