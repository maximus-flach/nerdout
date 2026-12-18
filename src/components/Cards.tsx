"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import Link from "next/link";
import { KIND_LABEL, statusWords, getItem, type Item } from "@/lib/catalog";
import { useAppState, setItemStatus, type Status } from "@/lib/store";
import { ActivityTile } from "./ActivityCards";
import { interestMedia } from "@/lib/editorial-media";
import { Obj3D } from "@/components/Obj3D";
import { KIND_OBJ } from "@/lib/objetos";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const src = (u: string) => (u.startsWith("http") ? u : `${base}/${u}`);

/** imagem com as cores originais; sem imagem (ou se quebrar), vira um bloco tipográfico da marca */
export function Art({ item, className = "", rounded = false }: { item: Item; className?: string; rounded?: boolean }) {
  // 0 = capa original; 1 = nova tentativa (Wikimedia às vezes limita com 429); 2 = foto licenciada do tema
  const [tries, setTries] = useState(0);
  const fallback = item.interests.map((i) => interestMedia(i)).find(Boolean);
  if (item.image && tries < 2) {
    return (
      <div className={`overflow-hidden border-2 border-white bg-card2 ${rounded ? "rounded-full" : ""} ${className}`}>
        <img key={tries} src={src(item.image) + (tries ? (item.image.includes("?") ? "&" : "?") + "r=1" : "")} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"
          onError={() => (tries === 0 ? setTimeout(() => setTries(1), 1500 + Math.random() * 2000) : setTries(2))} className="h-full w-full object-cover" />
      </div>
    );
  }
  if (fallback) return (
    <div className={`art-fallback relative overflow-hidden border-2 border-white bg-card2 ${rounded ? "rounded-full" : ""} ${className}`}>
      <img src={fallback} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" aria-hidden />
      <Obj3D name={KIND_OBJ[item.kind]} size={30} className="absolute left-1 top-1 drop-shadow" />
      <span className="display absolute inset-x-1.5 bottom-1.5 line-clamp-4 break-words text-[13px] leading-[1] text-white">{item.title}</span>
    </div>
  );
  return (
    <div className={`relative flex flex-col justify-between overflow-hidden border-2 border-white bg-roxo p-2 ${rounded ? "rounded-full" : ""} ${className}`}>
      <Obj3D name={KIND_OBJ[item.kind]} size={34} />
      <span className="display line-clamp-4 break-words text-[13px] leading-[1] text-white">{item.title}</span>
    </div>
  );
}

/** link do card: itens do catálogo abrem a página de detalhe; itens de temas abertos abrem a fonte */
function CardLink({ item, className, children }: { item: Item; className?: string; children: React.ReactNode }) {
  if (getItem(item.id)) return <Link href={`/conteudo/${item.id}/`} aria-label={item.title} className={className}>{children}</Link>;
  if (item.url) return <a href={item.url} target="_blank" rel="noopener noreferrer" className={className}>{children}<span className="sr-only"> (abre em nova aba)</span></a>;
  return <div className={className}>{children}</div>;
}

/** progresso em 1 toque: o botão principal é sempre o PRÓXIMO passo (Comecei → Terminei) */
export function QuickStatus({ item, compact }: { item: Item; compact?: boolean }) {
  const s = useAppState();
  const st = s?.items[item.id]?.status;
  const w = statusWords(item.kind);
  const set = (v: Status | undefined) => setItemStatus(item.id, v, item);
  const btn = "label min-h-11 border-2 px-2 text-[10px] transition";
  if (item.kind === "activity") {
    return (
      <div className="flex flex-wrap gap-1.5">
        {st !== "done" && <button type="button" onClick={() => set("started")} aria-pressed={st === "started"}
          className={`${btn} flex-1 border-white/60 ${st === "started" ? "bg-white text-black" : "text-white"}`}>
          {st === "started" ? "Fazendo" : "Comecei"}
        </button>}
        <button type="button" onClick={() => set(st === "done" ? undefined : "done")} aria-pressed={st === "done"}
          className={`${btn} flex-1 ${st === "done" ? "border-white bg-white text-black" : "border-white bg-roxo text-white"}`}>
          {st === "done" ? "✓ Feito" : w.done}
        </button>
        <button type="button" onClick={() => set(st === "saved" ? undefined : "saved")} aria-pressed={st === "saved"} title={w.saved}
          className={`${btn} ${st === "saved" ? "border-white bg-white text-black" : "border-white/50 text-white"}`}>
          {compact ? (st === "saved" ? "■" : "□") : w.saved}
        </button>
      </div>
    );
  }
  if (item.kind === "channel") {
    return (
      <button type="button" onClick={() => set(st ? undefined : "saved")} aria-pressed={!!st}
        className={`${btn} w-full ${st ? "border-white bg-white text-black" : "border-white text-white"}`}>{st ? "✓ Seguindo" : "+ Seguir"}</button>
    );
  }
  const next: Status = !st || st === "saved" ? "started" : st === "started" ? "done" : "done";
  const nextLabel = !st || st === "saved" ? `Comecei` : st === "started" ? `Terminei` : `✓ ${w.done}`;
  return (
    <div className="flex gap-1.5">
      <button type="button" onClick={() => set(st === "done" ? "started" : next)} aria-pressed={st === "done"}
        aria-label={`${nextLabel}: ${item.title}`}
        className={`${btn} flex-1 ${st === "done" ? "border-white bg-white text-black" : st === "started" ? "border-white bg-roxo text-white" : "border-white text-white hover:bg-roxo"}`}>
        {nextLabel}
      </button>
      {(!st || st === "saved") && (
        <button type="button" onClick={() => set(st === "saved" ? undefined : "saved")} aria-pressed={st === "saved"}
          title={w.saved} aria-label={`${w.saved}: ${item.title}`}
          className={`${btn} w-9 ${st === "saved" ? "border-white bg-white text-black" : "border-white/50 text-white"}`}>
          {st === "saved" ? "■" : "□"}
        </button>
      )}
    </div>
  );
}

function StatusTag({ item }: { item: Item }) {
  const s = useAppState();
  const st = s?.items[item.id]?.status;
  if (!st) return null;
  const w = statusWords(item.kind);
  return <span className="label absolute left-2 top-2 z-10 border border-black bg-white px-1.5 py-0.5 text-[9px] text-black">{w[st]}</span>;
}

/** livros, filmes, séries, jogos e podcasts: capa em destaque */
export function PosterCard({ item, reason, className = "" }: { item: Item; reason?: string; className?: string }) {
  const square = item.kind === "podcast";
  return (
    <div className={`rise flex flex-col gap-2 ${className}`}>
      <CardLink item={item} className="group relative block">
        <StatusTag item={item} />
        <Art item={item} className={`${square ? "aspect-square" : "aspect-[2/3]"} w-full shadow-[5px_5px_0_#8a02fc] transition group-hover:-translate-y-0.5`} />
      </CardLink>
      <CardLink item={item} className="min-h-[52px]">
        <p className="label text-[9px] text-roxo-claro">{item.format ?? KIND_LABEL[item.kind]}{item.year ? ` · ${item.year}` : ""}</p>
        <h3 className="line-clamp-2 text-[14px] font-semibold leading-tight">{item.title}</h3>
        {item.creator && item.kind === "book" && <p className="truncate text-[12px] text-muted">{item.creator}</p>}
        {reason && <p className="mt-0.5 line-clamp-2 text-[11px] text-white/60">→ {reason}</p>}
      </CardLink>
      <div className="mt-auto"><QuickStatus item={item} compact /></div>
    </div>
  );
}

/** vídeo específico do YouTube: miniatura 16:9 com duração */
export function VideoCard({ item, className = "" }: { item: Item; className?: string }) {
  return (
    <div className={`rise flex flex-col gap-2 ${className}`}>
      <CardLink item={item} className="group relative block">
        <StatusTag item={item} />
        <Art item={item} className="aspect-video w-full shadow-[5px_5px_0_#8a02fc]" />
        {item.minutes ? <span className="label absolute bottom-2 right-2 bg-black px-1.5 py-0.5 text-[10px]">{item.minutes} min</span> : null}
      </CardLink>
      <CardLink item={item} className="min-h-[52px]">
        <h3 className="line-clamp-2 text-[14px] font-semibold leading-tight">{item.title}</h3>
        <p className="truncate text-[12px] text-muted">{item.creator}{item.views ? ` · ${fmtNum(item.views)} visualizações` : ""}</p>
      </CardLink>
      <div className="mt-auto"><QuickStatus item={item} compact /></div>
    </div>
  );
}

/** canal do YouTube */
export function ChannelCard({ item, className = "" }: { item: Item; className?: string }) {
  return (
    <div className={`rise brut flex flex-col items-center gap-2 bg-card p-3 text-center ${className}`}>
      <CardLink item={item} className="flex flex-col items-center gap-2">
        <Art item={item} rounded className="h-20 w-20" />
        <h3 className="line-clamp-2 text-[14px] font-semibold leading-tight">{item.title}</h3>
        <p className="text-[12px] text-muted">{item.subs ? `${fmtNum(item.subs)} inscritos` : item.creator}</p>
      </CardLink>
      <div className="mt-auto w-full"><QuickStatus item={item} /></div>
    </div>
  );
}

/** atividade fora da tela: card enxuto (detalhes, ficha e progresso ficam na página da atividade) */
export function ActivityCard({ item, reason }: { item: Item; reason?: string; topic?: string }) {
  return <ActivityTile item={item} reason={reason} />;
}

/** escolhe o card certo para o tipo */
export function ItemTile({ item, reason, className }: { item: Item; reason?: string; className?: string }) {
  if (item.kind === "video") return <VideoCard item={item} className={className} />;
  if (item.kind === "channel") return <ChannelCard item={item} className={className} />;
  if (item.kind === "activity") return <ActivityCard item={item} reason={reason} />;
  if (item.kind === "read") return <ReadCard item={item} />;
  return <PosterCard item={item} reason={reason} className={className} />;
}

/** leitura (verbete da Wikipedia etc.) */
export function ReadCard({ item }: { item: Item }) {
  return (
    <div className="rise brut flex h-full flex-col gap-2 bg-card p-4">
      <p className="label text-[10px] text-roxo-claro">¶ {item.creator ?? "Leitura"}</p>
      <CardLink item={item} className="flex min-h-11 items-center"><h3 className="text-[16px] font-semibold leading-snug underline decoration-roxo decoration-2 underline-offset-4">{item.title}</h3></CardLink>
      {item.description && <p className="line-clamp-4 text-[13px] text-white/70">{item.description}</p>}
      <div className="mt-auto"><QuickStatus item={item} /></div>
    </div>
  );
}

/** linha compacta (para "em andamento", biblioteca etc.) */
export function ItemRow({ item, sub }: { item: Item; sub?: string }) {
  return (
    <div className="rise brut flex h-full items-center gap-3 bg-card p-2.5">
      <CardLink item={item} className="shrink-0">
        <Art item={item} rounded={item.kind === "channel"} className={item.kind === "video" ? "aspect-video w-24" : item.kind === "podcast" || item.kind === "channel" ? "h-16 w-16" : "h-20 w-14"} />
      </CardLink>
      <CardLink item={item} className="min-w-0 flex-1">
        <p className="label flex items-center gap-1 text-[9px] text-roxo-claro"><Obj3D name={KIND_OBJ[item.kind]} size={18} />{item.format ?? KIND_LABEL[item.kind]}</p>
        <h3 className="line-clamp-2 text-[14px] font-semibold leading-tight">{item.title}</h3>
        {sub && <p className="truncate text-[12px] text-muted">{sub}</p>}
      </CardLink>
      <div className="w-[116px] shrink-0"><QuickStatus item={item} /></div>
    </div>
  );
}

export function fmtNum(n: number) {
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(".", ",")} mi`;
  if (n >= 1e3) return `${Math.round(n / 1e3)} mil`;
  return String(n);
}
