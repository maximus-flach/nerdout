"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import { supabase, useAccount } from "@/lib/account";
import { useAppState } from "@/lib/store";
import { buildRoom, ROOM_OBJECTS, DUO_OBJECT } from "@/lib/universe";
import { CATS, DEF, DEFS, DEFAULT_LAYOUT, ENVS, FLOORS, FLOOR_TEX, LEDS, MAX_ITEMS, MOODS, ROOM, WALLS, WALL_TEX, clampFloor, sanitize, spotFor, type Cat, type Def, type Layout, type Placed } from "@/lib/room3d";
import { getItem, getInterest, KIND_LABEL } from "@/lib/catalog";
import { memoryCandidates, memoryReason, memoryTopic } from "@/lib/memories";
import { RoomThumb } from "./RoomThumb";
import { usePractice } from "@/lib/practice-store";
import { parseRewardRef, practiceRewards, shortTopic, TIERS, VIS } from "@/lib/rewards";

const Room3D = dynamic(() => import("./Room3D").then((m) => m.Room3D), { ssr: false, loading: () => <div className="grid aspect-[4/3] place-items-center bg-card2"><span className="label animate-pulse">Montando o quarto…</span></div> });
const LOCAL = "nerdout:room";
const btn = "inline-flex min-h-11 items-center justify-center border-2 border-white/50 px-3 text-sm font-semibold disabled:opacity-40";
const chip = (on: boolean) => `label min-h-10 border-2 px-2.5 text-[10px] ${on ? "border-white bg-roxo" : "border-white/30"}`;
let seq = 0;
const uid = () => `o${Date.now().toString(36)}${(seq++).toString(36)}`;
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
type Filter = "tudo" | "chao" | "parede" | "mesa";
const FILTERS: [Filter, string][] = [["tudo", "Tudo"], ["chao", "Chão"], ["parede", "Parede"], ["mesa", "Em cima de móveis"]];
const fits = (d: Def, f: Filter) => f === "tudo" || (f === "parede" ? !!d.wall : f === "mesa" ? !!d.top : !d.wall && !d.top);

/** quarto 3D: o dono decora; visitantes (com autorização) só olham e tocam nos objetos */
export function Room(props: { handle?: string; title?: string }) {
  const account = useAccount();
  if (!account.ready) return null;
  return <RoomForOwner key={JSON.stringify([account.session?.user.id, props.handle])} {...props} />;
}

function RoomForOwner({ handle, title }: { handle?: string; title?: string }) {
  const local = useAppState();
  const acc = useAccount();
  const [remote, setRemote] = useState<{ allowed: boolean; done?: { id: string; at?: number }[]; quests_done?: number; layout?: unknown; practice?: string[] } | null>(null);
  const practice = usePractice();
  const [layout, setLayout] = useState<Layout | null>(null);
  const [hist, setHist] = useState<{ past: Layout[]; future: Layout[] }>({ past: [], future: [] });
  const [sel, setSel] = useState<string | null>(null);
  const [edit, setEdit] = useState(false);
  const [cat, setCat] = useState<Cat>("memorias");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("tudo");
  const [saved, setSaved] = useState<"" | "salvando" | "salvo" | "local">("");
  const [note, setNote] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controller = useRef<AbortController | null>(null);
  const ownerId = acc.session?.user.id;
  const localKey = `${LOCAL}:${ownerId ?? "guest"}`;

  useEffect(() => {
    let alive = true;
    const abort = new AbortController();
    controller.current = abort;
    const cleanup = () => {
      alive = false;
      abort.abort();
      if (timer.current) clearTimeout(timer.current);
    };
    if (!handle && !ownerId) { const t = setTimeout(() => { let raw: unknown = null; try { raw = JSON.parse(localStorage.getItem(localKey) ?? (!localStorage.getItem("nerdout:owner") ? localStorage.getItem(LOCAL) : null) ?? "null"); } catch {} setLayout(raw ? sanitize(raw) : DEFAULT_LAYOUT); }, 0); return () => { clearTimeout(t); cleanup(); }; }
    supabase().rpc("nerdout_room", handle ? { handle } : {}).abortSignal(abort.signal).then(({ data }) => {
      if (!alive) return; setRemote(data ?? { allowed: false });
      let raw: unknown = data?.layout ?? null;
      if (!handle && !raw) { try { raw = JSON.parse(localStorage.getItem(localKey) || "null"); } catch {} }
      setLayout(raw ? sanitize(raw) : DEFAULT_LAYOUT);
    });
    return cleanup;
  }, [handle, ownerId, localKey]);

  const done = useMemo(() => handle ? remote?.done ?? [] : Object.entries(local?.items ?? {}).filter(([, v]) => v.status === "done").map(([id, v]) => ({ id, at: v.doneAt })), [handle, remote, local]);
  const room = useMemo(() => buildRoom(done, remote?.quests_done ?? 0), [done, remote]);
  const unlocked = useMemo(() => new Set(room.unlocked.map((u) => u.key)), [room]);
  const doneIds = useMemo(() => new Map(done.map((d) => [d.id, d.at])), [done]);
  // Fase 4: marcos de prática (dono calcula das sessões locais; visitante recebe do servidor só os refs colocados e visíveis)
  const rewards = useMemo(() => handle ? [] : practiceRewards(practice.sessions), [handle, practice.sessions]);
  const rewardRefs = useMemo(() => new Set(handle ? remote?.practice ?? [] : rewards.map((r) => r.ref)), [handle, remote, rewards]);
  // só aparece o que foi conquistado de verdade: conquista desbloqueada e lembrança de item concluído
  const shown = useMemo(() => layout ? { ...layout, items: layout.items.filter((p) => (!DEF[p.t]?.unlock || unlocked.has(DEF[p.t].unlock!)) && (DEF[p.t]?.cat !== "memorias" || (!!p.ref && (doneIds.has(p.ref) || rewardRefs.has(p.ref))) || (!!handle && !p.ref))) } : null, [layout, unlocked, doneIds, rewardRefs, handle]);
  const memories = useMemo(() => done.map((d) => ({ d, it: getItem(d.id) })).filter((x) => !!x.it).sort((a, b) => (b.d.at ?? 0) - (a.d.at ?? 0)), [done]);

  const persist = useCallback((l: Layout) => {
    try { localStorage.setItem(localKey, JSON.stringify(l)); } catch {}
    if (timer.current) clearTimeout(timer.current);
    if (!ownerId) { setSaved("local"); return; }
    setSaved("salvando");
    const signal = controller.current?.signal;
    timer.current = setTimeout(() => {
      if (!signal || signal.aborted) return;
      supabase().rpc("nerdout_room_save", { layout: l }).abortSignal(signal).then(({ error }) => {
        if (!signal.aborted) setSaved(error ? "local" : "salvo");
      });
    }, 700);
  }, [ownerId, localKey]);
  const commit = (next: Layout) => { if (!layout) return; setHist((h) => ({ past: [...h.past.slice(-49), layout], future: [] })); setLayout(next); persist(next); };
  const update = (fn: (l: Layout) => Layout) => { if (layout) commit(fn(layout)); };
  const patch = (id: string, p: Partial<Placed>) => update((l) => ({ ...l, items: l.items.map((i) => (i.id === id ? { ...i, ...p } : i)) }));
  const undo = () => { const prev = hist.past[hist.past.length - 1]; if (!prev || !layout) return; setHist({ past: hist.past.slice(0, -1), future: [layout, ...hist.future] }); setLayout(prev); persist(prev); };
  const redo = () => { const next = hist.future[0]; if (!next || !layout) return; setHist({ past: [...hist.past, layout], future: hist.future.slice(1) }); setLayout(next); persist(next); };
  const remove = (id: string) => { update((l) => ({ ...l, items: l.items.filter((i) => i.id !== id) })); setSel(null); };
  const keys = useRef({ undo, redo, remove, sel, edit }); useEffect(() => { keys.current = { undo, redo, remove, sel, edit }; });
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const k = keys.current; if (!k.edit || (e.target as HTMLElement)?.closest?.("input,textarea")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) k.redo(); else k.undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); k.redo(); }
      else if ((e.key === "Delete" || e.key === "Backspace") && k.sel) { e.preventDefault(); k.remove(k.sel); }
    };
    window.addEventListener("keydown", on); return () => window.removeEventListener("keydown", on);
  }, []);

  if (handle && (!remote || !remote.allowed)) return null;
  if (!shown || !layout) return <div className="grid aspect-[4/3] place-items-center bg-card2"><span className="label animate-pulse">Carregando quarto…</span></div>;
  const owner = !handle;
  const sp = shown.items.find((i) => i.id === sel);
  const sd = sp ? DEF[sp.t] : null;
  const reason = sd?.unlock ? room.unlocked.find((u) => u.key === sd.unlock) : null;
  const memItem = sd?.cat === "memorias" && sp?.ref ? getItem(sp.ref) : undefined;
  const memAt = sp?.ref ? doneIds.get(sp.ref) : undefined;
  const pr = parseRewardRef(sp?.ref);
  const prInfo = pr ? { topic: shortTopic(getInterest(pr.interest)?.name ?? pr.interest), tier: TIERS.find((t) => t.k === pr.tier)!, at: rewards.find((r) => r.ref === sp?.ref)?.at } : null;
  const secret = !owner && !!sp && (sp.h === 2 || (sd?.cat === "memorias" && !sp.ref));
  const placedRefs = new Set(shown.items.map((i) => i.ref).filter(Boolean));
  const placedTypes = new Set(shown.items.map((i) => i.t));
  const full = layout.items.length >= MAX_ITEMS;

  const addItem = (item: Placed) => { if (full) { setNote(`O quarto comporta até ${MAX_ITEMS} objetos. Tire algum para colocar outro.`); return; } setNote(""); update((l) => ({ ...l, items: [...l.items, item] })); setSel(item.id); };
  const add = (t: string) => { const d = DEF[t]; addItem(d.wall ? { id: uid(), t, x: 0, z: 0, r: 0, c: 0, w: "b", y: d.y ?? 1.9 } : { id: uid(), t, r: 0, c: 0, ...spotFor(layout.items, d) }); };
  const addMemory = (ref: string, key: string, c?: number) => { const t = "m-" + key; const d = DEF[t]; addItem({ id: uid(), t, ref, r: 0, c: (c ?? layout.items.length) % d.colors.length, ...spotFor(layout.items, d) }); };
  const query = norm(q.trim());
  const catalog = DEFS.filter((d) => d.cat !== "memorias" && (query ? norm(d.name).includes(query) || norm(d.t).includes(query) : d.cat === cat) && fits(d, filter));
  const lockedMeta = (k: string) => [...ROOM_OBJECTS, DUO_OBJECT].find((o) => o.key === k);
  const nudge = (dx: number, dz: number) => {
    if (!sp || !sd) return;
    if (sd.wall) patch(sp.id, { x: Math.max(-ROOM / 2 + .6, Math.min(ROOM / 2 - .6, sp.x + dx)) });
    else { const [x, z] = clampFloor(sd, sp.x + dx, sp.z + dz, sp.r); patch(sp.id, { x, z }); }
  };
  const swatch = (on: boolean) => ({ borderColor: on ? "#fff" : "transparent", boxShadow: on ? "0 0 0 3px #8a02fc" : undefined });
  const earned = (p: Placed) => !!DEF[p.t]?.unlock || !!p.ref;

  return (
    <section id={owner ? "quarto" : undefined} aria-label={title ?? "Meu Universo"} className="space-y-3 scroll-mt-20">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="display text-[32px] leading-none md:text-[40px]">{title ?? "Meu Universo"}</h2>
          <p className="label mt-1 text-[11px] text-white/70">{room.unlocked.length}/{ROOM_OBJECTS.length + 1} conquistas · {shown.items.length} objetos no quarto</p>
        </div>
        {owner && <button type="button" onClick={() => { setEdit((v) => !v); setSel(null); }} className={edit ? "brut min-h-11 bg-white px-4 font-semibold text-black" : "brut-roxo min-h-11 px-4 font-semibold"}>{edit ? "✓ Terminar" : "✎ Decorar quarto"}</button>}
      </div>

      <div className={edit ? "grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]" : ""}>
        <div className="min-w-0 space-y-3">
          <div className="room-frame relative overflow-hidden border-2 border-white bg-[radial-gradient(circle_at_50%_35%,#4a4166,#1d1a28)] shadow-[6px_6px_0_#8a02fc]">
            <Room3D layout={shown} editable={edit} selected={sel} onSelect={setSel} onMove={patch} />
            <p className="label pointer-events-none absolute bottom-2 left-3 text-[10px] text-white/70">{edit ? (sel ? "Arraste o objeto selecionado para mover" : "Toque num objeto para editar") : "Arraste para girar · toque nos objetos"}</p>
            {edit && <div className="absolute left-2 top-2 flex gap-1" role="group" aria-label="Histórico">
              <button type="button" className={btn + " min-h-10 bg-black/40 px-2.5"} disabled={!hist.past.length} onClick={undo} aria-label="Desfazer" title="Desfazer (Ctrl+Z)">↶</button>
              <button type="button" className={btn + " min-h-10 bg-black/40 px-2.5"} disabled={!hist.future.length} onClick={redo} aria-label="Refazer" title="Refazer (Ctrl+Y)">↷</button>
            </div>}
            {edit && saved && <p className="label absolute right-3 top-2 text-[10px] text-white/80">{saved === "salvando" ? "Salvando…" : saved === "salvo" ? "✓ Salvo na conta" : "✓ Salvo neste aparelho"}</p>}
          </div>

          <div aria-live="polite">
            {note && <p role="status" className="mb-2 text-sm text-[#ff9ab8]">{note}</p>}
            {!edit && shown.items.some(earned) && (
              <div className="no-scrollbar mb-2 flex gap-2 overflow-x-auto" role="group" aria-label="Conquistas no quarto">
                {shown.items.filter(earned).map((i) => <button key={i.id} type="button" aria-pressed={sel === i.id} onClick={() => setSel(sel === i.id ? null : i.id)} className={`label min-h-10 max-w-[220px] shrink-0 truncate border-2 px-3 text-[10px] ${sel === i.id ? "border-white bg-roxo" : "border-white/35"}`}>{i.ref ? "◆" : "★"} {DEF[i.t].name}{i.ref ? ` · ${getItem(i.ref)?.title ?? (parseRewardRef(i.ref) ? TIERS.find((t) => t.k === parseRewardRef(i.ref)!.tier)!.name : "")}` : ""}</button>)}
              </div>
            )}
            {sp && sd && !edit && (
              <div className="sx-swap border-2 border-white/40 bg-card p-4" data-testid="room-reason">
                <p className="label text-[10px] text-roxo-claro">{secret ? "Lembrança pessoal" : sd.unlock ? "Conquista" : prInfo ? "Marco de prática" : memItem ? "Lembrança" : "Escolhido para decorar"}</p>
                <p className="display text-[26px] leading-none">{sd.name}</p>
                {secret ? <p className="mt-1 text-sm text-white/70">O motivo desta peça é privado.</p> : prInfo ? <>
                  <p className="mt-1 text-sm text-white/85" data-testid="practice-reason">Está aqui porque {owner ? "você alcançou" : "essa pessoa alcançou"} {prInfo.tier.goal} em {prInfo.topic}{owner && prInfo.at ? ` (${new Date(prInfo.at + "T12:00:00").toLocaleDateString("pt-BR")})` : ""}.</p>
                  <a href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/praticar/`} className="mt-2 inline-flex min-h-11 items-center underline">{owner ? "Praticar de novo →" : "Praticar também →"}</a>
                </> : memItem ? <>
                  <p className="mt-1 text-sm text-white/85">Está aqui porque {memoryReason(memItem, owner).replace(/^./, (ch) => ch.toLowerCase())}{memAt ? ` em ${new Date(memAt).toLocaleDateString("pt-BR")}` : ""}.{(() => { const tp = memoryTopic(memItem, sp.t.slice(2), (x) => getInterest(x)?.name); return tp ? ` ${sd.name} representa ${tp}.` : ""; })()}</p>
                  <p className="mt-1 text-sm text-white/60">{KIND_LABEL[memItem.kind]} · {memItem.interests.map((i) => getInterest(i)?.name).filter(Boolean).join(" · ")}</p>
                  <a href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/conteudo/${encodeURIComponent(memItem.id)}/`} className="mt-2 inline-flex min-h-11 items-center underline">Ver {memItem.kind === "activity" ? "a atividade" : "o conteúdo"} →</a>
                </> : reason ? <>
                  <p className="mt-1 text-sm text-white/75">Está aqui porque: {reason.goal.toLowerCase()}.</p>
                  <ul className="mt-2 space-y-1 text-sm">{reason.items.slice(0, 6).map((x, i) => <li key={x.id || i}>✓ {x.title}{x.at ? <span className="text-white/55"> · {new Date(x.at).toLocaleDateString("pt-BR")}</span> : null}</li>)}</ul>
                  {reason.items.length > 6 && <p className="mt-1 text-xs text-white/60">+{reason.items.length - 6} experiências</p>}
                </> : <p className="mt-1 text-sm text-white/70">{owner ? "Você colocou este objeto para deixar o quarto com a sua cara." : "Decoração escolhida pela pessoa."}</p>}
              </div>
            )}
            {!sp && !edit && <p className="text-sm text-white/65">{owner ? "Objetos de conquista aparecem no catálogo quando você conclui algo da área. Você escolhe o que entra no quarto." : "Toque nos objetos para ver o que essa pessoa já fez."}</p>}
          </div>
        </div>

        {edit && (
          <aside className="min-w-0 space-y-4" aria-label="Decorar">
            {sp && sd ? (
              <section className="sx-swap space-y-3 border-2 border-white bg-card p-4" aria-label="Objeto selecionado">
                <div className="flex items-center justify-between gap-2">
                  <RoomThumb t={sp.t} c={sp.c ?? 0} icon={sd.icon} size={52} />
                  <p className="display min-w-0 flex-1 text-[24px] leading-none">{sd.name}{memItem && <span className="mt-1 block font-sans text-xs normal-case text-white/70">por: {memItem.title}</span>}</p>
                  <button type="button" className="min-h-11 px-2 underline" onClick={() => setSel(null)}>fechar</button>
                </div>
                {sd.colors.length > 1 && <div className="flex flex-wrap gap-2" role="group" aria-label="Cor">{sd.colors.map((c, i) => <button key={c} type="button" aria-label={`Cor ${i + 1}`} aria-pressed={(sp.c ?? 0) === i} onClick={() => patch(sp.id, { c: i })} className="h-11 w-11 border-2" style={{ background: c, ...swatch((sp.c ?? 0) === i) }} />)}</div>}
                <div className="grid grid-cols-2 gap-2">
                  {!sd.wall && <button type="button" className={btn} onClick={() => { const r = (sp.r + 1) % 4; const [x, z] = clampFloor(sd, sp.x, sp.z, r); patch(sp.id, { r, x, z }); }}>↻ Girar</button>}
                  {sd.wall && <button type="button" className={btn} onClick={() => patch(sp.id, { w: sp.w === "l" ? "b" : "l" })}>⇄ Outra parede</button>}
                  {sd.wall && <button type="button" className={btn} onClick={() => patch(sp.id, { y: Math.min(2.7, Math.round(((sp.y ?? sd.y ?? 1.8) + .1) * 10) / 10) })}>▲ Subir</button>}
                  {sd.wall && <button type="button" className={btn} onClick={() => patch(sp.id, { y: Math.max(.9, Math.round(((sp.y ?? sd.y ?? 1.8) - .1) * 10) / 10) })}>▼ Descer</button>}
                  {!sd.wall && <button type="button" className={btn} onClick={() => patch(sp.id, { y: Math.min(1.2, Math.round(((sp.y ?? 0) + .05) * 100) / 100) })}>▲ Elevar</button>}
                  {!sd.wall && <button type="button" className={btn} onClick={() => patch(sp.id, { y: Math.max(0, Math.round(((sp.y ?? 0) - .05) * 100) / 100) })}>▼ Baixar</button>}
                  {!earned(sp) && <button type="button" className={btn} disabled={full} onClick={() => addItem({ ...sp, id: uid(), ...(sd.wall ? { x: Math.max(-ROOM / 2 + .6, Math.min(ROOM / 2 - .6, sp.x + .4)) } : (() => { const [x, z] = clampFloor(sd, sp.x + .3, sp.z + .3, sp.r); return { x, z }; })()) })}>⧉ Duplicar</button>}
                  {memItem && memoryCandidates(memItem).length > 1 && <button type="button" className={btn} onClick={() => { const c = memoryCandidates(memItem); const k = sp.t.slice(2); const next = c[(c.indexOf(k) + 1) % c.length]; patch(sp.id, { t: "m-" + next, c: 0 }); }}>⇆ Trocar objeto</button>}
                  <button type="button" className={btn + " border-[#ff5d8f] text-[#ff9ab8]"} onClick={() => remove(sp.id)}>✕ Tirar do quarto</button>
                </div>
                {earned(sp) && <div className="rm-vis" role="group" aria-label="Quem visita vê">
                  <p className="label mb-1 text-[10px]">👁 Visitantes veem</p>
                  <div className="grid grid-cols-3 gap-1">{VIS.map(([v, n]) => <button key={v} type="button" aria-pressed={(sp.h ?? 0) === v} onClick={() => patch(sp.id, { h: v || undefined })} className={chip((sp.h ?? 0) === v) + " min-h-11"}>{n}</button>)}</div>
                </div>}
                <div className="grid grid-cols-3 gap-2" role="group" aria-label="Mover">
                  <span /><button type="button" className={btn} aria-label="Mover para trás" disabled={!!sd.wall} onClick={() => nudge(0, -.2)}>↑</button><span />
                  <button type="button" className={btn} aria-label="Mover para a esquerda" onClick={() => nudge(-.2, 0)}>←</button>
                  <button type="button" className={btn} aria-label="Mover para a frente" disabled={!!sd.wall} onClick={() => nudge(0, .2)}>↓</button>
                  <button type="button" className={btn} aria-label="Mover para a direita" onClick={() => nudge(.2, 0)}>→</button>
                </div>
              </section>
            ) : (
              <section className="space-y-3 border-2 border-white bg-card p-4" aria-label="Catálogo">
                <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar: sofá, planta, neon…" aria-label="Buscar no catálogo" className="min-h-11 w-full border-2 border-white/40 bg-transparent px-3 text-sm placeholder:text-white/45" />
                {!query && <div className="no-scrollbar flex gap-1 overflow-x-auto" role="tablist" aria-label="Categorias">{CATS.map(([k, n]) => <button key={k} role="tab" aria-selected={cat === k} type="button" onClick={() => setCat(k)} className={chip(cat === k) + " min-h-11 shrink-0"}>{n}</button>)}</div>}
                {(query || cat !== "memorias") && <div className="flex flex-wrap gap-1" role="group" aria-label="Filtro">{FILTERS.map(([k, n]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className={chip(filter === k)}>{n}</button>)}</div>}
                {cat === "memorias" && !query && rewards.length > 0 && <ul className="grid grid-cols-2 gap-2" aria-label="Marcos de prática" data-testid="practice-rewards">{rewards.map((r, i) => {
                  const isIn = placedRefs.has(r.ref); const topic = shortTopic(getInterest(r.interest)?.name ?? r.interest);
                  return <li key={r.ref}><button type="button" disabled={isIn || full} onClick={() => addMemory(r.ref, r.obj, r.color)} aria-label={isIn ? `${r.name} em ${topic} já está no quarto` : `Colocar no quarto: ${r.name} em ${topic}`} className="sx-person flex min-h-[92px] w-full flex-col items-center justify-center gap-1 border-2 border-roxo-claro/60 bg-roxo/10 p-1.5 text-center text-[11px] leading-tight disabled:opacity-50" style={{ "--i": i } as CSSProperties}>
                    <span className="relative"><RoomThumb t={"m-" + r.obj} c={r.color} icon="◆" size={44} />{isIn && <span className="absolute -right-1 -top-1 bg-roxo px-1 text-[10px]">✓</span>}</span>
                    <b>{r.name}</b><span className="text-white/60">{topic}</span>
                  </button></li>;
                })}</ul>}
                {cat === "memorias" && !query ? (
                  memories.length ? <ul className="max-h-[360px] space-y-2 overflow-y-auto pr-1">{memories.map(({ d, it }, i) => {
                    const isIn = placedRefs.has(d.id); const key = memoryCandidates(it!)[0]; const md = DEF["m-" + key];
                    return <li key={d.id}><button type="button" disabled={isIn || full} onClick={() => addMemory(d.id, key)} aria-label={isIn ? `${it!.title} já está no quarto` : `Colocar no quarto: ${it!.title}`} className="sx-person flex min-h-12 w-full items-center gap-3 border-2 border-white/25 p-2 text-left text-[12px] leading-tight disabled:opacity-50" style={{ "--i": i } as CSSProperties}>
                      <span className="relative grid h-11 w-11 shrink-0 place-items-center border-2 border-white/40 bg-black/20"><RoomThumb t={"m-" + key} icon="◆" size={40} />{isIn && <span className="absolute -right-1 -top-1 bg-roxo px-1 text-[10px]">✓</span>}</span>
                      <span className="min-w-0"><b className="line-clamp-2 block">{it!.title}</b><span className="text-white/60">vira: {md.name}{d.at ? ` · ${new Date(d.at).toLocaleDateString("pt-BR")}` : ""}</span></span>
                    </button></li>;
                  })}</ul> : <p className="text-sm text-white/65">Quando você concluir algo (livro, filme, jogo, atividade…), ele vira um objeto que você pode colocar aqui.</p>
                ) : catalog.length ? <div className="grid max-h-[420px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4 lg:grid-cols-3" data-testid="room-catalog">
                  {catalog.map((d, i) => {
                    const locked = !!d.unlock && !unlocked.has(d.unlock);
                    const isIn = !!d.unlock && placedTypes.has(d.t);
                    return (
                      <button key={d.t} type="button" disabled={locked || isIn || full} onClick={() => add(d.t)} aria-label={locked ? `${d.name} bloqueado` : `Adicionar ${d.name}`} data-t={d.t}
                        className="sx-person flex min-h-[96px] flex-col items-center justify-center gap-1 border-2 border-white/25 bg-black/10 p-1.5 text-center text-[11px] leading-tight disabled:opacity-45" style={{ "--i": Math.min(i, 12) } as CSSProperties}>
                        <span className="relative">{locked ? <span className="grid h-12 w-12 place-items-center text-xl">🔒</span> : <RoomThumb t={d.t} icon={d.icon} size={48} />}{isIn && <span className="absolute -right-1 -top-1 bg-roxo px-1 text-[10px]">✓</span>}</span>
                        <span>{d.name}</span>
                        {locked && <span className="text-[9px] text-white/60">{lockedMeta(d.unlock!)?.goal}</span>}
                      </button>
                    );
                  })}
                </div> : <p className="text-sm text-white/65">Nada encontrado{query ? ` para “${q.trim()}”` : ""}.</p>}
                {cat === "conquistas" && !query && <p className="text-xs text-white/60">Conquistas aparecem quando você conclui algo da área. Colocar no quarto é opcional.</p>}
              </section>
            )}
            <section className="space-y-3 border-2 border-white/40 p-4" aria-label="Ambiente">
              <p className="display text-[22px] leading-none">Ambiente</p>
              <div><p className="label mb-1 text-[10px]">Estilos prontos</p><div className="flex flex-wrap gap-1">{ENVS.map((e) => { const on = (Object.keys(e.l) as (keyof typeof e.l)[]).every((k) => shown[k] === e.l[k]); return <button key={e.name} type="button" aria-pressed={on} onClick={() => update((l) => ({ ...l, ...e.l }))} className={chip(on)}>{e.name}</button>; })}</div></div>
              <div><p className="label mb-1 text-[10px]">Luz</p><div className="flex gap-1">{MOODS.map(([m, n]) => <button key={m} type="button" aria-pressed={shown.mood === m} onClick={() => update((l) => ({ ...l, mood: m }))} className={chip(shown.mood === m) + " flex-1"}>{n}</button>)}</div>
                {shown.mood === "noite" && <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Cor do LED">{LEDS.map((c) => <button key={c} type="button" aria-label={`LED ${c}`} aria-pressed={shown.led === c} onClick={() => update((l) => ({ ...l, led: c }))} className="h-10 w-10 border-2" style={{ background: c, ...swatch(shown.led === c) }} />)}</div>}</div>
              <div><p className="label mb-1 text-[10px]">Parede</p><div className="flex flex-wrap gap-2">{WALLS.map((c) => <button key={c} type="button" aria-label={`Parede ${c}`} aria-pressed={shown.wall === c} onClick={() => update((l) => ({ ...l, wall: c }))} className="h-10 w-10 border-2" style={{ background: c, ...swatch(shown.wall === c) }} />)}</div>
                <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Acabamento da parede">{WALL_TEX.map(([t, n]) => <button key={t} type="button" aria-pressed={shown.wallTex === t} onClick={() => update((l) => ({ ...l, wallTex: t }))} className={chip(shown.wallTex === t)}>{n}</button>)}</div></div>
              <div><p className="label mb-1 text-[10px]">Piso</p><div className="flex flex-wrap gap-2">{FLOORS.map((c) => <button key={c} type="button" aria-label={`Piso ${c}`} aria-pressed={shown.floor === c} onClick={() => update((l) => ({ ...l, floor: c }))} className="h-10 w-10 border-2" style={{ background: c, ...swatch(shown.floor === c) }} />)}</div>
                <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Acabamento do piso">{FLOOR_TEX.map(([t, n]) => <button key={t} type="button" aria-pressed={shown.floorTex === t} onClick={() => update((l) => ({ ...l, floorTex: t }))} className={chip(shown.floorTex === t)}>{n}</button>)}</div></div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btn} onClick={() => { if (confirm("Tirar a decoração do quarto? Suas lembranças e conquistas continuam. Dá para desfazer.")) { update((l) => ({ ...l, items: l.items.filter(earned) })); setSel(null); } }}>Esvaziar</button>
                <button type="button" className={btn} onClick={() => { if (confirm("Voltar ao quarto inicial? Suas lembranças e conquistas continuam. Dá para desfazer.")) { update((l) => ({ ...DEFAULT_LAYOUT, items: [...DEFAULT_LAYOUT.items, ...l.items.filter(earned)] })); setSel(null); } }}>Quarto inicial</button>
              </div>
            </section>
          </aside>
        )}
      </div>
    </section>
  );
}
