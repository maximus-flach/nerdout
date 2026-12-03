"use client";
import Link from "next/link";
import { useAppState } from "@/lib/store";
import { getInterest, getItem, ROLE_LABEL } from "@/lib/catalog";
import { recommend, dailyDiscovery, suggestedInterests, allowedItem, stats } from "@/lib/reco";
import { Onboarding } from "@/components/Onboarding";
import { ItemCard } from "@/components/ItemCard";
import { InterestTile } from "@/components/Interest";
import { Loading } from "@/components/Loading";

export default function Home() {
  const s = useAppState();
  if (!s) return <Loading />;
  if (!s.onboardedAt) return <Onboarding />;

  const recos = recommend(s, { kinds: ["video", "book", "watch"], limit: 6 });
  const acts = recommend(s, { kinds: ["activity"], limit: 3 });
  const daily = dailyDiscovery(s);
  const sugg = suggestedInterests(s, 5).filter((x) => x.i.slug !== daily?.interest.slug).slice(0, 4);
  const st = stats(s);
  const started = Object.entries(s.items).filter(([, v]) => v.status === "started").map(([id]) => getItem(id)!).filter(Boolean);
  const mine = Object.keys(s.interests).map(getInterest).filter(Boolean);
  const hour = new Date().getHours();
  const hi = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";

  return (
    <main className="space-y-8">
      <header className="flex items-end justify-between">
        <div>
          <p className="text-sm text-muted">{hi} 👋</p>
          <h1 className="text-2xl font-extrabold tracking-tight">O que vamos explorar hoje?</h1>
        </div>
        <Link href="/perfil/" className="rounded-full border border-line bg-card px-3 py-1.5 text-xs text-muted" title="Descobertas iniciadas">
          ✦ <b className="text-verde">{st.discoveries}</b> iniciadas
        </Link>
      </header>

      {daily && (
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted">Descoberta do dia</h2>
          <InterestTile i={daily.interest} note={daily.from ? `Porque você curte ${daily.from.name}` : "Algo novo para você"} />
        </section>
      )}

      {started.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">Continue de onde parou</h2>
          <div className="space-y-2">{started.slice(0, 3).map((it) => <ItemCard key={it.id} item={it} compact />)}</div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-lg font-bold">Seus Kits de Início</h2>
        <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
          {mine.map((i) => (
            <Link key={i!.slug} href={`/interesse/${i!.slug}/`}
              className="w-64 shrink-0 snap-start rounded-2xl border border-line bg-card p-4 transition hover:border-roxo/60">
              <p className="font-bold">{i!.name}</p>
              <ul className="mt-2 space-y-1 text-sm text-muted">
                {i!.kit.filter((k) => { const it = getItem(k.item); return it && allowedItem(it, s); }).slice(0, 3).map((k) => {
                  const it = getItem(k.item)!;
                  const done = s.items[it.id]?.status === "done";
                  return <li key={k.item} className="truncate">{done ? "✅" : "○"} <span className="text-txt/80">{ROLE_LABEL[k.role]}:</span> {it.title}</li>;
                })}
              </ul>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-bold">Para você</h2>
        <p className="mb-3 text-sm text-muted">Uma seleção curta, de propósito. Sem rolagem infinita.</p>
        <div className="space-y-2">
          {recos.map((r) => <ItemCard key={r.item.id} item={r.item} reason={r.reason} />)}
          {!recos.length && <p className="text-muted">Você já viu tudo daqui! Adicione interesses em Explorar.</p>}
        </div>
      </section>

      {acts.length > 0 && (
        <section>
          <h2 className="mb-1 text-lg font-bold">Faça fora da tela 🌱</h2>
          <p className="mb-3 text-sm text-muted">Escolha uma e marque como concluída quando fizer.</p>
          <div className="space-y-2">{acts.map((r) => <ItemCard key={r.item.id} item={r.item} reason={r.reason} />)}</div>
        </section>
      )}

      {sugg.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">Interesses que combinam com você</h2>
          <div className="grid grid-cols-2 gap-3">{sugg.map((x) => <InterestTile key={x.i.slug} i={x.i} note={`via ${x.from.name}`} />)}</div>
        </section>
      )}

      <section className="rounded-2xl border border-line bg-card2 p-5 text-center">
        <p className="text-lg font-bold">Por hoje é isso ✌️</p>
        <p className="mt-1 text-sm text-muted">Escolha uma coisa acima e vá fazer. O NerdOut funciona melhor fechado.</p>
      </section>
    </main>
  );
}
