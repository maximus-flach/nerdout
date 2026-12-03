"use client";
import { useState } from "react";
import Link from "next/link";
import { getItem, getInterest } from "@/lib/catalog";
import { useAppState, undismissItem, type Status } from "@/lib/store";
import { ItemCard } from "@/components/ItemCard";
import { InterestTile } from "@/components/Interest";
import { Loading } from "@/components/Loading";

const TABS = [
  { k: "saved", label: "Salvos" }, { k: "started", label: "Em andamento" }, { k: "done", label: "Concluídos" },
  { k: "interests", label: "Interesses" }, { k: "history", label: "Histórico" },
] as const;
type Tab = (typeof TABS)[number]["k"];

export default function Biblioteca() {
  const s = useAppState();
  const [tab, setTab] = useState<Tab>("saved");
  if (!s) return <Loading />;

  const byStatus = (st: Status) =>
    Object.entries(s.items).filter(([, v]) => v.status === st).sort((a, b) => b[1].updatedAt - a[1].updatedAt).map(([id]) => getItem(id)).filter(Boolean);
  const count = (k: Tab) => k === "interests" ? Object.keys(s.interests).length : k === "history" ? s.history.length : byStatus(k).length;
  const dismissed = Object.entries(s.items).filter(([, v]) => v.dismissed).map(([id]) => getItem(id)).filter(Boolean);

  return (
    <main>
      <h1 className="mb-4 text-2xl font-extrabold tracking-tight">Biblioteca</h1>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="tablist">
        {TABS.map((t) => (
          <button key={t.k} type="button" role="tab" aria-selected={tab === t.k} onClick={() => setTab(t.k)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm ${tab === t.k ? "border-roxo bg-roxo" : "border-line bg-card"}`}>
            {t.label} <span className="opacity-70">{count(t.k)}</span>
          </button>
        ))}
      </div>

      <div className="mt-5">
        {(tab === "saved" || tab === "started" || tab === "done") && (() => {
          const list = byStatus(tab);
          return list.length ? <div className="space-y-2">{list.map((it) => <ItemCard key={it!.id} item={it!} />)}</div>
            : <Empty text={tab === "saved" ? "Nada salvo ainda. Toque em 🔖 Salvar em qualquer conteúdo." : tab === "started" ? "Quando começar algo, marque ▶ Comecei." : "Seus conteúdos concluídos aparecem aqui."} />;
        })()}

        {tab === "interests" && (
          Object.keys(s.interests).length ? (
            <div className="grid grid-cols-2 gap-3">{Object.keys(s.interests).map(getInterest).filter(Boolean).map((i) => <InterestTile key={i!.slug} i={i!} />)}</div>
          ) : <Empty text="Você ainda não tem interesses." />
        )}

        {tab === "history" && (
          s.history.length ? (
            <ol className="space-y-2">
              {s.history.map((h) => {
                const i = getInterest(h.slug);
                return i ? (
                  <li key={h.slug + h.at}>
                    <Link href={`/interesse/${i.slug}/`} className="flex items-center justify-between rounded-xl border border-line bg-card px-4 py-3">
                      <span>{i.name}</span>
                      <span className="text-xs text-muted">{new Date(h.at).toLocaleDateString("pt-BR")}</span>
                    </Link>
                  </li>
                ) : null;
              })}
            </ol>
          ) : <Empty text="Os interesses que você explorar aparecem aqui." />
        )}
      </div>

      {dismissed.length > 0 && (
        <details className="mt-10 rounded-xl border border-line bg-card p-4 text-sm">
          <summary className="cursor-pointer text-muted">Ocultados por você ({dismissed.length})</summary>
          <ul className="mt-3 space-y-2">
            {dismissed.map((it) => (
              <li key={it!.id} className="flex items-center justify-between gap-3">
                <span className="truncate">{it!.title}</span>
                <button type="button" className="shrink-0 text-verde underline" onClick={() => undismissItem(it!.id)}>Mostrar de novo</button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </main>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-muted">{text}</div>;
}
