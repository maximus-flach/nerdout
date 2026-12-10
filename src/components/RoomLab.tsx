"use client";
/* Laboratório do quarto: galeria de TODOS os modelos do catálogo (com verificação de geometria) + quarto local para testes.
   Usa só dados deste aparelho (localStorage); visitante é simulado por ?visita=apelido. */
import { useEffect, useState } from "react";
import { DEFS } from "@/lib/room3d";
import { Room } from "./Room";
import { RoomThumb } from "./RoomThumb";

type Info = { t: string; meshes: number; tris: number; materials: number; finite: boolean; size: number[]; fallback: boolean; lights: number };

export function RoomLab() {
  const [mode, setMode] = useState<{ gallery: boolean; visit?: string } | null>(null);
  const [info, setInfo] = useState<Record<string, Info>>({});
  useEffect(() => { const p = new URLSearchParams(location.search); const t = setTimeout(() => setMode({ gallery: p.has("galeria"), visit: p.get("visita") ?? undefined }), 0); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (!mode?.gallery) return; let alive = true;
    import("./roomScene").then(({ inspect }) => {
      let i = 0; const out: Record<string, Info> = {};
      const step = () => { if (!alive) return; for (const end = Math.min(i + 12, DEFS.length); i < end; i++) out[DEFS[i].t] = inspect(DEFS[i].t); setInfo({ ...out }); if (i < DEFS.length) setTimeout(step, 0); };
      step();
    });
    return () => { alive = false; };
  }, [mode]);
  if (!mode) return null;
  if (!mode.gallery) return <main className="mx-auto max-w-6xl p-4"><Room handle={mode.visit} title={mode.visit ? `Quarto de ${mode.visit}` : undefined} /></main>;
  const list = Object.values(info); const bad = list.filter((x) => !x.meshes || !x.finite || x.fallback);
  const summary = { models: DEFS.length, inspected: list.length, empty: list.filter((x) => !x.meshes).length, nonFinite: list.filter((x) => !x.finite).length, fallback: list.filter((x) => x.fallback).length, maxMeshes: Math.max(0, ...list.map((x) => x.meshes)), maxTris: Math.max(0, ...list.map((x) => x.tris)), totalTris: list.reduce((a, x) => a + x.tris, 0) };
  return (
    <main className="mx-auto max-w-7xl space-y-4 p-4">
      <h1 className="display text-4xl">Galeria do quarto</h1>
      <p className="label text-xs" data-testid="lab-summary" data-summary={JSON.stringify(summary)}>{summary.inspected}/{summary.models} modelos · vazios {summary.empty} · geometria inválida {summary.nonFinite} · sem modelo {summary.fallback} · máx. {summary.maxMeshes} malhas / {summary.maxTris} triângulos</p>
      {bad.length > 0 && <p role="alert" className="text-[#ff9ab8]">Com problema: {bad.map((x) => x.t).join(", ")}</p>}
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-10" data-testid="lab-grid">
        {DEFS.map((d) => { const x = info[d.t]; return (
          <li key={d.t} className="flex flex-col items-center border border-white/25 bg-[#efe9f6] p-1 text-center text-[10px] leading-tight text-black" data-model={d.t} data-meshes={x?.meshes} data-tris={x?.tris} data-ok={x ? String(!!x.meshes && x.finite && !x.fallback) : undefined}>
            <RoomThumb t={d.t} icon={d.icon} size={96} />
            <b className="mt-1 line-clamp-1">{d.name}</b>
            <span className="text-black/60">{d.cat} · {x ? `${x.meshes}m ${x.tris}t` : "…"}</span>
          </li>
        ); })}
      </ul>
    </main>
  );
}
