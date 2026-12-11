"use client";
import { Suspense, useEffect, useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store";
import { useSearchParams } from "next/navigation";
import { wrappedOf, COLORS, type Period, type W } from "@/lib/wrapped";
import { useAccount, supabase } from "@/lib/account";
import { CountUp } from "@/components/SocialFx";
import { Loading } from "@/components/Loading";
import {PracticeHub} from '@/components/Practice';



async function drawCard(w: W, friends: number | null, includeTopics = false): Promise<Blob> {
  await document.fonts?.ready;
  const display = getComputedStyle(document.querySelector(".display") ?? document.body).fontFamily;
  const body = getComputedStyle(document.body).fontFamily;
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1920;
  const g = c.getContext("2d")!;
  g.fillStyle = "#16141f"; g.fillRect(0, 0, 1080, 1920);
  const rg = g.createRadialGradient(900, 180, 20, 900, 180, 700); rg.addColorStop(0, "#8a02fc"); rg.addColorStop(1, "rgba(138,2,252,0)");
  g.fillStyle = rg; g.fillRect(0, 0, 1080, 1920);
  g.fillStyle = "#b66dff"; g.font = `600 34px ${body}`; g.fillText("NERDOUT WRAPPED", 80, 140);
  g.fillStyle = "#fff"; g.font = `120px ${display}`;
  ["VOCÊ NÃO É", "MAIS A MESMA", "PESSOA."].forEach((t, i) => g.fillText(t, 80, 300 + i * 118));
  g.fillStyle = "#f6f0e4"; g.font = `500 40px ${body}`; g.fillText(w.label.toUpperCase(), 80, 680);
  const stats: [string, string][] = [[String(w.done), "conclusões"], [String(w.activities), "atividades concluídas"], [`${w.estimatedHours}h`, "de duração estimada"], [friends == null ? String(w.universes) : String(friends), friends == null ? "universos explorados" : "conexões atuais"]];
  stats.forEach(([n, l], i) => {
    const x = 80 + (i % 2) * 470, y = 760 + Math.floor(i / 2) * 260;
    g.strokeStyle = "#fff"; g.lineWidth = 4; g.strokeRect(x, y, 430, 220);
    g.fillStyle = "#fff"; g.font = `130px ${display}`; g.fillText(n, x + 30, y + 140);
    g.fillStyle = "#cfc6e6"; g.font = `500 30px ${body}`; g.fillText(l, x + 30, y + 192);
  });
  g.fillStyle = "#fff"; g.font = `64px ${display}`; if(includeTopics)g.fillText("SEUS UNIVERSOS FAVORITOS", 80, 1350);
  (includeTopics?w.top:[]).forEach((t, i) => {
    const y = 1400 + i * 95;
    g.fillStyle = "#f6f0e4"; g.font = `600 36px ${body}`; g.fillText(t.name, 80, y + 34); g.fillText(`${t.pct}%`, 900, y + 34);
    g.fillStyle = "#2a2638"; g.fillRect(80, y + 50, 920, 22); g.fillStyle = COLORS[i]; g.fillRect(80, y + 50, 920 * t.pct / 100, 22);
  });
  g.fillStyle = "#8a02fc"; g.fillRect(0, 1790, 1080, 130);
  g.fillStyle = "#fff"; g.font = `72px ${display}`; g.fillText("MENOS SCROLL. MAIS VIDA.", 80, 1880);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("Falha ao gerar a imagem."))), "image/png"));
}

function WrappedView() {
  const params = useSearchParams();
  const s = useAppState();
  const acc = useAccount();
  const [p, setP] = useState<Period>((["mes", "mes-passado", "ano", "ano-passado"].includes(params.get("p") ?? "") ? params.get("p") : "mes") as Period);
  const owner = acc.session?.user.id;
  const [connections, setConnections] = useState<{ owner: string; count: number } | null>(null);
  const friends = connections && connections.owner === owner ? connections.count : null;
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [includeTopics,setIncludeTopics]=useState(false);
  useEffect(() => {
    if (!owner) return;
    const request = new AbortController();
    supabase().rpc("nerdout_social", { op: "friends", args: {} }).abortSignal(request.signal).then(({ data }) => {
      if (!request.signal.aborted && Array.isArray(data)) setConnections({ owner, count: data.length });
    });
    return () => request.abort();
  }, [owner]);
  const w = useMemo(() => (s ? wrappedOf(s, p) : null), [s, p]);
  if (!s || !w) return <Loading />;
  const share = async () => {
    setBusy(true); setMsg("");
    try {
      const blob = await drawCard(w, friends,includeTopics);
      const file = new File([blob], `nerdout-wrapped-${p}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: "Meu NerdOut Wrapped" }); setMsg("Pronto para publicar onde você quiser."); }
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); URL.revokeObjectURL(a.href); setMsg("Imagem baixada (1080×1920, formato de stories)."); }
    } catch (e) { if ((e as Error).name !== "AbortError") setMsg((e as Error).message); } finally { setBusy(false); }
  };
  const tiles: [number, string, string?][] = [[w.done, "conclusões"], [w.activities, "atividades concluídas"], [w.estimatedHours, "horas estimadas", "Duração de catálogo. O tempo real não é medido."], [friends ?? w.universes, friends == null ? "universos explorados" : "conexões atuais"]];
  return (
    <main className="space-y-8">
      <section id="pratica"><PracticeHub mode="reports" /></section>
      <h2 className="display text-3xl">Retrospectiva de conteúdos concluídos</h2>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/perfil/" className="min-h-11 underline">← Perfil</Link>
        <div className="sx-tabs w-full max-w-md" style={{ "--n": 4, "--k": ["mes", "mes-passado", "ano", "ano-passado"].indexOf(p) } as CSSProperties}>
          <span className="sx-tab-ind" aria-hidden />
          {([["mes", "Este mês"], ["mes-passado", "Mês passado"], ["ano", "Este ano"], ["ano-passado", "Ano passado"]] as [Period, string][]).map(([k, l]) => <button key={k} aria-pressed={p === k} onClick={() => setP(k)}>{l}</button>)}
        </div>
      </div>
      <section key={p} className="wr-card space-y-8 p-6 md:p-10" aria-label="Retrospectiva">
        <p className="label text-roxo-claro wr-in">NerdOut Wrapped · {w.label}</p>
        <h1 className="display wr-in text-[54px] leading-[0.86] md:text-[96px]" style={{ "--i": 1 } as CSSProperties}>Você não é<br />mais a mesma<br /><span className="text-roxo-claro">pessoa.</span></h1>
        {w.done === 0 ? (
          <p className="wr-in max-w-md text-lg" style={{ "--i": 2 } as CSSProperties}>Ainda não há conclusões neste período. Marque algo como feito e sua retrospectiva começa a aparecer aqui.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {tiles.map(([n, l, note], i) => (
                <div key={l} className="wr-in border-2 border-white p-4" style={{ "--i": i + 2 } as CSSProperties}>
                  <p className="display text-[56px] leading-none">{Number.isInteger(n) ? <CountUp value={n} /> : n.toLocaleString("pt-BR")}</p>
                  <p className="label mt-2 text-[10px] text-white/75">{l}</p>{note && <p className="text-[11px] text-white/50">{note}</p>}
                </div>
              ))}
            </div>
            {w.top.length > 0 && (
              <div className="space-y-3">
                <h2 className="display text-[32px]">Seus universos favoritos</h2>
                {w.top.map((t, i) => (
                  <div key={t.name} className="wr-in" style={{ "--i": i + 6 } as CSSProperties}>
                    <div className="flex justify-between font-semibold"><span>{t.name}</span><span>{t.pct}%</span></div>
                    <div className="wr-bar mt-1 h-3 bg-card2"><span style={{ "--w": `${t.pct}%`, "--c": COLORS[i], "--i": i } as CSSProperties} /></div>
                  </div>
                ))}
              </div>
            )}
            <p className="text-sm text-white/65">{w.days} {w.days === 1 ? "dia" : "dias"} com algo feito neste período. Dados do seu próprio registro.</p>
          </>
        )}
        <p className="display bg-roxo px-4 py-3 text-[28px] md:text-[40px]">Menos scroll. Mais vida.</p>
      </section>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={includeTopics} onChange={e=>setIncludeTopics(e.target.checked)} />Incluir universos favoritos na imagem de conteúdos</label>
        <button type="button" onClick={() => void share()} disabled={busy || w.done === 0} className="brut-roxo min-h-12 px-6 font-semibold">{busy ? "Gerando…" : "Gerar imagem para stories"}</button>
        <p className="text-sm text-white/65">Nada é publicado automaticamente: você escolhe onde compartilhar.</p>
      </div>
      {msg && <p role="status">{msg}</p>}
    </main>
  );
}

export default function Wrapped() { return <Suspense fallback={<Loading />}><WrappedView /></Suspense>; }
