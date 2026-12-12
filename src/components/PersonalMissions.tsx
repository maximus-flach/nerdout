"use client";
/** Missões: banner fotográfico e metas pessoais (mesma linguagem do app mobile: src/ui/Practice.tsx PersonalMissions). */
import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { interestMedia, missionMedia } from "@/lib/editorial-media";
import { getInterest } from "@/lib/catalog";
import { shiftDay } from "@/lib/day";
import { missionProgress, type PersonalMission, type PracticeSession } from "@/lib/practice";
import "./missions.css";

const photo = (interest?: string) => (interest && interestMedia(interest)) || missionMedia;
function Photo({ interest, className = "" }: { interest?: string; className?: string }) {
  const src = photo(interest);
  return <div className={`mx-photo ${className}`} aria-hidden="true">{src && <Image src={src} alt="" fill sizes="(min-width: 768px) 700px, 95vw" className="object-cover" />}</div>;
}

/** foto cheia, gradiente para leitura e Ken Burns lento (CSS; parado com prefers-reduced-motion) */
export function MissionsBanner() {
  return (
    <header className="mx-banner" aria-label="Missões">
      <Photo className="mx-kenburns" />
      <div className="mx-banner-text">
        <p className="text-sm font-semibold text-creme">Metas e duplas</p>
        <h1 className="display text-5xl md:text-6xl">Missões</h1>
      </div>
    </header>
  );
}

/** anel de progresso; preenche ao aparecer */
function Ring({ value, size, children }: { value: number; size: number; children?: ReactNode }) {
  return (
    <div className="mx-ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 240 240" aria-hidden="true">
        <circle cx="120" cy="120" r="100" className="mx-ring-track" />
        <circle cx="120" cy="120" r="100" pathLength="1" strokeDasharray={`${Math.min(1, value)} 1`} className={`mx-ring-fill ${value >= 1 ? "is-done" : ""}`} />
      </svg>
      <div className="mx-ring-center">{children}</div>
    </div>
  );
}

const SPARKS = Array.from({ length: 12 }, (_, i) => ({ a: (i / 12) * Math.PI * 2, d: 46 + (i % 3) * 18, c: i % 2 ? "var(--color-creme, #f6f0e4)" : "#b66dff" }));
/** confete curto (~1 s), sem som; só renderiza se o movimento estiver liberado */
function Burst() {
  return (
    <div className="mx-burst" aria-hidden="true">
      {SPARKS.map((p, i) => <span key={i} style={{ background: p.c, ["--dx" as string]: `${Math.cos(p.a) * p.d}px`, ["--dy" as string]: `${Math.sin(p.a) * p.d}px` }} />)}
    </div>
  );
}

/** cada meta comemora uma única vez por navegador */
const CELEBRATED = "nerdout:practice:celebrated";
function useCelebrate(doneIds: string[]) {
  const [fresh, setFresh] = useState<string[]>([]);
  const key = doneIds.join(",");
  useEffect(() => {
    if (!key || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let seen: string[] = [];
    try { seen = JSON.parse(localStorage.getItem(CELEBRATED) ?? "[]"); } catch {}
    const now = key.split(",").filter((id) => !seen.includes(id));
    if (!now.length) return;
    try { localStorage.setItem(CELEBRATED, JSON.stringify([...seen, ...now].slice(-200))); } catch {}
    const show = setTimeout(() => setFresh(now), 0);
    const hide = setTimeout(() => setFresh([]), 1400);
    return () => { clearTimeout(show); clearTimeout(hide); };
  }, [key]);
  return fresh;
}

const UNITS = [["sessions", "Sessões"], ["minutes", "Minutos"], ["days", "Dias"]] as const;
const TARGETS: Record<PersonalMission["unit"], number[]> = { sessions: [1, 3, 5, 10], minutes: [30, 60, 120, 300], days: [1, 3, 5, 7, 20] };
const SPANS = [[1, "Hoje"], [7, "7 dias"], [30, "30 dias"]] as const;
const unitName = (u: PersonalMission["unit"], n: number) => (u === "minutes" ? "min" : u === "days" ? (n === 1 ? "dia" : "dias") : n === 1 ? "sessão" : "sessões");
const daysLeft = (today: string, to: string) => Math.round((Date.parse(to) - Date.parse(today)) / 86400000);
const left = (today: string, to: string) => (daysLeft(today, to) <= 1 ? "◷ último dia" : `◷ ${daysLeft(today, to)} dias`);
const chip = (on: boolean) => `min-h-11 shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${on ? "border-roxo-claro bg-roxo" : "border-white/30 hover:border-white"}`;

export function PersonalMissions({ missions, sessions, today, interests, save, run }: {
  missions: PersonalMission[];
  sessions: PracticeSession[];
  today: string;
  interests: { slug: string; name: string }[];
  save: (m: PersonalMission, kind: "mission") => Promise<void>;
  run: (fn: () => Promise<void>) => Promise<void>;
}) {
  const [adding, setAdding] = useState(false);
  const [unit, setUnit] = useState<PersonalMission["unit"]>("sessions");
  const [target, setTarget] = useState(3);
  const [span, setSpan] = useState(7);
  const [interest, setInterest] = useState("");
  const rows = missions.filter((m) => !m.deleted).map((m) => {
    const got = missionProgress(sessions, m);
    return { m, got, frac: Math.min(1, got / m.target), done: got >= m.target, over: today >= m.to };
  }).sort((a, b) => Number(a.over && !a.done) - Number(b.over && !b.done) || Number(a.done) - Number(b.done) || b.frac - a.frac || b.m.updatedAt - a.m.updatedAt);
  const fresh = useCelebrate(rows.filter((r) => r.done).map((r) => r.m.id));
  const next = rows.find((r) => !r.done && !r.over);
  const rest = rows.filter((r) => r !== next);
  const targets = TARGETS[unit].filter((n) => unit !== "days" || n <= span);
  const chosen = targets.includes(target) ? target : targets[0];
  const archive = (m: PersonalMission) => void run(() => save({ ...m, deleted: true, updatedAt: Math.max(Date.now(), m.updatedAt + 1) }, "mission"));
  const label = (m: PersonalMission) => `${unitName(m.unit, m.target)}${m.interest ? " · " + (getInterest(m.interest)?.name ?? "") : ""}`;
  const create = () => run(async () => {
    await save({ id: crypto.randomUUID(), version: 1, title: `Minha prática: ${chosen} ${unitName(unit, chosen)}`, from: today, to: shiftDay(today, span), unit, target: chosen, interest: interest || undefined, updatedAt: Date.now() }, "mission");
    setAdding(false);
  });
  const x = (m: PersonalMission) => <button className="mx-archive" aria-label="Arquivar meta" onClick={() => archive(m)}>✕</button>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="display text-3xl">Minhas metas</h2>
        <button className={chip(false)} aria-expanded={adding} aria-label={adding ? "Fechar" : "Nova meta"} onClick={() => setAdding(!adding)}>{adding ? "✕" : "＋ Nova meta"}</button>
      </div>
      {adding && (
        <div className="mx-rise grid gap-2 rounded-2xl border border-white/20 p-3">
          {[
            UNITS.map(([k, l]) => <button key={k} className={chip(unit === k)} aria-pressed={unit === k} onClick={() => setUnit(k)}>{l}</button>),
            targets.map((n) => <button key={n} className={chip(chosen === n)} aria-pressed={chosen === n} onClick={() => setTarget(n)}>{n} {unitName(unit, n)}</button>),
            SPANS.map(([d, l]) => <button key={d} className={chip(span === d)} aria-pressed={span === d} onClick={() => setSpan(d)}>{l}</button>),
            [<button key="" className={chip(!interest)} aria-pressed={!interest} onClick={() => setInterest("")}>Tudo</button>,
              ...interests.map((i) => <button key={i.slug} className={chip(interest === i.slug)} aria-pressed={interest === i.slug} onClick={() => setInterest(i.slug)}>{i.name}</button>)],
          ].map((row, i) => <div key={i} className="flex gap-2 overflow-x-auto pb-1">{row}</div>)}
          <button className={`${chip(true)} justify-self-start`} onClick={() => void create()}>Criar meta</button>
        </div>
      )}
      {next && (
        <div className="mx-rise space-y-3">
          <article className="mx-next">
            <Photo interest={next.m.interest} />
            <div className="mx-next-body">
              <Ring value={next.frac} size={104}><span className="display text-3xl">{next.got}/{next.m.target}</span></Ring>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-creme">Próximo objetivo</p>
                <h3 className="display text-2xl">{label(next.m)}</h3>
                <p className="text-sm">{left(today, next.m.to)}</p>
              </div>
              {x(next.m)}
            </div>
          </article>
          <Link href="/praticar/" className="inline-flex min-h-11 items-center rounded-full bg-roxo px-5 font-semibold">▶ Praticar agora</Link>
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {rest.map(({ m, got, frac, done, over }, i) => (
          <article key={m.id} className={`mx-card mx-rise ${done ? "is-done" : ""}`} style={{ animationDelay: `${i * 60}ms` }}>
            <div className={`mx-card-photo ${over && !done ? "is-over" : ""}`}>
              <Photo interest={m.interest} />
              <Ring value={frac} size={60}>{done ? <span className="text-xl text-creme">✓</span> : null}</Ring>
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <p><span className={`display text-2xl ${done ? "text-creme" : ""}`}>{Math.min(got, m.target)}/{m.target}</span> <span className="text-xs uppercase text-white/70">{label(m)}</span></p>
              <div className="mx-bar"><span style={{ width: `${Math.round(frac * 100)}%` }} className={done ? "is-done" : ""} /></div>
              <p className={`text-xs uppercase ${done ? "text-creme" : "text-white/60"}`}>{done ? "✦ Cumprida" : over ? "Encerrada" : left(today, m.to)}</p>
            </div>
            {x(m)}
            {done && fresh.includes(m.id) ? <Burst /> : null}
          </article>
        ))}
      </div>
      {!rows.length && !adding && (
        <button className="mx-empty" onClick={() => setAdding(true)} aria-label="Criar meta">
          <Photo />
          <span className="display text-3xl">＋ Meta</span>
        </button>
      )}
    </div>
  );
}
