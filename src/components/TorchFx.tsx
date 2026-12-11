"use client";
/**
 * Tocha animada do NerdOut. Um único SVG em camadas nomeadas (cabo, copa, chama, faíscas, fumaça);
 * cada modo só troca classes CSS. O mesmo desenho existe em public/art/tocha-camadas.svg para editar no Figma.
 */
import type { CSSProperties } from "react";
import { RANKS } from "@/lib/rank";

export type TorchMode = "idle" | "ignite" | "low" | "out" | "relight" | "sparks" | "levelup" | "sleep";

/** cor da chama por nível: começa no roxo da marca e esquenta até o dourado da Lenda */
export const FLAME: [string, string, string][] = [
  ["#8a02fc", "#b66dff", "#ffffff"], // Centelha
  ["#9b2cff", "#c98bff", "#ffffff"], // Curioso
  ["#6d3bff", "#8fb4ff", "#ffffff"], // Explorador
  ["#3f6bff", "#7fd3ff", "#ffffff"], // Desbravador
  ["#1fa5c9", "#7ff0d8", "#ffffff"], // Investigador
  ["#21b36b", "#b8f56d", "#ffffff"], // Conector
  ["#e0b100", "#ffe066", "#fffbe6"], // Inventor
  ["#ff8a00", "#ffc24d", "#fff4d6"], // Pioneiro
  ["#ff4d2e", "#ffa04d", "#fff0d6"], // Farol
  ["#ffb21d", "#fff0a0", "#ffffff"], // Lenda NerdOut
];
export const rankIndex = (name: string) => Math.max(0, RANKS.findIndex((r) => r.name === name));

const SPARKS = [[-26, -30], [-14, -46], [0, -54], [15, -44], [27, -28], [-31, -10], [31, -8], [-8, -60], [9, -62]];
const SMOKE = [0, 1, 2];

export const TORCH_MODES: { mode: TorchMode; name: string; when: string }[] = [
  { mode: "ignite", name: "Acender", when: "Primeira coisa feita no dia." },
  { mode: "idle", name: "Chama viva", when: "Tocha acesa, em repouso." },
  { mode: "low", name: "Quase apagando", when: "Ontem valeu, hoje ainda nada." },
  { mode: "out", name: "Apagar com fumaça", when: "A ofensiva acabou." },
  { mode: "relight", name: "Reacender", when: "Voltou depois de dias parado." },
  { mode: "sparks", name: "Explosão de faíscas", when: "Marcos de ofensiva: 7, 30 e 100 dias." },
  { mode: "levelup", name: "Subir de nível", when: "A chama cresce e muda de cor." },
  { mode: "sleep", name: "Tocha dormindo", when: "Ainda nada feito: tocha apagada, balançando de leve." },
];

export function TorchAnim({ mode = "idle", rank = 0, className = "h-24 w-16", label, replay = 0, playing = false }: { mode?: TorchMode; rank?: number; className?: string; label?: string; replay?: number; playing?: boolean }) {
  const [outer, inner, core] = FLAME[Math.min(FLAME.length - 1, Math.max(0, rank))];
  const prev = FLAME[Math.max(0, rank - 1)];
  const flameOn = mode !== "sleep";
  return (
    <svg data-playing={playing} key={mode + replay} viewBox="0 0 64 96" className={`tf tf-${mode} shrink-0 overflow-visible ${className}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      style={{ "--f1": outer, "--f2": inner, "--f3": core, "--p1": prev[0], "--p2": prev[1] } as CSSProperties}>
      <g id="cabo" className="tf-handle">
        <path d="M25 54h14l-4 40h-6z" fill="#4b0a86" />
        <path d="M27 66h10M28 76h8" stroke="#b66dff" strokeWidth="2.5" />
      </g>
      <g id="brasas" className="tf-embers">
        <ellipse cx="32" cy="45" rx="11" ry="3" fill="var(--f1)" opacity=".55" />
      </g>
      {flameOn && (
        <g id="chama" className="tf-flame">
          <path className="tf-outer" d="M32 2c3 11 17 17 17 30 0 8-7 13-17 13s-17-5-17-13c0-7 5-10 7-17 3 3 4 5 5 8 4-6 6-12 5-21Z" fill="var(--f1)" />
          <path className="tf-inner" d="M33 17c2 7 9 10 9 18 0 6-4 9-10 9s-10-4-10-9c0-4 3-6 4-10l4 4c2-4 3-7 3-12Z" fill="var(--f2)" />
          <path className="tf-core" d="M32 29c1 4 5 5 5 10 0 3-2 5-5 5s-5-2-5-5c0-4 4-6 5-10Z" fill="var(--f3)" />
        </g>
      )}
      {!flameOn && <path className="tf-ghost" d="M32 12c3 9 12 13 12 22 0 5-4 8-12 8s-12-3-12-8c0-9 9-13 12-22Z" fill="none" stroke="currentColor" strokeOpacity=".4" strokeWidth="2" strokeDasharray="4 4" />}
      <g id="copa" className="tf-cup">
        <path d="M16 44h32l-5 13H21z" fill="#8a02fc" stroke="#1d1830" strokeWidth="2.5" strokeLinejoin="round" />
      </g>
      <g id="fumaca" className="tf-smoke">
        {SMOKE.map((i) => <circle key={i} cx={30 + i * 2} cy="34" r={4 + i} fill="#9a94ad" style={{ "--i": i } as CSSProperties} />)}
      </g>
      <g id="faiscas" className="tf-sparks">
        {SPARKS.map(([x, y], i) => <circle key={i} cx="32" cy="26" r={i % 2 ? 2 : 3} fill={i % 3 ? "var(--f2)" : "var(--f1)"} style={{ "--dx": `${x}px`, "--dy": `${y}px`, "--i": i } as CSSProperties} />)}
      </g>
      {mode === "sleep" && <g className="tf-zz" fill="currentColor" opacity=".55"><text x="44" y="18" fontSize="10" fontWeight="700">z</text><text x="50" y="9" fontSize="7" fontWeight="700">z</text></g>}
    </svg>
  );
}
