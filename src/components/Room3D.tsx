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
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio)); renderer.setSize(w0, w0 * .72); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement); renderer.domElement.style.touchAction = "none";
    let ctl: OrbitControls | null = null;
    const room = createRoomScene(renderer, { onSelect: (id) => cb.current.onSelect(id), onMove: (id, p) => cb.current.onMove(id, p), editable: () => cb.current.editable, controls: (on) => { if (ctl) ctl.enabled = on; } });
    ctl = new OrbitControls(room.cam, renderer.domElement); ctl.target.set(0, .8, 0); ctl.enableDamping = true; ctl.enablePan = false; ctl.minZoom = .8; ctl.maxZoom = 2.2; ctl.minPolarAngle = .5; ctl.maxPolarAngle = 1.3; ctl.minAzimuthAngle = -.15; ctl.maxAzimuthAngle = Math.PI / 2 + .15;
    api.current = room;
    const ptr = (e: PointerEvent): Ptr => { const r = renderer.domElement.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };
    const down = (e: PointerEvent) => { room.down(ptr(e)); if (!ctl!.enabled) renderer.domElement.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => room.move(ptr(e)); const up = (e: PointerEvent) => room.up(ptr(e));
    renderer.domElement.addEventListener("pointerdown", down); renderer.domElement.addEventListener("pointermove", move); renderer.domElement.addEventListener("pointerup", up);
    const ro = new ResizeObserver(() => { const w = el.clientWidth; if (!w) return; const h = Math.min(w * .72, window.innerHeight * .7); renderer.setSize(w, h); room.resize(w, h); });
    ro.observe(el);
    let raf = 0, frame = 0;
    const loop = () => {
      ctl!.update(); room.tick();
      if (++frame % 30 === 0) { const r = renderer.domElement.getBoundingClientRect(); el.dataset.objs = JSON.stringify(room.projected(r.width, r.height)); }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); ro.disconnect(); ctl!.dispose(); renderer.dispose(); room.dispose(); el.removeChild(renderer.domElement); api.current = null; };
  }, []);

  useEffect(() => { api.current?.setLayout(layout); }, [layout]);
  useEffect(() => { api.current?.setSelected(selected); }, [selected, layout]);
  return <div ref={host} className={`room3d w-full ${className}`} />;
}
