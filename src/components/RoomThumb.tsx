"use client";
/* eslint-disable @next/next/no-img-element */
/* Miniatura do catálogo renderizada do próprio modelo 3D (um único WebGL compartilhado, fila, cache em memória). */
import { useEffect, useState } from "react";
import * as THREE from "three";
import { createThumbs } from "./roomScene";

const PX = 112;
const cache = new Map<string, string>();
const waiting = new Map<string, Set<() => void>>();
const queue: [string, number][] = [];
let draw: ((t: string, c: number) => void) | null = null, renderer: THREE.WebGLRenderer | null = null, busy = false;

function pump() {
  if (busy || !queue.length) return; busy = true;
  setTimeout(() => {
    try {
      if (!renderer) { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(PX, PX, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; draw = createThumbs(renderer); }
      // algumas por vez para não travar a rolagem
      for (let i = 0; i < 4 && queue.length; i++) {
        const [t, c] = queue.shift()!; const k = t + ":" + c; if (cache.has(k)) continue;
        renderer.clear(); draw!(t, c); cache.set(k, renderer.domElement.toDataURL("image/png"));
        waiting.get(k)?.forEach((f) => f()); waiting.delete(k);
      }
    } catch { queue.length = 0; } // sem WebGL: fica o emoji
    busy = false; pump();
  }, 16);
}

export function RoomThumb({ t, c = 0, icon, size = 44 }: { t: string; c?: number; icon?: string; size?: number }) {
  const k = t + ":" + c; const [, ready] = useState(0); const url = cache.get(k);
  useEffect(() => {
    if (cache.has(k)) return;
    const f = () => ready((n) => n + 1);
    if (!waiting.has(k)) waiting.set(k, new Set()); waiting.get(k)!.add(f);
    if (!queue.some(([a, b]) => a + ":" + b === k)) queue.push([t, c]); pump();
    return () => { waiting.get(k)?.delete(f); };
  }, [k, t, c]);
  return url ? <img src={url} alt="" width={size} height={size} className="room-thumb pointer-events-none object-contain" style={{ width: size, height: size }} data-thumb={t} /> : <span aria-hidden className="grid place-items-center text-lg" style={{ width: size, height: size }}>{icon ?? "·"}</span>;
}
