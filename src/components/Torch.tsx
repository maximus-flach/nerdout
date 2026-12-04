"use client";
import type { CSSProperties } from "react";
import { discipline, RANKS } from "@/lib/rank";
import type { State } from "@/lib/store";

const SPARKS = [[-26, -30], [-14, -44], [0, -50], [15, -42], [27, -28], [-30, -10], [30, -8]];

/** tocha vetorial; `burst` toca a animação de acender uma única vez */
export function Torch({ lit, burst = false, className = "h-24 w-16" }: { lit: boolean; burst?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 64 96" data-lit={lit} className={`shrink-0 overflow-visible ${burst ? "torch-burst" : ""} ${className}`} aria-hidden>
      <path d="M25 54h14l-4 40h-6z" fill="#4b0a86" />
      <path d="M27 66h10M28 76h8" stroke="#b66dff" strokeWidth="2.5" />
      <path d="M16 44h32l-5 13H21z" fill="#8a02fc" stroke="#1d1830" strokeWidth="2.5" strokeLinejoin="round" />
      {lit ? (
        <g className="torch-flame">
          <path d="M32 2c3 11 17 17 17 30 0 8-7 13-17 13s-17-5-17-13c0-7 5-10 7-17 3 3 4 5 5 8 4-6 6-12 5-21Z" fill="#8a02fc" />
          <path d="M33 17c2 7 9 10 9 18 0 6-4 9-10 9s-10-4-10-9c0-4 3-6 4-10l4 4c2-4 3-7 3-12Z" fill="#b66dff" />
          <path d="M32 29c1 4 5 5 5 10 0 3-2 5-5 5s-5-2-5-5c0-4 4-6 5-10Z" fill="#fff" />
        </g>
      ) : <path d="M32 12c3 9 12 13 12 22 0 5-4 8-12 8s-12-3-12-8c0-9 9-13 12-22Z" fill="none" stroke="#1d1830" strokeOpacity=".45" strokeWidth="2" strokeDasharray="4 4" />}
      {burst && SPARKS.map(([x, y], i) => (
        <circle key={i} className="torch-spark" cx="32" cy="28" r={i % 2 ? 2 : 3} fill={i % 2 ? "#b66dff" : "#8a02fc"} style={{ "--dx": `${x}px`, "--dy": `${y}px`, "--i": i } as CSSProperties} />
      ))}
    </svg>
  );
}

const plural = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`;

/** patente, progresso e tocha do dia */
export function TorchPanel({ s, full = false }: { s: State; full?: boolean }) {
  const d = discipline(s.log);
  return (
    <section aria-label="Disciplina" className="painel p-5 md:p-7">
      <div className="flex items-center gap-5 md:gap-8">
        <Torch lit={d.lit} className={full ? "h-32 w-20 md:h-40 md:w-28" : "h-24 w-16"} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{d.lit ? "Tocha acesa hoje" : "Tocha apagada: marque algo como feito hoje para acender"}</p>
          <h2 className={`display mt-1 text-roxo ${full ? "text-[48px] md:text-[72px]" : "text-[40px]"}`}>{d.rank.name}</h2>
          <p className="mt-1">{plural(d.days)} com algo feito{d.next ? `. ${d.missing === 1 ? "Falta" : "Faltam"} ${plural(d.missing)} para ${d.next.name}.` : ". Jornada completa."}</p>
          <div role="progressbar" aria-label={d.next ? `Progresso até ${d.next.name}` : "Jornada completa"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(d.progress * 100)}
            className="mt-3 h-3 max-w-md bg-tinta/15"><div className="h-full bg-roxo" style={{ width: `${d.progress * 100}%` }} /></div>
        </div>
      </div>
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
