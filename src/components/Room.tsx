"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import { supabase, useAccount } from "@/lib/account";
import { useAppState } from "@/lib/store";
import { buildRoom, ROOM_OBJECTS, DUO_OBJECT } from "@/lib/universe";
import { CATS, DEF, DEFS, DEFAULT_LAYOUT, FLOORS, WALLS, LEDS, ROOM, clampFloor, sanitize, type Cat, type Layout, type Placed } from "@/lib/room3d";
import { getItem, getInterest, KIND_LABEL } from "@/lib/catalog";
import { memoryCandidates, memoryReason, memoryTopic } from "@/lib/memories";

const Room3D = dynamic(() => import("./Room3D").then((m) => m.Room3D), { ssr: false, loading: () => <div className="grid aspect-[4/3] place-items-center bg-card2"><span className="label animate-pulse">Montando o quarto…</span></div> });
const LOCAL = "nerdout:room";
const btn = "inline-flex min-h-11 items-center justify-center border-2 border-white/50 px-3 text-sm font-semibold disabled:opacity-40";
let seq = 0;
const uid = () => `o${Date.now().toString(36)}${(seq++).toString(36)}`;

/** quarto 3D: o dono decora; visitantes (com autorização) só olham e tocam nos objetos */
export function Room({ handle, title }: { handle?: string; title?: string }) {
  const local = useAppState();
  const acc = useAccount();
  const [remote, setRemote] = useState<{ allowed: boolean; done?: { id: string; at?: number }[]; quests_done?: number; layout?: unknown } | null>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [edit, setEdit] = useState(false);
  const [cat, setCat] = useState<Cat>("memorias");
  const [saved, setSaved] = useState<"" | "salvando" | "salvo" | "local">("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    if (!handle && !acc.session) { const t = setTimeout(() => { let raw: unknown = null; try { raw = JSON.parse(localStorage.getItem(LOCAL) || "null"); } catch {} setLayout(raw ? sanitize(raw) : DEFAULT_LAYOUT); }, 0); return () => clearTimeout(t); }
    supabase().rpc("nerdout_room", handle ? { handle } : {}).then(({ data }) => {
      if (!alive) return; setRemote(data ?? { allowed: false });
      let raw: unknown = data?.layout ?? null;
      if (!handle && !raw) { try { raw = JSON.parse(localStorage.getItem(LOCAL) || "null"); } catch {} }
      setLayout(raw ? sanitize(raw) : DEFAULT_LAYOUT);
    });
    return () => { alive = false; };
  }, [handle, acc.session]);

  const done = useMemo(() => handle ? remote?.done ?? [] : Object.entries(local?.items ?? {}).filter(([, v]) => v.status === "done").map(([id, v]) => ({ id, at: v.doneAt })), [handle, remote, local]);
  const room = useMemo(() => buildRoom(done, remote?.quests_done ?? 0), [done, remote]);
  const unlocked = useMemo(() => new Set(room.unlocked.map((u) => u.key)), [room]);
  const doneIds = useMemo(() => new Map(done.map((d) => [d.id, d.at])), [done]);
  const shown = useMemo(() => layout ? { ...layout, items: layout.items.filter((p) => (!DEF[p.t]?.unlock || unlocked.has(DEF[p.t].unlock!)) && (DEF[p.t]?.cat !== "memorias" || (!!p.ref && doneIds.has(p.ref)))) } : null, [layout, unlocked, doneIds]);
  const memories = useMemo(() => done.map((d) => ({ d, it: getItem(d.id) })).filter((x) => !!x.it).sort((a, b) => (b.d.at ?? 0) - (a.d.at ?? 0)), [done]);

  const persist = useCallback((l: Layout) => {
    try { localStorage.setItem(LOCAL, JSON.stringify(l)); } catch {}
    if (timer.current) clearTimeout(timer.current);
    if (!acc.session) { setSaved("local"); return; }
    setSaved("salvando");
    timer.current = setTimeout(() => { supabase().rpc("nerdout_room_save", { layout: l }).then(({ error }) => setSaved(error ? "local" : "salvo")); }, 700);
  }, [acc.session]);
  const update = (fn: (l: Layout) => Layout) => setLayout((cur) => { if (!cur) return cur; const next = fn(cur); persist(next); return next; });
  const patch = (id: string, p: Partial<Placed>) => update((l) => ({ ...l, items: l.items.map((i) => (i.id === id ? { ...i, ...p } : i)) }));

  if (handle && (!remote || !remote.allowed)) return null;
  if (!shown) return <div className="grid aspect-[4/3] place-items-center bg-card2"><span className="label animate-pulse">Carregando quarto…</span></div>;
  const owner = !handle;
  const sp = shown.items.find((i) => i.id === sel);
  const sd = sp ? DEF[sp.t] : null;
  const reason = sd?.unlock ? room.unlocked.find((u) => u.key === sd.unlock) : null;
  const memItem = sd?.cat === "memorias" && sp?.ref ? getItem(sp.ref) : undefined;
  const memAt = sp?.ref ? doneIds.get(sp.ref) : undefined;
  const placedRefs = new Set(shown.items.map((i) => i.ref).filter(Boolean));
  const placedTypes = new Set(shown.items.map((i) => i.t));

  const add = (t: string) => {
    const d = DEF[t]; const id = uid();
    let item: Placed;
    if (d.wall) item = { id, t, x: 0, z: 0, r: 0, c: 0, w: "b", y: t === "janela" ? 1.6 : 1.9 };
    else { const [x, z] = clampFloor(d, ((shown.items.length * 0.37) % 2) - 1, ((shown.items.length * 0.61) % 2) - .5, 0); item = { id, t, x, z, r: 0, c: 0 }; }
    update((l) => ({ ...l, items: [...l.items, item] })); setSel(id);
  };
  const addMemory = (ref: string, key: string) => {
    const t = "m-" + key; const d = DEF[t]; const id = uid(); const n = shown.items.length;
    const [x, z] = clampFloor(d, ((n * 0.37) % 2) - 1, ((n * 0.61) % 2) - .5, 0);
    update((l) => ({ ...l, items: [...l.items, { id, t, ref, x, z, r: 0, c: n % d.colors.length }] })); setSel(id);
  };
  const catalog = DEFS.filter((d) => d.cat === cat);
  const lockedMeta = (k: string) => [...ROOM_OBJECTS, DUO_OBJECT].find((o) => o.key === k);
  const nudge = (dx: number, dz: number) => {
    if (!sp || !sd) return;
    if (sd.wall) patch(sp.id, { x: Math.max(-ROOM / 2 + .6, Math.min(ROOM / 2 - .6, sp.x + dx)) });
    else { const [x, z] = clampFloor(sd, sp.x + dx, sp.z + dz, sp.r); patch(sp.id, { x, z }); }
  };
  const swatch = (on: boolean) => ({ borderColor: on ? "#fff" : "transparent", boxShadow: on ? "0 0 0 3px #8a02fc" : undefined });

  return (
    <section aria-label={title ?? "Meu Universo"} className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="display text-[32px] leading-none md:text-[40px]">{title ?? "Meu Universo"}</h2>
          <p className="label mt-1 text-[11px] text-white/70">{room.unlocked.length}/{ROOM_OBJECTS.length + 1} conquistas · {shown.items.length} objetos no quarto</p>
        </div>
        {owner && <button type="button" onClick={() => { setEdit((v) => !v); setSel(null); }} className={edit ? "brut min-h-11 bg-white px-4 font-semibold text-black" : "brut-roxo min-h-11 px-4 font-semibold"}>{edit ? "✓ Terminar" : "✎ Decorar quarto"}</button>}
      </div>

      <div className={edit ? "grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]" : ""}>
        <div className="min-w-0 space-y-3">
          <div className="room-frame relative overflow-hidden border-2 border-white bg-[radial-gradient(circle_at_50%_35%,#4a4166,#1d1a28)] shadow-[6px_6px_0_#8a02fc]">
            <Room3D layout={shown} editable={edit} selected={sel} onSelect={setSel} onMove={patch} />
            <p className="label pointer-events-none absolute bottom-2 left-3 text-[10px] text-white/70">{edit ? (sel ? "Arraste o objeto selecionado para mover" : "Toque num objeto para editar") : "Arraste para girar · toque nos objetos"}</p>
            {edit && saved && <p className="label absolute right-3 top-2 text-[10px] text-white/80">{saved === "salvando" ? "Salvando…" : saved === "salvo" ? "✓ Salvo na conta" : "✓ Salvo neste aparelho"}</p>}
          </div>

          <div aria-live="polite">
            {!edit && shown.items.some((i) => DEF[i.t].unlock || i.ref) && (
              <div className="no-scrollbar mb-2 flex gap-2 overflow-x-auto" role="group" aria-label="Conquistas no quarto">
                {shown.items.filter((i) => DEF[i.t].unlock || i.ref).map((i) => <button key={i.id} type="button" aria-pressed={sel === i.id} onClick={() => setSel(sel === i.id ? null : i.id)} className={`label min-h-10 max-w-[220px] shrink-0 truncate border-2 px-3 text-[10px] ${sel === i.id ? "border-white bg-roxo" : "border-white/35"}`}>{i.ref ? "◆" : "★"} {DEF[i.t].name}{i.ref ? ` · ${getItem(i.ref)?.title ?? ""}` : ""}</button>)}
              </div>
            )}
            {sp && sd && !edit && (
              <div className="sx-swap border-2 border-white/40 bg-card p-4">
                <p className="label text-[10px] text-roxo-claro">{sd.unlock ? "Conquista" : memItem ? "Lembrança" : "Escolhido para decorar"}</p>
                <p className="display text-[26px] leading-none">{sd.name}</p>
                {memItem ? <>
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
                <div className="flex items-center justify-between"><p className="display text-[24px] leading-none">{sd.name}{memItem && <span className="mt-1 block font-sans text-xs normal-case text-white/70">por: {memItem.title}</span>}</p><button type="button" className="min-h-11 px-2 underline" onClick={() => setSel(null)}>fechar</button></div>
                {sd.colors.length > 1 && <div className="flex flex-wrap gap-2" role="group" aria-label="Cor">{sd.colors.map((c, i) => <button key={c} type="button" aria-label={`Cor ${i + 1}`} aria-pressed={(sp.c ?? 0) === i} onClick={() => patch(sp.id, { c: i })} className="h-11 w-11 border-2" style={{ background: c, ...swatch((sp.c ?? 0) === i) }} />)}</div>}
                <div className="grid grid-cols-2 gap-2">
                  {!sd.wall && <button type="button" className={btn} onClick={() => { const r = (sp.r + 1) % 4; const [x, z] = clampFloor(sd, sp.x, sp.z, r); patch(sp.id, { r, x, z }); }}>↻ Girar</button>}
                  {sd.wall && <button type="button" className={btn} onClick={() => patch(sp.id, { w: sp.w === "l" ? "b" : "l" })}>⇄ Outra parede</button>}
                  {sd.wall && <button type="button" className={btn} onClick={() => patch(sp.id, { y: Math.min(2.7, (sp.y ?? 1.8) + .1) })}>▲ Subir</button>}
                  {sd.wall && <button type="button" className={btn} onClick={() => patch(sp.id, { y: Math.max(.9, (sp.y ?? 1.8) - .1) })}>▼ Descer</button>}
                  {!sd.wall && <button type="button" className={btn} onClick={() => patch(sp.id, { y: Math.min(1.2, (sp.y ?? 0) + .05) })}>▲ Elevar</button>}
                  {!sd.wall && <button type="button" className={btn} onClick={() => patch(sp.id, { y: Math.max(0, (sp.y ?? 0) - .05) })}>▼ Baixar</button>}
                  {!sd.unlock && !sp.ref && <button type="button" className={btn} onClick={() => { const id = uid(); update((l) => ({ ...l, items: [...l.items, { ...sp, id, x: sp.x + .3, z: sp.z + .3 }] })); setSel(id); }}>⧉ Duplicar</button>}
                  {memItem && memoryCandidates(memItem).length > 1 && <button type="button" className={btn} onClick={() => { const c = memoryCandidates(memItem); const k = sp.t.slice(2); const next = c[(c.indexOf(k) + 1) % c.length]; patch(sp.id, { t: "m-" + next, c: 0 }); }}>⇆ Trocar objeto</button>}
                  <button type="button" className={btn + " border-[#ff5d8f] text-[#ff9ab8]"} onClick={() => { update((l) => ({ ...l, items: l.items.filter((i) => i.id !== sp.id) })); setSel(null); }}>✕ Tirar do quarto</button>
                </div>
                <div className="grid grid-cols-3 gap-2" role="group" aria-label="Mover">
                  <span /><button type="button" className={btn} aria-label="Mover para trás" disabled={!!sd.wall} onClick={() => nudge(0, -.2)}>↑</button><span />
                  <button type="button" className={btn} aria-label="Mover para a esquerda" onClick={() => nudge(-.2, 0)}>←</button>
                  <button type="button" className={btn} aria-label="Mover para a frente" disabled={!!sd.wall} onClick={() => nudge(0, .2)}>↓</button>
                  <button type="button" className={btn} aria-label="Mover para a direita" onClick={() => nudge(.2, 0)}>→</button>
                </div>
              </section>
            ) : (
              <section className="space-y-3 border-2 border-white bg-card p-4" aria-label="Catálogo">
                <div className="no-scrollbar flex gap-1 overflow-x-auto" role="tablist">{CATS.map(([k, n]) => <button key={k} role="tab" aria-selected={cat === k} type="button" onClick={() => setCat(k)} className={`label min-h-11 shrink-0 border-2 px-2.5 text-[10px] ${cat === k ? "border-white bg-roxo" : "border-white/30"}`}>{n}</button>)}</div>
                {cat === "memorias" ? (
                  memories.length ? <ul className="max-h-[360px] space-y-2 overflow-y-auto pr-1">{memories.map(({ d, it }, i) => {
                    const isIn = placedRefs.has(d.id); const key = memoryCandidates(it!)[0]; const md = DEF["m-" + key];
                    return <li key={d.id}><button type="button" disabled={isIn} onClick={() => addMemory(d.id, key)} aria-label={isIn ? `${it!.title} já está no quarto` : `Colocar no quarto: ${it!.title}`} className="sx-person flex min-h-12 w-full items-center gap-3 border-2 border-white/25 p-2 text-left text-[12px] leading-tight disabled:opacity-50" style={{ "--i": i } as CSSProperties}>
                      <span className="grid h-9 w-9 shrink-0 place-items-center border-2 border-white/60 text-sm" style={{ background: md.colors[0] }}>{isIn ? "✓" : "+"}</span>
                      <span className="min-w-0"><b className="line-clamp-2 block">{it!.title}</b><span className="text-white/60">vira: {md.name}{d.at ? ` · ${new Date(d.at).toLocaleDateString("pt-BR")}` : ""}</span></span>
                    </button></li>;
                  })}</ul> : <p className="text-sm text-white/65">Quando você concluir algo (livro, filme, jogo, atividade…), ele vira um objeto que você pode colocar aqui.</p>
                ) : <div className="grid grid-cols-3 gap-2">
                  {catalog.map((d, i) => {
                    const locked = !!d.unlock && !unlocked.has(d.unlock);
                    const isIn = !!d.unlock && placedTypes.has(d.t);
                    return (
                      <button key={d.t} type="button" disabled={locked || isIn} onClick={() => add(d.t)} aria-label={locked ? `${d.name} bloqueado` : `Adicionar ${d.name}`}
                        className="sx-person flex min-h-[86px] flex-col items-center justify-center gap-1 border-2 border-white/25 p-1.5 text-center text-[11px] leading-tight disabled:opacity-45" style={{ "--i": i } as CSSProperties}>
                        <span className="grid h-9 w-9 place-items-center border-2 border-white/60 text-base" style={{ background: locked ? "transparent" : d.colors[0] }}>{locked ? "🔒" : isIn ? "✓" : ""}</span>
                        <span>{d.name}</span>
                        {locked && <span className="text-[9px] text-white/60">{lockedMeta(d.unlock!)?.goal}</span>}
                      </button>
                    );
                  })}
                </div>}
                {cat === "conquistas" && <p className="text-xs text-white/60">Conquistas aparecem quando você conclui algo da área. Colocar no quarto é opcional.</p>}
              </section>
            )}
            <section className="space-y-3 border-2 border-white/40 p-4" aria-label="Ambiente">
              <p className="display text-[22px] leading-none">Ambiente</p>
              <div><p className="label mb-1 text-[10px]">Luz</p><div className="flex gap-1">{(["dia", "noite"] as const).map((m) => <button key={m} type="button" aria-pressed={shown.mood === m} onClick={() => update((l) => ({ ...l, mood: m }))} className={`label min-h-10 flex-1 border-2 text-[10px] ${shown.mood === m ? "border-white bg-roxo" : "border-white/30"}`}>{m === "dia" ? "☀ Dia" : "☾ Noite"}</button>)}</div>
                {shown.mood === "noite" && <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Cor do LED">{LEDS.map((c) => <button key={c} type="button" aria-label={`LED ${c}`} aria-pressed={shown.led === c} onClick={() => update((l) => ({ ...l, led: c }))} className="h-10 w-10 border-2" style={{ background: c, ...swatch(shown.led === c) }} />)}</div>}</div>
              <div><p className="label mb-1 text-[10px]">Parede</p><div className="flex flex-wrap gap-2">{WALLS.map((c) => <button key={c} type="button" aria-label={`Parede ${c}`} aria-pressed={shown.wall === c} onClick={() => update((l) => ({ ...l, wall: c }))} className="h-10 w-10 border-2" style={{ background: c, ...swatch(shown.wall === c) }} />)}</div>
                <div className="mt-2 flex gap-1">{(["tijolo", "liso", "listras"] as const).map((t) => <button key={t} type="button" aria-pressed={shown.wallTex === t} onClick={() => update((l) => ({ ...l, wallTex: t }))} className={`label min-h-10 flex-1 border-2 text-[10px] ${shown.wallTex === t ? "border-white bg-roxo" : "border-white/30"}`}>{t}</button>)}</div></div>
              <div><p className="label mb-1 text-[10px]">Piso</p><div className="flex flex-wrap gap-2">{FLOORS.map((c) => <button key={c} type="button" aria-label={`Piso ${c}`} aria-pressed={shown.floor === c} onClick={() => update((l) => ({ ...l, floor: c }))} className="h-10 w-10 border-2" style={{ background: c, ...swatch(shown.floor === c) }} />)}</div>
                <div className="mt-2 flex gap-1">{(["madeira", "liso", "xadrez"] as const).map((t) => <button key={t} type="button" aria-pressed={shown.floorTex === t} onClick={() => update((l) => ({ ...l, floorTex: t }))} className={`label min-h-10 flex-1 border-2 text-[10px] ${shown.floorTex === t ? "border-white bg-roxo" : "border-white/30"}`}>{t}</button>)}</div></div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btn} onClick={() => { if (confirm("Tirar todos os objetos do quarto?")) { update((l) => ({ ...l, items: [] })); setSel(null); } }}>Esvaziar</button>
                <button type="button" className={btn} onClick={() => { if (confirm("Voltar ao quarto inicial?")) { update(() => DEFAULT_LAYOUT); setSel(null); } }}>Quarto inicial</button>
              </div>
            </section>
          </aside>
        )}
      </div>
    </section>
  );
}
