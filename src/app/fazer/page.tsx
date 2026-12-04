"use client";
import { useMemo, useState } from "react";
import { ACTIVITIES, getInterest, CATEGORIES, norm } from "@/lib/catalog";
import { useAppState } from "@/lib/store";
import { allowedItem, stats } from "@/lib/reco";
import { ActivityCard } from "@/components/Cards";
import { Loading } from "@/components/Loading";
import { SectionTitle } from "@/components/Brand";
import { STYLES } from "@/lib/workshop";

const isFree = (c?: string) => !!c && /^R\$ 0(\b|$)/.test(c) && !/–|-/.test(c);
const isQuick = (d?: string) => !!d && /^(\d+) min/.test(d) && parseInt(d) <= 30;
const minutesOf = (d?: string) => (d && /^(\d+) min/.test(d) ? parseInt(d) : d?.includes("h") ? 60 * (parseInt(d) || 1) : 999);

const FILTERS = [
  { k: "all", label: "Todas" },
  { k: "free", label: "Grátis" },
  { k: "quick", label: "Até 30 min" },
  { k: "mine", label: "Dos meus interesses" },
  { k: "todo", label: "Vou fazer" },
  { k: "done", label: "Já fiz" },
] as const;
type F = (typeof FILTERS)[number]["k"];

export default function Fazer() {
  const s = useAppState();
  const [f, setF] = useState<F>("all");
  const [cat, setCat] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [style, setStyle] = useState("");
  const [minutes, setMinutes] = useState('');
  const [materials, setMaterials] = useState('');
  const list = useMemo(() => {
    if (!s) return [];
    return ACTIVITIES.filter((a) => allowedItem(a, s))
      .filter((a) => !s.items[a.id]?.dismissed)
      .filter((a) => !minutes || minutesOf(a.duration) <= Number(minutes))
      .filter((a) => !materials.trim() || !!a.materials && norm(a.materials).includes(norm(materials.trim())))
      .filter((a) => !style || a.activityStyle === style)
      .filter((a) => !cat || a.interests.some((i) => getInterest(i)?.category === cat))
      .filter((a) => !q.trim() || norm(a.title + " " + a.interests.map((i) => getInterest(i)?.name).join(" ")).includes(norm(q)))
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
  const st = stats(s);
  const pill = (on: boolean) => `label min-h-11 shrink-0 border-2 px-3.5 text-[11px] transition ${on ? "border-white bg-roxo" : "border-white/35 hover:border-white"}`;

  return (
    <main>
      <h1 className="display text-[60px] leading-[0.86] md:text-[96px]">Fora<br />da <span className="text-roxo-claro">tela</span></h1>
      <p className="mt-3 max-w-[60ch] text-white/75 md:text-[17px]">
        {ACTIVITIES.length} desafios reais para fazer com as mãos, o corpo e a cabeça. Escolha um, faça e toque em <b className="text-white">Fiz!</b>
      </p>
      <div className="mt-6 grid max-w-xl grid-cols-3 gap-3">
        <div className="brut-roxo p-3"><p className="display text-[40px] leading-none">{String(st.activitiesDone).padStart(2, "0")}</p><p className="label mt-1 text-[9px]">Feitas</p></div>
        <div className="border-2 border-white/40 p-3"><p className="display text-[40px] leading-none">{String(st.week).padStart(2, "0")}</p><p className="label mt-1 text-[9px]">Registros na semana</p></div>
        <div className="border-2 border-white/40 p-3"><p className="display text-[40px] leading-none">{String(st.streak).padStart(2, "0")}</p><p className="label mt-1 text-[9px]">Dias seguidos</p></div>
      </div>

      <div className="mt-10">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar: cozinhar, desenhar, ao ar livre…" aria-label="Buscar atividades"
          className="mb-3 min-h-12 w-full max-w-xl border-2 border-white/35 bg-black px-4 text-white outline-none placeholder:text-white/60 focus:border-white" />
        <div className="mb-4 grid max-w-xl gap-3 sm:grid-cols-2">
          <label>Tempo disponível<select aria-label="Tempo disponível" value={minutes} onChange={e=>setMinutes(e.target.value)} className="mt-1 block min-h-12 w-full border border-white/50 bg-black px-3"><option value="">Qualquer duração</option><option value="10">Até 10 minutos</option><option value="20">Até 20 minutos</option><option value="30">Até 30 minutos</option><option value="60">Até uma hora</option></select></label>
          <label>Materiais disponíveis<input aria-label="Materiais disponíveis" value={materials} onChange={e=>setMaterials(e.target.value)} placeholder="Ex.: papel" className="mt-1 block min-h-12 w-full border border-white/50 bg-black px-3" /></label>
        </div>
        <p className="mb-3 text-sm text-white/65">O filtro de materiais só encontra atividades com materiais descritos; confira a lista completa antes de começar.</p>
        <label className="mb-3 flex max-w-xl flex-wrap items-center gap-2 text-sm">Tipo de atividade
          <select value={style} onChange={e => setStyle(e.target.value)} className="min-h-11 border border-white/50 bg-black px-3">
            <option value="">Todos os tipos</option>
            {Object.entries(STYLES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Filtros">
          {FILTERS.map((x) => <button key={x.k} type="button" aria-pressed={f === x.k} className={pill(f === x.k)} onClick={() => setF(x.k)}>{x.label}</button>)}
        </div>
        <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Categorias">
          <button type="button" className={pill(!cat)} onClick={() => setCat(null)}>Todas as áreas</button>
          {CATEGORIES.map((c) => <button key={c} type="button" aria-pressed={cat === c} className={pill(cat === c)} onClick={() => setCat(cat === c ? null : c)}>{c}</button>)}
        </div>
      </div>

      <section className="mt-8">
        <SectionTitle sub={`${list.length} atividade(s)`}>{FILTERS.find((x) => x.k === f)!.label}</SectionTitle>
        {list.length ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {list.map((a) => <ActivityCard key={a.id} item={a} topic={getInterest(a.interests[0])?.name} />)}
          </div>
        ) : <p className="border-2 border-dashed border-white/30 p-8 text-center text-sm text-white/60">Nada com esses filtros.</p>}
      </section>
    </main>
  );
}
