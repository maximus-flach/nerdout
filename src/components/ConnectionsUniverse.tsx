"use client";
/* Conexões como universo: você é o sol no centro; cada pessoa é um planeta com a foto/avatar dela.
   Órbita interna = vocês se seguem (com anel); externa = só um lado segue. Arraste para girar e inclinar,
   role/pinça para aproximar, toque no planeta para abrir o perfil. Respeita "reduzir movimento". */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { shortTopic } from "@/lib/rewards";
import { community, type Connection, type Theme } from "@/lib/social";
import { Avatar } from "./Avatars";

type Me = { username: string; theme?: Theme; avatar_path?: string | null };
const TAU = Math.PI * 2;
const rnd = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

export function ConnectionsUniverse({ me }: { me: Me }) {
  const [rows, setRows] = useState<Connection[] | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLCanvasElement>(null);
  const planets = useRef<(HTMLAnchorElement | null)[]>([]);
  const view = useRef({ spin: 0, tilt: 0.42, zoom: 1, vel: 0.0009, drag: null as null | { x: number; y: number; moved: number }, pinch: 0 });

  useEffect(() => {
    let alive = true;
    community<Connection[]>("connections").then((r) => { if (alive) setRows(r); }).catch(() => { if (alive) setRows([]); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const el = box.current, cv = sky.current;
    if (!el || !cv || !rows?.length) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const g = cv.getContext("2d")!;
    const r = rnd(7);
    const stars = Array.from({ length: 220 }, () => ({ x: r(), y: r(), z: 0.2 + r() * 0.8, s: r() * 1.6 + 0.3, t: r() * TAU }));
    const inner = rows.filter((x) => x.mutual), outer = rows.filter((x) => !x.mutual);
    const orbitOf = (c: Connection) => (c.mutual ? 0.27 : 0.42);
    const phase = rows.map((c) => { const list = c.mutual ? inner : outer; return (list.indexOf(c) / list.length) * TAU + (c.mutual ? 0 : 0.5); });
    let raf = 0, visible = true, t = 0;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(el);
    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      const v = view.current, W = el.clientWidth, H = el.clientHeight, dpr = Math.min(2, devicePixelRatio);
      if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
      if (!reduce && !v.drag) v.spin += v.vel;
      if (!v.drag) v.vel += (0.0009 - v.vel) * 0.02;
      t += reduce ? 0 : 1;
      // céu: nebulosas + estrelas em paralaxe com o giro
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = "#0b0916"; g.fillRect(0, 0, W, H);
      const neb = (x: number, y: number, rad: number, c: string) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, c); gr.addColorStop(1, "transparent"); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
      neb(W * (0.25 + Math.sin(v.spin * 0.3) * 0.04), H * 0.3, W * 0.45, "rgba(138,2,252,.28)");
      neb(W * 0.8, H * (0.75 + Math.cos(v.spin * 0.2) * 0.04), W * 0.4, "rgba(42,171,238,.16)");
      neb(W * 0.6, H * 0.15, W * 0.25, "rgba(255,93,143,.10)");
      for (const s of stars) {
        const x = ((s.x + v.spin * 0.05 * s.z) % 1 + 1) % 1 * W, y = (s.y + (v.tilt - 0.42) * 0.15 * s.z) * H;
        g.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(s.t + t * 0.02 * s.z));
        g.fillStyle = s.z > 0.85 ? "#e8d9ff" : "#fff"; g.fillRect(x, y, s.s * s.z * v.zoom, s.s * s.z * v.zoom);
      }
      g.globalAlpha = 1;
      const cx = W / 2, cy = H / 2, R = Math.min(H * 1.8, (W / 2 - 34) / 0.42) * v.zoom;
      const k = Math.max(0.74, Math.min(1, W / 720)); // planetas menores em tela estreita
      // órbitas
      for (const [rad, col] of [[0.27, "rgba(182,109,255,.55)"], [0.42, "rgba(255,255,255,.18)"]] as const) {
        if (!(rad === 0.27 ? inner : outer).length) continue;
        g.strokeStyle = col; g.lineWidth = 1.2; g.setLineDash(rad === 0.27 ? [] : [4, 6]);
        g.beginPath(); g.ellipse(cx, cy, R * rad, R * rad * v.tilt, 0, 0, TAU); g.stroke();
      }
      g.setLineDash([]);
      // planetas: posição 3D simples, os de trás ficam menores e atrás do sol
      rows.forEach((c, i) => {
        const a = phase[i] + v.spin * (c.mutual ? 1 : 0.6), rad = orbitOf(c);
        const x = cx + Math.cos(a) * R * rad, y = cy + Math.sin(a) * R * rad * v.tilt;
        const depth = Math.sin(a); // -1 atrás, 1 na frente
        const p = planets.current[i]; if (!p) return;
        const sc = k * v.zoom * (0.78 + 0.22 * (depth + 1) / 2);
        p.style.transform = `translate(${x}px, ${y}px) translate(-50%,-50%) scale(${sc})`;
        p.style.zIndex = String(depth > 0 ? 30 : 5);
        p.style.filter = `brightness(${0.65 + 0.35 * (depth + 1) / 2})`;
      });
    };
    frame();
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [rows]);

  if (!rows?.length) return null;
  const v = view.current;
  const down = (e: React.PointerEvent) => { v.drag = { x: e.clientX, y: e.clientY, moved: 0 }; (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); };
  const move = (e: React.PointerEvent) => {
    if (!v.drag) return;
    const dx = e.clientX - v.drag.x, dy = e.clientY - v.drag.y;
    v.drag = { x: e.clientX, y: e.clientY, moved: v.drag.moved + Math.abs(dx) + Math.abs(dy) };
    v.spin += dx * 0.006; v.vel = dx * 0.0006;
    v.tilt = Math.max(0.18, Math.min(0.95, v.tilt + dy * 0.003));
  };
  const up = () => { setTimeout(() => { v.drag = null; }, 0); };
  const open = (e: React.MouseEvent, username: string) => { e.preventDefault(); if ((v.drag?.moved ?? 0) > 6) return; router.push(`/u/?nome=${encodeURIComponent(username)}`); };
  const hovered = rows.find((r) => r.username === hover);

  return (
    <section className="space-y-3" aria-label="Conexões" data-testid="connections">
      <div className="flex items-end justify-between gap-2">
        <h2 className="display text-3xl">Seu universo</h2>
        <span className="label text-[10px] text-white/60">{rows.filter((r) => r.mutual).length} em dupla · {rows.length} conexões</span>
      </div>
      <div ref={box} className="uv-box" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}
        onWheel={(e) => { v.zoom = Math.max(0.7, Math.min(1.6, v.zoom - e.deltaY * 0.0012)); }}
        role="group" aria-label="Universo de conexões: arraste para girar, role para aproximar">
        <canvas ref={sky} className="uv-sky" aria-hidden />
        <div className="uv-sun" aria-hidden>
          <Avatar username={me.username} theme={me.theme} avatarPath={me.avatar_path} size={84} label="" />
          <span className="label">você</span>
        </div>
        {rows.map((c, i) => (
          <a key={c.username} ref={(n) => { planets.current[i] = n; }} href={`/u/?nome=${encodeURIComponent(c.username)}`}
            onClick={(e) => open(e, c.username)} onMouseEnter={() => setHover(c.username)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(c.username)} onBlur={() => setHover(null)}
            className={`uv-planet ${c.mutual ? "uv-mutual" : ""}`} style={{ "--hue": (i * 47) % 360 } as CSSProperties}
            aria-label={`@${c.username}${c.mutual ? ", vocês se seguem" : ""}${c.shared.length ? `, ${c.shared.length} em comum` : ""}`}>
            <span className="uv-ring" aria-hidden />
            <span className="uv-ball"><Avatar username={c.username} theme={c.theme} avatarPath={c.avatar_path} size={c.mutual ? 64 : 50} label="" /></span>
            <span className="uv-name">@{c.username.slice(0, 16)}</span>
          </a>
        ))}
        {hovered && (
          <div className="uv-card" role="status">
            <b>{hovered.display_name}</b>
            <span className="text-xs opacity-75">{hovered.mutual ? "vocês se seguem" : hovered.following ? "você segue" : "segue você"}</span>
            {hovered.shared.length > 0 && <span className="text-xs">✦ {hovered.shared.slice(0, 3).map(shortTopic).join(" · ")}</span>}
          </div>
        )}
        <span className="uv-hint label" aria-hidden>arraste · role para aproximar</span>
      </div>
    </section>
  );
}
