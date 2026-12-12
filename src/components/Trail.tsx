"use client";
/** Trilha de nós com foto em Fazer (paridade com mobile src/ui/Trail.tsx): feito → em andamento → próximo pulsando. */
import Link from "next/link";
import { ACTIVITIES, type Item } from "@/lib/catalog";
import { shortTitle } from "@/lib/activities";
import type { State } from "@/lib/store";
import { ActivityArt } from "./ActivityCards";

type Node = { item: Item; state: "done" | "started" | "saved" | "new" };

/** feitos recentes → em andamento → salvos → sugestões; no máximo 8 nós */
export function trailOf(s: State, suggestions: Item[]): Node[] {
  const of = (st: "done" | "started" | "saved") => ACTIVITIES.filter((a) => s.items[a.id]?.status === st && !s.items[a.id]?.dismissed)
    .sort((a, b) => (s.items[b.id]?.updatedAt ?? 0) - (s.items[a.id]?.updatedAt ?? 0));
  const nodes: Node[] = [
    ...of("done").slice(0, 2).reverse().map((item) => ({ item, state: "done" as const })),
    ...of("started").slice(0, 3).map((item) => ({ item, state: "started" as const })),
    ...of("saved").slice(0, 3).map((item) => ({ item, state: "saved" as const })),
    ...suggestions.map((item) => ({ item, state: "new" as const })),
  ];
  return nodes.filter((n, i) => nodes.findIndex((m) => m.item.id === n.item.id) === i).slice(0, 8);
}

const WORD = { done: "feito", started: "em andamento", saved: "salvo", new: "sugestão" };

export function Trail({ nodes }: { nodes: Node[] }) {
  const next = nodes.findIndex((n) => n.state !== "done");
  if (!nodes.length) return null;
  return (
    <section aria-label="Sua trilha">
      <h2 className="editorial-heading display">Sua trilha</h2>
      <ol className="trail no-scrollbar">
        {nodes.map((n, i) => {
          const isNext = i === next;
          return (
            <li key={n.item.id} className={`trail-node is-${n.state} ${isNext ? "is-next" : ""} ${i > 0 && (i <= next || next < 0) ? "is-lit" : ""}`}>
              <Link href={`/conteudo/${encodeURIComponent(n.item.id)}/`} aria-label={`${shortTitle(n.item)}, ${isNext ? "próximo passo" : WORD[n.state]}`}>
                <span className="trail-dot">
                  <ActivityArt item={n.item} className="h-full" />
                  {n.state === "done" || n.state === "started" ? <span className="trail-mark" aria-hidden>{n.state === "done" ? "✓" : "▶"}</span> : null}
                </span>
                {isNext && <span className="label trail-next">Próximo</span>}
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
