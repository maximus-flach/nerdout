"use client";
import { useEffect, useState } from "react";
import { preload } from "react-dom";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
/** objetos 3D do NerdOut (brand/objetos3d) que saem em órbita na abertura — igual a mobile/src/ui/Intro.tsx */
const OBJ = [
  { n: "livro", x: -100, y: -150, r: -10 }, { n: "controle", x: 100, y: -150, r: 8 }, { n: "frasco", x: -120, y: -5, r: -6 },
  { n: "fone", x: 120, y: -5, r: 6 }, { n: "paleta", x: -95, y: 112, r: 4 }, { n: "bola", x: 95, y: 112, r: -4 },
];
const AWAY = 10 * 60 * 1000; // aba esquecida em segundo plano por 10 min conta como "abrir de novo"

/** Abertura animada (~1,8 s): SEMPRE que alguém abre o NerdOut no navegador — aba nova, aba antiga, recarregar,
 *  link direto — e também ao voltar para uma aba deixada de lado por 10 min. Navegar dentro do site não repete. Clique pula. */
export function Intro() {
  // pré-carrega as 7 imagens já no HTML (link rel=preload) para os objetos aparecerem na hora em que a abertura começa
  for (const n of [...OBJ.map((o) => o.n), "logo"]) preload(`${base}/art/objetos3d/${n}.webp`, { as: "image", fetchPriority: "high" });
  const [run, setRun] = useState(0); // 0 = escondida; cada número é uma exibição (reinicia as animações)
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (navigator.webdriver) return; // testes automatizados: sem abertura (e2e/intro.py liga de propósito)
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timers: ReturnType<typeof setTimeout>[] = [];
    const play = () => {
      timers.forEach(clearTimeout);
      timers = [setTimeout(() => { setLeaving(false); setRun((n) => n + 1); }, 0),
        setTimeout(() => setLeaving(true), reduce ? 700 : 2150), setTimeout(() => setRun(0), reduce ? 950 : 2420)];
    };
    play();
    let hiddenAt = 0;
    const vis = () => { if (document.hidden) hiddenAt = Date.now(); else if (hiddenAt && Date.now() - hiddenAt >= AWAY) play(); };
    document.addEventListener("visibilitychange", vis);
    return () => { timers.forEach(clearTimeout); document.removeEventListener("visibilitychange", vis); };
  }, []);
  if (!run) return null;
  const skip = () => { setLeaving(true); setTimeout(() => setRun(0), 260); };
  return (
    <div key={run} className={`intro ${leaving ? "intro-out" : ""}`} onClick={skip} role="presentation" aria-hidden="true">
      <i className="intro-ring" /><i className="intro-ring r2" /><i className="intro-ring r3" />
      {OBJ.map((o, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={o.n} className="intro-obj" src={`${base}/art/objetos3d/${o.n}.webp`} alt=""
          style={{ "--x": `${o.x}px`, "--y": `${o.y}px`, "--r": `${o.r}deg`, animationDelay: `${0.35 + i * 0.07}s, ${1.3 + i * 0.05}s` } as React.CSSProperties} />
      ))}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="intro-logo" src={`${base}/art/objetos3d/logo.webp`} alt="" />
      <p className="intro-word display">{"NERDOUT".split("").map((c, i) => <span key={i} className={i > 3 ? "out" : ""} style={{ animationDelay: `${0.75 + i * 0.05 + (i > 3 ? 0.03 : 0)}s` }}>{c}</span>)}</p>
      <p className="intro-tag label">Pare de rolar o feed</p>
      <span className="intro-bar"><i /></span>
    </div>
  );
}
