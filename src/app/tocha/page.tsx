"use client";
import { useState } from "react";
import Link from "next/link";
import { RANKS } from "@/lib/rank";
import { TorchAnim, TORCH_MODES, FLAME } from "@/components/TorchFx";
import { Room } from "@/components/Room";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default function TochaLab() {
  const [replay, setReplay] = useState(0);
  const [rank, setRank] = useState(1);
  return (
    <main className="space-y-10">
      <header className="space-y-3">
        <p className="label text-roxo-claro">Laboratório · tocha</p>
        <h1 className="display text-[56px] leading-[0.86] md:text-[88px]">Animações<br />da <span className="text-roxo-claro">tocha</span></h1>
        <p className="max-w-[62ch] text-white/75">Todas as animações rodam do mesmo SVG em camadas. O arquivo para editar no Figma está em <a className="underline" href={`${base}/art/tocha-camadas.svg`} download>tocha-camadas.svg</a>: as camadas têm nomes (cabo, copa, chama, faíscas, fumaça).</p>
        <div className="flex flex-wrap items-end gap-3">
          <button type="button" onClick={() => setReplay((n) => n + 1)} className="brut-roxo min-h-12 px-5 font-semibold">↻ Repetir todas</button>
          <label className="text-sm">Cor do nível
            <select value={rank} onChange={(e) => { setRank(Number(e.target.value)); setReplay((n) => n + 1); }} className="mt-1 block min-h-12 border border-white/50 bg-card px-3">
              {RANKS.map((r, i) => <option key={r.name} value={i}>{r.name}</option>)}
            </select>
          </label>
          <Link href="/" className="min-h-12 px-2 underline">Voltar ao início</Link>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {TORCH_MODES.map((m) => (
          <article key={m.mode} className="painel flex flex-col items-center gap-3 p-4 text-center">
            <div className="grid h-40 place-items-center"><TorchAnim mode={m.mode} rank={rank} replay={replay} className="h-32 w-20 text-tinta" label={m.name} /></div>
            <h2 className="display text-[24px] leading-none">{m.name}</h2>
            <p className="text-sm">{m.when}</p>
            <code className="label text-[10px] opacity-70">mode=&quot;{m.mode}&quot;</code>
          </article>
        ))}
      </section>

      <section className="space-y-4">
        <h2 className="display text-[36px]">Cor da chama por nível</h2>
        <div className="grid grid-cols-5 gap-3 md:grid-cols-10">
          {RANKS.map((r, i) => (
            <div key={r.name} className="flex flex-col items-center gap-1 text-center">
              <TorchAnim mode="idle" rank={i} className="h-20 w-12" label={`Chama ${r.name}`} />
              <span className="text-xs font-semibold">{r.name}</span>
              <span className="flex gap-0.5" aria-hidden>{FLAME[i].slice(0, 2).map((c) => <i key={c} className="inline-block h-2.5 w-2.5 border border-white/50" style={{ background: c }} />)}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="space-y-4">
        <h2 className="display text-[36px]">Meu Universo: quarto completo</h2>
        <p className="text-white/70">Demonstração com todos os objetos desbloqueados (não são dados de ninguém).</p>
        <div className="max-w-3xl"><Room demo /></div>
      </section>
    </main>
  );
}
