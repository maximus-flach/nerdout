"use client";
import Link from "next/link";
import { useAppState } from "@/lib/store";
import { getInterest, getItem, ROLE_LABEL, interestIndex } from "@/lib/catalog";
import { recommend, dailyDiscovery, suggestedInterests, allowedItem, stats } from "@/lib/reco";
import { Onboarding } from "@/components/Onboarding";
import { ItemCard } from "@/components/ItemCard";
import { InterestTile, TopicTile } from "@/components/Interest";
import { Loading } from "@/components/Loading";
import { Logo, Tape, SectionTitle } from "@/components/Brand";
import { SearchBox } from "@/components/SearchBox";

export default function Home() {
  const s = useAppState();
  if (!s) return <Loading />;
  if (!s.onboardedAt) return <Onboarding />;

  const recos = recommend(s, { kinds: ["video", "book", "watch"], limit: 6 });
  const acts = recommend(s, { kinds: ["activity"], limit: 3 });
  const daily = dailyDiscovery(s);
  const sugg = suggestedInterests(s, 5).filter((x) => x.i.slug !== daily?.interest.slug).slice(0, 4);
  const st = stats(s);
  const started = Object.entries(s.items).filter(([, v]) => v.status === "started").map(([id]) => getItem(id) ?? s.ext[id]).filter(Boolean);
  const mine = Object.keys(s.interests).map(getInterest).filter(Boolean);
  const topics = Object.values(s.topics).sort((a, b) => b.at - a.at);
  const tapeWords = [...mine.map((i) => i!.name), ...topics.map((t) => t.title)];
  let sec = 0;
  const num = () => String(++sec).padStart(2, "0");

  return (
    <main className="space-y-12 md:space-y-16">
      <header className="flex items-center justify-between md:hidden">
        <Logo />
        <Link href="/perfil/" className="label flex min-h-11 items-center border-2 border-white px-2" title="Descobertas iniciadas">
          Descobertas&nbsp;<span className="text-roxo">{String(st.discoveries).padStart(3, "0")}</span>
        </Link>
      </header>

      {/* topo: pergunta + busca; em telas grandes a descoberta do dia fica ao lado */}
      <section className="grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:items-end">
        <div>
          <h1 className="display text-[56px] leading-[0.88] md:text-[84px] lg:text-[104px]">O que vamos<br /><span className="text-roxo">explorar</span> hoje?</h1>
          <div className="mt-6 max-w-2xl"><SearchBox /></div>
        </div>
        {daily && (
          <div>
            <SectionTitle n={num()}>Descoberta do dia</SectionTitle>
            <InterestTile i={daily.interest} variant="roxo" big note={daily.from ? `Porque você curte ${daily.from.name}` : "Algo novo para você"} />
          </div>
        )}
      </section>

      {tapeWords.length > 0 && <Tape words={tapeWords} />}

      {started.length > 0 && (
        <section>
          <SectionTitle n={num()}>Continue</SectionTitle>
          <div className="grid-items wide">{started.slice(0, 3).map((it) => <ItemCard key={it!.id} item={it!} compact external={!getItem(it!.id)} />)}</div>
        </section>
      )}

      {(mine.length > 0 || topics.length > 0) && (
        <section>
          <SectionTitle n={num()} sub="Cada interesse tem um kit: comece, aprofunde e faça fora da tela.">Seus kits</SectionTitle>
          <div className="rail rail-4">
            {mine.map((i) => (
              <Link key={i!.slug} href={`/interesse/${i!.slug}/`} className="brut w-64 bg-black p-4">
                <span className="label text-roxo">Nº {interestIndex(i!.slug)}</span>
                <p className="display mt-1 text-[26px]">{i!.name}</p>
                <ul className="mt-3 space-y-1.5 text-[13px] text-white/70">
                  {i!.kit.filter((k) => { const it = getItem(k.item); return it && allowedItem(it, s); }).slice(0, 3).map((k) => {
                    const it = getItem(k.item)!;
                    const done = s.items[it.id]?.status === "done";
                    return <li key={k.item} className="truncate"><span className={done ? "text-roxo" : "text-white/40"}>{done ? "■" : "□"}</span> <span className="text-white">{ROLE_LABEL[k.role]}:</span> {it.title}</li>;
                  })}
                </ul>
              </Link>
            ))}
            {topics.map((t) => <div key={t.title} className="w-56"><TopicTile title={t.title} note="Kit gerado de fontes abertas" /></div>)}
          </div>
        </section>
      )}

      <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
        <section className="lg:col-span-8">
          <SectionTitle n={num()} sub="Uma seleção curta, de propósito. Sem rolagem infinita.">Para você</SectionTitle>
          <div className="grid-items">
            {recos.map((r) => <ItemCard key={r.item.id} item={r.item} reason={r.reason} />)}
          </div>
          {!recos.length && <p className="text-white/60">Seus interesses do catálogo já foram explorados. Abra um tema novo lá em cima.</p>}
        </section>

        <aside className="space-y-12 lg:col-span-4">
          {acts.length > 0 && (
            <section>
              <SectionTitle n={num()} sub="Escolha uma e marque como feita.">Faça fora da tela</SectionTitle>
              <div className="grid-items lg:!grid-cols-1">{acts.map((r) => <ItemCard key={r.item.id} item={r.item} reason={r.reason} />)}</div>
            </section>
          )}
          {sugg.length > 0 && (
            <section>
              <SectionTitle n={num()}>Combina com você</SectionTitle>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-2">{sugg.map((x) => <InterestTile key={x.i.slug} i={x.i} note={`via ${x.from.name}`} />)}</div>
            </section>
          )}
        </aside>
      </div>

      <section className="border-2 border-white p-6 text-center md:p-10">
        <p className="display text-[40px] leading-none md:text-[56px]">Por hoje é isso.</p>
        <p className="mt-3 text-sm text-white/70 md:text-base">Escolha uma coisa acima e vá fazer. O NerdOut funciona melhor fechado.</p>
      </section>
    </main>
  );
}
