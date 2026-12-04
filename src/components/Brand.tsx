"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import Link from "next/link";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** óculos do logo, como glifo vetorial (separador das fitas e ícone) */
export function Glasses({ className = "h-3 w-7", color = "currentColor" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 70 26" className={className} aria-hidden fill="none">
      <path fill={color} d="M2 4.5C2 3 3 2 4.6 1.8 13 .8 22 1 28 3.6c2.5 1.1 4.3 2.2 7 2.2s4.5-1.1 7-2.2C48 1 57 .8 65.4 1.8 67 2 68 3 68 4.5v1.6c0 .8-.5 1.4-1.2 1.7-1.3.6-1.7 1.5-2 3.3-.9 6.6-4 12.4-13.5 12.4-8.8 0-11.4-5.6-12.8-11.2-.4-1.6-1.4-2.3-3.5-2.3s-3.1.7-3.5 2.3C30.1 17.9 27.5 23.5 18.7 23.5 9.2 23.5 6.1 17.7 5.2 11.1c-.3-1.8-.7-2.7-2-3.3C2.5 7.5 2 6.9 2 6.1V4.5Zm7.8 5.6c.4 4.6 2.6 9.3 9.1 9.3 6.2 0 8.1-3.9 9-8.6.4-2-1-3.4-5.4-4-4-.5-8.5-.2-11 .7-1.3.5-1.8 1.3-1.7 2.6Zm50.4 0c.1-1.3-.4-2.1-1.7-2.6-2.5-.9-7-1.2-11-.7-4.4.6-5.8 2-5.4 4 .9 4.7 2.8 8.6 9 8.6 6.5 0 8.7-4.7 9.1-9.3Z" />
    </svg>
  );
}

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <Link href="/" className="flex min-h-11 items-center gap-2" aria-label="NerdOut, início">
      <img src={`${base}/logo-mark.png`} alt="" width={size} height={size} className="shrink-0" style={{ height: size, width: "auto" }} />
      <span className="display text-[22px] leading-none tracking-wide">Nerd<span className="text-roxo-claro">Out</span></span>
    </Link>
  );
}

/** fita inclinada com letreiro rolando, de ponta a ponta da tela (assinatura visual) */
export function Tape({ words, className = "" }: { words: string[]; className?: string }) {
  const [paused, setPaused] = useState(false);
  const [playReduced, setPlayReduced] = useState(false);
  if (!words.length) return null;
  const labels = Array.from({ length: Math.max(1, Math.ceil(12 / words.length)) }, () => words).flat();
  const row = (
    <div className="tape-segment">
      {labels.map((w, i) => (
        <span key={i} className="flex shrink-0 items-center gap-5 whitespace-nowrap">
          <span className="display text-[22px] text-white md:text-[26px]">{w}</span>
          <Glasses className="h-3 w-8 shrink-0" color="#fff" />
        </span>
      ))}
    </div>
  );
  return (
    <div className={`tape-wrap ${className}`}>
      <div className="tape" aria-hidden><div className="tape-track" data-paused={paused} data-play-reduced={playReduced}>{row}{row}</div></div>
      <div className="tape-control mx-auto flex max-w-6xl justify-end px-4 pt-2">
        <button type="button" className="label min-h-11 px-2 text-white/70 hover:text-white" onClick={() => setPaused(!paused)}>
          {paused ? "Retomar faixa" : "Pausar faixa"}
        </button>
      </div>
      <div className="tape-reduced-control mx-auto flex max-w-6xl justify-end px-4 pt-2">
        <button type="button" className="label min-h-11 px-2 text-white/70" onClick={() => { setPlayReduced(!playReduced); setPaused(false); }}>{playReduced ? 'Pausar faixa' : 'Animar faixa'}</button>
      </div>
    </div>
  );
}

export function SectionTitle({ n, children, sub, action }: { n?: string; children: React.ReactNode; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        <div className="flex items-baseline gap-3">
          {n && <span className="label text-roxo-claro">{n}</span>}
          <h2 className="display text-[30px] md:text-[38px]">{children}</h2>
        </div>
        {sub && <p className="mt-1 text-sm text-muted md:text-[15px]">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
