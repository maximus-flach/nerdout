"use client";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { getItem, getInterest } from "@/lib/catalog";
import { useAppState, type State } from "@/lib/store";
import { useAccount, supabase } from "@/lib/account";
import { localDay } from "@/lib/rank";
import { CountUp } from "@/components/SocialFx";
import { Loading } from "@/components/Loading";

type Period = "mes" | "mes-passado" | "ano";
const COLORS = ["#8a02fc", "#ffb21d", "#3ccf7a", "#2aabee"];
const minutesOf = (d?: string) => (d && /^(\d+) min/.test(d) ? parseInt(d) : d && /^(\d+) h/.test(d) ? 60 * parseInt(d) : 0);

function range(p: Period, now = new Date()) {
  if (p === "ano") return { from: new Date(now.getFullYear(), 0, 1), to: new Date(now.getFullYear() + 1, 0, 1), label: `Seu ${now.getFullYear()}` };
  const m = p === "mes" ? now.getMonth() : now.getMonth() - 1;
  const from = new Date(now.getFullYear(), m, 1), to = new Date(now.getFullYear(), m + 1, 1);
  return { from, to, label: from.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) };
}

/** Números reais do período, a partir do diário de concluídos. Nada inventado. */
function wrappedOf(s: State, p: Period) {
  const { from, to, label } = range(p);
  const inside = s.log.filter((e) => e.status === "done" && e.at >= from.getTime() && e.at < to.getTime());
  const ids = Array.from(new Set(inside.map((e) => e.id))).filter((id) => s.items[id]?.status === "done");
  const items = ids.map((id) => getItem(id) ?? s.ext[id]).filter(Boolean) as NonNullable<ReturnType<typeof getItem>>[];
  const minutes = items.reduce((t, it) => t + (it.kind === "activity" ? minutesOf(it.duration) : it.minutes ?? 0), 0);
  const universes = new Set(items.flatMap((it) => it.interests));
  const byCat = new Map<string, number>();
  items.forEach((it) => { const c = getInterest(it.interests[0])?.category; if (c) byCat.set(c, (byCat.get(c) ?? 0) + 1); });
  const top = [...byCat.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = [...byCat.values()].reduce((t, n) => t + n, 0) || 1;
  return {
    label, done: items.length, activities: items.filter((i) => i.kind === "activity").length,
    hours: Math.round(minutes / 6) / 10, universes: universes.size,
    days: new Set(inside.map((e) => localDay(e.at))).size,
    top: top.map(([name, n]) => ({ name, pct: Math.round((n / sum) * 100) })),
  };
}
type W = ReturnType<typeof wrappedOf>;

async function drawCard(w: W, friends: number | null): Promise<Blob> {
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
  const stats: [string, string][] = [[String(w.done), "conclusões"], [String(w.activities), "atividades fora da tela"], [`${w.hours}h`, "em atividades (estimado)"], [friends == null ? String(w.universes) : String(friends), friends == null ? "universos explorados" : "conexões"]];
  stats.forEach(([n, l], i) => {
    const x = 80 + (i % 2) * 470, y = 760 + Math.floor(i / 2) * 260;
    g.strokeStyle = "#fff"; g.lineWidth = 4; g.strokeRect(x, y, 430, 220);
    g.fillStyle = "#fff"; g.font = `130px ${display}`; g.fillText(n, x + 30, y + 140);
    g.fillStyle = "#cfc6e6"; g.font = `500 30px ${body}`; g.fillText(l, x + 30, y + 192);
  });
  g.fillStyle = "#fff"; g.font = `64px ${display}`; g.fillText("SEUS UNIVERSOS FAVORITOS", 80, 1350);
  w.top.forEach((t, i) => {
    const y = 1400 + i * 95;
    g.fillStyle = "#f6f0e4"; g.font = `600 36px ${body}`; g.fillText(t.name, 80, y + 34); g.fillText(`${t.pct}%`, 900, y + 34);
    g.fillStyle = "#2a2638"; g.fillRect(80, y + 50, 920, 22); g.fillStyle = COLORS[i]; g.fillRect(80, y + 50, 920 * t.pct / 100, 22);
  });
  g.fillStyle = "#8a02fc"; g.fillRect(0, 1790, 1080, 130);
  g.fillStyle = "#fff"; g.font = `72px ${display}`; g.fillText("MENOS SCROLL. MAIS VIDA.", 80, 1880);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("Falha ao gerar a imagem."))), "image/png"));
}

export default function Wrapped() {
  const s = useAppState();
  const acc = useAccount();
  const [p, setP] = useState<Period>("mes");
  const [friends, setFriends] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!acc.session) return;
    supabase().rpc("nerdout_social", { op: "friends", args: {} }).then(({ data }) => { if (Array.isArray(data)) setFriends(data.length); });
  }, [acc.session]);
  const w = useMemo(() => (s ? wrappedOf(s, p) : null), [s, p]);
  if (!s || !w) return <Loading />;
  const share = async () => {
    setBusy(true); setMsg("");
    try {
      const blob = await drawCard(w, friends);
      const file = new File([blob], `nerdout-wrapped-${p}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: "Meu NerdOut Wrapped" }); setMsg("Pronto para publicar onde você quiser."); }
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); URL.revokeObjectURL(a.href); setMsg("Imagem baixada (1080×1920, formato de stories)."); }
    } catch (e) { if ((e as Error).name !== "AbortError") setMsg((e as Error).message); } finally { setBusy(false); }
  };
  const tiles: [number, string, string?][] = [[w.done, "conclusões"], [w.activities, "atividades fora da tela"], [w.hours, "horas em atividades", "estimado pela duração"], [friends ?? w.universes, friends == null ? "universos explorados" : "conexões"]];
  return (
    <main className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/perfil/" className="min-h-11 underline">← Perfil</Link>
        <div className="sx-tabs w-full max-w-md" style={{ "--n": 3, "--k": ["mes", "mes-passado", "ano"].indexOf(p) } as CSSProperties}>
          <span className="sx-tab-ind" aria-hidden />
          {([["mes", "Este mês"], ["mes-passado", "Mês passado"], ["ano", "Este ano"]] as [Period, string][]).map(([k, l]) => <button key={k} aria-pressed={p === k} onClick={() => setP(k)}>{l}</button>)}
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
        <button type="button" onClick={() => void share()} disabled={busy || w.done === 0} className="brut-roxo min-h-12 px-6 font-semibold">{busy ? "Gerando…" : "Gerar imagem para stories"}</button>
        <p className="text-sm text-white/65">Nada é publicado automaticamente: você escolhe onde compartilhar.</p>
      </div>
      {msg && <p role="status">{msg}</p>}
    </main>
  );
}
