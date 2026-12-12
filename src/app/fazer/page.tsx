"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ACTIVITIES, getInterest, CATEGORIES, norm } from "@/lib/catalog";
import { useAppState } from "@/lib/store";
import { allowedItem, recommend, stats } from "@/lib/reco";
import { useAccount } from "@/lib/account";
import { usePractice } from "@/lib/practice-store";
import { dailyChallenge, shortTitle, categoryOf, topicOf } from "@/lib/activities";
import { ActivityTile, ActivityArt } from "@/components/ActivityCards";
import { Loading } from "@/components/Loading";
import { STYLES } from "@/lib/workshop";

const isFree = (c?: string) => !!c && /^R\$ 0(\b|$)/.test(c) && !/–|-/.test(c);
const isQuick = (d?: string) => !!d && /^(\d+) min/.test(d) && parseInt(d) <= 30;
const minutesOf = (d?: string) => (d && /^(\d+) min/.test(d) ? parseInt(d) : d?.includes("h") ? 60 * (parseInt(d) || 1) : 999);

const FILTERS = [
  { k: "all", label: "Todas" },
  { k: "free", label: "Grátis" },
  { k: "quick", label: "Até 30 min" },
  { k: "mine", label: "Dos meus interesses" },
  { k: "todo", label: "Salvas" },
  { k: "done", label: "Já fiz" },
] as const;
type F = (typeof FILTERS)[number]["k"];
const PAGE = 24;

export default function Fazer() {
  const s = useAppState();
  const acc = useAccount();
  const practice = usePractice();
  const [f, setF] = useState<F>("all");
  const [cat, setCat] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [style, setStyle] = useState("");
  const [minutes, setMinutes] = useState("");
  const [materials, setMaterials] = useState("");
  const [shown, setShown] = useState(PAGE);
  const list = useMemo(() => {
    if (!s) return [];
    return ACTIVITIES.filter((a) => allowedItem(a, s))
      .filter((a) => !s.items[a.id]?.dismissed)
      .filter((a) => !minutes || minutesOf(a.duration) <= Number(minutes))
      .filter((a) => !materials.trim() || (!!a.materials && norm(a.materials).includes(norm(materials.trim()))))
      .filter((a) => !style || a.activityStyle === style)
      .filter((a) => !cat || a.interests.some((i) => getInterest(i)?.category === cat))
      .filter((a) => !q.trim() || norm(a.title + " " + shortTitle(a) + " " + a.interests.map((i) => getInterest(i)?.name).join(" ")).includes(norm(q)))
      .filter((a) => {
        const st = s.items[a.id]?.status;
        switch (f) {
          case "free": return isFree(a.cost);
          case "quick": return isQuick(a.duration);
          case "mine": return a.interests.some((i) => s.interests[i] !== undefined);
          case "todo": return st === "saved";
          case "done": return st === "done";
          default: return true;
        }
      })
      .sort((a, b) => {
        const mine = (x: typeof a) => (x.interests.some((i) => s.interests[i] !== undefined) ? 0 : 1);
        const done = (x: typeof a) => (s.items[x.id]?.status === "done" ? 1 : 0);
        return done(a) - done(b) || mine(a) - mine(b) || minutesOf(a.duration) - minutesOf(b.duration);
      });
  }, [s, f, cat, q, style, minutes, materials]);
  if (!s) return <Loading />;
  const st = stats(s, practice.sessions);
  const daily = dailyChallenge(s, acc.session?.user.id ?? "");
  const forYou = recommend(s, { kinds: ["activity"], limit: 9 }).filter((r) => r.item.id !== daily?.id).slice(0, 8);
  const advanced = [minutes, materials, style].filter(Boolean).length;
  const pill = (on: boolean) => `label min-h-11 shrink-0 border-2 px-3.5 text-[11px] transition ${on ? "border-white bg-roxo" : "border-white/35 hover:border-white"}`;
  const reset = () => setShown(PAGE);

  return (
    <main className="space-y-9">
      <Link href="/praticar/" className="inline-flex min-h-12 items-center rounded-full border-2 border-roxo-claro bg-roxo px-5 py-3 font-bold">Praticar agora · Timer, registro e evolução →</Link>
      <header className="editorial-header grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div>
          <h1 className="editorial-title display">Fazer</h1>
          <p className="mt-3 max-w-[52ch] text-white/75 md:text-[17px]">{ACTIVITIES.length} desafios para fazer com as mãos, o corpo e a cabeça.</p>
        </div>
        <div className="grid max-w-md grid-cols-3 gap-3">
          <div className="bg-card2 p-3"><p className="display text-2xl leading-none">{String(st.activitiesDone).padStart(2, "0")}</p><p className="label mt-1 text-[9px]">Feitas</p></div>
          <div className="border-2 border-white/40 p-3"><p className="display text-2xl leading-none">{String(st.week).padStart(2, "0")}</p><p className="label mt-1 text-[9px]">Na semana</p></div>
          <div className="border-2 border-white/40 p-3"><p className="display text-2xl leading-none">{String(st.streak).padStart(2, "0")}</p><p className="label mt-1 text-[9px]">Ofensiva</p></div>
        </div>
      </header>

      {daily && (
        <section aria-label="Desafio do dia" className="act-daily grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <Link href={`/conteudo/${encodeURIComponent(daily.id)}/`} className="act-hero relative block overflow-hidden border-b-2 border-tinta md:min-h-72 md:border-b-0 md:border-r-2" tabIndex={-1} aria-hidden>
            <ActivityArt item={daily} className="object-cover md:absolute md:inset-0 md:aspect-auto md:h-full" />
          </Link>
          <div className="flex flex-col gap-3 p-5 md:p-7">
            <span className="act-daily-badge label self-start text-[11px]">✶ Desafio do dia</span>
            <p className="label text-[10px] text-roxo">{categoryOf(daily)} · {topicOf(daily)}</p>
            <h2 className="display text-3xl leading-tight md:text-5xl">{shortTitle(daily)}</h2>
            <div className="label flex flex-wrap gap-1.5 text-[10px]">
              {daily.duration && <span className="border border-tinta px-1.5 py-0.5">◷ {daily.duration}</span>}
              {daily.cost && <span className="border border-tinta px-1.5 py-0.5">{daily.cost}</span>}
            </div>
            <Link href={`/conteudo/${encodeURIComponent(daily.id)}/`} className="btn-tinta cheio mt-auto self-start">Aceitar o desafio →</Link>
            <p className="text-xs opacity-70">Escolhido para você hoje. Amanhã tem outro.</p>
          </div>
        </section>
      )}

      {forYou.length > 0 && (
        <section>
          <h2 className="editorial-heading display">Pra você</h2>
          <div className="act-rail -mx-1">{forYou.map((r) => <ActivityTile key={r.item.id} item={r.item} reason={getInterest(r.via)?.name} />)}</div>
        </section>
      )}

      <section>
        <div className="mb-4 flex flex-wrap items-baseline gap-x-4"><h2 className="editorial-heading display">Todas as atividades</h2><p className="text-sm text-white/70">{list.length} atividades</p></div>
        <div className="space-y-3">
          <input type="search" value={q} onChange={(e) => { setQ(e.target.value); reset(); }} placeholder="Buscar: cozinhar, desenhar, ao ar livre…" aria-label="Buscar atividades"
            className="min-h-12 w-full max-w-xl border-2 border-white/35 bg-card px-4 text-white outline-none placeholder:text-white/60 focus:border-white" />
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Filtros">
            {FILTERS.map((x) => <button key={x.k} type="button" aria-pressed={f === x.k} className={pill(f === x.k)} onClick={() => { setF(x.k); reset(); }}>{x.label}</button>)}
          </div>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Categorias">
            <button type="button" className={pill(!cat)} onClick={() => { setCat(null); reset(); }}>Todas as áreas</button>
            {CATEGORIES.map((c) => <button key={c} type="button" aria-pressed={cat === c} className={pill(cat === c)} onClick={() => { setCat(cat === c ? null : c); reset(); }}>{c}</button>)}
          </div>
          <details className="act-filters max-w-xl border-2 border-white/30">
            <summary className="flex min-h-12 cursor-pointer items-center justify-between px-4 font-semibold">
              <span>Filtros avançados{advanced ? ` · ${advanced} ativo(s)` : ""}</span><span className="act-chev" aria-hidden>▾</span>
            </summary>
            <div className="space-y-3 border-t-2 border-white/20 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label>Tempo disponível<select value={minutes} onChange={(e) => { setMinutes(e.target.value); reset(); }} className="mt-1 block min-h-12 w-full border border-white/50 bg-card px-3"><option value="">Qualquer duração</option><option value="10">Até 10 minutos</option><option value="20">Até 20 minutos</option><option value="30">Até 30 minutos</option><option value="60">Até uma hora</option></select></label>
                <label>Materiais disponíveis<input value={materials} onChange={(e) => { setMaterials(e.target.value); reset(); }} placeholder="Ex.: papel" className="mt-1 block min-h-12 w-full border border-white/50 bg-card px-3" /></label>
              </div>
              <label className="block">Tipo de atividade
                <select value={style} onChange={(e) => { setStyle(e.target.value); reset(); }} className="mt-1 block min-h-12 w-full border border-white/50 bg-card px-3">
                  <option value="">Todos os tipos</option>
                  {Object.entries(STYLES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
              <p className="text-sm text-white/65">O filtro de materiais só encontra atividades com materiais descritos.</p>
              {advanced > 0 && <button type="button" className="min-h-11 text-sm underline" onClick={() => { setMinutes(""); setMaterials(""); setStyle(""); reset(); }}>Limpar filtros avançados</button>}
            </div>
          </details>
        </div>
        <div className="mt-6">
          {list.length ? (
            <>
              <div className="activity-gallery">
                {list.slice(0, shown).map((a) => <ActivityTile key={a.id} item={a} />)}
              </div>
              {shown < list.length && <button type="button" onClick={() => setShown((n) => n + PAGE)} className="brut mt-8 min-h-12 w-full bg-card font-semibold md:w-auto md:px-10">Mostrar mais ({list.length - shown})</button>}
            </>
          ) : <p className="border-2 border-dashed border-white/30 p-8 text-center text-sm text-white/60">Nada com esses filtros.</p>}
        </div>
      </section>
    </main>
  );
}
