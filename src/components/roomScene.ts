/* Núcleo do quarto 3D, sem DOM: usado pelo site (Room3D.tsx) e pelo app mobile (expo-gl). */
import * as THREE from "three";
import { DEF, ROOM, clampFloor, surfaceAt, type Layout, type Placed, type Mood } from "@/lib/room3d";
import { mat, box, canvasTex, shade, mix, rnd, blobTex, bake, disposeTree, once, type G } from "./r3d";
import { buildMem } from "./r3dMem";
import { buildModel } from "./r3dModels";

const H = ROOM / 2, WALL_H = 3;
export interface Ptr { x: number; y: number; w: number; h: number }
export interface RoomCallbacks { onSelect: (id: string | null) => void; onMove: (id: string, patch: Partial<Placed>) => void; editable: () => boolean; controls: (on: boolean) => void }
export interface RoomOptions { phone?: boolean }

/** desenha um objeto do catálogo; origem no chão, frente para +z. Peças estáticas são juntadas (bake) */
export function build(p: Placed, mood: Mood = "dia"): G {
  const d = DEF[p.t]; const c = d.colors[p.c ?? 0] ?? d.colors[0];
  const g = p.t.startsWith("m-") ? buildMem(p.t.slice(2), c) : buildModel(p.t, c, mood);
  bake(g); return g;
}

export function placeObj(o: THREE.Object3D, p: Placed) {
  const d = DEF[p.t];
  if (d.wall) {
    const along = p.x, y = p.y ?? d.y ?? 1.8;
    if (p.w === "l") { o.position.set(-H + .02, y, along); o.rotation.y = Math.PI / 2; } else { o.position.set(along, y, -H + .02); o.rotation.y = 0; }
  } else { o.position.set(p.x, p.y ?? 0, p.z); o.rotation.y = -p.r * Math.PI / 2; }
}

/** dados de verificação de um modelo (galeria/testes): malhas, triângulos, geometria finita, tamanho */
export function inspect(t: string, c = 0) {
  const o = build({ id: "inspect", t, x: 0, z: 0, r: 0, c }); let meshes = 0, tris = 0, finite = true; const mats = new Set<string>();
  o.traverse((m) => { const mm = m as THREE.Mesh; if (!mm.isMesh) return; meshes++; const pos = mm.geometry.attributes.position; tris += (mm.geometry.index ? mm.geometry.index.count : pos.count) / 3; for (let i = 0; i < pos.array.length; i++) if (!Number.isFinite(pos.array[i])) { finite = false; break; } (Array.isArray(mm.material) ? mm.material : [mm.material]).forEach((x) => mats.add(x.uuid)); });
  const sz = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
  const out = { t, meshes, tris: Math.round(tris), materials: mats.size, finite: finite && [sz.x, sz.y, sz.z].every(Number.isFinite), size: [sz.x, sz.y, sz.z].map((v) => Math.round(v * 100) / 100), fallback: !!o.userData.fallback, lights: 0 };
  o.traverse((x) => { if (x.userData.lamp) out.lights++; });
  disposeTree(o); return out;
}

/** miniaturas do catálogo renderizadas do próprio modelo (o adaptador copia o canvas) */
export function createThumbs(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight("#fff6ea", "#5a4a6a", 1.4));
  const key = new THREE.DirectionalLight("#fff1dc", 2.2); key.position.set(3, 5, 4); scene.add(key);
  const cam = new THREE.PerspectiveCamera(26, 1, .01, 60); const box3 = new THREE.Box3(), ctr = new THREE.Vector3(), sz = new THREE.Vector3();
  return (t: string, c = 0) => {
    const o = build({ id: "thumb", t, x: 0, z: 0, r: 0, c }); scene.add(o);
    box3.setFromObject(o); box3.getCenter(ctr); box3.getSize(sz);
    const r = Math.max(sz.x, sz.y, sz.z * (DEF[t]?.wall ? 1 : .8), .12); const dir = DEF[t]?.wall ? new THREE.Vector3(.45, .25, 1) : new THREE.Vector3(1, .8, 1.25);
    cam.position.copy(ctr).addScaledVector(dir.normalize(), r / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) * 1.25); cam.lookAt(ctr);
    renderer.render(scene, cam); disposeTree(o);
  };
}

/* ---------- texturas do quarto (só fillRect) ---------- */
function wallTexture(l: Layout) {
  const t = canvasTex((x, s) => {
    const w = l.wall; x.fillStyle = w; x.fillRect(0, 0, s, s); const r = rnd(5);
    const noise = (a: number) => { for (let i = 0; i < 500; i++) { x.fillStyle = r() < .5 ? shade(w, a) : shade(w, -a); x.globalAlpha = .35; x.fillRect(r() * s, r() * s, 2, 2); } x.globalAlpha = 1; };
    switch (l.wallTex) {
      case "tijolo": for (let row = 0; row < 16; row++) for (let c = -1; c < 8; c++) { x.fillStyle = shade(w, ((row * 7 + c * 13) % 5 - 2) * .025); x.fillRect(c * 36 + (row % 2) * 18 + 2, row * 16 + 2, 32, 12); } break;
      case "listras": x.fillStyle = shade(w, -.06); for (let i = 0; i < 8; i++) x.fillRect(i * 32, 0, 14, s); x.fillStyle = shade(w, .05); for (let i = 0; i < 8; i++) x.fillRect(i * 32 + 18, 0, 2, s); break;
      case "painel": { const b = mix(w, "#b07a4a", .45); for (let i = 0; i < 8; i++) { x.fillStyle = shade(b, ((i * 5) % 3 - 1) * .03); x.fillRect(i * 32, 0, 31, s); x.fillStyle = shade(b, -.18); x.fillRect(i * 32 + 31, 0, 1, s); x.globalAlpha = .1; x.fillStyle = "#000"; for (let k = 0; k < 5; k++) x.fillRect(i * 32 + 5 + k * 5, 0, 1, s); x.globalAlpha = 1; } break; }
      case "papel": noise(.02); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const cx = i * 32 + (j % 2) * 16 + 8, cy = j * 32 + 16; x.fillStyle = shade(w, -.09); for (let k = -6; k <= 6; k += 2) { const ww = 6 - Math.abs(k); x.fillRect(cx - ww, cy + k, ww * 2, 2); } x.fillStyle = shade(w, .08); x.fillRect(cx - 1, cy - 1, 2, 2); } break;
      case "degrade": for (let i = 0; i < 64; i++) { x.fillStyle = mix(shade(w, .14), shade(w, -.12), i / 63); x.fillRect(0, i * s / 64, s, s / 64 + 1); } break;
      case "estrelas": x.fillStyle = shade(w, -.2); x.fillRect(0, 0, s, s); for (let i = 0; i < 40; i++) { const cx = r() * s, cy = r() * s, k = r() < .25 ? 3 : 1; x.fillStyle = r() < .3 ? "#ffe9a0" : "#ffffff"; x.globalAlpha = .55; x.fillRect(cx - k, cy, k * 2 + 1, 1); x.fillRect(cx, cy - k, 1, k * 2 + 1); } x.globalAlpha = 1; break;
      default: noise(.015);
    }
  });
  t.repeat.set(3, l.wallTex === "degrade" ? 1 : 1.5); return t;
}
function floorTexture(l: Layout) {
  const t = canvasTex((x, s) => {
    const f = l.floor; x.fillStyle = f; x.fillRect(0, 0, s, s); const r = rnd(8);
    switch (l.floorTex) {
      case "madeira": for (let i = 0; i < 8; i++) { x.fillStyle = shade(f, ((i * 5) % 3 - 1) * .035); x.fillRect(i * 32, 0, 31, s); x.fillStyle = shade(f, -.16); x.fillRect(i * 32 + 31, 0, 1, s); x.fillRect(i * 32, (i * 70) % s, 31, 1); x.fillRect(i * 32, (i * 70 + 128) % s, 31, 1); x.globalAlpha = .08; x.fillStyle = "#000"; for (let k = 0; k < 6; k++) x.fillRect(i * 32 + 4 + k * 4, 0, 1, s); x.globalAlpha = 1; } break;
      case "espinha": for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const hz = (i + j) % 2 === 0; for (let k = 0; k < 2; k++) { x.fillStyle = shade(f, ((i * 3 + j * 5 + k) % 4 - 1.5) * .03); if (hz) x.fillRect(i * 32, j * 32 + k * 16, 31, 15); else x.fillRect(i * 32 + k * 16, j * 32, 15, 31); } } x.fillStyle = shade(f, -.2); x.globalAlpha = .5; for (let i = 0; i < 8; i++) { x.fillRect(i * 32 + 31, 0, 1, s); x.fillRect(0, i * 32 + 31, s, 1); } x.globalAlpha = 1; break;
      case "ladrilho": for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = shade(f, (i + j) % 2 ? .04 : -.03); x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); x.fillStyle = shade(f, -.14); for (let k = -6; k <= 6; k += 2) { const w = 6 - Math.abs(k); x.fillRect(i * 64 + 32 - w, j * 64 + 32 + k, w * 2, 2); } } x.fillStyle = shade(f, .2); for (let i = 0; i < 4; i++) { x.fillRect(i * 64, 0, 2, s); x.fillRect(0, i * 64, s, 2); } break;
      case "carpete": for (let i = 0; i < 4000; i++) { x.fillStyle = r() < .5 ? shade(f, .06) : shade(f, -.06); x.fillRect(r() * s, r() * s, 1 + (i % 2), 1 + (i % 3 === 0 ? 1 : 0)); } break;
      case "xadrez": for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { x.fillStyle = shade(f, -.15); x.fillRect(i * 64, j * 64, 64, 64); } break;
      default: for (let i = 0; i < 400; i++) { x.fillStyle = shade(f, r() < .5 ? .03 : -.03); x.fillRect(r() * s, r() * s, 3, 3); }
    }
  }, 3);
  t.repeat.set(l.floorTex === "ladrilho" || l.floorTex === "xadrez" ? 3 : 3.2, l.floorTex === "ladrilho" || l.floorTex === "xadrez" ? 3 : 3.2); return t;
}
const wainscot = (c: string) => once("tx-wainscot" + c, () => { const t = canvasTex((x, s) => { x.fillStyle = c; x.fillRect(0, 0, s, s); x.fillStyle = shade(c, -.12); for (let i = 0; i < 16; i++) x.fillRect(i * 16, 0, 2, s); x.fillStyle = shade(c, .08); for (let i = 0; i < 16; i++) x.fillRect(i * 16 + 2, 0, 1, s); }); t.repeat.set(6, 1); return t; });

const MOOD = {
  dia: { sky: "#fff6ea", gnd: "#6a5a7a", hemi: 1.05, sun: "#fff1dc", sunI: 2.3, sunPos: [5, 9, 6], lamp: 0, glow: .12, patch: ["#fff3d6", .22], base: "#ece6f6" },
  entardecer: { sky: "#ffd2b0", gnd: "#4a3a6a", hemi: .72, sun: "#ff9a5c", sunI: 2, sunPos: [8, 4.5, 3], lamp: .55, glow: .6, patch: ["#ffa86a", .28], base: "#e8d2d8" },
  noite: { sky: "#7a80c0", gnd: "#1a1630", hemi: .34, sun: "#9db4ff", sunI: .35, sunPos: [4, 9, 5], lamp: 1.15, glow: 1.1, patch: ["#9db4ff", .08], base: "#2a2638" },
} as const;

export function createRoomScene(renderer: THREE.WebGLRenderer, cb: RoomCallbacks, opts: RoomOptions = {}) {
  const scene = new THREE.Scene();
  const VIEW = 9.6; const cam = new THREE.OrthographicCamera(-VIEW / 2, VIEW / 2, VIEW * .36, -VIEW * .36, .1, 100); cam.position.set(10, 8.4, 10); cam.zoom = 1;
  const hemi = new THREE.HemisphereLight("#fff6ea", "#6a5a7a", 1.1); scene.add(hemi);
  const fill = new THREE.PointLight("#b66dff", 0, 9, 1.5); fill.position.set(-1.5, 2.6, -1.5); scene.add(fill);
  const sun = new THREE.DirectionalLight("#fff1dc", 2.2); sun.position.set(5, 9, 6); scene.add(sun);
  if (!opts.phone) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.bias = -.0005; sun.shadow.normalBias = .02; Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); }
  // pool fixo de luzes pontuais: quantidade nunca muda, então o shader não recompila ao mexer em luminárias
  const pool = Array.from({ length: opts.phone ? 2 : 4 }, () => { const l = new THREE.PointLight("#ffd9a0", 0, 3.6, 2); scene.add(l); return l; });
  const shell = new THREE.Group(); scene.add(shell); const objs = new THREE.Group(); scene.add(objs); const patches = new THREE.Group(); scene.add(patches);
  const outline = new THREE.BoxHelper(new THREE.Object3D(), "#b66dff"); outline.visible = false; scene.add(outline);
  let current: Layout | null = null; let sel: string | null = null; let mood: Mood = "dia";
  const live = new Map<string, { k: string; o: G }>();
  const hitMat = once("hit-mat", () => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  const planeGeo = once("plane-flat", () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const shadowMat = (round: boolean) => once("shadow-mat" + round, () => new THREE.MeshBasicMaterial({ map: blobTex(round), transparent: true, opacity: .42, depthWrite: false, color: "#000" }));

  const buildShell = (l: Layout) => {
    [...shell.children].forEach(disposeTree);
    const T = .28, night = l.mood === "noite";
    const wallTex = wallTexture(l), floorTex = floorTexture(l);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(ROOM + T + .5, .25, ROOM + T + .5), mat(MOOD[l.mood].base)); plinth.position.set(-T / 2, -.47, -T / 2); plinth.receiveShadow = true; shell.add(plinth);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(ROOM + T, .35, ROOM + T), [mat(shade(l.floor, -.18)), mat(shade(l.floor, -.18)), new THREE.MeshStandardMaterial({ map: floorTex, roughness: l.floorTex === "carpete" ? 1 : l.floorTex === "ladrilho" ? .35 : .6 }), mat(shade(l.floor, -.25)), mat(shade(l.floor, -.12)), mat(shade(l.floor, -.12))]);
    slab.position.set(-T / 2, -.175, -T / 2); slab.receiveShadow = true; slab.name = "floor"; shell.add(slab);
    const wm = new THREE.MeshStandardMaterial({ map: wallTex, roughness: .9 }); const edge = mat(shade(l.wall, -.12)); const trim = mat(night ? "#3a2d4a" : "#b07a4a");
    const back = new THREE.Mesh(new THREE.BoxGeometry(ROOM + T, WALL_H, T), [edge, edge, edge, edge, wm, edge]); back.position.set(-T / 2, WALL_H / 2, -H - T / 2); back.receiveShadow = true; back.castShadow = true; back.name = "wall-b"; shell.add(back);
    const left = new THREE.Mesh(new THREE.BoxGeometry(T, WALL_H, ROOM), [wm, edge, edge, edge, edge, edge]); left.position.set(-H - T / 2, WALL_H / 2, 0); left.receiveShadow = true; left.castShadow = true; left.name = "wall-l"; shell.add(left);
    const deco = new THREE.Group(); shell.add(deco);
    box(deco, ROOM + T + .06, .1, T + .06, trim, -T / 2, WALL_H, -H - T / 2, .02); box(deco, T + .06, .1, ROOM + .06, trim, -H - T / 2, WALL_H, .03, .02);
    const white = mat(night ? "#cfc8dc" : "#f6f0e4", { roughness: .5 });
    box(deco, ROOM, .12, .03, white, 0, 0, -H + .015, .006); box(deco, .03, .12, ROOM, white, -H + .015, 0, 0, .006); // rodapé
    box(deco, ROOM, .07, .05, white, 0, WALL_H - .07, -H + .025, .01); box(deco, .05, .07, ROOM, white, -H + .025, WALL_H - .07, 0, .01); // sanca
    if (l.wallTex === "lambri") {
      const wt = mat("#ffffff", { map: wainscot(shade(l.wall, -.05)), roughness: .6 });
      box(deco, ROOM, .95, .02, wt, 0, .12, -H + .01); box(deco, .02, .95, ROOM, wt, -H + .01, .12, 0);
      box(deco, ROOM, .05, .05, white, 0, 1.06, -H + .025, .01); box(deco, .05, .05, ROOM, white, -H + .025, 1.06, 0, .01);
    }
    if (night) {
      const led = mat(l.led, { emissive: l.led, emissiveIntensity: 2 });
      for (const [w, d, x, z] of [[ROOM, .03, 0, -H + .05], [.03, ROOM, -H + .05, 0]]) { const s = new THREE.Mesh(new THREE.BoxGeometry(w, .03, d), led); s.position.set(x, WALL_H - .12, z); s.name = "led"; shell.add(s); }
    }
  };

  const applyMood = (l: Layout) => {
    const m = MOOD[l.mood]; mood = l.mood;
    hemi.color.set(m.sky); hemi.groundColor.set(m.gnd); hemi.intensity = m.hemi; sun.color.set(m.sun); sun.intensity = m.sunI; const [sx, sy, sz] = m.sunPos; sun.position.set(sx, sy, sz);
    fill.color.set(l.led); fill.intensity = l.mood === "noite" ? 9 : 0;
  };
  const lightUp = () => {
    objs.updateMatrixWorld(true); const anchors: THREE.Object3D[] = [];
    objs.traverse((o) => { if (o.userData.lamp) anchors.push(o); const mm = o as THREE.Mesh; if (o.userData.lampGlow && mm.material) (mm.material as THREE.MeshStandardMaterial).emissiveIntensity = MOOD[mood].glow; });
    pool.forEach((pl, i) => { const a = anchors[i]; if (!a || !MOOD[mood].lamp) { pl.intensity = 0; return; } a.getWorldPosition(pl.position); pl.color.set(a.userData.lamp.color); pl.intensity = a.userData.lamp.power * MOOD[mood].lamp * 1.6; });
    patches.clear();
    const pm = once("patch-mat" + mood, () => new THREE.MeshBasicMaterial({ map: blobTex(false), color: MOOD[mood].patch[0], transparent: true, opacity: MOOD[mood].patch[1], depthWrite: false, blending: THREE.AdditiveBlending }));
    for (const p of current?.items ?? []) {
      if (!DEF[p.t]?.win) continue; const pt = new THREE.Mesh(planeGeo, pm); pt.raycast = () => {};
      const along = p.x + .45, out = -H + 1.15;
      if (p.w === "l") { pt.position.set(out, .006, along); pt.scale.set(1.8, 1, 1.4); } else { pt.position.set(along, .006, out); pt.scale.set(1.4, 1, 1.8); }
      pt.rotation.y = p.w === "l" ? -.25 : .25; patches.add(pt);
    }
  };

  const keyOf = (p: Placed, m: Mood) => `${p.t}|${p.c ?? 0}|${DEF[p.t].win ? m : ""}`;
  const buildObjs = (l: Layout) => {
    const keep = new Set<string>();
    for (const p of l.items) {
      if (!DEF[p.t]) continue; keep.add(p.id); const k = keyOf(p, l.mood); let e = live.get(p.id);
      if (!e || e.k !== k) {
        if (e) disposeTree(e.o);
        const o = build(p, l.mood); o.userData.id = p.id;
        // área de toque invisível do tamanho do objeto (objetos finos ficam fáceis de clicar)
        const bb = new THREE.Box3().setFromObject(o); const sz = bb.getSize(new THREE.Vector3()), ctr = bb.getCenter(new THREE.Vector3());
        const hit = new THREE.Mesh(new THREE.BoxGeometry(Math.max(sz.x, .25), Math.max(sz.y, .04), Math.max(sz.z, .25)), hitMat); hit.position.copy(ctr); hit.userData.hit = true; hit.visible = false; o.add(hit); // invisível: o raycaster ainda acerta, mas não custa draw call
        const d = DEF[p.t];
        if (!d.wall && !d.flat) { const sh = new THREE.Mesh(planeGeo, shadowMat(!!d.round)); sh.scale.set(d.size[0] * 1.12, 1, d.size[1] * 1.12); sh.position.y = .004; sh.raycast = () => {}; sh.renderOrder = -1; o.add(sh); }
        e = { k, o }; live.set(p.id, e); objs.add(o);
      }
      placeObj(e.o, p);
    }
    for (const [id, e] of live) if (!keep.has(id)) { disposeTree(e.o); live.delete(id); }
    refreshSel();
  };
  const refreshSel = () => { const o = live.get(sel ?? "")?.o; outline.visible = !!o; if (o) outline.setFromObject(o); };
  const api = {
    setLayout(l: Layout) {
      const shellChanged = !current || current.wall !== l.wall || current.floor !== l.floor || current.wallTex !== l.wallTex || current.floorTex !== l.floorTex || current.mood !== l.mood || current.led !== l.led;
      if (shellChanged) { buildShell(l); applyMood(l); }
      current = l; buildObjs(l); lightUp();
    },
    setSelected(id: string | null) { sel = id; refreshSel(); },
  };

  // picking + drag
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  // o arrasto mexe numa cópia: o layout do app só muda no onMove (assim o desfazer volta para a posição anterior)
  let drag: { id: string; wall?: "b" | "l"; moved: boolean; sx: number; sy: number; p: Placed } | null = null; let start: [number, number, string | null] | null = null;
  const toPtr = (e: Ptr) => { ptr.set((e.x / e.w) * 2 - 1, -(e.y / e.h) * 2 + 1); ray.setFromCamera(ptr, cam); };
  const idOf = (o: THREE.Object3D | null): string | null => { while (o && o !== objs) { if (o.userData.id) return o.userData.id; o = o.parent; } return null; };
  const down = (e: Ptr) => {
    toPtr(e); const hit = ray.intersectObjects(objs.children, true)[0]; const id = hit ? idOf(hit.object) : null;
    const p = id ? current?.items.find((i) => i.id === id) : undefined;
    if (id && p && cb.editable() && id === sel) { drag = { id, wall: DEF[p.t].wall ? p.w ?? "b" : undefined, moved: false, sx: e.x, sy: e.y, p: { ...p } }; cb.controls(false); }
    else drag = null;
    start = [e.x, e.y, id];
  };
  const move = (e: Ptr) => {
    if (!drag) return; if (Math.hypot(e.x - drag.sx, e.y - drag.sy) > 4) drag.moved = true; if (!drag.moved) return;
    toPtr(e);
    const o = live.get(drag.id)?.o; const p = drag.p; if (!o) return;
    if (drag.wall) {
      const h = ray.intersectObjects(shell.children.filter((c) => c.name.startsWith("wall")))[0]; if (!h) return; const w = h.object.name === "wall-l" ? "l" : "b"; const along = Math.max(-H + .6, Math.min(H - .6, w === "l" ? h.point.z : h.point.x));
      Object.assign(p, { w, x: Math.round(along * 10) / 10, y: Math.max(.9, Math.min(2.7, Math.round(h.point.y * 10) / 10)) }); placeObj(o, p);
    } else {
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(p.y ?? 0)); const pt = new THREE.Vector3(); if (!ray.ray.intersectPlane(plane, pt)) return;
      const [x, z] = clampFloor(DEF[p.t], pt.x, pt.z, p.r); p.x = x; p.z = z;
      if (DEF[p.t].top) { const f = surfaceAt(current!.items, x, z, p.id); p.y = f ? DEF[f.t].surf! : 0; }
      placeObj(o, p);
    }
    refreshSel();
  };
  const up = (e: Ptr) => {
    if (drag?.moved) { const p = drag.p; cb.onMove(p.id, { x: p.x, z: p.z, ...(p.w ? { w: p.w } : {}), ...(p.y !== undefined ? { y: p.y } : {}) }); }
    else if (start && Math.hypot(e.x - start[0], e.y - start[1]) < 6) cb.onSelect(start[2]);
    drag = null; start = null; cb.controls(true);
  };
  const clock = new THREE.Clock();
  const em = (o: THREE.Object3D) => (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
  const tick = () => {
    const t = clock.getElapsedTime();
    objs.traverse((o) => {
      const u = o.userData; if (u.id || u.hit) return;
      if (u.sway) o.rotation.z = Math.sin(t * 1.2 + o.id) * .04;
      if (u.spin) o.rotation.y = t * (typeof u.spin === "number" ? u.spin : .6);
      if (u.bob) o.position.y = (u.bobY ?? .62) + Math.sin(t * 2) * .03;
      if (u.roll) o.rotation.x = t * .8;
      if (u.rise !== undefined) { const k = ((t * .6 + u.rise * .33) % 1); o.position.y = (u.riseY ?? .34) + k * (u.riseH ?? .25); o.scale.setScalar(1 - k * .6); }
      if (u.float !== undefined) o.position.y = u.float + Math.sin(t * .7 + o.id) * .05;
      if (u.glow) em(o).emissiveIntensity = .3 + Math.sin(t * 2) * .2;
      if (u.pulse) o.scale.setScalar(1 + Math.sin(t * 3) * .03);
      if (u.hop !== undefined) o.position.y = (u.hopY ?? .16) + Math.max(0, Math.sin(t * 4)) * .04;
      if (u.blink) o.scale.y = (t % 3) < .12 ? .1 : 1;
      if (u.coin) { const k = (t * .5) % 1; o.position.y = .3 - k * .06; o.rotation.y = t * 4; }
      if (u.spinZ) o.rotation.z = t * .8;
      if (u.bank) { o.rotation.x = Math.sin(t) * .25; o.position.y = .24 + Math.sin(t * 1.3) * .02; }
      if (u.tumble) { o.rotation.x = t * .7; o.rotation.y = t * .5; }
      if (u.flicker) o.scale.setScalar(.9 + Math.sin(t * 13 + o.id) * .1);
      if (u.swim !== undefined) { const k = t * .8 + (typeof u.swim === "number" ? u.swim : 0); o.position.x = Math.sin(k) * .12; o.rotation.y = Math.cos(k) > 0 ? 0 : Math.PI; }
      if (u.wheel) o.rotation.z = -t * 2;
      if (u.clap) o.rotation.z = Math.max(0, Math.sin(t * 2)) * .45;
      if (u.swing) o.rotation.z = Math.sin(t * 1.5) * .06;
      if (u.breathe) o.scale.y = 1 + Math.sin(t * 2.2) * .03;
      if (u.wag) o.rotation.z = Math.sin(t * 3) * .4;
      if (u.hand) o.rotation.z = -t * u.hand;
      if (u.flap) o.rotation.x = u.flap * (1 + Math.sin(t * 3) * .3);
      if (u.scan) o.rotation.y = Math.sin(t * .5) * .5;
      if (u.twinkle !== undefined) em(o).emissiveIntensity = .9 + Math.sin(t * 3 + u.twinkle) * .6;
      if (u.neon) em(o).emissiveIntensity = 1.5 + (Math.sin(t * 9 + o.id) > .97 ? -.9 : 0);
      if (u.screen) em(o).emissiveIntensity = .6 + Math.sin(t * 1.7) * .12;
      if (u.flash) em(o).emissiveIntensity = (t % 4) < .12 ? 3 : 0;
    });
    shell.children.forEach((o) => { if (o.name === "led") em(o).emissiveIntensity = 1.6 + Math.sin(t * 1.5) * .4; });
    if (outline.visible) { const o = live.get(sel ?? "")?.o; if (o) outline.setFromObject(o); }
    renderer.render(scene, cam);
  };
  const resize = (w: number, h: number) => { renderer.setSize(w, h, false); const a = w / h; cam.left = -VIEW * a / 2 * .72; cam.right = VIEW * a / 2 * .72; cam.top = VIEW * .36; cam.bottom = -VIEW * .36; cam.updateProjectionMatrix(); };
  const projected = (w: number, h: number) => { const out: Record<string, [number, number]> = {}; const v = new THREE.Vector3(); for (const [id, e] of live) { new THREE.Box3().setFromObject(e.o).getCenter(v); v.project(cam); out[id] = [Math.round((v.x + 1) / 2 * w), Math.round((1 - v.y) / 2 * h)]; } return out; };
  const dispose = () => { [...shell.children].forEach(disposeTree); for (const e of live.values()) disposeTree(e.o); live.clear(); patches.clear(); outline.geometry.dispose(); (outline.material as THREE.Material).dispose(); };
  return { cam, scene, ...api, down, move, up, tick, resize, projected, dispose };
}
