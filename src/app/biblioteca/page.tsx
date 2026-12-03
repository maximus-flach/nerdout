"use client";
import { useState } from "react";
import Link from "next/link";
import { getItem, getInterest } from "@/lib/catalog";
import { useAppState, undismissItem, type Status } from "@/lib/store";
import { ItemCard } from "@/components/ItemCard";
import { InterestTile, TopicTile } from "@/components/Interest";
import { Loading } from "@/components/Loading";

const TABS = [
  { k: "saved", label: "Salvos" }, { k: "started", label: "Começados" }, { k: "done", label: "Feitos" },
  { k: "interests", label: "Interesses" }, { k: "history", label: "Histórico" },
] as const;
type Tab = (typeof TABS)[number]["k"];

export default function Biblioteca() {
  const s = useAppState();
  const [tab, setTab] = useState<Tab>("saved");
  if (!s) return <Loading />;

  const find = (id: string) => getItem(id) ?? s.ext[id];
  const byStatus = (st: Status) =>
    Object.entries(s.items).filter(([, v]) => v.status === st).sort((a, b) => b[1].updatedAt - a[1].updatedAt).map(([id]) => find(id)).filter(Boolean);
  const nInterests = Object.keys(s.interests).length + Object.keys(s.topics).length;
  const history = [
    ...s.history.map((h) => ({ at: h.at, name: getInterest(h.slug)?.name ?? h.slug, href: `/interesse/${h.slug}/` })),
    ...s.topicHistory.map((h) => ({ at: h.at, name: h.title, href: `/tema/?q=${encodeURIComponent(h.title)}` })),
  ].sort((a, b) => b.at - a.at);
  const count = (k: Tab) => k === "interests" ? nInterests : k === "history" ? history.length : byStatus(k).length;
  const dismissed = Object.entries(s.items).filter(([, v]) => v.dismissed).map(([id]) => find(id)).filter(Boolean);

  return (
    <main>
      <h1 className="display text-[64px] leading-[0.86] md:text-[96px]">Biblio<span className="text-roxo">teca</span></h1>
      <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0" role="tablist">
        {TABS.map((t) => (
          <button key={t.k} type="button" role="tab" aria-selected={tab === t.k} onClick={() => setTab(t.k)}
            className={`label min-h-11 shrink-0 border-2 px-3.5 text-[11px] transition ${tab === t.k ? "border-white bg-roxo" : "border-white/35 hover:border-white"}`}>
            {t.label} <span className="opacity-70">{String(count(t.k)).padStart(2, "0")}</span>
          </button>
        ))}
      </div>

      <div className="mt-6">
        {(tab === "saved" || tab === "started" || tab === "done") && (() => {
          const list = byStatus(tab);
          return list.length ? <div className="grid-items wide">{list.map((it) => <ItemCard key={it!.id} item={it!} external={!getItem(it!.id)} />)}</div>
            : <Empty text={tab === "saved" ? "Nada salvo ainda. Toque em Salvar em qualquer conteúdo." : tab === "started" ? "Quando começar algo, marque Comecei." : "O que você concluir aparece aqui."} />;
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
          history.length ? (
            <ol className="max-w-3xl divide-y-2 divide-white/10 border-2 border-white/30">
              {history.map((h) => (
                <li key={h.href + h.at}>
                  <Link href={h.href} className="flex min-h-12 items-center justify-between px-4 py-3 hover:bg-roxo">
                    <span className="font-semibold">{h.name}</span>
                    <span className="label text-[10px] text-white/60">{new Date(h.at).toLocaleDateString("pt-BR")}</span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : <Empty text="Os interesses e temas que você explorar aparecem aqui." />
        )}
      </div>

      {dismissed.length > 0 && (
        <details className="mt-12 max-w-3xl border-2 border-white/30 p-4 text-sm">
          <summary className="label cursor-pointer text-white/70">Ocultados por você ({dismissed.length})</summary>
          <ul className="mt-3 space-y-2">
            {dismissed.map((it) => (
              <li key={it!.id} className="flex items-center justify-between gap-3">
                <span className="truncate">{it!.title}</span>
                <button type="button" className="shrink-0 underline decoration-roxo decoration-2" onClick={() => undismissItem(it!.id)}>Mostrar de novo</button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </main>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="border-2 border-dashed border-white/30 p-8 text-center text-sm text-white/60">{text}</div>;
}
