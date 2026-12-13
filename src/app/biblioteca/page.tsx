"use client";
import { ScreenHero } from "@/components/ScreenHero";
import { useState } from "react";
import Link from "next/link";
import { getInterest, KIND_LABEL, type Kind } from "@/lib/catalog";
import { useAppState, undismissItem, type Status } from "@/lib/store";
import { allowedItem, findAny } from "@/lib/reco";
import { ItemTile } from "@/components/Cards";
import { InterestTile, TopicTile } from "@/components/Interest";
import { Loading } from "@/components/Loading";

const TABS = [
  { k: "started", label: "Em andamento" }, { k: "saved", label: "Quero" }, { k: "done", label: "Feitos" },
  { k: "interests", label: "Interesses" }, { k: "history", label: "Diário" },
] as const;
type Tab = (typeof TABS)[number]["k"];
const KINDS: (Kind | "all")[] = ["all", "video", "book", "film", "series", "game", "podcast", "channel", "activity"];
const WORD: Record<Status, string> = { saved: "quis", started: "começou", done: "concluiu" };

export default function Biblioteca() {
  const s = useAppState();
  const [tab, setTab] = useState<Tab>("started");
  const [kind, setKind] = useState<Kind | "all">("all");
  if (!s) return <Loading />;

  const byStatus = (st: Status) =>
    Object.entries(s.items).filter(([, v]) => v.status === st).sort((a, b) => b[1].updatedAt - a[1].updatedAt)
      .map(([id]) => findAny(s, id)).filter((x) => x && allowedItem(x, s) && (kind === "all" || x.kind === kind));
  const nInterests = Object.keys(s.interests).length + Object.keys(s.topics).length;
  const count = (k: Tab) => k === "interests" ? nInterests : k === "history" ? s.log.length : Object.values(s.items).filter((v) => v.status === k).length;
  const dismissed = Object.entries(s.items).filter(([, v]) => v.dismissed).map(([id]) => findAny(s, id)).filter(Boolean);
  const pill = (on: boolean) => `label min-h-11 shrink-0 border-2 px-3.5 text-[11px] transition ${on ? "border-white bg-roxo" : "border-white/35 hover:border-white"}`;

  return (
    <main>
      <h1 className="display text-[64px] leading-[0.86] md:text-[96px]">Biblio<span className="text-roxo-claro">teca</span></h1>
      <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0" role="tablist">
        {TABS.map((t) => (
          <button key={t.k} type="button" role="tab" aria-selected={tab === t.k} onClick={() => setTab(t.k)} className={pill(tab === t.k)}>
            {t.label} <span>{String(count(t.k)).padStart(2, "0")}</span>
          </button>
        ))}
      </div>
      {(tab === "saved" || tab === "started" || tab === "done") && (
        <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Tipo">
          {KINDS.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={pill(kind === k)}>{k === "all" ? "Tudo" : KIND_LABEL[k]}</button>)}
        </div>
      )}

      <div className="mt-6">
        {(tab === "saved" || tab === "started" || tab === "done") && (() => {
          const list = byStatus(tab);
          return list.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4 lg:grid-cols-6">{list.map((it) => <div key={it!.id} className={it!.kind === "activity" || it!.kind === "video" ? "col-span-2" : ""}><ItemTile item={it!} /></div>)}</div>
          ) : <Empty text={tab === "saved" ? "Toque em □ em qualquer card para guardar aqui o que você quer ver, ler ou fazer." : tab === "started" ? "Toque em Comecei em qualquer card. Ele aparece aqui até você terminar." : "O que você concluir aparece aqui."} />;
        })()}

        {tab === "interests" && (
          nInterests ? (
            <div className="grid-tiles">
              {Object.keys(s.interests).map(getInterest).filter(Boolean).map((i) => <InterestTile key={i!.slug} i={i!} />)}
              {Object.values(s.topics).map((t) => <TopicTile key={t.title} title={t.title} />)}
            </div>
          ) : <Empty text="Você ainda não tem interesses." />
        )}

        {tab === "history" && (
          s.log.length ? (
            <ol className="max-w-3xl divide-y-2 divide-white/10 border-2 border-white/30">
              {s.log.slice(0, 200).map((e) => {
                const it = findAny(s, e.id);
                if (!it) return null;
                return (
                  <li key={e.id + e.at} className="flex min-h-12 items-center justify-between gap-3 px-4 py-3">
                    <span className="min-w-0"><span className="label mr-2 text-[10px] text-roxo-claro">{WORD[e.status]}</span><span className="font-semibold">{it.title}</span></span>
                    <span className="label shrink-0 text-[10px] text-white/60">{new Date(e.at).toLocaleDateString("pt-BR")}</span>
                  </li>
                );
              })}
            </ol>
          ) : <Empty text="Seu diário de descobertas aparece aqui: tudo o que você começou e fez, com data." />
        )}
      </div>

      {s.history.length + s.topicHistory.length > 0 && tab === "history" && (
        <section className="mt-10 max-w-3xl">
          <p className="label mb-3 text-white/60">Assuntos visitados</p>
          <div className="flex flex-wrap gap-2">
            {s.history.map((h) => getInterest(h.slug)).filter(Boolean).map((i) => <Link key={i!.slug} href={`/interesse/${i!.slug}/`} className="label flex min-h-10 items-center border-2 border-white/30 px-3 text-[10px] hover:border-white">{i!.name}</Link>)}
            {s.topicHistory.map((h) => <Link key={h.title} href={`/tema/?q=${encodeURIComponent(h.title)}`} className="label flex min-h-10 items-center border-2 border-white/30 px-3 text-[10px] hover:border-white">{h.title}</Link>)}
          </div>
        </section>
      )}

      {dismissed.length > 0 && (
        <details className="mt-12 max-w-3xl border-2 border-white/30 p-4 text-sm">
          <summary className="label cursor-pointer text-white/70">Ocultados por você ({dismissed.length})</summary>
          <ul className="mt-3 space-y-2">
            {dismissed.map((it) => (
              <li key={it!.id} className="flex items-center justify-between gap-3">
                <span className="truncate">{it!.title}</span>
                <button type="button" className="min-h-10 shrink-0 underline decoration-roxo decoration-2" onClick={() => undismissItem(it!.id)}>Mostrar de novo</button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </main>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="empty-state max-w-3xl"><ScreenHero topic="literatura-brasileira" small /><p className="mt-3 text-sm text-white/70">{text}</p><Link href="/explorar/" className="brut-roxo mt-3 inline-flex min-h-11 items-center px-4 font-semibold">Explorar kits →</Link></div>;
}
