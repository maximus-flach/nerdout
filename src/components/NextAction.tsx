"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { activityEditorialMedia, interestMedia } from "@/lib/editorial-media";
import { COMMITMENTS } from "@/lib/personalization";
import { DEFAULT_CONTEXT, journeyDays, suggestActions, universeMap, type ActionContext, type ActionSuggestion } from "@/lib/next-action";
import { setState, useAppState, type State } from "@/lib/store";

const link = "inline-flex min-h-11 items-center rounded-lg bg-roxo px-4 py-2 font-semibold text-white";
const compact = "min-h-10 rounded-lg border border-white/30 px-3 py-1.5 text-sm aria-pressed:border-roxo-claro aria-pressed:bg-roxo";

export function Suggestion({ suggestion: { item, minutes, reason }, onStart, startLabel = "Abrir e começar" }: {
  suggestion: ActionSuggestion; onStart?: (at: number) => void; startLabel?: string;
}) {
  const editorial = activityEditorialMedia(item.id);
  const image = editorial ? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/${editorial.path}` : item.image?.startsWith("http") ? item.image : item.interests.map(interestMedia).find(Boolean);
  return <article className="flex min-w-0 flex-col items-start gap-2 overflow-hidden rounded-xl border border-white/20 bg-card2 p-4">
    {image && <Image unoptimized src={image} alt="" width={640} height={360} className="mb-2 aspect-[16/9] w-full rounded-lg object-cover" />}
    <h3 className="font-bold leading-tight">{item.title}</h3>
    <p className="text-sm text-white/80">{minutes} min estimados · {item.cost ?? "Custo não informado"}</p>
    {item.kind === "activity" && <p className="text-sm">Materiais: {item.materials || ({ "act-poesia-1": "Um poema e alguém para ouvir", "act-primeiros-socorros-2": "Papel, caneta e fita para afixar" } as Record<string, string>)[item.id] || "Consulte as instruções"}</p>}
    <p className="mb-1 text-sm text-white/80">{reason}</p>
    {onStart ? <button className={link} onClick={() => onStart(Date.now())}>{startLabel}</button> : <Link className={link} href={`/conteudo/${item.id}/`}>{startLabel}</Link>}
  </article>;
}

export function UniverseLinks({ map, onOpen }: { map: ReturnType<typeof universeMap>; onOpen?: (at: number) => void }) {
  const beforeNavigate = onOpen ? () => onOpen(Date.now()) : undefined;
  return <section aria-label="Seu mapa de interesses" className="rounded-xl border border-white/20 bg-card p-4">
    <h2 className="display text-2xl">Seu mapa de interesses</h2>
    <div className="relative mt-4 overflow-hidden rounded-xl bg-bg/60 px-3 py-5">
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 600 260" preserveAspectRatio="none" aria-hidden><path d="M300 55 Q300 145 150 195 M300 55 Q300 145 450 195" stroke="#b66dff" strokeWidth="2" strokeDasharray="5 7" fill="none" /></svg>
      <div className="relative flex flex-wrap justify-center gap-2">{map.chosen.map((item) => <Link key={item.slug} href={`/interesse/${item.slug}/`} onNavigate={beforeNavigate} className="flex items-center gap-2 rounded-full border-2 border-roxo-claro bg-card px-3 py-2 text-sm">{interestMedia(item.slug) && <Image src={interestMedia(item.slug)!} width={40} height={40} alt="" className="h-10 w-10 rounded-full object-cover" />}<span>{item.name}</span></Link>)}</div>
      <ul className="relative mt-12 grid grid-cols-2 gap-3">{map.related.map((item) => <li key={item.slug} className="overflow-hidden rounded-xl border border-white/20 bg-card2 text-sm">
        <Link className="block" href={`/interesse/${item.slug}/`} onNavigate={beforeNavigate}>
          {interestMedia(item.slug) && <Image src={interestMedia(item.slug)!} width={320} height={180} alt="" className="aspect-[16/9] w-full object-cover" />}
          <span className="block p-3 font-semibold">{item.from} → {item.name}</span>
        </Link>
        <p className="px-3 pb-3 text-white/75">{item.why}</p>
      </li>)}</ul>
    </div>
    <Link className="mt-2 inline-flex min-h-11 items-center underline" href={map.chosen[0] ? `/mapa/?foco=${map.chosen[0].slug}` : "/mapa/"} onNavigate={beforeNavigate}>Abrir mapa completo</Link>
  </section>;
}

function Choices<T extends string | number>({ title, values, selected, choose }: {
  title: string; values: readonly (readonly [T, string])[]; selected: T; choose: (value: T) => void;
}) {
  return <fieldset>
    <legend className="mb-1.5 text-sm font-semibold text-white/85">{title}</legend>
    <div className="flex flex-wrap gap-1.5">{values.map(([value, label]) => <button key={value} type="button" className={compact} aria-pressed={value === selected} onClick={() => choose(value)}>{label}</button>)}</div>
  </fieldset>;
}

export function AntiBoredom({ state }: { state: State }) {
  const available = state.personalization?.dailyMinutes;
  const [context, setContext] = useState<ActionContext>({ ...DEFAULT_CONTEXT, minutes: typeof available === "number" ? available : available === "open" ? 60 : 15 });
  const [round, setRound] = useState<ActionContext | null>(null);
  const suggestions = round ? suggestActions(state, round) : [];
  function change<K extends keyof ActionContext>(key: K, value: ActionContext[K]) {
    setContext({ ...context, [key]: value });
    setRound(null);
  }
  return <section aria-labelledby="anti-boredom" className="min-w-0 rounded-2xl border border-roxo-claro/60 bg-card p-4 md:p-7">
    <h2 id="anti-boredom" className="display text-4xl text-roxo-claro">O que cabe agora?</h2>
    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <Choices title="Tempo" values={[[5,"5 min"],[15,"15 min"],[30,"30 min"],[60,"60 min"]]} selected={context.minutes} choose={(value) => change("minutes", value)} />
      <Choices title="Energia" values={[["any","Qualquer"],["low","Leve"],["high","Ativa"]]} selected={context.energy} choose={(value) => change("energy", value)} />
      <Choices title="Ambiente" values={[["any","Tanto faz"],["digital","Digital"],["offscreen","Fora da tela"]]} selected={context.mode} choose={(value) => change("mode", value)} />
      <Choices title="Orçamento" values={[["any","Qualquer"],["zero","R$ 0"],["small","Até R$ 20"]]} selected={context.budget} choose={(value) => change("budget", value)} />
      <Choices title="O que fazer" values={[["new","Experimentar"],["continue","Continuar"]]} selected={context.intent} choose={(value) => change("intent", value)} />
    </div>
    <button className={`${link} mt-4`} type="button" onClick={() => setRound({ ...context })}>Ver sugestões</button>
    {round && <>
      <p className="mt-4 text-sm text-white/80" role="status">{suggestions.length ? `${suggestions.length} ${suggestions.length === 1 ? "sugestão" : "sugestões"} para esta rodada` : "Nenhuma sugestão com esses filtros. Altere uma opção acima para tentar outra rodada."}</p>
      <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{suggestions.map((suggestion) => <Suggestion key={suggestion.item.id} suggestion={suggestion} />)}</div>
    </>}
  </section>;
}

export function PersonalJourney({ state, canStart = false }: { state: State; canStart?: boolean }) {
  const journey = state.personalJourney;
  const days = journeyDays(state);
  const nextActivity = journey && days < journey.days ? suggestActions(state, { ...DEFAULT_CONTEXT, minutes: 60 }, true, journey.interests)[0] : undefined;
  function start(days: typeof COMMITMENTS[number]) {
    setState((current) => current.personalJourney ? current : { ...current,
      personalization: { version: 1, ...current.personalization, commitment: days },
      personalJourney: { days, startedAt: Date.now(), interests: [] },
    });
  }
  return <section aria-label="Minha jornada pessoal" className="rounded-xl border border-white/20 bg-card p-4">
    <h2 className="display text-2xl">Minha jornada pessoal</h2>
    {journey ? <>
      <p className="mt-2" role="status">{days} de {journey.days} dias de prática</p>
      <progress className="mt-2 w-full accent-purple-500" aria-label="Dias de prática" value={days} max={journey.days} />
      <p className="mt-2 text-sm text-white/80">{days >= journey.days ? "Você completou sua jornada." : "Cada dia com uma atividade concluída conta uma vez. Retome quando quiser."}</p>
      {nextActivity && <Link className="mt-2 inline-flex min-h-11 items-center underline" href={`/conteudo/${nextActivity.item.id}/`}>Próxima atividade: {nextActivity.item.title}</Link>}
      {!nextActivity && days < journey.days && <Link className="mt-2 inline-flex min-h-11 items-center underline" href="/fazer/">Ver atividades</Link>}
    </> : canStart ? <>
      <p className="my-2 text-sm">Escolha quantos dias quer praticar no seu ritmo.</p>
      <div className="flex flex-wrap gap-2">{COMMITMENTS.map((days) => <button className={compact} key={days} onClick={() => start(days)}>{days} dias</button>)}</div>
    </> : <Link className="mt-2 inline-flex min-h-11 items-center underline" href="/missoes/#minha-jornada">Escolher uma jornada</Link>}
  </section>;
}

export function JourneyInMissions() {
  const state = useAppState();
  return state ? <div id="minha-jornada" className="scroll-mt-20"><PersonalJourney state={state} canStart /></div> : null;
}
