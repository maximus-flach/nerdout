"use client";
import {usePractice} from '@/lib/practice-store';
import {sessionDay} from '@/lib/practice';
import {calendarDay} from '@/lib/day';
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { getItem } from "@/lib/catalog";
import { activityEditorialMedia, interestMedia, missionMedia } from "@/lib/editorial-media";
import { COMMITMENTS } from "@/lib/personalization";
import { DEFAULT_CONTEXT, journeyDays, suggestActions, universeMap, type ActionContext, type ActionSuggestion } from "@/lib/next-action";
import { setState, useAppState, type State } from "@/lib/store";
import { ExplorationPhoto } from "./ExplorationPhoto";
import { Obj3D } from "@/components/Obj3D";
import { KIND_OBJ } from "@/lib/objetos";

const link = "action-cta inline-flex min-h-11 items-center justify-center rounded-full px-4 py-2 font-bold";
const compact = "action-chip min-h-11 rounded-full border border-white/25 px-3 py-1.5 text-sm";
const starterPhotos = ["astronomia", "desenho", "observacao-aves"];

export function Suggestion({ suggestion: { item, minutes, reason }, onStart, startLabel = "Abrir e começar" }: {
  suggestion: ActionSuggestion; onStart?: (at: number) => void; startLabel?: string;
}) {
  const editorial = activityEditorialMedia(item.id);
  const interestPhoto = item.interests.map(interestMedia).find(Boolean);
  const image = editorial ? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/${editorial.path}`
    : interestPhoto ?? item.image;
  const src = image && (image.startsWith("http") || image.startsWith("/") ? image : `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/${image}`);
  const [broken, setBroken] = useState(false);
  const materials = item.materials || ({ "act-poesia-1": "Um poema e alguém para ouvir", "act-primeiros-socorros-2": "Papel, caneta e fita para afixar" } as Record<string, string>)[item.id];
  return <article className="action-result flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/15 bg-card">
    <div className="relative aspect-[2.45] overflow-hidden bg-card2">
      {src && !broken ? <Image src={src} fill alt="" sizes="(min-width: 768px) 340px, 90vw" className="object-cover" onError={() => setBroken(true)} />
        : <span className="grid h-full place-items-center"><Obj3D name={KIND_OBJ[item.kind]} size={72} /></span>}
    </div>
    <div className="flex flex-1 flex-col items-start gap-2 p-3.5">
      <h3 className="font-bold leading-tight">{item.title}</h3>
      <p className="text-sm text-white/75">{minutes} min estimados · {item.cost ?? "Custo não informado"}</p>
      {onStart ? <button className={`${link} mt-auto`} onClick={() => onStart(Date.now())}>{startLabel}</button>
        : getItem(item.id) ? <Link className={`${link} mt-auto`} href={`/conteudo/${item.id}/`}>{startLabel}</Link>
        : <a className={`${link} mt-auto`} href={item.url!} target="_blank" rel="noopener noreferrer">Abrir fonte <span className="sr-only">(nova aba)</span></a>}
      <details className="w-full text-sm text-white/80">
        <summary className="action-summary">Detalhes</summary>
        <p className="mt-1">{reason}</p>
        {item.kind === "activity" && <p className="mt-1">Materiais: {materials || "Consulte as instruções"}</p>}
      </details>
    </div>
  </article>;
}

export function UniverseLinks({ map, onOpen }: { map: ReturnType<typeof universeMap>; onOpen?: (at: number) => void }) {
  const beforeNavigate = onOpen ? () => onOpen(Date.now()) : undefined;
  const anchor = map.chosen[0];
  const nodes = [...(anchor ? [anchor] : []), ...map.related, ...map.chosen.slice(1)].slice(0, 3);
  const featured = map.related[0];
  return <section aria-label="Seu mapa de interesses" className="action-panel">
    <h2 className="text-lg font-bold">Seu mapa de interesses</h2>
    <div className="relative mt-2">
      <svg className="mini-map-route" viewBox="0 0 360 80" preserveAspectRatio="none" aria-hidden="true">
        <path d={nodes.length === 2 ? "M60 55 Q120 0 180 40" : "M60 55 Q120 0 180 40 T300 55"} />
      </svg>
      <ul className="relative grid grid-cols-3 gap-1.5">
        {nodes.map((item, index) => {
          const image = interestMedia(item.slug);
          return <li key={item.slug} className={index === 1 ? "" : "pt-4"}>
            <Link className="mini-map-node" href={`/interesse/${item.slug}/`} onNavigate={beforeNavigate}>
              <span className="mini-map-image">{image ? <Image src={image} fill sizes="90px" alt="" className="object-cover" /> : <span aria-hidden>✦</span>}</span>
              <span>{item.name}</span>
            </Link>
          </li>;
        })}
      </ul>
    </div>
    <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3">
      <Link className="action-text-link" href={anchor ? `/mapa/?foco=${anchor.slug}` : "/mapa/"} onNavigate={beforeNavigate}>Abrir mapa completo <span aria-hidden>↗</span></Link>
      {featured && <details className="text-sm text-white/80">
        <summary className="action-summary">Conexões</summary>
        <ul className="space-y-2">{map.related.map((item) => <li key={item.slug}><strong>{item.from} → {item.name}</strong><p>{item.why}</p></li>)}</ul>
      </details>}
    </div>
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

export function AntiBoredom({ state, onAdjust }: { state: State; onAdjust: () => void }) {
  const available = state.personalization?.dailyMinutes;
  const [context, setContext] = useState<ActionContext>({ ...DEFAULT_CONTEXT, minutes: typeof available === "number" ? available : available === "open" ? 60 : 15 });
  const [round, setRound] = useState<ActionContext | null>(null);
  const suggestions = round ? suggestActions(state, round) : [];
  const map = universeMap(state);
  const photos = [...new Set([...map.chosen.map(({ slug }) => slug), ...starterPhotos].filter((slug) => interestMedia(slug)))].slice(0, 3);
  function change<K extends keyof ActionContext>(key: K, value: ActionContext[K]) {
    setContext({ ...context, [key]: value });
    setRound(null);
  }
  return <section aria-labelledby="anti-boredom" className="space-y-3">
    <div className="action-hero">
      <ExplorationPhoto slugs={photos} />
      <div className="action-hero-controls">
        <h2 id="anti-boredom" className="display text-3xl leading-tight md:text-4xl">O que cabe agora?</h2>
        <Choices title="Tempo" values={[[5,"5 min"],[15,"15 min"],[30,"30 min"],[60,"60 min"]]} selected={context.minutes} choose={(value) => change("minutes", value)} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <button className={link} type="button" onClick={() => setRound({ ...context })}>Ver sugestões <span className="ml-2" aria-hidden>→</span></button>
          <button className="action-text-link" type="button" onClick={onAdjust}>Preferências</button>
        </div>
      </div>
      <details className="action-filters">
        <summary className="action-summary">Filtros avançados</summary>
        <div className="grid gap-3 pb-3 pt-1 sm:grid-cols-2 lg:grid-cols-4">
          <Choices title="Energia" values={[["any","Qualquer"],["low","Leve"],["high","Ativa"]]} selected={context.energy} choose={(value) => change("energy", value)} />
          <Choices title="Ambiente" values={[["any","Tanto faz"],["digital","Digital"],["offscreen","Fora da tela"]]} selected={context.mode} choose={(value) => change("mode", value)} />
          <Choices title="Orçamento" values={[["any","Qualquer"],["zero","R$ 0"],["small","Até R$ 20"]]} selected={context.budget} choose={(value) => change("budget", value)} />
          <Choices title="O que fazer" values={[["new","Experimentar"],["continue","Continuar"]]} selected={context.intent} choose={(value) => change("intent", value)} />
        </div>
      </details>
    </div>
    <p className={suggestions.length || !round ? "sr-only" : "action-panel text-sm"} role="status">{round && (suggestions.length
      ? `${suggestions.length} ${suggestions.length === 1 ? "sugestão" : "sugestões"} para esta rodada`
      : "Nenhuma sugestão com esses filtros. Tente ajustar as opções.")}</p>
    {suggestions.length > 0 && <div className="grid gap-3 md:grid-cols-3">{suggestions.map((suggestion) => <Suggestion key={suggestion.item.id} suggestion={suggestion} />)}</div>}
  </section>;
}

export function PersonalJourney({ state, canStart = false }: { state: State; canStart?: boolean }) {
  const journey = state.personalJourney;
  const practice=usePractice();
  const practiceDays=new Set(journey?practice.sessions.filter(s=>!s.deleted&&s.status==='completed'&&s.seconds>0&&sessionDay(s)>=calendarDay(journey.startedAt,state.personalization?.timezone)&&(!journey.interests.length||journey.interests.includes(s.interest))).map(sessionDay):[]);
  if(journey)for(const event of state.log){const entry=state.items[event.id];const item=getItem(event.id)??state.ext[event.id];if(event.status==='done'&&event.at>=journey.startedAt&&entry?.status==='done'&&(entry.doneAt===undefined||entry.doneAt===event.at)&&item?.kind==='activity')practiceDays.add(calendarDay(event.at,state.personalization?.timezone));}
  const days = Math.max(journeyDays(state),practiceDays.size);
  const nextActivity = journey && days < journey.days ? suggestActions(state, { ...DEFAULT_CONTEXT, minutes: 60 }, true, journey.interests)[0] : undefined;
  const photo = nextActivity && activityEditorialMedia(nextActivity.item.id);
  const image = photo ? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/${photo.path}` : missionMedia;
  function start(days: typeof COMMITMENTS[number]) {
    setState((current) => current.personalJourney ? current : { ...current,
      personalization: { version: 1, ...current.personalization, commitment: days },
      personalJourney: { days, startedAt: Date.now(), interests: [] },
    });
  }
  return <section aria-label="Minha jornada pessoal" className="action-panel journey-panel">
    <div className="journey-photo" aria-hidden>{image && <Image src={image} fill sizes="480px" alt="" className="object-cover" />}</div>
    <div className="relative z-10">
      <h2 className="text-lg font-bold">Minha jornada pessoal</h2>
      {journey ? <>
        <p className="mt-1 text-sm" role="status">{days} de {journey.days} dias de prática</p>
        <div className="journey-progress" aria-hidden>{Array.from({ length: journey.days }, (_, i) => <span key={i} data-done={i < days} data-next={i === days}>{i < days ? "✓" : "•"}</span>)}</div>
        {days >= journey.days ? <p className="mt-2 text-sm">Jornada completa ✓</p>
          : <Link className={`${link} mt-2`} href={nextActivity ? `/conteudo/${nextActivity.item.id}/` : "/fazer/"}>{nextActivity ? "Continuar jornada →" : "Ver atividades"}</Link>}
        {canStart && <details className="mt-1 text-sm"><summary className="action-summary">Como progresso?</summary><p>Cada dia com prática confirmada ou uma atividade concluída conta uma vez.</p></details>}
      </> : canStart ? <div className="mt-3 flex flex-wrap gap-2">{COMMITMENTS.map((days) => <button className={compact} key={days} onClick={() => start(days)}>{days} dias</button>)}</div>
        : <Link className={`${link} mt-3`} href="/missoes/#minha-jornada">Escolher uma jornada →</Link>}
    </div>
  </section>;
}

export function JourneyInMissions() {
  const state = useAppState();
  return state ? <div id="minha-jornada" className="scroll-mt-20"><PersonalJourney state={state} canStart /></div> : null;
}
