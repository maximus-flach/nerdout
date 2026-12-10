"use client";
/* Quarto 3D no site: renderer WebGL + OrbitControls + eventos de ponteiro em cima do núcleo roomScene. */
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Layout, Placed } from "@/lib/room3d";
import { createRoomScene, type Ptr } from "./roomScene";

type Scene = ReturnType<typeof createRoomScene>;
export function Room3D({ layout, editable, selected, onSelect, onMove, className = "" }: { layout: Layout; editable: boolean; selected: string | null; onSelect: (id: string | null) => void; onMove: (id: string, patch: Partial<Placed>) => void; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<Scene | null>(null);
  const cb = useRef({ onSelect, onMove, editable });
  useEffect(() => { cb.current = { onSelect, onMove, editable }; });

  useEffect(() => {
    const el = host.current!; const w0 = el.clientWidth || 600;
    // celular: sem mapa de sombras, menos luzes e menos pixels (as sombras de contato continuam)
    const phone = Math.min(window.innerWidth, screen.width) < 640 || (navigator.hardwareConcurrency || 8) <= 4;
    const renderer = new THREE.WebGLRenderer({ antialias: !phone, alpha: true, preserveDrawingBuffer: false, powerPreference: phone ? "low-power" : "default" });
    renderer.setPixelRatio(Math.min(phone ? 1.5 : 2, window.devicePixelRatio)); renderer.setSize(w0, w0 * .72); renderer.shadowMap.enabled = !phone; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement); renderer.domElement.style.touchAction = "none";
    let ctl: OrbitControls | null = null;
    const room = createRoomScene(renderer, { onSelect: (id) => cb.current.onSelect(id), onMove: (id, p) => cb.current.onMove(id, p), editable: () => cb.current.editable, controls: (on) => { if (ctl) ctl.enabled = on; } }, { phone });
    ctl = new OrbitControls(room.cam, renderer.domElement); ctl.target.set(0, .8, 0); ctl.enableDamping = true; ctl.enablePan = false; ctl.minZoom = .8; ctl.maxZoom = 2.2; ctl.minPolarAngle = .5; ctl.maxPolarAngle = 1.3; ctl.minAzimuthAngle = -.15; ctl.maxAzimuthAngle = Math.PI / 2 + .15;
    api.current = room;
    const ptr = (e: PointerEvent): Ptr => { const r = renderer.domElement.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };
    const down = (e: PointerEvent) => { room.down(ptr(e)); if (!ctl!.enabled) renderer.domElement.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => room.move(ptr(e)); const up = (e: PointerEvent) => room.up(ptr(e));
    renderer.domElement.addEventListener("pointerdown", down); renderer.domElement.addEventListener("pointermove", move); renderer.domElement.addEventListener("pointerup", up);
    const ro = new ResizeObserver(() => { const w = el.clientWidth; if (!w) return; const h = Math.min(w * .72, window.innerHeight * .7); renderer.setSize(w, h); room.resize(w, h); });
    ro.observe(el);
    // anima só quando o quarto está na tela e a aba está visível
    let raf = 0, frame = 0, onScreen = true, last = performance.now(), acc = 0, n = 0;
    const loop = () => {
      raf = 0; if (!onScreen || document.hidden) return;
      ctl!.update(); room.tick(); const now = performance.now(); acc += now - last; last = now; n++;
      if (++frame % 30 === 0) {
        const r = renderer.domElement.getBoundingClientRect(); el.dataset.objs = JSON.stringify(room.projected(r.width, r.height));
        const i = renderer.info; el.dataset.info = JSON.stringify({ calls: i.render.calls, tris: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs?.length ?? 0, frameMs: Math.round(acc / n * 10) / 10, phone }); acc = 0; n = 0;
      }
      raf = requestAnimationFrame(loop);
    };
    const wake = () => { if (!raf && onScreen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } el.dataset.running = String(onScreen && !document.hidden); };
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; wake(); }); io.observe(el);
    document.addEventListener("visibilitychange", wake); wake();
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", wake); ro.disconnect(); ctl!.dispose(); room.dispose(); renderer.dispose(); el.removeChild(renderer.domElement); api.current = null; };
  }, []);

  useEffect(() => { api.current?.setLayout(layout); }, [layout]);
  useEffect(() => { api.current?.setSelected(selected); }, [selected, layout]);
  return <div ref={host} className={`room3d w-full ${className}`} />;
}
