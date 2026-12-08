"use client";
import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppState } from "@/lib/store";
import { wrappedOf, usedForAMonth, COLORS, type Period } from "@/lib/wrapped";
import { CountUp } from "./SocialFx";

const SEEN = "nerdout:wrapped-seen";

/** Retrospectiva automática: depois de 1 mês de uso, aparece uma vez no começo de cada mês (em janeiro, a do ano). */
export function WrappedPopup() {
  const s = useAppState();
  const path = usePathname();
  const [open, setOpen] = useState<Period | null>(null);
  useEffect(() => {
    if (!s?.onboardedAt || path?.startsWith("/wrapped") || !usedForAMonth(s)) return;
    const now = new Date();
    const key = `${now.getFullYear()}-${now.getMonth() + 1}`;
    let seen = ""; try { seen = localStorage.getItem(SEEN) ?? ""; } catch {}
    if (seen === key) return;
    const period: Period = now.getMonth() === 0 ? "ano" : "mes-passado";
    const yearData = period === "ano" ? wrappedOf(s, "ano") : null;
    const w = period === "ano" && yearData && yearData.done === 0 ? wrappedOf(s, "mes-passado") : wrappedOf(s, period);
    if (w.done === 0) { try { localStorage.setItem(SEEN, key); } catch {} return; }
    const t = setTimeout(() => setOpen(period), 900);
    return () => clearTimeout(t);
  }, [s, path]);
  if (!open || !s) return null;
  const w = wrappedOf(s, open);
  const close = () => { const now = new Date(); try { localStorage.setItem(SEEN, `${now.getFullYear()}-${now.getMonth() + 1}`); } catch {} setOpen(null); };
  return (
    <div className="wr-pop fixed inset-0 z-[70] grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Sua retrospectiva" onClick={close}>
      <section className="wr-card wr-pop-card w-full max-w-md space-y-5 p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <p className="label text-roxo-claro">NerdOut Wrapped · {w.label}</p>
          <button type="button" onClick={close} aria-label="Fechar" className="-mr-2 -mt-2 grid min-h-11 min-w-11 place-items-center text-xl">✕</button>
        </div>
        <h2 className="display text-[44px] leading-[0.88]">Você não é<br />mais a mesma<br /><span className="text-roxo-claro">pessoa.</span></h2>
        <div className="grid grid-cols-2 gap-3">
          {([[w.done, "conclusões"], [w.activities, "fora da tela"], [w.universes, "universos"], [w.days, "dias ativos"]] as [number, string][]).map(([n, l], i) => (
            <div key={l} className="wr-in border-2 border-white p-3" style={{ "--i": i + 1 } as CSSProperties}><p className="display text-[40px] leading-none"><CountUp value={n} /></p><p className="label mt-1 text-[10px] text-white/75">{l}</p></div>
          ))}
        </div>
        {w.top.slice(0, 3).map((t, i) => (
          <div key={t.name} className="wr-in" style={{ "--i": i + 5 } as CSSProperties}>
            <div className="flex justify-between text-sm font-semibold"><span>{t.name}</span><span>{t.pct}%</span></div>
            <div className="wr-bar mt-1 h-2.5 bg-card2"><span style={{ "--w": `${t.pct}%`, "--c": COLORS[i], "--i": i } as CSSProperties} /></div>
          </div>
        ))}
        <div className="flex flex-wrap gap-3">
          <Link href={`/wrapped/?p=${open}`} onClick={close} className="brut-roxo inline-flex min-h-12 flex-1 items-center justify-center px-5 font-semibold">Ver e compartilhar</Link>
          <button type="button" onClick={close} className="min-h-12 border-2 border-white/50 px-5 font-semibold">Depois</button>
        </div>
      </section>
    </div>
  );
}
