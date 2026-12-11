"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getInterest, searchInterests } from "@/lib/catalog";
import { isAdultText, resolveTopic } from "@/lib/engine";
import { ageFloor, setState, type AgeBand, type State, type TopicRef } from "@/lib/store";
import { BASELINES, COHORTS, COMMITMENTS, EXPLORATION, GOALS, MINUTES, OBSTACLES, ORIGINS, SATISFACTION, UTM_KEYS, sanitizePersonalization, sanitizeUtm, type Personalization } from "@/lib/personalization";
import { DEFAULT_CONTEXT, suggestActions, universeMap } from "@/lib/next-action";
import { useClock } from "@/lib/use-clock";
import { Logo } from "./Brand";
import { interestMedia } from "@/lib/editorial-media";
import { ExplorationPhoto } from "./ExplorationPhoto";
import { Suggestion, UniverseLinks } from "./NextAction";

const KEY = "nerdout:onboarding-draft";
type Draft = { schemaVersion: 1; flowVersion: 1; step: number; updatedAt: number; answers: Personalization; age: AgeBand | "below11" | null; picked: string[]; topics: TopicRef[] };
const empty: Draft = { schemaVersion: 1, flowVersion: 1, step: 1, updatedAt: 0, answers: { version: 1 }, age: null, picked: [], topics: [] };
const bands = ["11-12", "13-15", "16-17", "18+"] as const;
const questions = {
  2: "Qual é a sua faixa etária?", 3: "Quanto tempo nas redes por dia?",
  4: "Como está seu tempo livre?", 5: "O que dificulta começar um hobby?",
  6: "O que você gostaria de fazer mais?", 7: "O que dá curiosidade?",
  8: "Quanto tempo cabe no seu dia?", 9: "Como você prefere explorar?",
  10: "Quantos dias de prática?", 11: "Como você conheceu o NerdOut?",
} as Record<number, string>;
const option = "min-h-12 rounded-xl border border-white/25 px-4 py-3 text-left aria-pressed:border-roxo-claro aria-pressed:bg-roxo hover:border-white";
const firstInterests = ["astronomia", "desenho", "observacao-aves", "poesia", "xadrez", "robotica"];
const formatPhotos = ["cinema", "poesia", "desenho", "xadrez", "jogos-tabuleiro", "robotica"];
const primary = "action-cta rounded-full inline-flex min-h-12 items-center justify-center px-5 py-3 text-center font-semibold text-white";
const secondary = "inline-flex min-h-12 items-center justify-center px-3 py-2 underline";

function loadDraft(key: string): Draft {
  const origin = () => {
    const params = new URLSearchParams(window.location.search);
    return sanitizeUtm(Object.fromEntries(UTM_KEYS.map((key) => [key, params.get(key)])));
  };
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null") as Draft | null;
    if (saved?.schemaVersion === 1 && saved.flowVersion === 1 && Number.isInteger(saved.step) && saved.step >= 1 && saved.step <= 12) {
      const answers = sanitizePersonalization(saved.answers);
      if (answers && Array.isArray(saved.picked) && Array.isArray(saved.topics)) {
        return { ...saved, answers, age: saved.age === "below11" || bands.includes(saved.age as AgeBand) ? saved.age : null,
          picked: saved.picked.filter((slug) => typeof slug === "string" && !!getInterest(slug)),
          topics: saved.topics.filter((topic) => topic && typeof topic.title === "string" && Number.isFinite(topic.at)).slice(0, 20) };
      }
    }
    const utm = origin();
    if (utm) return { ...empty, answers: { version: 1, acquisition: { utm } } };
  } catch {}
  return empty;
}

export function Onboarding({ state, adjusting = false, onExit, draftOwner }: { state: State; adjusting?: boolean; onExit?: () => void; draftOwner?: string }) {
  const router = useRouter();
  const now = useClock();
  const key = draftOwner ? `${KEY}:${draftOwner}` : KEY;
  const [draft, setDraft] = useState(() => {
    const saved = loadDraft(key);
    if (!adjusting || saved.updatedAt) return saved;
    const answers: Personalization = state.personalization ?? { version: 1, ageCohort: state.ageBand === "18+" ? undefined : state.ageBand ? "under18" : "unknown" };
    return { ...saved, answers, age: state.ageBand, picked: Object.keys(state.interests), topics: Object.values(state.topics) };
  });
  const [resume, setResume] = useState(() => draft.step > 1);
  const [q, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const step = resume ? 1 : draft.step;
  const a = draft.answers;
  const floor = ageFloor(draft.age === "below11" ? null : draft.age);

  function save(patch: Partial<Draft>) {
    const updated = { ...draft, ...patch, updatedAt: now || 1 };
    setDraft(updated);
    try { localStorage.setItem(key, JSON.stringify(updated)); } catch {}
  }
  function move(next: number, patch: Partial<Draft> = {}) {
    setResume(false);
    save({ step: next, ...patch });
    window.scrollTo(0, 0);
    requestAnimationFrame(() => heading.current?.focus());
  }
  const update = (patch: Partial<Personalization>) => save({ answers: { ...a, ...patch } });
  const choice = <T extends string | number>(values: readonly T[], labels: readonly string[], selected: T | undefined | null, choose: (value: T) => void) =>
    values.map((value, i) => <button key={value} type="button" className={option} aria-pressed={selected === value} onClick={() => choose(value)}>{labels[i]}</button>);
  const multi = <T extends string>(values: readonly T[], labels: readonly string[], selected: readonly T[] = [], choose: (values: T[]) => void) =>
    values.map((value, i) => <button key={value} type="button" className={option} aria-pressed={selected.includes(value)} onClick={() => choose(selected.includes(value) ? selected.filter((entry) => entry !== value) : [...selected, value])}>{labels[i]}</button>);

  async function addTopic() {
    if (!q.trim() || busy || draft.topics.length >= 20) return;
    setBusy(true);
    setMessage("");
    try {
      const topic = await resolveTopic(q.trim());
      if (!topic || (draft.age !== "18+" && isAdultText(topic.title))) {
        setMessage("Não encontrei um tema disponível para essa busca.");
        return;
      }
      if (!draft.topics.some(({ title }) => title === topic.title)) save({ topics: [...draft.topics, { title: topic.title, at: now }] });
      setQuery("");
    } catch { setMessage("A busca aberta está indisponível agora."); }
    finally { setBusy(false); }
  }

  const picked = draft.picked.filter((slug) => (getInterest(slug)?.minAge ?? 99) <= floor);
  const available = step === 7 ? [...new Set([...picked, ...(q.trim() ? searchInterests(q).map(({ slug }) => slug) : firstInterests).filter((slug) => (getInterest(slug)?.minAge ?? 99) <= floor).slice(0, 18)])] : [];
  const topics = draft.topics.filter((topic) => draft.age === "18+" || !isAdultText(topic.title));
  const formats = (a.exploration ?? []).flatMap((value) => value === "book" ? ["book", "read"] : value === "projects" ? ["activity"] : value === "people" ? [] : [value]);
  const profile: State = {
    ...state,
    ageBand: draft.age === "below11" ? null : draft.age,
    interests: { ...state.interests, ...Object.fromEntries(picked.map((slug) => [slug, state.interests[slug] ?? 1])) },
    topics: { ...state.topics, ...Object.fromEntries(topics.map((topic) => [topic.title, topic])) },
    formats: a.exploration === undefined ? state.formats : [...new Set(formats)],
    personalization: a,
  };
  const hasAge = a.ageCohort !== undefined && (a.ageCohort !== "under18" || (draft.age !== null && draft.age !== "below11"));
  const result = step === 12 && hasAge;
  const limit = typeof a.dailyMinutes === "number" ? a.dailyMinutes : a.dailyMinutes === "open" ? 180 : 15;
  const context = { ...DEFAULT_CONTEXT, minutes: limit };
  const suggestion = result ? suggestActions(profile, context, true, picked)[0] ?? suggestActions(profile, context, true)[0] : undefined;
  const map = result ? universeMap(profile) : undefined;
  const mapHref = map?.chosen[0] ? `/mapa/?foco=${map.chosen[0].slug}` : "/mapa/";

  function finish(at: number, href?: string) {
    const preferences = sanitizePersonalization({ ...a, timezone: a.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone });
    setState((current) => ({
      ...current, onboardedAt: current.onboardedAt ?? at, ageBand: profile.ageBand, formats: profile.formats,
      interests: { ...current.interests, ...profile.interests }, topics: { ...current.topics, ...profile.topics },
      personalization: preferences,
      personalJourney: current.personalJourney ?? (a.commitment ? { startedAt: at, days: a.commitment, interests: picked } : undefined),
    }));
    try { localStorage.removeItem(key); } catch {}
    onExit?.();
    if (href) router.push(href);
    else window.scrollTo(0, 0);
  }

  const skip: Partial<Personalization> | undefined = ({
    3: { baseline: undefined }, 4: { satisfaction: undefined }, 5: { obstacles: undefined },
    6: { goals: undefined }, 9: { exploration: undefined }, 10: { commitment: null },
    11: { acquisition: { utm: a.acquisition?.utm } },
  } as Record<number, Partial<Personalization>>)[step];
  const blocked = draft.age === "below11" && step > 1;
  const title = step === 1 ? "O que vamos explorar?" : blocked ? "O NerdOut começa aos 11 anos" : result ? "Seu universo começa aqui" : questions[step];

  return <main className="mx-auto max-w-3xl">
    <header className="flex flex-wrap items-center justify-between gap-2"><Logo /><Link href="/entrar/" className={secondary}>Entrar e restaurar</Link></header>
    <div className="my-6">
      <p className="mb-2 text-sm text-white/75">Etapa {step} de 12</p>
      <div className="grid grid-cols-12 gap-1.5" aria-hidden>{Array.from({ length: 12 }, (_, i) => <span key={i} className={`h-1.5 rounded-full ${i < step ? "bg-roxo-claro" : "bg-white/15"}`} />)}</div>
    </div>
    <section className="onboarding-panel">
      {step === 1 && <ExplorationPhoto slugs={firstInterests.slice(0, 3)} />}
      <h1 ref={heading} tabIndex={-1} className="display text-3xl leading-tight md:text-4xl">{title}</h1>
      {step === 1 ? <>
        <p className="mt-2 text-white/80">Encontre algo para fazer hoje. Comece sem conta.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button className={primary} onClick={() => move(resume ? draft.step : 2)}>{resume ? "Retomar de onde parei" : "Começar"}</button>
          <Link href="/entrar/#backup" className={secondary}>Restaurar um backup</Link>
          {onExit && <button className={secondary} onClick={onExit}>Voltar ao início</button>}
        </div>
      </> : blocked ? <>
        <p className="mt-3">Converse com um adulto de confiança para encontrar outras atividades.</p>
        <button className={secondary} onClick={() => move(2, { age: null })}>Corrigir minha faixa</button>
      </> : result && map ? <>
        <div className="mt-4 grid items-start gap-3 md:grid-cols-2">
          {suggestion ? <Suggestion suggestion={suggestion} onStart={(at) => finish(at, `/conteudo/${suggestion.item.id}/`)} startLabel="Experimentar agora" /> :
            <p role="status">Nenhuma atividade nesse tempo. Ajuste os minutos ou explore o mapa.</p>}
          <UniverseLinks map={map} onOpen={finish} />
        </div>
        {topics.length > 0 && <ul className="mt-3 flex flex-wrap gap-3">{topics.map(({ title }) => <li key={title}><Link className="underline" href={`/tema/?q=${encodeURIComponent(title)}`} onNavigate={() => finish(now)}>{title}</Link></li>)}</ul>}
        {a.commitment && <p className="mt-3 text-sm">◈ Jornada de {a.commitment} dias</p>}
        {a.exploration?.includes("people") && <button className={secondary} onClick={() => finish(Date.now(), "/missoes/")}>Ver missões em dupla</button>}
        <div className="mt-3 flex flex-wrap gap-2">
          <button className={secondary} onClick={() => finish(Date.now(), mapHref)}>Explorar meu mapa</button>
          <button className={secondary} onClick={() => finish(Date.now())}>Ir para o início</button>
          {!suggestion && <button className={secondary} onClick={() => move(8)}>Ajustar meu tempo</button>}
          <button className={secondary} onClick={() => move(11)}>Voltar</button>
        </div>
      </> : <>
        {step === 2 && <p className="mt-3 text-white/75">A faixa ajusta o conteúdo. Sem resposta, usamos o filtro mais restrito.</p>}
        {step === 7 && <div className="mt-4 flex flex-wrap gap-2">
          <input className="min-h-12 min-w-0 flex-1 rounded-xl border border-white/40 bg-card2 px-3" type="search" value={q} onChange={(e) => setQuery(e.target.value)} aria-label="Buscar interesses" placeholder="Ex.: desenho, astronomia, Minecraft" />
          {q.trim() && <button className={secondary} onClick={addTopic} disabled={busy}>Buscar tema aberto</button>}
          {message && <p className="w-full text-sm" role="status">{message}</p>}
        </div>}
        <div className={`mt-4 grid gap-2 ${step === 7 || step === 9 ? "grid-cols-2 sm:grid-cols-3" : "sm:grid-cols-2"}`}>
          {step === 2 && choice(COHORTS, ["Menor de 18", "18–24", "25–34", "35–44", "45+", "Prefiro não responder"], a.ageCohort,
            (ageCohort) => save({ age: ageCohort === "under18" || ageCohort === "unknown" ? null : "18+", answers: { ...a, ageCohort } }))}
          {step === 3 && choice(BASELINES, ["Menos de 1 h", "1 a 3 h", "3 a 5 h", "5 a 7 h", "Mais de 7 h", "Não sei"], a.baseline?.range, (range) => update({ baseline: { range, declaredAt: now } }))}
          {step === 4 && choice(SATISFACTION, ["Quero mudar bastante", "Depende do dia", "Gosto de como está"], a.satisfaction, (satisfaction) => update({ satisfaction }))}
          {step === 5 && multi(OBSTACLES, ["Pouco tempo", "Orçamento apertado", "Faltam materiais", "Falta companhia", "É difícil manter o ritmo", "Não sei por onde começar", "Ainda não sei do que gosto", "Acabo rolando as redes sociais"], a.obstacles, (obstacles) => update({ obstacles }))}
          {step === 6 && multi(GOALS, ["Sair da tela", "Aprender pela prática", "Criar projetos", "Relaxar", "Fazer coisas em companhia", "Rolar menos as redes sociais", "Ganhar conhecimento", "Descobrir novos interesses", "Criar uma rotina"], a.goals, (goals) => update({ goals }))}
          {step === 7 && available.map((slug) => <PhotoChoice key={slug} slug={slug} label={getInterest(slug)!.name} selected={picked.includes(slug)}
            onClick={() => save({ picked: picked.includes(slug) ? picked.filter((entry) => entry !== slug) : [...picked, slug] })} />)}
          {step === 7 && topics.map((topic) => <button className={option} key={topic.title} aria-pressed onClick={() => save({ topics: draft.topics.filter((entry) => entry.title !== topic.title) })}>{topic.title} ×</button>)}
          {step === 8 && choice(MINUTES, ["5 min", "15 min", "30 min", "60 min", "Mais de 60 min"], a.dailyMinutes, (dailyMinutes) => update({ dailyMinutes }))}
          {step === 9 && EXPLORATION.map((value, index) => <PhotoChoice key={value} slug={formatPhotos[index]}
            label={["Vídeos", "Livros e artigos", "Mão na massa", "Jogos", "Missões com outras pessoas", "Projetos"][index]}
            selected={a.exploration?.includes(value) ?? false} onClick={() => {
              const selection = a.exploration ?? [];
              update({ exploration: selection.includes(value) ? selection.filter((entry) => entry !== value) : [...selection, value] });
            }} />)}
          {step === 10 && choice(COMMITMENTS, ["2 dias", "5 dias", "7 dias", "14 dias"], a.commitment, (commitment) => update({ commitment }))}
          {step === 11 && choice(ORIGINS, ["Instagram", "TikTok", "YouTube", "Dev Maximus", "Google", "Amigos", "Outro"], a.acquisition?.manual, (manual) => update({ acquisition: { ...a.acquisition, manual } }))}
        </div>
        {step === 2 && a.ageCohort === "under18" && <fieldset className="mt-5">
          <legend className="mb-2 font-semibold">Qual faixa se aplica a você?</legend>
          <div className="grid gap-2 sm:grid-cols-2">{choice(["below11", "11-12", "13-15", "16-17"] as const, ["Menos de 11", "11–12", "13–15", "16–17"], draft.age === "18+" ? null : draft.age, (age) => save({ age }))}</div>
        </fieldset>}
        {step === 10 && <p className="mt-3 text-sm text-white/75">Cada dia com atividade concluída conta.</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          <button className={primary} disabled={busy || step === 2 && !hasAge || step === 8 && !a.dailyMinutes} onClick={() => move(step + 1)}>{step === 7 && !picked.length && !topics.length ? "Me ajude a descobrir" : step === 11 ? "Montar meu universo" : "Continuar"}</button>
          {skip && <button className={secondary} onClick={() => move(step + 1, { answers: { ...a, ...skip } })}>{step === 10 ? "Decidir depois" : "Pular"}</button>}
          <button className={secondary} disabled={busy} onClick={() => move(step - 1)}>Voltar</button>
        </div>
      </>}
    </section>
  </main>;
}

function PhotoChoice({ slug, label, selected, onClick }: { slug: string; label: string; selected: boolean; onClick: () => void }) {
  const photo = interestMedia(slug);
  return <button type="button" className="photo-choice" aria-pressed={selected} onClick={onClick}>
    {photo && <span className="photo-choice-image"><Image src={photo} fill sizes="(min-width: 640px) 230px, 45vw" alt="" className="object-cover" /></span>}
    <span className="photo-choice-label">{label}<span aria-hidden>{selected ? "✓" : "+"}</span></span>
  </button>;
}
