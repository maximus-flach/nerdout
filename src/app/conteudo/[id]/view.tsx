"use client";
import { activityMaterials, itemBuyUrl, shopAge } from "@/lib/shop";
import { PracticeLink } from '@/components/Practice';
import { ItemMedia } from '@/components/PracticeMedia';
import Link from "next/link";
import { getItem, getInterest, KIND_LABEL, statusWords, ctaFor, ITEMS } from "@/lib/catalog";
import { useAppState, setItemStatus, rateItem, dismissItem, undismissItem, type Status } from "@/lib/store";
import { reasonFor, allowedItem } from "@/lib/reco";
import { Art, fmtNum } from "@/components/Cards";
import { SectionRail } from "@/components/SectionRail";
import { BackButton, Loading } from "@/components/Loading";
import { workshopPicks, STYLES } from "@/lib/workshop";
import { ActivityArt } from "@/components/ActivityCards";
import { shortTitle, categoryOf } from "@/lib/activities";

const PLURAL: Record<string, string> = { video: "vídeos", channel: "canais", book: "livros", film: "filmes", series: "séries", game: "jogos", podcast: "podcasts", activity: "atividades", read: "leituras" };

export function ItemView({ id }: { id: string }) {
  const s = useAppState();
  const it = getItem(id)!;
  if (!s) return <Loading />;
  const st = s.items[id];
  const w = statusWords(it.kind);
  const interests = it.interests.map(getInterest).filter(Boolean);
  const reason = reasonFor(s, it);
  const buy = itemBuyUrl(id, it.minAge ?? 18, shopAge(s.ageBand));
  const mats = it.kind === "activity" ? activityMaterials(id, shopAge(s.ageBand), it.interests[0]) : [];

  if (!allowedItem(it, s))
    return (<main><BackButton /><p className="text-white/70">Este conteúdo não está disponível para a sua faixa de idade.</p></main>);

  const STEPS: { v: Status; label: string }[] = [{ v: "saved", label: w.saved }, { v: "started", label: it.kind === "activity" && st?.status !== "started" ? "Comecei" : w.started }, { v: "done", label: w.done }];
  const more = it.kind === "activity" ? workshopPicks(s, it.interests[0], it) : ITEMS.filter((x) => x.id !== id && x.kind === it.kind && x.interests.some((i) => it.interests.includes(i)) && allowedItem(x, s)).slice(0, 12);
  const wide = it.kind === "video";
  const tall = it.kind === "book" || it.kind === "film" || it.kind === "series" || it.kind === "game";

  return (
    <main className="max-w-5xl">
      <BackButton />
      <div className={`rise grid gap-6 md:gap-10 ${wide ? "" : "grid-cols-[124px_1fr] md:grid-cols-[240px_1fr]"}`}>
        {it.kind !== "activity" && (
          <Art item={it} rounded={it.kind === "channel"}
            className={`${wide ? "aspect-video w-full max-w-3xl" : tall ? "aspect-[2/3] w-full" : "aspect-square w-full"} shadow-[6px_6px_0_#8a02fc]`} />
        )}
        {it.kind === "activity" && <div className="act-hero col-span-full w-full max-w-3xl overflow-hidden border-2 border-white shadow-[6px_6px_0_#8a02fc]"><ActivityArt item={it} /></div>}
        <div className={`min-w-0 ${it.kind === "activity" ? "col-span-full" : ""}`}>
          <p className="label text-roxo-claro">{it.kind === "activity" ? `${categoryOf(it)} · ${interests[0]?.name ?? ""}` : (it.format ?? KIND_LABEL[it.kind])}{it.year ? ` · ${it.year}` : ""}</p>
          <h1 className="display mt-2 break-words text-[34px] leading-[0.92] md:text-[56px] lg:text-[68px]">{it.kind === "activity" ? shortTitle(it) : it.title}</h1>
          {it.originalTitle && it.originalTitle !== it.title && <p className="mt-1 text-sm text-white/60">{it.originalTitle}</p>}
          {it.creator && it.kind !== "activity" && <p className="mt-1 text-sm text-white/75">{it.creator}</p>}
          <div className="label mt-3 flex flex-wrap gap-1.5 text-[10px]">
            {it.classind != null && <span className="border border-white px-1.5 py-0.5">ClassInd: {it.classind === 0 ? "Livre" : `${it.classind} anos`}</span>}
            {it.classind == null && it.kind !== "activity" && <span className="border border-white/50 px-1.5 py-0.5">Indicação NerdOut: {it.minAge}+</span>}
            {it.kind === "book" && <span className="border border-white/50 px-1.5 py-0.5">{it.hasPt ? "Em português" : "Edição em PT não encontrada"}</span>}
            {it.minutes ? <span className="border border-white/50 px-1.5 py-0.5">{it.minutes} min</span> : null}
            {it.views ? <span className="border border-white/50 px-1.5 py-0.5">{fmtNum(it.views)} visualizações</span> : null}
            {it.subs ? <span className="border border-white/50 px-1.5 py-0.5">{fmtNum(it.subs)} inscritos</span> : null}
            {it.duration && <span className="border border-white/50 px-1.5 py-0.5">◷ {it.duration}</span>}
            {it.cost && <span className="border border-white/50 px-1.5 py-0.5">{it.cost}</span>}
            {it.genres?.map((g) => <span key={g} className="border border-white/30 px-1.5 py-0.5 text-white/70">{g}</span>)}
          </div>

          {reason && <p className="mt-5 border-2 border-roxo px-4 py-3 text-sm"><span className="label mr-2 text-roxo-claro">Por quê</span>{reason}</p>}

          {/* progresso: o mais visível da página */}
          <div className="mt-5"><PracticeLink itemId={id} /></div>
          <section className="mt-5" aria-label="Seu progresso">
            <div className={`grid max-w-xl gap-2 ${STEPS.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
              {STEPS.map((x) => (
                <button key={x.v} type="button" aria-pressed={st?.status === x.v}
                  onClick={() => setItemStatus(id, st?.status === x.v ? undefined : x.v, it)}
                  className={`display min-h-14 border-2 text-[20px] transition ${st?.status === x.v ? "border-white bg-white text-black" : x.v === "done" ? "border-white bg-roxo hover:bg-white hover:text-black" : "border-white/50 hover:border-white"}`}>
                  {st?.status === x.v ? "✓ " : ""}{x.label}
                </button>
              ))}
            </div>
          </section>
          {it.kind === "activity" && <ItemMedia itemId={id} done={st?.status === "done"} />}

          {it.url && (
            <a href={it.url} target="_blank" rel="noopener noreferrer" className="brut display mt-5 inline-flex min-h-12 items-center bg-card px-6 text-[20px]">{ctaFor(it)} ↗</a>
          )}
          {buy && <a href={buy} target="_blank" rel="noopener noreferrer sponsored" data-testid="buy" className="brut-roxo display mt-5 ml-3 inline-flex min-h-12 items-center px-6 text-[20px]">🛒 Comprar ↗</a>}
          {it.olUrl && <a href={it.olUrl} target="_blank" rel="noopener noreferrer" className="label ml-3 inline-flex min-h-12 items-center text-[10px] text-white/70 underline">Open Library ↗</a>}
        </div>
      </div>

      {it.kind === "activity" && (
        <section className="painel mt-10 max-w-3xl space-y-4 p-5 md:p-7" aria-label="Como fazer">
          <h2 className="display text-[30px]">Como fazer</h2>
          <p className="text-[17px] font-semibold leading-snug md:text-[19px]">{it.title}</p>
          {it.materials && <p><b>Materiais:</b> {it.materials}</p>}
          {mats.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Materiais na Shopee" data-testid="act-materials">
              {mats.map((m, i) => (
                <li key={m.n} className="shop-card !min-h-0 !flex-none" style={{ animationDelay: `${i * 60}ms` }}>
                  <a href={m.url} target="_blank" rel="noopener noreferrer sponsored" className="label flex min-h-11 items-center gap-2 px-3 text-[11px]">🛒 {m.n} ↗</a>
                </li>
              ))}
            </ul>
          )}
          {it.description && <p className="leading-relaxed">{it.description}</p>}
          {it.activityStyle && <p className="label text-[10px]">Tipo: {STYLES[it.activityStyle]}</p>}
          {s.ageBand !== "18+" && <p className="text-sm">Combine com um responsável antes de usar ferramentas, cozinhar ou sair de casa.</p>}
          <Link href={`/ficha/?id=${encodeURIComponent(it.id)}`} className="btn-tinta">Ficha sem tela para imprimir</Link>
        </section>
      )}

      {it.description && it.kind !== "activity" && (
        <section className="mt-10 max-w-3xl">
          <p className="label mb-2 text-[10px] text-white/50">{it.kind === "book" ? "Sinopse" : it.kind === "channel" ? "Sobre o canal" : "Sobre"} · {it.source}</p>
          {it.materials && <p className="mb-2"><b>Materiais:</b> {it.materials}</p>}
          <p className="leading-relaxed text-white/85 md:text-[17px]">{it.description}</p>
        </section>
      )}

      {(st?.status === "done" || st?.status === "started") && (
        <section className="mt-8 max-w-xl border-2 border-white/40 p-4">
          <p className="label text-white/70">Foi uma boa recomendação?</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => rateItem(id, 1, it.interests)} aria-pressed={st.rating === 1}
              className={`display min-h-12 flex-1 border-2 text-[18px] ${st.rating === 1 ? "border-white bg-roxo" : "border-white/40"}`}>Curti</button>
            <button type="button" onClick={() => rateItem(id, -1, it.interests)} aria-pressed={st.rating === -1}
              className={`display min-h-12 flex-1 border-2 text-[18px] ${st.rating === -1 ? "border-white bg-white text-black" : "border-white/40"}`}>Não curti</button>
          </div>
        </section>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {interests.map((i) => (
          <Link key={i!.slug} href={`/interesse/${i!.slug}/`} className="label flex min-h-10 items-center border-2 border-white/40 px-3 text-[10px] hover:border-white">#{i!.name}</Link>
        ))}
      </div>

      {more.length > 0 && (
        <div className="mt-14"><SectionRail kind={it.kind === "read" ? "read" : (it.kind as never)} title={it.kind === "activity" ? "Próximas ideias escolhidas pela IA" : `Mais ${PLURAL[it.kind]} do mesmo tema`} items={more} initial={6} /></div>
      )}

      <div className="mt-10 max-w-xl border-t-2 border-white/15 pt-5">
        {st?.dismissed ? (
          <p className="text-sm text-white/60">Ocultado das recomendações. <button type="button" className="underline decoration-roxo decoration-2" onClick={() => undismissItem(id)}>Desfazer</button></p>
        ) : (
          <button type="button" onClick={() => dismissItem(id)} className="min-h-11 px-1 text-sm text-white/60 underline hover:text-white">Não me interessa (não mostrar mais)</button>
        )}
      </div>
      {it.imageLabel && <p className="mt-8 text-sm text-white/70">{it.imageCredit ? <a href={it.imageCredit} target="_blank" rel="noopener noreferrer" className="underline">{it.imageLabel} ↗</a> : `${it.imageLabel} · não é a capa oficial`}</p>}
      <p className="label mt-8 text-[10px] text-white/60">Fonte: {it.source}{it.ageSource ? ` · Idade: ${it.ageSource}` : ""}. O NerdOut não hospeda este conteúdo.</p>
    </main>
  );
}
