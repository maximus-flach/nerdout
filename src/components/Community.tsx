"use client";
/* Fase 5: comunidade por afinidade. Pessoas parecidas (até 8, sem rolagem infinita), "agora não", constelação de
   conexões e convite de missão temática. Sem chat: a interação continua sendo seguir + missão em dupla. */
import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { INTERESTS } from "@/lib/catalog";
import { interestMedia } from "@/lib/editorial-media";
import { shortTopic } from "@/lib/rewards";
import { community, social, type Affinity, type Connection } from "@/lib/social";
import { Avatar } from "./Avatars";

const bySlug = new Map(INTERESTS.map((i) => [i.name, i.slug]));
/** perfis guardam o nome do interesse; foto e missão usam o slug do catálogo */
export const slugOf = (name: string) => bySlug.get(name);
const errorText = (e: unknown) => (e instanceof Error ? e.message : "Não foi possível concluir.");
const btn = "inline-flex min-h-11 items-center justify-center border border-white/50 px-3 text-sm font-semibold disabled:opacity-40";

function Collage({ names }: { names: string[] }) {
  const pics = names.map(slugOf).filter((s): s is string => !!s && !!interestMedia(s)).slice(0, 3);
  return (
    <div className="af-collage" aria-hidden>
      {pics.length ? pics.map((s, i) => <Image key={s} src={interestMedia(s)!} alt="" width={320} height={180} className="af-pic" style={{ "--i": i } as CSSProperties} />) : <span className="af-pic af-empty" />}
    </div>
  );
}

/** Pessoas parecidas: explicação = interesses em comum (+ até 3 conteúdos que os dois concluíram e que a outra pessoa compartilha). */
export function SimilarPeople() {
  const [data, setData] = useState<Affinity | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");
  const [followed, setFollowed] = useState<string[]>([]);
  const load = useCallback(async () => {
    try { setData(await community<Affinity>("affinity")); } catch (e) { setErr(errorText(e)); }
  }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  const act = async (username: string, fn: () => Promise<unknown>, after?: () => void) => {
    setBusy(username); setErr("");
    try { await fn(); after?.(); } catch (e) { setErr(errorText(e)); } finally { setBusy(""); }
  };
  if (!data) return err ? <p role="alert">{err}</p> : null;
  const people = data.people;
  return (
    <section className="space-y-3" aria-label="Pessoas parecidas" data-testid="affinity">
      <div className="flex items-end justify-between gap-2">
        <h2 className="display text-3xl leading-none">Parecidos <span className="text-roxo-claro">com você</span></h2>
        {!!data.hidden && <button className="min-h-11 text-sm underline" onClick={() => void act("*", () => community("affinity_reset"), () => void load())}>Mostrar ocultados ({data.hidden})</button>}
      </div>
      {data.reason === "profile" ? (
        <Link href="/perfil/" className="sx-card flex min-h-14 items-center justify-between p-4 font-semibold">Monte seu perfil com interesses <span aria-hidden>→</span></Link>
      ) : data.reason === "age" ? null : !people.length ? (
        <div className="flex items-center gap-4 py-2"><div className="sx-orbit" aria-hidden><span /><span /></div><p className="max-w-xs text-sm opacity-85">Ninguém novo por aqui agora.</p></div>
      ) : (
        <ul className="grid gap-3">
          {people.map((p, i) => {
            const isFollowed = followed.includes(p.username);
            return (
              <li key={p.username} className="af-card sx-person" style={{ "--i": i } as CSSProperties}>
                <Collage names={p.shared} />
                <div className="relative space-y-2 p-3">
                  <div className="flex items-center gap-3">
                    <span className="-mt-8 shrink-0"><Avatar username={p.username} theme={p.theme} avatarPath={p.avatar_path} size={56} label="" /></span>
                    <Link href={`/u/?nome=${encodeURIComponent(p.username)}`} className="min-w-0 flex-1"><b className="block truncate">{p.display_name}</b><span className="block truncate text-sm opacity-75">@{p.username}</span></Link>
                  </div>
                  <p className="flex flex-wrap gap-1" aria-label={`Em comum: ${p.shared.join(", ")}`}>
                    {p.shared.slice(0, 3).map((s) => <span key={s} className="af-chip">{shortTopic(s)}</span>)}
                    {p.shared.length > 3 && <span className="af-chip">+{p.shared.length - 3}</span>}
                  </p>
                  {p.both_did.length > 0 && <p className="truncate text-xs opacity-75" title={p.both_did.join(" · ")}>✓ vocês dois: {p.both_did.join(" · ")}</p>}
                  <div className="flex flex-wrap gap-2">
                    <button className={isFollowed ? btn : "brut-roxo min-h-11 px-4 text-sm font-semibold"} disabled={busy === p.username || isFollowed} onClick={() => void act(p.username, () => social("follow", { username: p.username }), () => setFollowed((f) => [...f, p.username]))}>{isFollowed ? "✓ Seguindo" : "Seguir"}</button>
                    {p.room && <Link href={`/u/?nome=${encodeURIComponent(p.username)}#quarto`} className={btn}>Ver quarto</Link>}
                    {!isFollowed && <button className={btn} disabled={busy === p.username} aria-label={`Agora não: ${p.display_name}`} onClick={() => void act(p.username, () => community("affinity_dismiss", { username: p.username }), () => setData((d) => d && { ...d, people: d.people.filter((x) => x.username !== p.username), hidden: (d.hidden ?? 0) + 1 }))}>Agora não</button>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {err && <p role="alert">{err}</p>}
    </section>
  );
}

/** Constelação de conexões: você no centro; cada estrela é alguém que você segue ou que te segue. Linha mais grossa = mais interesses em comum. */
export function Connections() {
  const [rows, setRows] = useState<Connection[] | null>(null);
  useEffect(() => { let alive = true; community<Connection[]>("connections").then((r) => { if (alive) setRows(r); }).catch(() => { if (alive) setRows([]); }); return () => { alive = false; }; }, []);
  if (!rows?.length) return null;
  const W = 360, H = 260, cx = W / 2, cy = H / 2;
  const nodes = rows.map((r, i) => {
    const a = (i / rows.length) * Math.PI * 2 - Math.PI / 2;
    const rad = r.mutual ? 82 : 112;
    return { ...r, x: cx + Math.cos(a) * rad * 1.35, y: cy + Math.sin(a) * rad * 0.9 };
  });
  return (
    <section className="space-y-3" aria-label="Conexões" data-testid="connections">
      <h2 className="display text-3xl">Conexões</h2>
      <div className="sx-card overflow-hidden p-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="cn-map mx-auto block w-full max-w-md" role="img" aria-label={`${rows.length} conexões; ${rows.filter((r) => r.mutual).length} em dupla`}>
          {nodes.map((n, i) => <line key={"l" + n.username} x1={cx} y1={cy} x2={n.x} y2={n.y} className="cn-line" style={{ "--i": i } as CSSProperties} strokeWidth={1 + Math.min(4, n.shared.length)} stroke={n.mutual ? "#b66dff" : "rgba(255,255,255,.35)"} />)}
          <circle cx={cx} cy={cy} r={16} className="cn-me" />
          <text x={cx} y={cy + 4} textAnchor="middle" className="cn-me-t">você</text>
          {nodes.map((n, i) => (
            <a key={n.username} href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/u/?nome=${encodeURIComponent(n.username)}`} aria-label={`@${n.username}${n.mutual ? ", vocês se seguem" : ""}${n.shared.length ? `, ${n.shared.length} em comum` : ""}`}>
              <circle cx={n.x} cy={n.y} r={n.mutual ? 11 : 8} className="cn-star" style={{ "--i": i } as CSSProperties} fill={n.mutual ? "#8a02fc" : "#f6f0e4"} />
              <text x={n.x} y={n.y + (n.y > cy ? 26 : -16)} textAnchor="middle" className="cn-name">@{n.username.slice(0, 14)}</text>
            </a>
          ))}
        </svg>
      </div>
    </section>
  );
}

/** convite de missão: livre (qualquer conteúdo) ou temático (um interesse do catálogo que os dois têm no perfil) */
export function ThemeChoice({ username, value, onChange }: { username: string; value: string; onChange: (slug: string) => void }) {
  const [shared, setShared] = useState<string[]>([]);
  useEffect(() => { let alive = true; community<Connection[]>("connections").then((r) => { if (alive) setShared(r.find((x) => x.username === username)?.shared ?? []); }).catch(() => {}); return () => { alive = false; }; }, [username]);
  const themes = shared.map((n) => [slugOf(n), n] as const).filter((x): x is readonly [string, string] => !!x[0]);
  if (!themes.length) return null;
  return (
    <fieldset className="w-full" aria-label="Tema da missão">
      <legend className="label mb-1 text-[10px]">Tema</legend>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={!value} onClick={() => onChange("")} className="qt-theme"><span className="qt-free" aria-hidden>✦</span><span>Livre</span></button>
        {themes.map(([slug, name]) => (
          <button key={slug} type="button" aria-pressed={value === slug} onClick={() => onChange(slug)} className="qt-theme">
            {interestMedia(slug) ? <Image src={interestMedia(slug)!} alt="" width={160} height={90} /> : <span className="qt-free" aria-hidden>◆</span>}
            <span>{shortTopic(name)}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
