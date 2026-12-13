"use client";
import Image from "next/image";
import { interestMedia } from "@/lib/editorial-media";
import { useState } from "react";
import Link from "next/link";
import { universeMap } from "@/lib/next-action";
import { AntiBoredom, PersonalJourney, UniverseLinks } from "@/components/NextAction";
import { useAccount } from "@/lib/account";
import { hasLocalProgress, useAppState } from "@/lib/store";
import { getInterest, interestIndex, SECTIONS, type Kind } from "@/lib/catalog";
import { recommend, dailyDiscovery, suggestedInterests, findAny, allowedItem } from "@/lib/reco";
import { Onboarding } from "@/components/Onboarding";
import { ActivityCard, ItemRow } from "@/components/Cards";
import { SectionRail } from "@/components/SectionRail";
import { InterestTile, TopicTile } from "@/components/Interest";
import { Loading } from "@/components/Loading";
import { SectionTitle } from "@/components/Brand";
import { SearchBox } from "@/components/SearchBox";
import { TorchPanel } from "@/components/Torch";

const ROWS: { kinds: Kind[]; title: string; key: "video" | "book" | "film" | "series" | "game" | "podcast" | "channel" }[] = [
  { kinds: ["video"], title: "Para assistir hoje", key: "video" },
  { kinds: ["book"], title: "Para ler", key: "book" },
  { kinds: ["film"], title: "Filmes", key: "film" },
  { kinds: ["series"], title: "Séries e documentários", key: "series" },
  { kinds: ["game"], title: "Para jogar", key: "game" },
  { kinds: ["podcast"], title: "Para ouvir", key: "podcast" },
  { kinds: ["channel"], title: "Canais para seguir", key: "channel" },
];

export default function Home() {
  const s = useAppState();
  const account = useAccount();
  const [adjusting, setAdjusting] = useState(false);
  if (!s || !account.ready) return <Loading />;
  if (adjusting || !hasLocalProgress(s)) return <Onboarding key={account.session?.user.id ?? "guest"} draftOwner={account.session?.user.id} state={s} adjusting={adjusting} onExit={adjusting ? () => setAdjusting(false) : undefined} />;

  const daily = dailyDiscovery(s);
  const sugg = suggestedInterests(s, 5).filter((x) => x.i.slug !== daily?.interest.slug).slice(0, 4);
  const inProgress = Object.entries(s.items).filter(([, v]) => v.status === "started")
    .sort((a, b) => b[1].updatedAt - a[1].updatedAt).map(([id]) => findAny(s, id)).filter(it => it && allowedItem(it, s));
  const acts = recommend(s, { kinds: ["activity"], limit: 4 });
  const mine = Object.keys(s.interests).map(getInterest).filter(Boolean);
  const topics = Object.values(s.topics).sort((a, b) => b.at - a.at);
  // fileiras por tipo, na ordem dos formatos preferidos
  const pref = (k: string) => (s.formats.some((f) => f === k || (f === "watch" && (k === "film" || k === "series"))) ? 0 : 1);
  const rows = ROWS.map((r) => ({ ...r, recos: recommend(s, { kinds: r.kinds, limit: r.key === "video" ? 6 : 12 }) }))
    .filter((r) => r.recos.length).sort((a, b) => pref(a.key) - pref(b.key));
  let sec = 0;
  const num = () => String(++sec).padStart(2, "0");

  return (
    <main className="space-y-12 md:space-y-16">



      <section className="grid min-w-0 grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-end">
        <div className="min-w-0">
          <h1 className="display text-[56px] leading-[0.88] md:text-[84px] lg:text-[104px]">O que vamos<br /><span className="text-roxo-claro">explorar</span> hoje?</h1>
          <div className="mt-6 max-w-2xl"><SearchBox /></div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/guia/" className="inline-flex min-h-11 items-center border border-white/50 px-4 text-sm font-semibold hover:border-white">✦ Guia com IA: por onde começar</Link>
            <Link href="/mapa/" className="inline-flex min-h-11 items-center border border-white/50 px-4 text-sm font-semibold hover:border-white">Mapa de interesses</Link>
          </div>
        </div>
        {daily && (
          <div>
            <SectionTitle n={num()}>Descoberta do dia</SectionTitle>
            <InterestTile i={daily.interest} variant="roxo" big note={daily.from ? `Porque você curte ${daily.from.name}` : "Algo novo para você"} />
          </div>
        )}
      </section>

      <TorchPanel s={s} />

      <section className="space-y-5" aria-label="Prática e preferências">
        <AntiBoredom state={s} onAdjust={() => setAdjusting(true)} />
        <Link href="/praticar/" className="inline-flex min-h-11 items-center rounded-full border border-roxo-claro px-4 py-2 font-semibold">Praticar →</Link>
        <div className="grid gap-4 lg:grid-cols-2"><PersonalJourney state={s} /><UniverseLinks map={universeMap(s)} /></div>
      </section>
      {inProgress.length > 0 && (
        <section aria-label="Em andamento">
          <SectionTitle n={num()}>Em andamento</SectionTitle>
          <div className="grid-items wide">{inProgress.slice(0,6).map(it=><ItemRow key={it!.id} item={it!} sub={it!.creator??undefined} />)}</div>
        </section>
      )}

      {s.ageBand === '18+' && <Link href="/piloto/" className="inline-flex min-h-11 items-center underline">Participar do piloto de 7 dias →</Link>}
      {acts.length > 0 && (
        <section aria-label="Faça hoje, fora da tela">
          <SectionTitle n={num()} sub="Escolha uma, faça e toque em Fiz!"
            action={<Link href="/fazer/" className="label flex min-h-11 shrink-0 items-center border-2 border-white/40 px-3 text-[10px] hover:border-white">Ver todas →</Link>}>
            Faça hoje, fora da tela
          </SectionTitle>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">{acts.map((r) => <ActivityCard key={r.item.id} item={r.item} topic={getInterest(r.via)?.name} />)}</div>
        </section>
      )}

      {(mine.length > 0 || topics.length > 0) && (
        <section>
          <SectionTitle n={num()} sub="Cada kit tem vídeos, livros, filmes, jogos, podcasts e coisas para fazer.">Seus kits</SectionTitle>
          <div className="rail rail-4">
            {mine.map((i) => {
              const ids = Object.values(i!.sections).flat();
              const done = ids.filter((id) => s.items[id]?.status === "done").length;
              return (
                <Link key={i!.slug} href={`/interesse/${i!.slug}/`} className="brut my-kit flex w-60 flex-col overflow-hidden bg-card">
                  <span className="my-kit-photo">{interestMedia(i!.slug) && <Image alt="" src={interestMedia(i!.slug)!} width={480} height={270} />}<span className="label">Nº {interestIndex(i!.slug)}</span></span>
                  <span className="flex flex-1 flex-col gap-3 p-4 pt-3">
                  <p className="display text-[28px] leading-[0.95]">{i!.name}</p>
                  <p className="label text-[10px] text-white/60">{SECTIONS.filter((x) => i!.sections[x.key]?.length).map((x) => `${i!.sections[x.key].length} ${x.short}`).slice(0, 4).join(" · ")}</p>
                  <div className="mt-auto">
                    <div className="flex h-2.5 border-2 border-white"><div className="h-full bg-roxo" style={{ width: `${ids.length ? (done / ids.length) * 100 : 0}%` }} /></div>
                    <p className="label mt-1 text-[9px] text-white/60">{done} de {ids.length} feitos</p>
                  </div>
                  </span>
                </Link>
              );
            })}
            {topics.map((t) => <div key={t.title} className="w-56"><TopicTile title={t.title} note="Kit gerado de fontes abertas" /></div>)}
          </div>
        </section>
      )}

      {rows.map((r) => (
        <SectionRail key={r.key} kind={r.key} n={num()} title={r.title} items={r.recos.map((x) => x.item)}
          reasons={Object.fromEntries(r.recos.map((x) => [x.item.id, x.reason]))} initial={r.key === "video" ? 3 : 6} />
      ))}

      {sugg.length > 0 && (
        <section>
          <SectionTitle n={num()}>Combina com você</SectionTitle>
          <div className="grid-tiles">{sugg.map((x) => <InterestTile key={x.i.slug} i={x.i} note={`via ${x.from.name}`} />)}</div>
        </section>
      )}

      <section className="painel p-6 text-center md:p-10">
        <p className="display text-[40px] leading-none md:text-[56px]">Por hoje é isso.</p>
        <p className="mt-3 text-sm md:text-base">Escolha uma coisa acima e vá fazer. O NerdOut funciona melhor fechado.</p>
      </section>
    </main>
  );
}
