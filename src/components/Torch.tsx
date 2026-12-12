"use client";
import { useEffect, useState } from "react";
import { calendarDay } from "@/lib/day";
import { useClock } from "@/lib/use-clock";
import { usePractice } from "@/lib/practice-store";
import { discipline, RANKS } from "@/lib/rank";
import type { State } from "@/lib/store";
import { TorchAnim, rankIndex, type TorchMode } from "./TorchFx";

/** tocha vetorial; `burst` toca a animação de acender uma única vez */
export function Torch({ lit, burst = false, className = "h-24 w-16", rank = 0 }: { lit: boolean; burst?: boolean; className?: string; rank?: number }) {
  return <TorchAnim mode={lit ? (burst ? "ignite" : "idle") : "low"} rank={rank} className={className} />;
}

const MEMO = "nerdout:torch";
const MILESTONES = [7, 30, 100, 365];
/** Escolhe a animação da tocha pelo estado real; momentos especiais tocam uma vez por dia. */
export function useTorchMode(d: ReturnType<typeof discipline>, timezone?: string): TorchMode {
  const rank = rankIndex(d.rank.name);
  const calm: TorchMode = d.lit ? "idle" : "low";
  const [mode, setMode] = useState<TorchMode>(calm);
  useEffect(() => {
    const today = calendarDay(Date.now(), timezone);
    let prev: { day?: string; rank?: number; streak?: number; lit?: boolean; shown?: string[] } = {};
    try { prev = JSON.parse(localStorage.getItem(MEMO) || "{}"); } catch {}
    const shown = prev.day === today ? prev.shown ?? [] : [];
    let special: TorchMode | null = null;
    if (d.lit) {
      if (prev.rank !== undefined && rank > prev.rank) special = "levelup";
      else if (MILESTONES.includes(d.streak) && !shown.includes("sparks")) special = "sparks";
      else if (!prev.lit || prev.day !== today) special = prev.streak === 0 && d.days > 1 ? "relight" : "ignite";
    } else if (d.streak === 0 && (prev.streak ?? 0) > 0) special = "out";
    const next = special && !shown.includes(special) ? special : null;
    try { localStorage.setItem(MEMO, JSON.stringify({ day: today, rank, streak: d.streak, lit: d.lit, shown: next ? [...shown, next] : shown })); } catch {}
    const t = setTimeout(() => setMode(next ?? calm), 0);
    const back = next ? setTimeout(() => setMode(calm), 3200) : null;
    return () => { clearTimeout(t); if (back) clearTimeout(back); };
  }, [d.lit, d.streak, d.days, rank, calm, timezone]);
  return mode;
}

const plural = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`;

/** patente, progresso e tocha do dia */
export function TorchPanel({ s, full = false }: { s: State; full?: boolean }) {
  const timezone = s.personalization?.timezone;
  const { sessions } = usePractice();
  const d = discipline(s.log, useClock(), timezone, sessions);
  const mode = useTorchMode(d, timezone);
  const [playing, setPlaying] = useState(false);
  return (
    <section aria-label="Disciplina" className="painel p-5 md:p-7">
      <div className="flex items-center gap-5 md:gap-8">
        <TorchAnim playing={playing} mode={mode} rank={rankIndex(d.rank.name)} className={`text-tinta ${full ? "h-32 w-20 md:h-40 md:w-28" : "h-24 w-16"}`} label={d.lit ? "Tocha acesa" : d.streak > 0 ? "Tocha em repouso" : "Tocha apagada"} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{d.lit ? `Tocha acesa hoje${d.streak > 1 ? ` · ${d.streak} dias de ofensiva` : ""}` : d.streak > 0 ? `Você registrou ${plural(d.streak)} seguidos. Retome quando quiser.` : "A tocha acende no dia em que você registra uma conclusão."}</p>
          <h2 className={`display mt-1 text-roxo ${full ? "text-[48px] md:text-[72px]" : "text-[40px]"}`}>{d.rank.name}</h2>
          <p className="mt-1">{plural(d.days)} com algo feito{d.next ? `. ${d.missing === 1 ? "Falta" : "Faltam"} ${plural(d.missing)} para ${d.next.name}.` : ". Jornada completa."}</p>
          <div role="progressbar" aria-label={d.next ? `Progresso até ${d.next.name}` : "Jornada completa"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(d.progress * 100)}
            className="mt-3 h-3 max-w-md bg-tinta/15"><div className="h-full bg-roxo" style={{ width: `${d.progress * 100}%` }} /></div>
        </div>
      </div>
      <button type="button" className="mt-2 min-h-11 text-sm underline" onClick={() => setPlaying(!playing)}>{playing ? "Pausar tocha" : "Animar tocha"}</button>
      {full && (
        <>
          <ol aria-label="Jornada da Curiosidade" className="mt-6 grid grid-cols-2 gap-x-6 sm:grid-cols-5">
            {RANKS.map((r) => (
              <li key={r.name} aria-current={r === d.rank ? "step" : undefined} className={`border-t-4 py-2 ${d.days >= r.days ? "border-roxo font-semibold" : "border-tinta/20"}`}>
                {r.name}<span className="block text-sm font-normal">{r.days ? plural(r.days) : "Começo"}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 max-w-[65ch] text-sm">Cada dia conta uma vez, e ficar dias sem marcar não apaga suas conquistas. O NerdOut não verifica o que você fez longe da tela: vale o que você registra.</p>
        </>
      )}
    </section>
  );
}
