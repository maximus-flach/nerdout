"use client";
import { Suspense, useEffect, useRef, type CSSProperties } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { getInterest, INTERESTS, type Interest, type Item } from "@/lib/catalog";
import { useAppState, type State } from "@/lib/store";
import { allowedInterest, coverItems } from "@/lib/reco";
import { Art } from "@/components/Cards";
import { Glasses } from "@/components/Brand";
import { Loading } from "@/components/Loading";

/** posições em % do quadro: centro, 4 vizinhos e, em telas largas, 2 ramos por vizinho */
const RING = [[29, 19], [71, 19], [29, 81], [71, 81]];
const OUTER = [[[8, 13], [8, 38]], [[92, 13], [92, 38]], [[8, 62], [8, 87]], [[92, 62], [92, 87]]];

const href = (i: Interest) => `/mapa/?foco=${i.slug}`;

function Node({ i, s, cover, at, n, size }: { i: Interest; s: State; cover?: Item; at: number[]; n: number; size: "center" | "ring" | "outer" }) {
  const mine = s.interests[i.slug] !== undefined;
  const style = { "--x": `${at[0]}%`, "--y": `${at[1]}%`, "--i": n } as CSSProperties;
  const box = { center: "w-[112px] md:w-[148px]", ring: "w-[104px] md:w-[124px]", outer: "hidden w-[92px] md:block" }[size];
  const body = (
    <div>
      {cover ? <Art item={cover} className={`w-full [&_img]:object-top shadow-[0_6px_16px_rgb(29_24_48/.3)] ${size === "center" ? "aspect-square !border-4 !border-roxo" : size === "ring" ? "aspect-[5/4]" : "aspect-[3/2]"}`} />
        : <div className="flex aspect-[5/4] items-center justify-center bg-roxo"><Glasses className="h-5 w-14" color="#fff" /></div>}
      <div className={`px-1 py-1 text-center font-semibold leading-tight ${size === "center" ? "bg-roxo text-[15px] text-white md:text-[17px]" : size === "ring" ? "bg-tinta text-[13px] text-white md:text-[14px]" : "bg-creme text-[13px] text-tinta"}`}><p className="line-clamp-2">{mine && <span aria-hidden>✓ </span>}{i.name}</p></div>
    </div>
  );
  if (size === "center") return <div data-node="center" className={`map-node ${box}`} style={style}>{body}</div>;
  return <Link href={href(i)} scroll={false} data-node={size} aria-label={`${i.name}: ver conexões${mine ? " (seu interesse)" : ""}`} className={`map-node ${box}`} style={style}>{body}</Link>;
}

function Map() {
  const s = useAppState();
  const asked = useSearchParams().get("foco") ?? "";
  const heading = useRef<HTMLHeadingElement>(null);
  const previous = useRef(asked);
  // o nó clicado sai do lugar: leva o foco do teclado e do leitor de tela ao novo tema
  useEffect(() => {
    if (previous.current !== asked) heading.current?.focus({ preventScroll: true });
    previous.current = asked;
  }, [asked]);
  if (!s) return <Loading />;

  const ok = (i: Interest | undefined): i is Interest => !!i && allowedInterest(i, s);
  const mine = Object.keys(s.interests).map(getInterest).filter(ok);
  const focus = [getInterest(asked), ...mine, ...INTERESTS].find(ok)!;
  const ring = focus.related.map(getInterest).filter(ok).slice(0, RING.length);
  const used = new Set([focus.slug, ...ring.map((r) => r.slug)]);
  const outer = ring.map((r) => r.related.map(getInterest).filter(ok).filter((o) => !used.has(o.slug)).slice(0, 2).map((o) => { used.add(o.slug); return o; }));
  // um filme pode estar em vários kits: cada nó usa uma imagem ainda não mostrada, se houver
  const taken = new Set<string | null>();
  const covers = Object.fromEntries([focus, ...ring, ...outer.flat()].map((i) => {
    const options = coverItems(i, s, 12), cover = options.find((c) => !taken.has(c.image)) ?? options[0];
    if (cover) taken.add(cover.image);
    return [i.slug, cover];
  }));
  const edge = (a: number[], b: number[]) => ({ x1: `${a[0]}%`, y1: `${a[1]}%`, x2: `${b[0]}%`, y2: `${b[1]}%` });
  const crossed = ring.flatMap((a, x) => ring.slice(x + 1).flatMap((b, k) => (a.related.includes(b.slug) || b.related.includes(a.slug) ? [[x, x + 1 + k]] : [])));

  return (
    <main className="space-y-6">
      <header>
        <h1 className="display text-[56px] leading-[0.88] md:text-[84px]">Mapa de <span className="text-roxo-claro">interesses</span></h1>
        <p className="mt-3 max-w-[62ch] text-white/80">Toque em um assunto para colocá-lo no centro e seguir as conexões da curadoria. Estar ligado não quer dizer que você vai gostar dos dois.</p>
      </header>
      {mine.length > 0 ? (
        <nav aria-label="Seus interesses" className="flex flex-wrap gap-2">
          {mine.map((i) => <Link key={i.slug} href={href(i)} scroll={false} aria-current={i === focus ? "true" : undefined}
            className={`inline-flex min-h-11 items-center border-2 px-3.5 text-sm font-semibold ${i === focus ? "border-white bg-roxo" : "border-white/40 hover:border-white"}`}>{i.name}</Link>)}
        </nav>
      ) : <Link href="/explorar/" className="inline-flex min-h-11 items-center underline">Escolha seus interesses para começar o mapa por eles</Link>}

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <nav aria-label="Mapa de conexões" className="painel min-w-0 overflow-hidden">
          <div key={focus.slug} className="relative h-[560px] md:h-[660px]">
            <svg className="absolute inset-0 h-full w-full" aria-hidden>
              {crossed.map(([a, b]) => <line key={`${a}-${b}`} data-edge="cross" {...edge(RING[a], RING[b])} stroke="#8a02fc" strokeOpacity=".45" strokeWidth="2" strokeDasharray="3 7" />)}
              {ring.map((r, x) => <line key={r.slug} data-edge="ring" className="map-edge" pathLength={1} style={{ "--i": x } as CSSProperties} {...edge([50, 50], RING[x])} stroke="#8a02fc" strokeWidth="4" />)}
              {outer.flatMap((list, x) => list.map((o, y) => <line key={o.slug} data-edge="outer" className="map-edge hidden md:block" pathLength={1} style={{ "--i": 5 + x } as CSSProperties} {...edge(RING[x], OUTER[x][y])} stroke="#1d1830" strokeOpacity=".5" strokeWidth="2" />))}
            </svg>
            <Node i={focus} s={s} cover={covers[focus.slug]} at={[50, 50]} n={0} size="center" />
            {ring.map((r, x) => <Node key={r.slug} i={r} s={s} cover={covers[r.slug]} at={RING[x]} n={2 + x} size="ring" />)}
            {outer.flatMap((list, x) => list.map((o, y) => <Node key={o.slug} i={o} s={s} cover={covers[o.slug]} at={OUTER[x][y]} n={7 + x * 2 + y} size="outer" />))}
          </div>
        </nav>

        <section aria-label="Tema no centro" className="bg-card2 p-5">
          <h2 ref={heading} tabIndex={-1} className="display text-[34px]">{focus.name}</h2>
          <p className="mt-2 text-white/85">{focus.why}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={`/interesse/${focus.slug}/`} className="inline-flex min-h-12 items-center border-2 border-white bg-roxo px-5 font-semibold hover:bg-white hover:text-black">Abrir kit</Link>
            <Link href={`/trilha/?tema=${focus.slug}`} className="inline-flex min-h-12 items-center border-2 border-white/50 px-5 font-semibold hover:border-white">Primeiros passos</Link>
          </div>
          <h3 className="mt-6 font-semibold">Conecta com</h3>
          <ul>{ring.map((r) => <li key={r.slug}><Link href={`/interesse/${r.slug}/`} className="inline-flex min-h-11 items-center underline">Kit de {r.name}</Link></li>)}</ul>
        </section>
      </div>
    </main>
  );
}

export default function Page() { return <Suspense fallback={<Loading />}><Map /></Suspense>; }
