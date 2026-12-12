"use client";
/* eslint-disable @next/next/no-img-element */
import { useState, type CSSProperties } from "react";
import Link from "next/link";
import type { Item } from "@/lib/catalog";
import { useAppState, setItemStatus } from "@/lib/store";
import { activityImage, categoryOf, shortTitle, topicOf } from "@/lib/activities";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** cor de apoio e símbolo por área — a ilustração provisória segue o estilo NerdOut (grafite, creme, roxo + 1 cor) */
const AREA: Record<string, { c: string; g: string }> = {
  "Ciência": { c: "#3ccf7a", g: "M50 18a32 32 0 1 0 .1 0zM50 30v40M30 50h40" },
  "Ar livre": { c: "#7bd389", g: "M20 74 42 34l12 20 8-12 18 32z" },
  "História": { c: "#e0a458", g: "M26 72V40l24-14 24 14v32zM38 72V50h24v22" },
  "Mitologia": { c: "#ffcb3d", g: "M50 18l9 22 24 2-18 15 6 24-21-13-21 13 6-24-18-15 24-2z" },
  "Humanidades": { c: "#ff9f6b", g: "M22 34h56v30H50l-14 12V64H22z" },
  "Tecnologia": { c: "#2aabee", g: "M24 30h52v34H24zM40 74h20M50 64v10M34 40l8 8-8 8M50 56h14" },
  "Jogos": { c: "#ff5d8f", g: "M22 40h56v26H22zM34 46v14M27 53h14M64 50a3 3 0 1 0 .1 0M70 58a3 3 0 1 0 .1 0" },
  "Arte": { c: "#ff7ab6", g: "M30 72c-8-30 14-50 40-44 10 3 8 16-2 16-8 0-6 10 2 12 8 2 4 18-14 18-12 0-22-2-26-2z" },
  "Literatura": { c: "#c49bff", g: "M22 30c10-4 20-2 28 4v40c-8-6-18-8-28-4zM50 34c8-6 18-8 28-4v40c-10-4-20-2-28 4" },
  "Idiomas": { c: "#5ad1c8", g: "M20 30h40v24H36l-10 8v-8h-6zM46 46h34v24h-6v8l-10-8H46z" },
  "Mão na massa": { c: "#ffb21d", g: "M30 70 62 38l8 8-32 32h-8zM58 34l8-8 8 8-8 8" },
  "Música": { c: "#b66dff", g: "M40 70a8 6 0 1 1 0-.1V30l30-6v38a8 6 0 1 1 0-.1V36l-30 6" },
  "Esporte": { c: "#ff6b4a", g: "M50 18a32 32 0 1 0 .1 0zM50 38l10 7-4 12H44l-4-12z" },
  "Artes e ofícios": { c: "#e6b17e", g: "M28 70c0-18 10-30 22-30s22 12 22 30zM36 40c0-10 6-16 14-16s14 6 14 16" },
};
function hash(t: string) { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

/** imagem 16:9 da atividade: definitiva (WebP) quando existir; senão, provisória gerada com semente no id */
export function ActivityArt({ item, className = "" }: { item: Item; className?: string }) {
  const [broken, setBroken] = useState(false);
  const img = activityImage(item);
  if (img && !broken) return <img src={`${base}/${img}`} alt="" loading="lazy" decoding="async" width={640} height={360} onError={() => setBroken(true)} className={`aspect-video w-full object-cover ${className}`} />;
  const area = AREA[categoryOf(item)] ?? AREA["Mão na massa"];
  const h = hash(item.id), r = (k: number) => ((h >>> k) & 255) / 255;
  const dots = Array.from({ length: 7 }, (_, i) => [8 + ((h >>> i * 3) % 84) * 1.6, 8 + ((h >>> i * 5) % 70) * 0.75, 2 + (i % 3)] as const);
  return (
    <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" className={`act-ph aspect-video w-full ${className}`} role="img" aria-label={`Ilustração provisória: ${topicOf(item)}`} style={{ "--c": area.c } as CSSProperties}>
      <rect width="160" height="90" fill="#211e2d" />
      <circle cx={30 + r(3) * 100} cy={20 + r(9) * 50} r={28 + r(5) * 14} fill="#8a02fc" opacity=".55" className="act-ph-blob" />
      <rect x={r(11) * 90} y={56 + r(13) * 20} width={60 + r(7) * 40} height="10" fill={area.c} opacity=".85" transform={`rotate(${-6 + r(2) * 12} 80 60)`} />
      {dots.map(([x, y, s], i) => <circle key={i} cx={x} cy={y} r={s * 0.6} fill="#f6f0e4" opacity=".55" className="act-ph-dot" style={{ "--i": i } as CSSProperties} />)}
      <g transform={`translate(${52 + r(17) * 20} 9) scale(.72)`} className="act-ph-glyph">
        <rect x="8" y="8" width="84" height="84" fill="#f6f0e4" stroke="#16141f" strokeWidth="5" />
        <path d={area.g} fill={area.c} stroke="#16141f" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** card enxuto: imagem, categoria, título curto, duração, custo, Explorar e salvar */
export function ActivityTile({ item, reason, priority = false }: { item: Item; reason?: string; priority?: boolean }) {
  const s = useAppState();
  const st = s?.items[item.id]?.status;
  const href = `/conteudo/${encodeURIComponent(item.id)}/`;
  return (
    <article className={`act-card group flex h-full flex-col ${st === "done" ? "act-done" : ""}`}>
      <Link href={href} className="relative block overflow-hidden border-b border-white/15" tabIndex={-1} aria-hidden>
        <ActivityArt item={item} className={`transition duration-300 group-hover:scale-[1.04] ${st === "done" ? "opacity-70" : ""}`} />
        {st === "done" && <span className="label absolute left-2 top-2 border-2 border-white bg-creme px-2 py-1 text-[10px] text-tinta">✓ Feito</span>}
        {st === "started" && <span className="label absolute left-2 top-2 border-2 border-white bg-roxo px-2 py-1 text-[10px] text-white">▶ Em andamento</span>}
      </Link>
      <div className="act-copy flex flex-1 flex-col gap-2 p-3">
        <p className="label text-[10px] text-roxo-claro">{categoryOf(item)} · {topicOf(item)}</p>
        <h3 className={`display break-words leading-tight ${priority ? "text-[30px] md:text-[36px]" : "text-xl"}`}><Link href={href} className="hover:underline decoration-roxo decoration-4 underline-offset-4">{shortTitle(item)}</Link></h3>
        {reason && <p className="text-[12px] text-white/65">→ {reason}</p>}
        <div className="label mt-auto flex flex-wrap gap-1.5 pt-1 text-[10px]">
          {item.duration && <span className="border border-white/40 px-1.5 py-0.5">◷ {item.duration}</span>}
          {item.cost && <span className="border border-white/40 px-1.5 py-0.5">{item.cost}</span>}
        </div>
        <div className="flex gap-2 pt-1">
          <Link href={href} className="act-explore flex min-h-11 flex-1 items-center px-1 text-sm font-semibold">Explorar →</Link>
          <button type="button" onClick={() => setItemStatus(item.id, st === "saved" ? undefined : "saved", item)} aria-pressed={st === "saved"}
            aria-label={st === "saved" ? `Remover dos salvos: ${shortTitle(item)}` : `Salvar: ${shortTitle(item)}`} title={st === "saved" ? "Salvo" : "Salvar"}
            className={`act-save grid min-h-11 w-11 place-items-center border-2 text-lg ${st === "saved" ? "border-white bg-white text-black" : "border-white/50"}`}>
            {st === "saved" ? "★" : "☆"}
          </button>
        </div>
      </div>
    </article>
  );
}
