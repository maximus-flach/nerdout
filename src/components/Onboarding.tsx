"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getInterest, searchInterests } from "@/lib/catalog";
import { isAdultText, resolveTopic } from "@/lib/engine";
import { ageFloor, setState, type AgeBand, type State, type TopicRef } from "@/lib/store";
import { UTM_KEYS, sanitizePersonalization, sanitizeUtm, type Personalization } from "@/lib/personalization";
import { DEFAULT_CONTEXT, suggestActions, universeMap } from "@/lib/next-action";
import { useClock } from "@/lib/use-clock";
import { Logo } from "./Brand";
import { interestMedia } from "@/lib/editorial-media";
import { Obj3D } from "./Obj3D";
import { categoryObj, type Objeto } from "@/lib/objetos";
import { AGE_BANDS, OPT, countFor, pickable, PICK_CATEGORIES, type Opt } from "@/lib/onboarding";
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
const option = "ob-option";
const HERO: Objeto[] = ["livro", "controle", "frasco", "fone", "paleta", "bola", "foguete", "violao"];
const LOGO = `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/art/objetos3d/logo.webp`;
const primary = "ob-cta";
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
  const [cat, setCat] = useState<string | null>(null);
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
  const card = (o: Opt<string | number>, on: boolean, click: () => void, i: number) => <button key={String(o.v)} type="button" className={option} aria-pressed={on} onClick={click} style={{ animationDelay: `${i * 45}ms` }}>
    <Obj3D name={o.obj} size={52} className="ob-option-obj" /><span className="min-w-0 flex-1"><span className="block font-semibold leading-tight">{o.label}</span>{o.sub && <span className="block text-sm text-white/65">{o.sub}</span>}</span>
    <span className="ob-check" aria-hidden>{on ? "✓" : ""}</span></button>;
  const choice = <T extends string | number>(opts: Opt<T>[], selected: T | undefined | null, choose: (value: T) => void) =>
    opts.map((o, i) => card(o as Opt<string | number>, selected === o.v, () => choose(o.v), i));
  const multi = <T extends string>(opts: Opt<T>[], selected: readonly T[] = [], choose: (values: T[]) => void) =>
    opts.map((o, i) => card(o as Opt<string | number>, selected.includes(o.v), () => choose(selected.includes(o.v) ? selected.filter((entry) => entry !== o.v) : [...selected, o.v]), i));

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
  const available = step === 7 ? (q.trim() ? searchInterests(q).map(({ slug }) => slug).filter((slug) => (getInterest(slug)?.minAge ?? 99) <= floor).slice(0, 24) : pickable(cat, floor).map(({ slug }) => slug)) : [];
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
    {step > 1 && <div className="my-5 flex items-center gap-3">
      <button type="button" className="ob-back" onClick={() => move(step - 1)} aria-label="Voltar">←</button>
      <div className="ob-progress" role="progressbar" aria-label={`Etapa ${step} de 12`} aria-valuemin={1} aria-valuemax={12} aria-valuenow={step}><i style={{ width: `${(step / 12) * 100}%` }} /></div>
      <span className="label text-[11px] text-white/60">{step}/12</span>
    </div>}
    <section className={step === 1 ? "ob-hero" : "onboarding-panel ob-panel"} key={step}>
      {step === 1 && <div className="ob-orbit" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="ob-orbit-logo" src={LOGO} alt="" />
        {HERO.map((o, i) => <span key={o} className="ob-orbit-item" style={{ "--a": `${(i / HERO.length) * 360}deg`, "--d": `${i * 0.06}s` } as React.CSSProperties}><Obj3D name={o} size={64} /></span>)}
      </div>}
      {step > 1 && <div className="ob-mascot">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO} alt="" className="ob-mascot-face" />
        <h1 ref={heading} tabIndex={-1} className="ob-bubble display">{title}</h1></div>}
      {step === 1 && <h1 ref={heading} tabIndex={-1} className="display mt-6 text-center text-4xl leading-none md:text-6xl">{title}</h1>}
      {step === 1 ? <>
        <p className="mt-3 text-center text-lg text-white/80">Mais de 250 temas para fazer, ler, jogar e criar. Comece sem conta.</p>
        <div className="mt-6 flex flex-col items-center gap-3">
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
        {step === 7 && !q.trim() && <div className="ob-cats no-scrollbar" role="tablist" aria-label="Categorias">
          <button type="button" role="tab" aria-selected={!cat} className="ob-cat" onClick={() => setCat(null)}><Obj3D name="estrela" size={34} />Populares</button>
          {PICK_CATEGORIES.filter((c) => countFor(c, floor)).map((c) => <button key={c} type="button" role="tab" aria-selected={cat === c} className="ob-cat" onClick={() => setCat(c)}><Obj3D name={categoryObj(c)} size={34} />{c}<span className="ob-cat-n">{countFor(c, floor)}</span></button>)}
        </div>}
        {step === 7 && picked.length > 0 && <p className="mt-3 text-sm text-roxo-claro" role="status">{picked.length} {picked.length === 1 ? "tema escolhido" : "temas escolhidos"}</p>}
        <div className={`mt-4 grid gap-2.5 ${step === 7 ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" : "sm:grid-cols-2"}`}>
          {step === 2 && choice(OPT.cohort, a.ageCohort,
            (ageCohort) => save({ age: ageCohort === "under18" || ageCohort === "unknown" ? null : "18+", answers: { ...a, ageCohort } }))}
          {step === 3 && choice(OPT.baseline, a.baseline?.range, (range) => update({ baseline: { range, declaredAt: now } }))}
          {step === 4 && choice(OPT.satisfaction, a.satisfaction, (satisfaction) => update({ satisfaction }))}
          {step === 5 && multi(OPT.obstacles, a.obstacles, (obstacles) => update({ obstacles }))}
          {step === 6 && multi(OPT.goals, a.goals, (goals) => update({ goals }))}
          {step === 7 && available.map((slug, i) => <PhotoChoice key={slug} slug={slug} i={i} label={getInterest(slug)!.name} selected={picked.includes(slug)}
            onClick={() => save({ picked: picked.includes(slug) ? picked.filter((entry) => entry !== slug) : [...picked, slug] })} />)}
          {step === 7 && topics.map((topic) => <button className={option} key={topic.title} aria-pressed onClick={() => save({ topics: draft.topics.filter((entry) => entry.title !== topic.title) })}>{topic.title} ×</button>)}
          {step === 8 && choice(OPT.minutes, a.dailyMinutes, (dailyMinutes) => update({ dailyMinutes }))}
          {step === 9 && multi(OPT.exploration, a.exploration, (exploration) => update({ exploration }))}
          {step === 10 && choice(OPT.commitment, a.commitment, (commitment) => update({ commitment }))}
          {step === 11 && choice(OPT.origin, a.acquisition?.manual, (manual) => update({ acquisition: { ...a.acquisition, manual } }))}
        </div>
        {step === 2 && a.ageCohort === "under18" && <fieldset className="mt-5">
          <legend className="mb-2 font-semibold">Qual faixa se aplica a você?</legend>
          <div className="grid gap-2 sm:grid-cols-2">{choice(AGE_BANDS, draft.age === "18+" ? null : draft.age, (age) => save({ age }))}</div>
        </fieldset>}
        {step === 10 && <p className="mt-3 text-sm text-white/75">Cada dia com atividade concluída conta.</p>}
        <div className="ob-actions">
          <button className={primary} disabled={busy || step === 2 && !hasAge || step === 8 && !a.dailyMinutes} onClick={() => move(step + 1)}>{step === 7 && !picked.length && !topics.length ? "Me ajude a descobrir" : step === 11 ? "Montar meu universo" : "Continuar"}</button>
          {skip && <button className={secondary} onClick={() => move(step + 1, { answers: { ...a, ...skip } })}>{step === 10 ? "Decidir depois" : "Pular"}</button>}
          <button className={secondary} disabled={busy} onClick={() => move(step - 1)}>Voltar</button>
        </div>
      </>}
    </section>
  </main>;
}

function PhotoChoice({ slug, label, selected, onClick, i = 0 }: { slug: string; label: string; selected: boolean; onClick: () => void; i?: number }) {
  const photo = interestMedia(slug);
  const cat = getInterest(slug)?.category ?? "";
  return <button type="button" className="ob-photo" aria-pressed={selected} onClick={onClick} style={{ animationDelay: `${Math.min(i, 16) * 30}ms` }}>
    {photo && <span className="ob-photo-img"><Image src={photo} fill sizes="(min-width: 1024px) 220px, (min-width: 640px) 30vw, 46vw" alt="" className="object-cover" /></span>}
    <Obj3D name={categoryObj(cat)} size={38} className="ob-photo-obj" />
    <span className="ob-photo-check" aria-hidden>{selected ? "✓" : "+"}</span>
    <span className="ob-photo-label">{label}</span>
  </button>;
}
