"use client";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { supabase, useAccount } from "@/lib/account";
import { useAppState } from "@/lib/store";
import { buildRoom, ROOM_OBJECTS, DUO_OBJECT, type Unlocked } from "@/lib/universe";

const INK = "#1d1830", CREAM = "#f6f0e4", PURPLE = "#8a02fc";
const s = { stroke: INK, strokeWidth: 2.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/** casas do tabuleiro em perspectiva (interpolação entre os 4 cantos) */
const BOARD = (() => {
  const P = (u: number, v: number) => { const xl = -38 + 12 * v, xr = 38 - 12 * v; return [xl + (xr - xl) * u, -18 * v] as const; };
  const out: ReactNode[] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if ((r + c) % 2) {
    const q = [P(c / 4, r / 4), P((c + 1) / 4, r / 4), P((c + 1) / 4, (r + 1) / 4), P(c / 4, (r + 1) / 4)];
    out.push(<path key={`${r}${c}`} d={`M${q.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}z`} fill={INK} />);
  }
  return out;
})();
/** desenhos dos objetos (estilo NerdOut: contorno grosso, cores chapadas); origem = base do objeto */
const ART: Record<string, ReactNode> = {
  livro: <g><rect x="-22" y="-34" width="11" height="34" fill={PURPLE} {...s} /><rect x="-11" y="-30" width="9" height="30" fill="#ffb21d" {...s} /><rect x="-2" y="-36" width="12" height="36" fill="#3ccf7a" {...s} /><rect x="10" y="-28" width="12" height="28" fill={CREAM} {...s} transform="rotate(12 16 0)" /></g>,
  violao: <g transform="rotate(-14)"><rect x="-4" y="-78" width="8" height="40" fill="#8a5a2b" {...s} /><rect x="-7" y="-88" width="14" height="12" fill={INK} /><ellipse cx="0" cy="-30" rx="15" ry="13" fill="#ffb21d" {...s} /><ellipse cx="0" cy="-10" rx="19" ry="15" fill="#ffb21d" {...s} /><circle cx="0" cy="-22" r="5" fill={INK} /></g>,
  telescopio: <g transform="scale(1.35)"><path d="M-14 0l14-28 14 28M0-28v28" fill="none" stroke="#e0a458" strokeWidth="3" strokeLinecap="round" /><g transform="rotate(-32 0 -32)"><rect x="-26" y="-40" width="50" height="14" rx="3" fill={CREAM} {...s} /><rect x="-30" y="-38" width="6" height="10" fill={PURPLE} {...s} /><rect x="22" y="-42" width="9" height="18" rx="2" fill={PURPLE} {...s} /></g></g>,
  computador: <g><rect x="-30" y="-42" width="60" height="38" rx="3" fill={INK} {...s} /><rect x="-25" y="-37" width="50" height="28" fill="#2aabee" /><path d="M-18-30h14M-18-24h22M-18-18h10" stroke={CREAM} strokeWidth="2.5" className="room-code" /><path d="M-8-4h16l4 4h-24z" fill={CREAM} {...s} /></g>,
  artefato: <g><path d="M-12 0c-4-10 0-18 4-22h16c4 4 8 12 4 22z" fill="#e0a458" {...s} /><path d="M-8-22c0-6 16-6 16 0" fill="#e0a458" {...s} /><path d="M-9-10h18" stroke={INK} strokeWidth="2" /><path d="M-6-14l3 3 3-3 3 3 3-3" fill="none" stroke={INK} strokeWidth="1.6" /></g>,
  tsuru: <g className="room-bob"><path d="M-22-8l18-6 6-14 4 14 18 4-20 6-6 4z" fill={CREAM} {...s} /><path d="M-4-14l6 10" stroke={INK} strokeWidth="1.6" /></g>,
  tabuleiro: <g><path d="M-38 0l12-18h52L38 0z" fill={CREAM} {...s} />{BOARD}<path d="M-38 0l12-18h52L38 0z" fill="none" {...s} /><path d="M10-14v-10m-4 0h8" stroke={INK} strokeWidth="3" /><circle cx="10" cy="-27" r="4" fill={PURPLE} {...s} /></g>,
  camera: <g><rect x="-18" y="-24" width="36" height="24" rx="3" fill={INK} {...s} /><rect x="-8" y="-29" width="12" height="6" fill={INK} /><circle cx="2" cy="-12" r="8" fill={CREAM} {...s} /><circle cx="2" cy="-12" r="3.5" fill={PURPLE} /><circle cx="-12" cy="-19" r="2" fill="#ffb21d" className="room-flash" /></g>,
  planta: <g><path d="M-12 0l-3-20h30l-3 20z" fill="#e0a458" {...s} /><g className="room-sway"><path d="M0-20c-2-14-16-18-20-30 12 0 20 10 20 30zM0-20c2-16 14-22 20-34-14 2-20 14-20 34zM0-20v-34" fill="#3ccf7a" {...s} /></g></g>,
  trofeu: <g><path d="M-14-36h28c0 16-6 22-14 22s-14-6-14-22z" fill="#ffcb3d" {...s} /><path d="M-14-30c-10 0-10 10 0 10M14-30c10 0 10 10 0 10" fill="none" {...s} /><path d="M-3-14h6v8h6v6h-18v-6h6z" fill="#ffcb3d" {...s} /><path d="M0-31l2 4 4 .5-3 3 1 4-4-2-4 2 1-4-3-3 4-.5z" fill={PURPLE} /></g>,
  medalha: <g className="room-swing"><path d="M-8-44l8 16 8-16" fill="none" stroke={PURPLE} strokeWidth="5" /><circle cx="0" cy="-18" r="11" fill="#ffcb3d" {...s} /><path d="M-4-18h8M0-22v8" stroke={INK} strokeWidth="2.5" /></g>,
};
/** onde cada objeto fica no quarto (viewBox 400×250) */
const SLOT: Record<string, [number, number, number?]> = {
  livro: [52, 92], trofeu: [104, 92], tsuru: [146, 90], artefato: [188, 92],
  computador: [218, 158], camera: [286, 158], violao: [52, 214], telescopio: [336, 214],
  planta: [372, 236], tabuleiro: [140, 236], medalha: [112, 50],
};

function RoomScene({ unlocked, onPick, picked }: { unlocked: Unlocked[]; onPick: (k: string) => void; picked?: string }) {
  const got = new Set(unlocked.map((u) => u.key));
  const all = [...ROOM_OBJECTS.map((o) => ({ key: o.key, name: o.name, goal: o.goal })), DUO_OBJECT];
  return (
    <svg viewBox="0 0 400 250" className="room block w-full" role="group" aria-label="Quarto">
      <rect width="400" height="250" fill="#2a2638" />
      <rect width="400" height="172" fill="#322c47" />
      <path d="M0 172h400v78H0z" fill="#4a3a2e" /><path d="M0 172h400" stroke={INK} strokeWidth="3" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${i * 64} 172l${-30 + i * 10} 78`} stroke="#3b2e24" strokeWidth="2" />)}
      <ellipse cx="150" cy="232" rx="78" ry="14" fill={PURPLE} opacity=".35" />
      <g><rect x="252" y="26" width="96" height="74" fill="#14112a" stroke={CREAM} strokeWidth="4" /><path d="M300 26v74M252 63h96" stroke={CREAM} strokeWidth="3" />
        {[[264, 40], [286, 52], [320, 36], [336, 74], [272, 84], [312, 88]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.8" fill="#fff" className="room-star" style={{ "--i": i } as CSSProperties} />)}
        <circle cx="330" cy="48" r="8" fill="#ffe9a8" /></g>
      <rect x="30" y="92" width="182" height="8" fill="#8a5a2b" stroke={INK} strokeWidth="2.5" />
      <path d="M190 158h120v6H190zM198 164v54M302 164v54" fill="#8a5a2b" stroke={INK} strokeWidth="2.5" />
      {all.map((o, i) => {
        const [x, y] = SLOT[o.key];
        const on = got.has(o.key);
        return (
          <g key={o.key} transform={`translate(${x} ${y})`}>
            <g className={`room-obj ${on ? "room-on" : "room-off"} ${picked === o.key ? "room-picked" : ""}`} style={{ "--i": i } as CSSProperties}
              role="button" tabIndex={0} aria-label={on ? `${o.name}: ver experiências` : `${o.name} bloqueado: ${o.goal}`} aria-pressed={picked === o.key}
              onClick={() => onPick(o.key)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(o.key); } }}>
              <rect x="-34" y="-60" width="68" height="64" fill="transparent" />
              {on ? ART[o.key] : <g><circle cx="0" cy="-16" r="14" fill="none" stroke={CREAM} strokeOpacity=".5" strokeWidth="2" strokeDasharray="4 4" /><text x="0" y="-11" textAnchor="middle" fontSize="14" fontWeight="700" fill={CREAM} opacity=".6">?</text></g>}
            </g>
          </g>
        );
      })}
    </svg>
  );
}

/** quarto completo com painel de detalhes; `handle` = visitar outra pessoa */
export function Room({ handle, title, demo = false }: { handle?: string; title?: string; demo?: boolean }) {
  const local = useAppState();
  const acc = useAccount();
  const [remote, setRemote] = useState<{ allowed: boolean; done?: { id: string; at?: number }[]; quests_done?: number } | null>(null);
  const [picked, setPicked] = useState<string>();
  useEffect(() => {
    let alive = true;
    if (!handle && !acc.session) return;
    supabase().rpc("nerdout_room", handle ? { handle } : {}).then(({ data }) => { if (alive) setRemote(data ?? { allowed: false }); });
    return () => { alive = false; };
  }, [handle, acc.session]);
  if (handle && (!remote || !remote.allowed)) return null;
  if (demo) return <section aria-label="Quarto completo (demonstração)" className="space-y-3"><div className="room-frame overflow-hidden border-2 border-white shadow-[6px_6px_0_#8a02fc]"><RoomScene unlocked={[...ROOM_OBJECTS, DUO_OBJECT].map((o) => ({ key: o.key, name: o.name, goal: o.goal, items: [] }))} onPick={() => {}} /></div></section>;
  const done = handle ? remote!.done ?? [] : Object.entries(local?.items ?? {}).filter(([, v]) => v.status === "done").map(([id, v]) => ({ id, at: v.doneAt }));
  const room = buildRoom(done, (handle ? remote?.quests_done : remote?.quests_done) ?? 0);
  const total = ROOM_OBJECTS.length + 1;
  const sel = room.unlocked.find((u) => u.key === picked);
  const lockedSel = !sel && picked ? [...ROOM_OBJECTS, DUO_OBJECT].find((o) => o.key === picked) : undefined;
  return (
    <section aria-label={title ?? "Meu Universo"} className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="display text-[32px] leading-none md:text-[40px]">{title ?? "Meu Universo"}</h2>
        <p className="label text-[11px] text-white/70">{room.unlocked.length}/{total} objetos</p>
      </div>
      <div className="room-frame overflow-hidden border-2 border-white shadow-[6px_6px_0_#8a02fc]">
        <RoomScene unlocked={room.unlocked} picked={picked} onPick={(k) => setPicked(picked === k ? undefined : k)} />
      </div>
      <div className="min-h-[72px]" aria-live="polite">
        {sel ? (
          <div className="sx-swap border-2 border-white/40 bg-card p-4">
            <p className="display text-[24px] leading-none">{sel.name}</p>
            <p className="mt-1 text-sm text-white/70">{sel.goal}</p>
            <ul className="mt-2 space-y-1 text-sm">{sel.items.slice(0, 5).map((x, i) => <li key={x.id || i}>✓ {x.title}{x.at ? <span className="text-white/55"> · {new Date(x.at).toLocaleDateString("pt-BR")}</span> : null}</li>)}</ul>
            {sel.items.length > 5 && <p className="mt-1 text-xs text-white/60">+{sel.items.length - 5} experiências</p>}
          </div>
        ) : lockedSel ? (
          <p className="sx-swap border-2 border-dashed border-white/40 p-4 text-sm"><b>{lockedSel.name}</b> ainda bloqueado. Para desbloquear: {lockedSel.goal.toLowerCase()}.</p>
        ) : <p className="text-sm text-white/65">{handle ? "Toque nos objetos para ver o que essa pessoa já fez." : "Cada objeto aparece quando você conclui algo da área. Toque para ver as experiências."}</p>}
      </div>
    </section>
  );
}
