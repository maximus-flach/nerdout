/* Móveis, decoração, luzes, plantas, tecnologia, hobbies, pets, parede e conquistas do quarto 3D.
   Modelos procedurais originais (estilizados, não fotorrealistas). Origem no chão, frente +z;
   objetos de parede: origem no centro, costas em z=0, frente +z. Sem DOM além de canvasTex (só fillRect). */
import * as THREE from "three";
import {
  box, cyl, sph, torus, cone, capsule, lathe, tube, leafGeo, leaf, extrude, lamp, tex, texMat, rnd, disc, shade, mix, rot, anim, once, key,
  mat, wood, fabric, paint, metal, ceramic, plastic, glass, glow, leafMat, type G,
} from "./r3d";

export type Mood = "dia" | "entardecer" | "noite";
type M = string | THREE.Material;
type Draw = (x: CanvasRenderingContext2D, s: number) => void;
const INK = "#16141f", CREAM = "#f6f0e4", LINEN = "#efe9df", OAK = "#c8955f", WALNUT = "#7a4f2c", DARK = "#2b2833", BRASS = "#d9a845",
  STEEL = "#a8adb6", TERRA = "#c2683f", SOIL = "#3b2a20", RATTAN = "#c9a06a", SISAL = "#d9c29a";
const BOOKC = ["#8a02fc", "#ffb21d", "#3ccf7a", "#2aabee", "#c2563b", "#2f5d62", "#ff5d8f", "#e8e1d4", "#4a4560", "#7b8fb0"];
const PI = Math.PI;

/* ---------- peças reutilizáveis ---------- */
function legs(g: G, w: number, d: number, h: number, m: M, r = .022, inset = .05, splay = 0) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = cyl(g, r, r * .65, h, m, sx * (w / 2 - inset), 0, sz * (d / 2 - inset), 10); if (splay) l.rotation.set(-sz * splay, 0, sx * splay); }
}
/** fileira de livros com alturas/cores variadas */
function books(g: G, x0: number, x1: number, y: number, z: number, d: number, seed: number, h = .24) {
  const r = rnd(seed); let x = x0;
  while (x < x1 - .035) {
    const w = .022 + r() * .03, hh = h * (.7 + r() * .3), c = BOOKC[Math.floor(r() * BOOKC.length)];
    if (r() < .1 && x + hh < x1) { box(g, hh, w, d * .9, paint(c), x + hh / 2, y, z, .004); box(g, hh * .8, w * .3, d * .9 + .002, paint(CREAM), x + hh / 2, y + w * .35, z); x += hh + .012; continue; }
    box(g, w, hh, d * (.82 + r() * .18), paint(c), x + w / 2, y, z, .004);
    if (r() < .5) box(g, w + .002, .012, d * .6, paint(shade(c, .2)), x + w / 2, y + hh * .78, z);
    x += w + .003;
  }
}
/** vaso de cerâmica (perfil de revolução) com terra */
function pot(g: G, r: number, h: number, m: M, x = 0, z = 0, y = 0) {
  lathe(g, [[r * .7, 0], [r * .76, .012], [r * .96, h * .82], [r * 1.06, h * .86], [r * 1.07, h], [r * .97, h], [r * .93, h * .9]], m, x, y, z, 28);
  cyl(g, r * .93, r * .93, .012, mat(SOIL, { roughness: 1 }), x, y + h * .84, z, 20);
}
/** almofada fofa */
const pillow = (g: G, w: number, h: number, d: number, c: string, x: number, y: number, z: number) => box(g, w, h, d, fabric(c), x, y, z, Math.min(w, h, d) * .48);
/** cúpula de luminária que brilha conforme a luz do quarto */
function lampShade(g: G, pts: [number, number][], c: string, x: number, y: number, z: number) {
  const m = lathe(g, pts, mat(c, { emissive: "#ffcf8a", emissiveIntensity: .2, side: THREE.DoubleSide, roughness: .9 }), x, y, z, 28); m.userData.lampGlow = true; m.castShadow = false; return m;
}
const bulb = (g: G, r: number, x: number, y: number, z: number) => { const b = sph(g, r, glow("#fff2c8", 1.6), x, y, z); b.castShadow = false; b.userData.lampGlow = true; return b; };

function bedding(g: G, w: number, l: number, y: number, duvet: string, pillows: number) {
  box(g, w - .06, .2, l - .1, fabric(LINEN), 0, y, .03, .06);
  const dl = l * .64, dz = l / 2 - dl / 2 - .01;
  box(g, w - .02, .08, dl, fabric(duvet), 0, y + .17, dz, .04);
  box(g, w - .01, .1, .22, fabric(shade(duvet, .12)), 0, y + .17, dz - dl / 2 + .11, .05);
  for (const s of [-1, 1]) box(g, .045, .22, dl - .05, fabric(duvet), s * (w / 2 - .012), y + .03, dz, .02);
  const pw = pillows === 1 ? w * .62 : (w - .22) / 2;
  for (let i = 0; i < pillows; i++) rot(pillow(g, pw, .14, .36, CREAM, pillows === 1 ? 0 : (i ? 1 : -1) * (pw / 2 + .05), y + .19, -l / 2 + .3), -.38);
  rot(pillow(g, .34, .26, .1, mix(duvet, "#ffb21d", .45), w * .16, y + .2, -l / 2 + .5), -.3, .25, 0);
}
/** prateleira de parede com objetos */
function wallShelf(g: G, w: number, m: M, seed: number) {
  box(g, w, .035, .24, m, 0, 0, .12, .006);
  for (const s of [-1, 1]) rot(box(g, .02, .12, .02, metal(INK), s * (w / 2 - .12), -.12, .02), 0, 0, 0);
  books(g, -w / 2 + .05, -w / 2 + .05 + w * .4, .035, .12, .18, seed, .22);
  pot(g, .055, .09, ceramic(CREAM), w / 2 - .14, .12, .035); succulentRosette(g, "#7bd389", w / 2 - .14, .13, .12, .7);
  box(g, .12, .15, .015, paint(INK), w * .05, .035, .06).rotation.x = -.15; box(g, .1, .12, .005, texMat("art-mini", artAbstract("#ffb21d")), w * .05, .05, .07).rotation.x = -.15;
}
function succulentRosette(g: G, c: string, x: number, y: number, z: number, s = 1) {
  const geo = leafGeo(.03, .065, .05);
  for (let i = 0; i < 10; i++) leaf(g, geo, leafMat(i < 5 ? c : shade(c, .1)), x, y, z, i * 1.33, i < 5 ? 1.1 : .55, s);
}

/* ---------- texturas (só fillRect) ---------- */
const diamond = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number) => { for (let k = -r; k <= r; k += 2) { const w = r - Math.abs(k); x.fillRect(cx - w, cy + k, w * 2, 2); } };
const artAbstract = (c: string): Draw => (x, s) => {
  x.fillStyle = CREAM; x.fillRect(0, 0, s, s);
  ([[c, .06, .08, .58, .34], ["#2f5d62", .36, .34, .56, .44], [INK, .2, .6, .34, .3], ["#e8c6a8", .04, .48, .22, .4], [shade(c, .2), .68, .1, .26, .22]] as [string, number, number, number, number][])
    .forEach(([col, a, b, w, h]) => { x.fillStyle = col; x.fillRect(a * s, b * s, w * s, h * s); });
  x.fillStyle = "#ffb21d"; disc(x, s * .74, s * .7, s * .1);
};
const artMountain = (c: string): Draw => (x, s) => {
  for (let i = 0; i < 16; i++) { x.fillStyle = mix("#ffd9b0", c, i / 16); x.fillRect(0, i * s / 32, s, s / 32 + 1); }
  x.fillStyle = "#fff4d6"; disc(x, s * .68, s * .28, s * .1);
  x.fillStyle = shade(c, -.25); for (let k = 0; k < s; k += 2) { const h = s * (.55 + .18 * Math.abs(Math.sin(k / s * 5.2))); x.fillRect(k, h, 2, s - h); }
  x.fillStyle = shade(c, -.4); for (let k = 0; k < s; k += 2) { const h = s * (.72 + .1 * Math.abs(Math.sin(k / s * 8 + 1))); x.fillRect(k, h, 2, s - h); }
};
const artPlant: Draw = (x, s) => { x.fillStyle = "#f3e6cf"; x.fillRect(0, 0, s, s); x.fillStyle = "#2f7a4a"; x.fillRect(s * .49, s * .2, s * .02, s * .65); for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? "#3ccf7a" : "#2f9e5b"; diamond(x, s * (.5 + (i % 2 ? .1 : -.1)), s * (.25 + i * .1), s * .07); } };
const artCircles = (c: string): Draw => (x, s) => { x.fillStyle = INK; x.fillRect(0, 0, s, s); [[c, .35, .4, .25], ["#ffb21d", .62, .62, .18], [CREAM, .3, .72, .1]].forEach(([col, a, b, r]) => { x.fillStyle = col as string; disc(x, (a as number) * s, (b as number) * s, (r as number) * s); }); };
const earth: Draw = (x, s) => {
  x.fillStyle = "#2a7fc0"; x.fillRect(0, 0, s, s);
  const land: [number, number, number][] = [[.2, .3, .1], [.25, .42, .07], [.3, .62, .08], [.32, .75, .05], [.5, .3, .07], [.53, .5, .1], [.55, .65, .06], [.68, .3, .12], [.75, .45, .08], [.85, .7, .06], [.48, .12, .05]];
  land.forEach(([a, b, r], i) => { x.fillStyle = i % 3 ? "#5dbb63" : "#c9a45c"; disc(x, a * s, b * s, r * s); x.fillStyle = "#3f9b4c"; disc(x, a * s + r * s * .3, b * s, r * s * .5); });
  x.fillStyle = "#eef6ff"; x.fillRect(0, 0, s, s * .05); x.fillRect(0, s * .95, s, s * .05);
};
const skyDraw = (mood: Mood): Draw => (x, s) => {
  const [top, bot] = mood === "noite" ? ["#0d1030", "#2a2a5a"] : mood === "entardecer" ? ["#5b4a9a", "#ffae6b"] : ["#7cc4ff", "#e6f4ff"];
  for (let i = 0; i < 32; i++) { x.fillStyle = mix(top, bot, i / 31); x.fillRect(0, i * s / 32, s, s / 32 + 1); }
  if (mood === "noite") { const r = rnd(3); x.fillStyle = "#fff"; for (let i = 0; i < 40; i++) x.fillRect(r() * s, r() * s * .7, 2, 2); x.fillStyle = "#fff6d8"; disc(x, s * .72, s * .22, s * .07); }
  else { x.fillStyle = mood === "entardecer" ? "#ffd27a" : "#fff8dc"; disc(x, s * .7, mood === "entardecer" ? s * .62 : s * .2, s * .08); }
  x.fillStyle = mood === "noite" ? "#1a2238" : mood === "entardecer" ? "#5a3a5a" : "#7fb48a"; for (let k = 0; k < s; k += 2) { const h = s * (.72 + .06 * Math.sin(k / s * 9)); x.fillRect(k, h, 2, s - h); }
  x.fillStyle = mood === "noite" ? "#121a2a" : mood === "entardecer" ? "#432a48" : "#4f8a5b"; for (let i = 0; i < 7; i++) { const cx = (i * .16 + .05) * s; disc(x, cx, s * .74, s * .05); x.fillRect(cx - 2, s * .74, 4, s * .2); }
  if (mood !== "dia") { x.fillStyle = "#ffd98a"; for (let i = 0; i < 6; i++) x.fillRect(((i * 37) % 100) / 100 * s, s * (.84 + (i % 3) * .03), 3, 3); }
};
const sky = (mood: Mood) => mat("#ffffff", { map: tex("sky-" + mood, skyDraw(mood)), emissive: "#ffffff", emissiveMap: tex("sky-" + mood, skyDraw(mood)), emissiveIntensity: mood === "noite" ? .5 : .75, roughness: .2 });
const screenTex = (kind: string): Draw => (x, s) => {
  x.fillStyle = kind === "game" ? "#1b1446" : "#0f1a2c"; x.fillRect(0, 0, s, s);
  const r = rnd(kind.length * 7);
  if (kind === "code") { const cols = ["#7fd3ff", "#ff9ab8", "#b6f09c", "#ffd27a", "#c9a0ff"]; for (let i = 0; i < 18; i++) { let xx = 12 + (i % 4) * 10; for (let k = 0; k < 4; k++) { const w = 10 + r() * 40; x.fillStyle = cols[Math.floor(r() * 5)]; x.fillRect(xx, 12 + i * 13, w, 6); xx += w + 6; } } }
  else if (kind === "game") { x.fillStyle = "#3a2a8a"; x.fillRect(0, s * .7, s, s * .3); x.fillStyle = "#3ccf7a"; for (let i = 0; i < 6; i++) x.fillRect(i * 46, s * .62 - (i % 3) * 18, 34, 14); x.fillStyle = "#ffcb3d"; x.fillRect(s * .3, s * .5, 18, 22); x.fillStyle = "#ff5d8f"; disc(x, s * .75, s * .3, 14); }
  else { for (let i = 0; i < 24; i++) { x.fillStyle = mix("#3b6bff", "#ff8ad8", i / 24); x.fillRect(0, i * s / 24, s, s / 24 + 1); } x.fillStyle = "#ffffff"; disc(x, s * .5, s * .5, s * .12); x.fillStyle = "#3b6bff"; diamond(x, s * .52, s * .5, s * .06); }
};
const screen = (kind: string, k = .7) => mat("#ffffff", { map: tex("scr-" + kind, screenTex(kind)), emissive: "#ffffff", emissiveMap: tex("scr-" + kind, screenTex(kind)), emissiveIntensity: k, roughness: .3 });
const rugTex = (t: string, c: string): Draw => (x, s) => {
  x.fillStyle = c; x.fillRect(0, 0, s, s); const d = shade(c, -.2), l = shade(c, .18);
  if (t === "kilim") {
    x.fillStyle = INK; x.fillRect(10, 10, s - 20, 8); x.fillRect(10, s - 18, s - 20, 8); x.fillRect(10, 10, 8, s - 20); x.fillRect(s - 18, 10, 8, s - 20);
    x.fillStyle = TERRA; x.fillRect(24, 24, s - 48, 4); x.fillRect(24, s - 28, s - 48, 4);
    const acc = [TERRA, INK, "#ffb21d", "#2f5d62"]; for (let i = 0; i < 12; i++) { x.fillStyle = acc[i % 4]; diamond(x, 52 + (i % 4) * 50, 64 + Math.floor(i / 4) * 64, 20); x.fillStyle = c; diamond(x, 52 + (i % 4) * 50, 64 + Math.floor(i / 4) * 64, 8); }
  } else if (t === "stripes") { for (let i = 0; i < 16; i++) { x.fillStyle = [c, CREAM, d, CREAM, "#ffb21d", CREAM][i % 6]; x.fillRect(i * s / 16, 0, s / 16 - (i % 6 === 1 || i % 6 === 3 || i % 6 === 5 ? 6 : 0), s); } }
  else if (t === "check") { for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.fillStyle = (i + j) % 2 ? c : CREAM; x.fillRect(i * s / 6, j * s / 6, s / 6, s / 6); } }
  else if (t === "rings") { [[.5, c], [.44, l], [.34, d], [.26, CREAM], [.18, c], [.08, d]].forEach(([r, col]) => { x.fillStyle = col as string; disc(x, s / 2, s / 2, (r as number) * s); }); }
  else if (t === "shag") { const r = rnd(9); for (let i = 0; i < 2200; i++) { x.fillStyle = r() < .5 ? d : l; x.globalAlpha = .35; x.fillRect(r() * s, r() * s, 2, 3); } x.globalAlpha = 1; }
};
const rug = (t: string, c: string) => texMat("rug" + t + c, rugTex(t, c), { roughness: 1 });

/* ---------- formas ---------- */
const guitarShape = () => { const s = new THREE.Shape(); s.moveTo(0, -.24); s.bezierCurveTo(.2, -.24, .21, -.03, .12, .03); s.bezierCurveTo(.17, .12, .14, .22, .08, .19); s.lineTo(.035, .11); s.lineTo(-.035, .11); s.bezierCurveTo(-.09, .24, -.18, .12, -.12, .03); s.bezierCurveTo(-.21, -.03, -.2, -.24, 0, -.24); return s; };
export const acousticShape = () => { const s = new THREE.Shape(); s.moveTo(0, -.25); s.bezierCurveTo(.25, -.25, .25, .02, .12, .05); s.bezierCurveTo(.2, .1, .18, .27, 0, .26); s.bezierCurveTo(-.18, .27, -.2, .1, -.12, .05); s.bezierCurveTo(-.25, .02, -.25, -.25, 0, -.25); return s; };
const arcadeSide = () => { const s = new THREE.Shape(); s.moveTo(-.33, 0); s.lineTo(.33, 0); s.lineTo(.33, .86); s.lineTo(.16, .98); s.lineTo(.08, 1.46); s.lineTo(.16, 1.56); s.lineTo(.16, 1.74); s.lineTo(-.33, 1.74); s.lineTo(-.33, 0); return s; };
const archShape = (w: number, h: number) => () => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, PI, false); s.lineTo(-w / 2, 0); return s; };
const archFrame = (w: number, h: number, t: number) => () => { const s = archShape(w + t * 2, h + t)(); const hole = new THREE.Path(); hole.moveTo(-w / 2, t); hole.lineTo(w / 2, t); hole.lineTo(w / 2, h - w / 2); hole.absarc(0, h - w / 2, w / 2, 0, PI, false); hole.lineTo(-w / 2, t); s.holes.push(hole); return s; };
const starShape = () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .4 : 1, a = PI / 2 + i * PI / 5; const p = [Math.cos(a) * r, Math.sin(a) * r] as const; if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); } s.closePath(); return s; };
const boltPts: [number, number, number][] = [[.05, .22, .03], [-.08, .0, .03], [.03, .0, .03], [-.05, -.22, .03]];

/* ---------- plantas ---------- */
function monstera(g: G, c: string, s = 1, potM: M = ceramic(CREAM)) {
  const ph = .32 * s; pot(g, .2 * s, ph, potM);
  const p = new THREE.Group(); anim(p, "sway"); g.add(p); const r = rnd(7); const lg = leafGeo(.2, .42, .25, 6);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + r() * .4, rr = (.1 + r() * .22) * s, h = ph + (.28 + r() * .55) * s;
    const ex = Math.sin(a) * rr, ez = Math.cos(a) * rr;
    tube(p, [[Math.sin(a) * .03, ph * .9, Math.cos(a) * .03], [ex * .5, (ph + h) / 2 + .1 * s, ez * .5], [ex, h, ez]], .008 * s, mat(shade(c, -.12)), 10);
    leaf(p, lg, leafMat(i % 2 ? c : shade(c, -.07)), ex, h, ez, a, .85 + r() * .55, (.8 + r() * .45) * s);
  }
}
function palm(g: G, c: string) {
  pot(g, .2, .36, ceramic("#e8e1d4")); const p = new THREE.Group(); anim(p, "sway"); g.add(p); const lg = leafGeo(.022, .2, .12); const r = rnd(11);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.2 + r() * .3, len = .45 + r() * .25, dx = Math.sin(a) * len, dz = Math.cos(a) * len, h0 = .34;
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, h0, 0), new THREE.Vector3(dx * .3, h0 + .55 + r() * .25, dz * .3), new THREE.Vector3(dx * .75, h0 + .7, dz * .75), new THREE.Vector3(dx, h0 + .45, dz)]);
    tube(p, curve.points.map((v) => [v.x, v.y, v.z] as [number, number, number]), .007, mat("#6b8a3a"), 16);
    for (let k = 3; k <= 10; k++) { const q = curve.getPoint(k / 10.5); for (const sd of [-1, 1]) leaf(p, lg, leafMat(k % 2 ? c : shade(c, -.08)), q.x, q.y, q.z, a + sd * 1.35, 1.25 + k * .03, 1 - k * .035); }
  }
}
function snake(g: G, c: string) {
  cyl(g, .15, .13, .32, ceramic("#e8e1d4"), 0, 0, 0, 24); cyl(g, .14, .14, .01, mat(SOIL), 0, .3, 0, 20);
  const band: Draw = (x, s) => { x.fillStyle = c; x.fillRect(0, 0, s, s); for (let i = 0; i < 18; i++) { x.fillStyle = shade(c, i % 2 ? .12 : -.08); x.fillRect(0, i * s / 18, s, s / 40 + 2); } x.fillStyle = "#d9d27a"; x.fillRect(0, 0, s, 4); };
  const m = texMat("sansev" + c, band, { side: THREE.DoubleSide, roughness: .55 }); const r = rnd(5); const p = new THREE.Group(); g.add(p);
  for (let i = 0; i < 11; i++) { const a = i * 2.6, rr = .02 + r() * .08; leaf(p, leafGeo(.045, .55 + r() * .3, .04), m, Math.sin(a) * rr, .3, Math.cos(a) * rr, a, .05 + r() * .22); }
}

/** monta um modelo do catálogo (não memória) */
export function buildModel(t: string, c: string, mood: Mood = "dia"): G {
  const g = new THREE.Group(); const C = c;
  switch (t) {
    /* ---------------- móveis ---------------- */
    case "cama": {
      box(g, 1.6, .2, 2.1, wood(WALNUT), 0, .1, 0, .025); legs(g, 1.6, 2.1, .1, wood(WALNUT), .03, .1);
      bedding(g, 1.6, 2.1, .3, C, 2);
      box(g, 1.66, 1, .1, fabric(shade(C, -.06)), 0, .1, -1.03, .05); box(g, 1.7, .05, .12, wood(WALNUT), 0, 1.08, -1.03, .02);
      break;
    }
    case "cama-estofada": {
      box(g, 1.7, .28, 2.15, fabric(C), 0, .06, .02, .06); legs(g, 1.6, 2, .06, wood(WALNUT), .025, .08);
      bedding(g, 1.7, 2.15, .34, mix(C, CREAM, .7), 2);
      for (let i = 0; i < 8; i++) capsule(g, .1, .95, fabric(i % 2 ? C : shade(C, -.04)), -.735 + i * .21, .7, -1.05);
      for (const s of [-1, 1]) box(g, .14, 1.25, .26, fabric(shade(C, -.08)), s * .9, 0, -.98, .06);
      break;
    }
    case "cama-madeira": {
      const w = wood(C); box(g, 1.6, .24, 2.1, w, 0, .1, 0, .02); legs(g, 1.6, 2.1, .1, w, .035, .06);
      bedding(g, 1.6, 2.1, .32, "#7b8fb0", 2);
      for (const s of [-1, 1]) box(g, .08, 1.05, .08, w, s * .78, 0, -1.03, .015);
      box(g, 1.6, .1, .08, w, 0, .95, -1.03, .015); box(g, 1.5, .08, .06, w, 0, .4, -1.03);
      for (let i = 0; i < 7; i++) box(g, .1, .48, .04, w, -.6 + i * .2, .47, -1.03, .01);
      for (const s of [-1, 1]) box(g, .07, .52, .07, w, s * .78, 0, 1.03, .015); box(g, 1.56, .16, .05, w, 0, .3, 1.03, .015);
      break;
    }
    case "beliche": {
      const p = paint(C); box(g, 1, .22, 2, p, 0, .12, 0, .03); legs(g, 1, 2, .12, p, .03, .05);
      bedding(g, 1, 2, .32, "#9bb8e0", 1);
      box(g, 1.04, .85, .07, p, 0, .1, -1, .06); box(g, .8, .5, .02, paint(shade(C, .15)), 0, .32, -.96, .05);
      box(g, 1.04, .5, .06, p, 0, .1, 1, .05);
      break;
    }
    case "escrivaninha": {
      const w = wood(C); box(g, 1.4, .04, .7, w, 0, .71, 0, .012);
      box(g, .44, .69, .64, w, .45, .02, 0, .015); box(g, .04, .69, .64, w, -.66, .02, 0, .01); box(g, 1.08, .4, .02, w, -.2, .3, -.3);
      for (let i = 0; i < 3; i++) { box(g, .4, .19, .02, paint(shade(C, .06)), .45, .06 + i * .215, .325, .008); box(g, .14, .015, .02, metal(BRASS), .45, .15 + i * .215, .345); }
      box(g, .1, .1, .02, mat(INK), -.66, .02, .3);
      break;
    }
    case "mesa-cavalete": {
      box(g, 1.3, .03, .65, paint(C), 0, .72, 0, .008);
      for (const sx of [-.45, .45]) { for (const sz of [-1, 1]) rot(box(g, .035, .74, .035, wood(OAK), sx, 0, sz * .2), sz * .25, 0, 0); box(g, .03, .03, .5, wood(OAK), sx, .45, 0); box(g, .04, .03, .2, wood(OAK), sx, .69, 0); }
      for (let i = 0; i < 3; i++) box(g, .06, .01, .22, paint(["#ffb21d", "#2aabee", CREAM][i]), -.4 + i * .08, .75, .05, .003);
      cyl(g, .035, .03, .1, ceramic(TERRA), .5, .75, -.2); for (let i = 0; i < 3; i++) cyl(g, .004, .004, .12, paint(BOOKC[i]), .49 + i * .01, .8, -.2, 6);
      break;
    }
    case "cadeira": {
      const shell = plastic(C); box(g, .46, .05, .44, shell, 0, .43, .01, .025);
      rot(box(g, .44, .36, .04, shell, 0, .47, -.2, .02), -.12); box(g, .4, .03, .36, fabric(shade(C, .1)), 0, .47, .02, .015);
      legs(g, .44, .42, .45, wood(OAK), .016, .06, .07); box(g, .34, .015, .015, metal(INK), 0, .18, .15); box(g, .34, .015, .015, metal(INK), 0, .18, -.15);
      break;
    }
    case "gamer": {
      for (let i = 0; i < 5; i++) { const a = i * PI * .4; const arm = box(g, .3, .035, .05, plastic(INK), Math.cos(a) * .15, .05, Math.sin(a) * .15, .01); arm.rotation.y = -a; sph(g, .03, plastic(DARK), Math.cos(a) * .3, .03, Math.sin(a) * .3); }
      cyl(g, .03, .03, .32, metal(STEEL), 0, .08, 0, 12);
      box(g, .54, .12, .52, fabric(DARK), 0, .4, .02, .05); for (const s of [-1, 1]) box(g, .1, .16, .5, fabric(C), s * .25, .4, .02, .05);
      const back = new THREE.Group(); back.position.set(0, .5, -.24); back.rotation.x = -.14; g.add(back);
      box(back, .5, .86, .12, fabric(DARK), 0, 0, 0, .05); for (const s of [-1, 1]) box(back, .11, .82, .14, fabric(C), s * .22, .04, .01, .05);
      pillow(back, .26, .14, .08, C, 0, .62, .07); pillow(back, .26, .16, .08, C, 0, .22, .07); box(back, .1, .06, .02, plastic(INK), 0, .52, .07, .01);
      for (const s of [-1, 1]) { box(g, .04, .22, .04, plastic(INK), s * .3, .42, -.02); box(g, .08, .03, .26, plastic(INK), s * .3, .64, 0, .012); }
      break;
    }
    case "criado": {
      const w = wood(C); box(g, .5, .43, .45, w, 0, .1, 0, .02); box(g, .52, .025, .47, w, 0, .525, 0, .01); legs(g, .46, .41, .1, wood(shade(C, -.1)), .018, .04, .05);
      for (let i = 0; i < 2; i++) { box(g, .44, .17, .02, paint(shade(C, .06)), 0, .14 + i * .2, .225, .01); sph(g, .018, metal(BRASS), 0, .225 + i * .2, .245); }
      break;
    }
    case "comoda": {
      const p = paint(C); box(g, 1.1, .73, .5, p, 0, .1, 0, .02); box(g, 1.12, .03, .52, wood(OAK), 0, .83, 0, .01); legs(g, 1.04, .44, .1, wood(OAK), .02, .04, .06);
      for (const s of [-1, 1]) { box(g, .5, .18, .02, paint(shade(C, .05)), s * .27, .62, .25, .01); sph(g, .02, metal(BRASS), s * .27, .71, .27); }
      for (let i = 0; i < 2; i++) { box(g, 1.04, .2, .02, paint(shade(C, .05)), 0, .14 + i * .23, .25, .01); for (const s of [-1, 1]) sph(g, .02, metal(BRASS), s * .3, .24 + i * .23, .27); }
      break;
    }
    case "estante": {
      const w = wood(C); for (const s of [-1, 1]) box(g, .035, 1.8, .4, w, s * .48, 0, 0, .008); box(g, 1, .035, .4, w, 0, 1.765, 0); box(g, .96, .08, .38, w, 0, 0, 0); box(g, .96, 1.76, .015, paint(shade(C, -.12)), 0, .02, -.19);
      for (let i = 0; i < 4; i++) box(g, .93, .028, .36, w, 0, .4 + i * .34, .01);
      books(g, -.44, .2, .08, .02, .26, 1); books(g, -.44, -.05, .428, .02, .26, 2); books(g, .1, .44, .768, .02, .26, 3); books(g, -.44, .15, 1.108, .02, .26, 4);
      pot(g, .07, .12, ceramic(TERRA), .3, .02, .428); succulentRosette(g, "#7bd389", .3, .54, .02);
      box(g, .2, .14, .24, fabric("#d9b98c"), -.28, .768, .02, .02); sph(g, .06, ceramic("#2aabee"), .3, 1.18, .02); box(g, .18, .2, .02, paint(INK), .25, 1.448, -.1).rotation.x = -.1;
      break;
    }
    case "estante-nichos": {
      const p = paint(C); box(g, 1.1, .03, .38, p, 0, 1.07, 0); box(g, 1.1, .05, .38, p, 0, 0, 0);
      for (let i = 0; i < 4; i++) box(g, .025, 1.05, .38, p, -.54 + i * .36, .02, 0);
      for (let i = 0; i < 2; i++) box(g, 1.08, .025, .37, p, 0, .38 + i * .34, 0);
      box(g, 1.08, 1.04, .01, paint(shade(C, -.1)), 0, .03, -.185);
      const bin = (x: number, y: number, col: string) => { box(g, .3, .26, .3, fabric(col), x, y, .02, .02); box(g, .08, .03, .02, mat(INK), x, y + .19, .17); };
      bin(-.36, .05, "#d9b98c"); bin(.36, .43, "#7b8fb0"); books(g, -.03 - .14, .16, .05, .02, .26, 6); books(g, -.5, -.2, .395, .02, .26, 7); books(g, .22, .5, .735, .02, .26, 8);
      pot(g, .07, .14, ceramic("#e8e1d4"), .0, .02, .395); monsteraMini(g, "#3ccf7a", 0, .53, .02); box(g, .16, .12, .12, paint("#ffb21d"), -.36, .735, .02, .03);
      break;
    }
    case "estante-escada": {
      const m = C === "#16141f" ? metal(C) : wood(C);
      for (const s of [-1, 1]) { const rail = box(g, .04, 1.75, .04, m, s * .33, 0, .02, .01); rail.rotation.x = -.14; box(g, .035, 1.7, .035, m, s * .33, 0, -.2, .008); }
      const deps = [.4, .34, .27, .2], ys = [.25, .65, 1.05, 1.42];
      ys.forEach((y, i) => box(g, .66, .025, deps[i], m === wood(C) ? m : wood(OAK), 0, y, .14 - i * .07 - deps[i] / 2 + .05, .006));
      books(g, -.3, .05, .275, .02, .22, 12, .2); pot(g, .07, .12, ceramic(TERRA), .18, .03, .275); palmMini(g, "#3ccf7a", .18, .38, .03);
      box(g, .2, .12, .16, fabric("#c2563b"), -.1, .675, -.02, .03); sph(g, .06, ceramic(CREAM), .18, 1.135, -.08);
      books(g, -.25, .2, 1.075, -.08, .16, 13, .18); pot(g, .05, .08, ceramic("#2f5d62"), 0, -.2, 1.445); succulentRosette(g, "#9fc7b0", 0, 1.52, -.2, .8);
      break;
    }
    case "guarda": {
      const p = paint(C); box(g, 1.2, 1.88, .6, p, 0, .08, 0, .02); box(g, 1.24, .05, .63, paint(shade(C, -.08)), 0, 1.96, 0, .012); box(g, 1.14, .08, .56, paint(shade(C, -.15)), 0, 0, 0);
      for (const s of [-1, 1]) { box(g, .57, 1.8, .02, paint(shade(C, .04)), s * .29, .12, .3, .01); box(g, .45, 1.6, .01, paint(shade(C, -.03)), s * .29, .22, .31, .01); box(g, .02, .38, .03, metal(BRASS), s * .04, .9, .33, .008); }
      box(g, .5, .2, .4, fabric("#d9b98c"), .2, 2.01, 0, .03); box(g, .36, .14, .3, fabric("#7b8fb0"), -.3, 2.01, 0, .03);
      break;
    }
    case "rack": {
      const w = wood(C); box(g, 1.5, .36, .45, w, 0, .12, 0, .02); box(g, 1.52, .03, .46, w, 0, .47, 0, .01); legs(g, 1.4, .36, .12, wood(shade(C, -.1)), .018, .04, .08);
      for (const s of [-1, 1]) { box(g, .46, .3, .02, paint(mix(C, CREAM, .3)), s * .5, .15, .225, .01); for (let i = 0; i < 12; i++) box(g, .012, .28, .01, wood(shade(C, -.08)), s * .5 - .21 + i * .038, .16, .235); }
      box(g, .5, .3, .02, mat(INK), 0, .15, -.18); box(g, .3, .05, .2, plastic(INK), 0, .16, .0, .012); box(g, .05, .01, .01, glow("#3ccf7a", 1.4), .1, .19, .1);
      books(g, -.18, .2, .31, 0, .22, 15, .13);
      break;
    }
    case "mesinha": {
      const w = wood(C); box(g, .9, .04, .6, w, 0, .4, 0, .02); box(g, .8, .02, .5, w, 0, .14, 0, .008); legs(g, .9, .6, .4, w, .022, .06, .04);
      box(g, .26, .025, .18, paint("#2aabee"), -.18, .162, 0, .004); box(g, .24, .02, .17, paint("#ffb21d"), -.18, .187, .01, .004);
      cyl(g, .04, .035, .08, ceramic("#ff5d8f"), .2, .44, .08, 18); torus(g, .022, .006, ceramic("#ff5d8f"), .245, .48, .08);
      break;
    }
    case "bau": {
      const w = wood(C); box(g, .9, .38, .5, w, 0, .02, 0, .02); box(g, .92, .1, .52, w, 0, .4, 0, .04);
      for (const s of [-1, 1]) { box(g, .04, .5, .54, metal(INK), s * .3, .01, 0, .006); }
      box(g, .1, .12, .02, metal(BRASS), 0, .3, .26, .01); for (const s of [-1, 1]) torus(g, .04, .008, metal(INK), s * .46, .3, 0).rotation.y = PI / 2;
      break;
    }
    /* ---------------- conforto ---------------- */
    case "sofa": {
      const f = (k = 0) => fabric(shade(C, k));
      box(g, 1.9, .26, .85, f(-.05), 0, .1, 0, .06); legs(g, 1.8, .75, .1, wood(WALNUT), .02, .05, .05);
      for (const s of [-1, 1]) { pillow(g, .8, .16, .64, C, s * .41, .34, .09); box(g, .2, .42, .85, f(-.03), s * .85, .1, 0, .09); pillow(g, .8, .44, .2, shade(C, .03), s * .41, .4, -.3).rotation.x = -.1; }
      box(g, 1.9, .55, .14, f(-.06), 0, .3, -.36, .06);
      rot(pillow(g, .4, .36, .12, "#ffb21d", -.55, .46, -.14), -.2, .15, .1); rot(pillow(g, .38, .34, .12, "#2f5d62", .58, .46, -.14), -.2, -.2, -.1);
      rot(box(g, .5, .02, .9, fabric("#c2563b"), .55, .5, .02, .01), 0, 0, 0);
      break;
    }
    case "sofa-retro": {
      const w = wood(WALNUT); box(g, 1.7, .1, .7, w, 0, .26, .02, .02);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) rot(cyl(g, .02, .014, .3, w, sx * .78, 0, sz * .28, 8), -sz * .12, 0, sx * .12);
      pillow(g, 1.62, .15, .62, C, 0, .34, .04);
      const back = box(g, 1.66, .48, .14, fabric(C), 0, .42, -.3, .06); back.rotation.x = -.12;
      for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) sph(g, .015, fabric(shade(C, -.15)), -.6 + i * .3, .58 + j * .16, -.23 + j * .02);
      for (const s of [-1, 1]) { box(g, .05, .26, .62, w, s * .83, .32, .0, .015); box(g, .1, .03, .66, w, s * .83, .58, 0, .012); }
      rot(pillow(g, .34, .32, .1, "#ff9ab8", .5, .5, -.14), -.2, -.2, -.1);
      break;
    }
    case "poltrona": {
      box(g, .8, .24, .78, fabric(shade(C, -.05)), 0, .12, 0, .07); legs(g, .74, .7, .12, wood(WALNUT), .02, .05, .08);
      pillow(g, .54, .15, .58, C, 0, .34, .08); rot(pillow(g, .58, .55, .2, C, 0, .36, -.28), -.16);
      for (const s of [-1, 1]) box(g, .14, .36, .76, fabric(shade(C, -.03)), s * .34, .2, 0, .07);
      rot(pillow(g, .3, .28, .1, "#f6f0e4", .08, .48, -.12), -.2, .2, .1);
      break;
    }
    case "poltrona-suspensa": {
      cyl(g, .3, .34, .05, metal(INK), 0, 0, 0, 28); tube(g, [[0, .05, -.1], [-.05, .9, -.42], [0, 1.85, -.3], [0, 2, 0], [0, 1.92, .05]], .025, metal(INK), 30);
      cyl(g, .006, .006, .3, metal(STEEL), 0, 1.62, .05, 6);
      const egg = new THREE.Group(); egg.position.set(0, .45, .05); anim(egg, "swing"); g.add(egg);
      lathe(egg, [[.02, 0], [.28, .06], [.4, .35], [.38, .7], [.24, 1.0], [.04, 1.13]], texMat("rattan", (x, s) => { x.fillStyle = RATTAN; x.fillRect(0, 0, s, s); x.fillStyle = shade(RATTAN, -.2); for (let i = 0; i < s; i += 8) for (let j = 0; j < s; j += 8) x.fillRect(i + ((j / 8) % 2) * 4, j, 4, 2); }, { side: THREE.DoubleSide }), 0, 0, 0, 30, 1.1, PI * 2 - 2.2);
      sph(egg, .3, fabric(C), 0, .18, -.02, 1, .32, 1); rot(pillow(egg, .44, .4, .16, C, 0, .32, -.22), -.25); pillow(egg, .2, .18, .08, "#ffb21d", .12, .34, -.08);
      break;
    }
    case "pufe": {
      lathe(g, [[.001, 0], [.3, 0], [.34, .05], [.35, .2], [.33, .36], [.27, .4], [.001, .41]], fabric(C), 0, 0, 0, 32);
      for (const y of [.04, .37]) rot(torus(g, .335 - (y > .1 ? .04 : 0), .012, fabric(shade(C, -.1)), 0, y, 0), PI / 2);
      sph(g, .025, fabric(shade(C, -.15)), 0, .41, 0, 1, .5, 1);
      break;
    }
    case "pufe-gota": {
      lathe(g, [[.001, 0], [.33, .01], [.4, .12], [.36, .34], [.22, .56], [.08, .66], [.001, .68]], fabric(C), 0, 0, 0, 30).scale.set(1, 1, 1.05);
      sph(g, .2, fabric(shade(C, .05)), 0, .4, .15, 1.2, .55, .9);
      break;
    }
    case "almofadao": {
      box(g, .9, .2, .9, fabric(C), 0, 0, 0, .09);
      for (const [x, z] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2], [0, 0]]) sph(g, .022, fabric(shade(C, -.15)), x, .2, z, 1, .4, 1);
      rot(pillow(g, .42, .36, .12, shade(C, .15), .1, .3, -.25), -.35);
      break;
    }
    case "almofadas-chao": {
      box(g, .7, .14, .7, fabric(C), -.22, 0, 0, .07); box(g, .6, .13, .6, fabric("#2f5d62"), .3, 0, .1, .065); box(g, .55, .12, .55, fabric(shade(C, .12)), -.2, .14, -.02, .06);
      rot(capsule(g, .09, .5, fabric("#c2563b"), .3, .09, -.32), 0, 0, PI / 2); sph(g, .015, fabric(INK), -.2, .26, -.02);
      break;
    }
    case "cesto-mantas": {
      lathe(g, [[.15, 0], [.2, .02], [.23, .4], [.24, .42], [.22, .42]], texMat("weave-basket", (x, s) => { x.fillStyle = "#c9a06a"; x.fillRect(0, 0, s, s); x.fillStyle = "#a57f4d"; for (let j = 0; j < s; j += 8) for (let i = 0; i < s; i += 16) x.fillRect(i + ((j / 8) % 2) * 8, j, 8, 4); }, { side: THREE.DoubleSide }), 0, 0, 0, 26);
      for (const s of [-1, 1]) rot(torus(g, .05, .01, mat("#a57f4d"), s * .23, .38, 0, PI), 0, PI / 2, 0);
      rot(capsule(g, .09, .2, fabric(C), -.06, .42, .02), .4, 0, .2); rot(capsule(g, .08, .2, fabric(CREAM), .08, .44, -.04), -.3, 0, -.3); rot(capsule(g, .075, .16, fabric(shade(C, .2)), .02, .4, .1), .9, .4, 0);
      break;
    }
    case "cabaninha": {
      const can = mat(C, { side: THREE.DoubleSide, roughness: .95 });
      lathe(g, [[.62, 0], [.04, 1.45]], can, 0, 0, 0, 5, .7, PI * 2 - 1.4);
      for (let i = 0; i < 5; i++) { const a = .7 + i * (PI * 2 - 1.4) / 4; tube(g, [[Math.sin(a) * .64, 0, Math.cos(a) * .64], [0, 1.45, 0], [-Math.sin(a) * .1, 1.65, -Math.cos(a) * .1]], .015, wood(OAK), 6); }
      cyl(g, .6, .6, .03, fabric("#e8c6a8"), 0, 0, 0, 30); pillow(g, .4, .14, .4, "#ff9ab8", -.1, .03, -.1); pillow(g, .34, .12, .34, "#7b8fb0", .15, .03, .05);
      for (let i = 0; i < 7; i++) { const a = -1 + i * .33; const f = cone(g, .05, .1, paint(["#ffb21d", "#ff5d8f", "#2aabee"][i % 3]), Math.sin(a) * .5, .92, Math.cos(a) * .5 + .06, 3); f.rotation.x = PI; }
      tube(g, [[-.42, 1.03, .3], [0, .98, .56], [.42, 1.03, .3]], .004, mat(INK), 10);
      break;
    }
    case "tapete": { box(g, 2.4, .02, 1.7, rug("kilim", C), 0, 0, 0, .008); for (const s of [-1, 1]) for (let i = 0; i < 24; i++) box(g, .015, .006, .06, fabric(CREAM), -1.15 + i * .1, 0, s * .88); break; }
    case "tapete-redondo": cyl(g, .8, .8, .02, rug("rings", C), 0, 0, 0, 48).castShadow = false; break;
    case "tapete-listras": { box(g, 2.2, .02, 1.4, rug("stripes", C), 0, 0, 0, .006); for (const s of [-1, 1]) for (let i = 0; i < 20; i++) box(g, .06, .006, .015, fabric(CREAM), s * 1.13, 0, -.65 + i * .07); break; }
    case "tapete-xadrez": box(g, 1.8, .02, 1.8, rug("check", C), 0, 0, 0, .006); break;
    case "tapete-nuvem": for (const [x, z, r] of [[-.45, .1, .42], [0, -.15, .5], [.45, .08, .42], [-.15, .25, .35], [.2, .25, .36], [.65, -.05, .25], [-.68, -.05, .25]]) cyl(g, r, r, .02 + r * .01, fabric(C), x, 0, z, 36).castShadow = false; break;
    case "tapete-pelo": lathe(g, [[.001, 0], [.72, 0], [.76, .02], [.74, .04], [.001, .045]], rug("shag", C), 0, 0, 0, 40).castShadow = false; break;
    /* ---------------- luzes ---------------- */
    case "abajur": {
      lathe(g, [[.06, 0], [.09, .02], [.11, .1], [.09, .2], [.04, .25], [.02, .27]], ceramic(C), 0, 0, 0, 24);
      cyl(g, .008, .008, .12, metal(BRASS), 0, .26, 0, 8); bulb(g, .03, 0, .36, 0);
      lampShade(g, [[.16, 0], [.11, .2]], "#f6efe0", 0, .3, 0); lamp(g, "#ffd9a0", 1.2, 0, .38, 0);
      break;
    }
    case "luminaria": {
      cyl(g, .17, .19, .03, metal(C), 0, 0, 0, 28); cyl(g, .012, .012, 1.45, metal(C), 0, .03, 0, 8); bulb(g, .035, 0, 1.47, 0);
      lampShade(g, [[.24, 0], [.15, .26]], "#f6efe0", 0, 1.38, 0); lamp(g, "#ffd9a0", 2, 0, 1.45, 0);
      break;
    }
    case "luminaria-arco": {
      box(g, .32, .18, .32, ceramic("#e8e1d4"), -.35, 0, 0, .03);
      tube(g, [[-.35, .18, 0], [-.3, 1.2, 0], [0, 1.9, 0], [.35, 1.95, 0], [.48, 1.6, 0]], .016, metal(C === "#f6f0e4" ? STEEL : C), 40);
      lampShade(g, [[.001, .22], [.1, .2], [.2, .06], [.22, 0]], C === "#16141f" ? "#2b2833" : C, .48, 1.38, 0).material = mat(C === "#16141f" ? "#2b2833" : C, { metalness: .5, roughness: .4, emissive: "#ffcf8a", emissiveIntensity: .05, side: THREE.DoubleSide });
      bulb(g, .04, .48, 1.42, 0); lamp(g, "#ffd9a0", 2, .48, 1.3, 0);
      break;
    }
    case "luminaria-mesa": {
      cyl(g, .08, .09, .025, plastic(C), 0, 0, 0, 24); rot(cyl(g, .01, .01, .26, metal(STEEL), -.02, .02, 0, 8), 0, 0, .35); sph(g, .018, plastic(C), -.065, .26, 0);
      rot(cyl(g, .01, .01, .24, metal(STEEL), .0, .2, 0, 8), 0, 0, -1.1); const head = cone(g, .07, .1, plastic(C), .15, .27, 0, 20); head.rotation.z = -2.6; bulb(g, .02, .17, .25, 0); lamp(g, "#ffe2b0", 1, .17, .22, 0);
      break;
    }
    case "pendente": {
      cyl(g, .05, .05, .02, metal(INK), 0, 2.98, 0, 16); cyl(g, .003, .003, .9, mat(INK), 0, 2.08, 0, 4);
      lampShade(g, [[.001, .22], [.06, .21], [.2, .06], [.23, 0]], C, 0, 1.84, 0).material = mat(C, { metalness: .55, roughness: .35, emissive: "#ffcf8a", emissiveIntensity: .05, side: THREE.DoubleSide });
      bulb(g, .045, 0, 1.88, 0); lamp(g, "#ffd9a0", 2, 0, 1.75, 0);
      break;
    }
    case "lava": {
      lathe(g, [[.07, 0], [.055, .12], [.04, .14]], metal(STEEL), 0, 0, 0, 20);
      lathe(g, [[.04, .14], [.065, .3], [.03, .44]], glass(C, .55), 0, 0, 0, 20); cone(g, .03, .06, metal(STEEL), 0, .44, 0, 16);
      for (let i = 0; i < 3; i++) anim(sph(g, .022 - i * .004, glow(C, 1.2), (i - 1) * .012, .22, 0, 1, 1.3, 1), "float", .22 + i * .06);
      lamp(g, C, .6, 0, .3, 0);
      break;
    }
    case "velas": {
      cyl(g, .15, .15, .015, metal(BRASS), 0, 0, 0, 28);
      [[-.06, .02, .16], [.06, -.03, .11], [.0, .07, .07]].forEach(([x, z, h], i) => { cyl(g, .03, .03, h, mat(i ? C : CREAM, { roughness: .6 }), x, .015, z, 16); cyl(g, .002, .002, .015, mat(INK), x, .015 + h, z, 4); anim(cone(g, .009, .03, glow("#ffb347", 2), x, .03 + h, z, 8), "flicker"); });
      lamp(g, "#ffb347", .6, 0, .25, 0);
      break;
    }
    case "arandela": {
      box(g, .12, .2, .02, metal(C), 0, -.1, 0, .008); rot(cyl(g, .01, .01, .18, metal(C), 0, -.02, .1, 8), PI / 2); bulb(g, .03, 0, .04, .19);
      lathe(g, [[.02, 0], [.08, .06], [.09, .14], [.06, .19]], glass("#fff1d6", .5), 0, -.02, .19, 22); lamp(g, "#ffd9a0", 1.2, 0, .02, .25);
      break;
    }
    /* ---------------- plantas ---------------- */
    case "vaso": {
      pot(g, .2, .38, ceramic(TERRA), 0, 0, .06); legs(g, .3, .3, .06, wood(WALNUT), .012, .02);
      const p = new THREE.Group(); anim(p, "sway"); g.add(p); const lg = leafGeo(.09, .24, .12); const r = rnd(21);
      tube(p, [[0, .42, 0], [.02, .8, 0], [-.02, 1.2, .02]], .012, wood(WALNUT), 10);
      for (let i = 0; i < 22; i++) { const y = .55 + i * .03, a = i * 2.4; leaf(p, lg, leafMat(i % 3 ? C : shade(C, -.1)), Math.sin(a) * .02, y, Math.cos(a) * .02, a, .7 + r() * .6, .9 + r() * .4); }
      break;
    }
    case "costela-adao": monstera(g, C, 1.25, ceramic("#e8e1d4")); break;
    case "espada": snake(g, C); break;
    case "palmeira": palm(g, C); break;
    case "cacto": {
      pot(g, .12, .18, ceramic(TERRA));
      const cm = texMat("cactus" + C, (x, s) => { x.fillStyle = C; x.fillRect(0, 0, s, s); x.fillStyle = shade(C, -.12); for (let i = 0; i < s; i += 16) x.fillRect(i, 0, 5, s); x.fillStyle = "#f6f0e4"; for (let i = 0; i < 60; i++) x.fillRect((i * 37) % s, (i * 53) % s, 2, 2); }, { roughness: .6 });
      const cc = new THREE.Group(); anim(cc, "sway"); g.add(cc); capsule(cc, .07, .36, cm, 0, .4, 0);
      capsule(cc, .04, .1, cm, .11, .42, 0); capsule(cc, .04, .04, cm, .08, .35, 0).rotation.z = PI / 2;
      capsule(cc, .035, .07, cm, -.1, .5, 0); capsule(cc, .035, .03, cm, -.07, .44, 0).rotation.z = PI / 2; sph(cc, .025, glow("#ff9ab8", .2), 0, .66, 0);
      break;
    }
    case "suculentas": {
      box(g, .44, .03, .22, wood(OAK), 0, 0, 0, .008);
      [[-.14, C, .06], [0, "#9fc7b0", .07], [.14, "#c9a0dc", .055]].forEach(([x, col, r]) => { pot(g, r as number, .08, ceramic(x === 0 ? CREAM : TERRA), x as number, 0, .03); succulentRosette(g, col as string, x as number, .1, 0, 1.1); });
      break;
    }
    case "bonsai": {
      box(g, .38, .07, .24, ceramic("#2f5d62"), 0, 0, 0, .015); box(g, .34, .01, .2, mat(SOIL), 0, .065, 0);
      tube(g, [[0, .07, 0], [.04, .14, 0], [-.04, .22, .01], [.02, .3, 0], [.08, .34, 0]], .022, wood(WALNUT), 14); tube(g, [[-.03, .2, 0], [-.12, .25, .02]], .012, wood(WALNUT), 6);
      const pink = C === "#ff9ab8"; [[.08, .36, 0, .1], [-.12, .28, .02, .08], [.0, .4, -.02, .08], [-.04, .33, .06, .07]].forEach(([x, y, z, r]) => sph(g, r, leafMat(C), x, y, z, 1.3, .55, 1.1));
      if (pink) for (let i = 0; i < 8; i++) sph(g, .012, mat("#fff0f6"), -.12 + i * .03, .37 + (i % 3) * .02, (i % 2) * .05);
      for (const x of [-.12, .14]) sph(g, .02, mat("#9aa0aa"), x, .075, .05, 1, .6, 1);
      break;
    }
    case "planta-pendurada": {
      torus(g, .025, .005, metal(BRASS), 0, .3, .04); const hang = new THREE.Group(); anim(hang, "swing"); hang.position.set(0, .3, .2); g.add(hang);
      for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4; tube(hang, [[0, 0, -.16], [Math.sin(a) * .06, -.25, Math.cos(a) * .06 - .02], [Math.sin(a) * .11, -.42, Math.cos(a) * .11]], .003, mat(SISAL), 8); }
      lathe(hang, [[.04, -.56], [.11, -.5], [.12, -.42]], ceramic(CREAM), 0, 0, 0, 22); cyl(hang, .11, .11, .01, mat(SOIL), 0, -.44, 0, 16);
      const lg = leafGeo(.03, .05, .02);
      for (let v = 0; v < 6; v++) { const a = v * 1.05, x0 = Math.sin(a) * .1, z0 = Math.cos(a) * .1, len = .3 + (v % 3) * .15;
        tube(hang, [[x0, -.43, z0], [x0 * 1.6, -.5, z0 * 1.6], [x0 * 1.4, -.45 - len, z0 * 1.4]], .003, mat(shade(C, -.2)), 8);
        for (let k = 0; k < 6; k++) leaf(hang, lg, leafMat(k % 2 ? C : shade(C, .08)), x0 * (1.6 - k * .04), -.5 - k * len / 6, z0 * (1.6 - k * .04), a + k, 2.2, 1); }
      break;
    }
    /* ---------------- tecnologia ---------------- */
    case "setup-gamer": {
      box(g, 1.6, .04, .75, paint(INK), 0, .71, 0, .012); for (const s of [-1, 1]) { box(g, .06, .7, .6, metal(INK), s * .74, 0, 0, .01); }
      anim(box(g, 1.5, .012, .012, glow(C, 2), 0, .7, .36), "twinkle", 1);
      monitorOn(g, .62, .38, -.2, .75, -.15, "game", .15); monitorOn(g, .5, .3, .42, .75, -.1, "code", -.5);
      box(g, .5, .02, .16, plastic(DARK), -.15, .75, .15, .008); anim(box(g, .46, .006, .13, glow(C, 1.2), -.15, .77, .15), "twinkle", 2);
      box(g, .5, .004, .3, fabric(INK), .25, .75, .16); capsule(g, .02, .03, plastic(DARK), .35, .77, .18).rotation.x = PI / 2;
      box(g, .22, .5, .48, plastic(INK), -.6, .75, -.1, .012); box(g, .005, .42, .38, glass("#9fd3ff", .25), -.49, .79, -.1);
      for (let i = 0; i < 2; i++) rot(anim(torus(g, .055, .012, glow(C, 1.6), -.49, .95 + i * .15, -.1), "spinZ"), 0, PI / 2, 0);
      cyl(g, .05, .06, .02, plastic(INK), .65, .75, .15, 16); cyl(g, .008, .008, .2, metal(STEEL), .65, .77, .15, 6); torus(g, .07, .012, plastic(DARK), .65, .97, .15, PI).rotation.y = PI / 2;
      lamp(g, C, .8, 0, .9, .1);
      break;
    }
    case "monitor": { monitorOn(g, .56, .34, 0, 0, -.06, "code", 0, C === CREAM ? "#e8e1d4" : INK); box(g, .44, .02, .14, plastic(C === "#16141f" ? DARK : "#e8e1d4"), 0, 0, .1, .008); capsule(g, .018, .03, plastic(DARK), .3, .02, .12).rotation.x = PI / 2; break; }
    case "videogame": {
      box(g, .3, .07, .22, plastic(C), 0, 0, -.04, .02); box(g, .3, .006, .005, glow("#2aabee", 1.5), 0, .045, .07); box(g, .06, .01, .01, mat(INK), .09, .03, .075);
      const k = new THREE.Group(); k.position.set(.05, .03, .12); k.rotation.y = -.3; g.add(k);
      box(k, .16, .035, .08, plastic(C === "#16141f" ? DARK : C), 0, 0, 0, .015); for (const s of [-1, 1]) capsule(k, .026, .03, plastic(C === "#16141f" ? DARK : C), s * .07, .015, .035).rotation.x = PI / 2.4;
      sph(k, .008, mat("#ff5d8f"), .045, .04, 0); sph(k, .008, mat("#2aabee"), .06, .04, -.012); cyl(k, .011, .011, .012, plastic(INK), -.04, .033, .0, 10);
      break;
    }
    case "toca-discos": {
      const w = wood(C); box(g, .75, .5, .42, w, 0, .14, 0, .015); legs(g, .68, .36, .14, wood(shade(C, -.12)), .018, .04, .05);
      for (let i = 0; i < 7; i++) box(g, .012, .3, .3, paint(BOOKC[i % BOOKC.length]), -.3 + i * .03, .17, .02);
      box(g, .32, .46, .02, paint(shade(C, .06)), .18, .16, .21, .008);
      box(g, .62, .06, .38, wood(shade(C, -.06)), 0, .64, 0, .012); cyl(g, .15, .15, .01, metal(STEEL), -.07, .7, 0, 32);
      const rec = new THREE.Group(); rec.position.set(-.07, .71, 0); anim(rec, "spin", 3.4); g.add(rec);
      cyl(rec, .145, .145, .004, mat(INK, { roughness: .25 }), 0, 0, 0, 36); cyl(rec, .05, .05, .005, paint(C === "#2b2833" ? "#ff5d8f" : "#c2563b"), 0, 0, 0, 20);
      cyl(g, .018, .018, .04, metal(STEEL), .2, .7, -.1, 10); rot(box(g, .015, .012, .22, metal(STEEL), .16, .74, -.02), 0, -.4, 0);
      box(g, .38, .38, .01, mat("#fff", { map: tex("vinyl-cover", artCircles("#ff5d8f")) }), -.2, .7, -.12).rotation.x = -.25;
      break;
    }
    case "caixas-som": {
      for (const s of [-1, 1]) {
        const sp = new THREE.Group(); sp.position.x = s * .38; g.add(sp);
        legs(sp, .2, .18, .36, metal(INK), .01, .02, .06);
        box(sp, .26, .44, .24, wood(C), 0, .36, 0, .015); box(sp, .24, .42, .005, fabric(DARK), 0, .37, .12);
        rot(lathe(sp, [[.001, .02], [.03, .015], [.08, 0], [.085, -.004]], plastic(INK), 0, .5, .125, 24), PI / 2); rot(lathe(sp, [[.001, .01], [.025, 0], [.03, -.003]], metal(STEEL), 0, .7, .125, 18), PI / 2);
      }
      break;
    }
    case "tv-tubo": {
      box(g, .6, .36, .45, wood(WALNUT), 0, 0, 0, .015); box(g, .56, .14, .02, paint(shade(WALNUT, .08)), 0, .04, .225, .006);
      box(g, .6, .46, .48, plastic(C), 0, .36, -.01, .06); box(g, .52, .38, .3, plastic(shade(C, -.08)), 0, .4, -.28, .08);
      const scr = box(g, .4, .32, .02, screen("tv", .8), -.06, .43, .235, .03); anim(scr, "screen");
      for (let i = 0; i < 2; i++) sph(g, .022, plastic(INK), .22, .62 - i * .08, .24); box(g, .07, .1, .01, fabric(INK), .22, .43, .235);
      for (const s of [-1, 1]) rot(cyl(g, .004, .004, .45, metal(STEEL), s * .08, .84, -.05, 6), 0, 0, s * -.5); sph(g, .035, plastic(INK), 0, .84, -.05, 1.4, .6, 1);
      break;
    }
    case "fliperama": {
      const p = paint(C); for (const s of [-1, 1]) rot(extrude(g, "arcade", arcadeSide, .03, p, s * .32, 0, 0), 0, -PI / 2, 0);
      box(g, .62, .86, .6, paint(INK), 0, 0, -.02); box(g, .62, .8, .3, paint(INK), 0, .94, -.18);
      rot(box(g, .62, .04, .24, paint(shade(C, -.2)), 0, .89, .22, .01), -.25);
      anim(rot(box(g, .48, .38, .02, screen("game", .9), 0, 1.0, .02, .01), -.25), "screen");
      anim(box(g, .6, .14, .02, glow(C, 1.2), 0, 1.58, .16, .01), "neon");
      cyl(g, .012, .012, .07, metal(STEEL), -.15, .92, .24, 8); sph(g, .03, plastic("#ff5d8f"), -.15, 1.0, .24);
      for (let i = 0; i < 4; i++) cyl(g, .022, .022, .02, plastic(["#ffcb3d", "#2aabee", "#3ccf7a", "#ff5d8f"][i]), .02 + (i % 2) * .07 + Math.floor(i / 2) * .07, .93 + Math.floor(i / 2) * .01, .26 - Math.floor(i / 2) * .05, 12);
      box(g, .14, .1, .01, mat("#ffcb3d", { emissive: "#ffcb3d", emissiveIntensity: .4 }), 0, .35, .29);
      lamp(g, C, .6, 0, 1.3, .4);
      break;
    }
    /* ---------------- hobbies ---------------- */
    case "cavalete": {
      const w = wood(C);
      for (const s of [-1, 1]) rot(box(g, .04, 1.6, .03, w, s * .22, 0, .05), -.08, 0, s * .1); rot(box(g, .04, 1.45, .03, w, 0, 0, -.3), .35, 0, 0);
      box(g, .55, .03, .1, w, 0, .7, .1); box(g, .55, .02, .03, w, 0, 1.3, .03);
      rot(box(g, .6, .5, .03, mat("#fff", { map: tex("art-mountain", artMountain("#2f5d62")) }), 0, .72, .07, .006), -.1);
      const pal = new THREE.Group(); pal.position.set(.18, .735, .13); g.add(pal); cyl(pal, .09, .09, .01, wood(OAK), 0, 0, 0, 20).scale.set(1.2, 1, .8);
      ["#ff5d8f", "#ffcb3d", "#2aabee", CREAM].forEach((col, i) => sph(pal, .012, mat(col, { roughness: .3 }), -.06 + i * .04, .014, .02 * (i % 2)));
      for (let i = 0; i < 3; i++) rot(cyl(g, .005, .004, .16, wood(OAK), -.15 + i * .03, .72, .12, 6), PI / 2.2, 0, .2);
      break;
    }
    case "luneta": {
      for (let i = 0; i < 3; i++) { const a = i * 2.09; rot(box(g, .03, 1.02, .03, wood(WALNUT), Math.sin(a) * .2, 0, Math.cos(a) * .2), Math.cos(a) * .2, 0, -Math.sin(a) * .2); }
      cyl(g, .05, .05, .06, metal(INK), 0, .98, 0, 12);
      const tb = new THREE.Group(); tb.position.y = 1.08; tb.rotation.x = -.5; anim(tb, "scan"); g.add(tb);
      rot(cyl(tb, .065, .055, .85, metal(C), 0, -.42, 0, 24), PI / 2); rot(cyl(tb, .075, .075, .12, metal(INK), 0, -.06, .42 - .06, 24), PI / 2);
      rot(cyl(tb, .02, .02, .12, metal(INK), 0, -.01, -.48, 12), PI / 2); rot(cyl(tb, .015, .015, .2, metal(STEEL), 0, .06, .1, 8), PI / 2);
      for (const z of [-.2, .2]) rot(torus(tb, .068, .01, metal(BRASS), 0, 0, z), 0, 0, 0);
      break;
    }
    case "guitarra": {
      for (const s of [-1, 1]) rot(box(g, .025, .5, .025, metal(INK), s * .14, 0, .08), .2, 0, s * .2); rot(box(g, .025, .7, .025, metal(INK), 0, 0, -.18), -.25, 0, 0);
      box(g, .34, .03, .06, metal(INK), 0, .28, .06, .01); torus(g, .05, .01, metal(INK), 0, .78, -.06, PI).rotation.z = PI;
      const gt = new THREE.Group(); gt.position.set(0, .55, .02); gt.rotation.x = -.22; g.add(gt);
      extrude(gt, "guitar", guitarShape, .045, paint(C), 0, 0, 0); extrude(gt, "guitar-pg", () => { const s = new THREE.Shape(); s.moveTo(-.1, -.12); s.lineTo(.04, -.17); s.lineTo(.11, -.02); s.lineTo(.02, .1); s.lineTo(-.08, .02); s.lineTo(-.1, -.12); return s; }, .004, plastic(C === CREAM ? INK : CREAM), 0, 0, .027, .001);
      box(gt, .05, .55, .025, wood(OAK), 0, .1, 0, .006); box(gt, .044, .5, .006, wood(WALNUT), 0, .14, .015); box(gt, .075, .14, .02, paint(C), 0, .64, 0, .01);
      for (let i = 0; i < 6; i++) { cyl(gt, .006, .006, .02, metal(STEEL), (i % 2 ? .045 : -.045), .67 + Math.floor(i / 2) * .035, 0, 6).rotation.z = PI / 2; box(gt, .002, .62, .002, metal(STEEL), -.012 + i * .005, -.13, .03); }
      for (let i = 0; i < 2; i++) box(gt, .07, .022, .01, plastic(INK), 0, -.05 + i * .08, .028); box(gt, .07, .015, .01, metal(STEEL), 0, -.15, .028);
      for (let i = 0; i < 3; i++) cyl(gt, .012, .012, .015, plastic(INK), .08 + i * .02, -.12 - i * .025, .025, 10).rotation.x = PI / 2;
      break;
    }
    case "teclado": {
      for (const s of [-1, 1]) { rot(box(g, .03, .78, .03, metal(INK), s * .42, 0, 0), .5, 0, 0); rot(box(g, .03, .78, .03, metal(INK), s * .42, 0, 0), -.5, 0, 0); }
      box(g, 1.15, .08, .34, plastic(C), 0, .68, 0, .02);
      const keys = texMat("piano-keys", (x, s) => { x.fillStyle = "#f8f6f0"; x.fillRect(0, 0, s, s); x.fillStyle = "#b9b4aa"; for (let i = 0; i <= 36; i++) x.fillRect(i * s / 36, 0, 1, s); });
      box(g, 1.02, .02, .14, keys, 0, .755, .08, .002);
      const bk = [1, 2, 4, 5, 6]; for (let o = 0; o < 5; o++) for (const k of bk) box(g, .016, .018, .085, plastic(INK), -.51 + (o * 7 + k) * (1.02 / 36), .77, .055, .003);
      box(g, .3, .02, .05, glass("#7fd3ff", .8), .2, .755, -.08); for (let i = 0; i < 6; i++) cyl(g, .012, .012, .012, plastic(i % 2 ? INK : "#ff5d8f"), -.4 + i * .05, .755, -.08, 10);
      rot(box(g, .5, .3, .01, paint(CREAM), -.2, .76, -.12), -.3); box(g, .44, .24, .005, mat("#fff", { map: tex("score", (x, s) => { x.fillStyle = "#fffdf6"; x.fillRect(0, 0, s, s); x.fillStyle = INK; for (let l = 0; l < 4; l++) for (let k = 0; k < 5; k++) x.fillRect(10, 30 + l * 56 + k * 6, s - 20, 1); for (let i = 0; i < 30; i++) disc(x, 20 + (i * 29) % (s - 40), 30 + Math.floor(i / 8) * 56 + (i * 7) % 24, 3); }) }), -.2, .78, -.11).rotation.x = -.3;
      break;
    }
    case "bateria": {
      const pad = (x: number, y: number, z: number, r: number, tilt: number) => { const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.x = tilt; g.add(p); cyl(p, r, r, .04, plastic(INK), 0, 0, 0, 24); cyl(p, r * .85, r * .85, .005, fabric(DARK), 0, .04, 0, 24); rot(torus(p, r, .008, paint(C), 0, .04, 0), PI / 2); };
      box(g, .9, .03, .03, metal(STEEL), 0, .62, -.1); for (const s of [-1, 1]) cyl(g, .015, .015, .9, metal(STEEL), s * .45, 0, -.1, 8);
      pad(-.18, .66, .05, .12, .3); pad(.15, .66, .05, .12, .3); pad(.36, .55, .2, .14, .25); pad(-.36, .55, .2, .14, .25);
      pad(-.46, .9, -.05, .16, .4); pad(.42, .95, -.08, .17, .4); box(g, .22, .3, .2, plastic(INK), 0, 0, .1, .02); cyl(g, .09, .09, .02, fabric(DARK), 0, .15, .21, 20).rotation.x = PI / 2;
      cyl(g, .16, .16, .06, fabric(C), .1, .45, .55, 20); cyl(g, .025, .025, .45, metal(STEEL), .1, 0, .55, 8); cyl(g, .18, .2, .02, metal(INK), .1, 0, .55, 20);
      box(g, .22, .1, .14, plastic(INK), -.55, .7, -.15, .01); box(g, .12, .05, .005, glow("#3ccf7a", .9), -.55, .75, -.08);
      break;
    }
    case "globo-chao": {
      for (let i = 0; i < 3; i++) { const a = i * 2.09; rot(box(g, .035, .5, .035, wood(WALNUT), Math.sin(a) * .18, 0, Math.cos(a) * .18), Math.cos(a) * .22, 0, -Math.sin(a) * .22); }
      rot(torus(g, .27, .02, wood(WALNUT), 0, .52, 0), PI / 2); const gl = new THREE.Group(); gl.position.y = .72; gl.rotation.z = .41; g.add(gl);
      rot(torus(gl, .26, .008, metal(BRASS), 0, 0, 0, PI * 1.6), 0, PI / 2, -PI * .3); anim(sph(gl, .24, mat("#fff", { map: tex("earth" + C, earth), roughness: .45 }), 0, 0, 0), "spin", .3);
      break;
    }
    case "microscopio": {
      box(g, .16, .025, .2, paint(C), 0, 0, 0, .01); tube(g, [[0, .02, -.07], [0, .12, -.08], [0, .22, -.04], [.0, .28, .0]], .018, paint(C), 12);
      box(g, .12, .01, .1, metal(INK), 0, .1, .02); cyl(g, .02, .02, .03, metal(STEEL), 0, .06, .02, 12);
      rot(cyl(g, .018, .018, .14, metal(INK), 0, .23, .02, 14), -.4); rot(cyl(g, .012, .012, .06, metal(INK), 0, .35, -.03, 10), -.4); cyl(g, .025, .02, .03, metal(STEEL), 0, .19, .04, 12);
      for (const s of [-1, 1]) rot(cyl(g, .02, .02, .015, metal(STEEL), s * .03, .13, -.06, 12), 0, 0, PI / 2);
      box(g, .04, .002, .03, glass("#cfe9ff", .6), 0, .112, .02);
      break;
    }
    /* ---------------- pets ---------------- */
    case "gato": {
      const cat = new THREE.Group(); anim(cat, "breathe"); g.add(cat); const fur = mat(C, { roughness: .9 }), pink = mat("#ff9ab8");
      sph(cat, .16, fur, 0, .14, -.02, 1, .9, 1.3); sph(cat, .1, fur, 0, .3, .12, 1.05, .95, 1);
      for (const s of [-1, 1]) { rot(cone(cat, .04, .07, fur, s * .055, .36, .12, 4), 0, 0, s * -.2); rot(cone(cat, .022, .04, pink, s * .055, .37, .13, 4), 0, 0, s * -.2); sph(cat, .016, mat(C === "#16141f" ? "#ffcb3d" : "#3ccf7a", { roughness: .2 }), s * .038, .32, .205, 1, 1.2, .6); sph(cat, .045, fur, s * .06, .04, .13, 1, .6, 1.4); }
      sph(cat, .012, pink, 0, .295, .215); sph(cat, .05, mat(C === CREAM ? "#f0d8c0" : shade(C, .08)), 0, .26, .17, 1, .7, .6);
      const tail = new THREE.Group(); tail.position.set(0, .08, -.2); anim(tail, "wag"); cat.add(tail); tube(tail, [[0, 0, 0], [.12, .02, -.06], [.2, .12, -.02], [.18, .22, .04]], .025, fur, 14);
      break;
    }
    case "cachorro": {
      lathe(g, [[.001, 0], [.4, 0], [.44, .06], [.42, .16], [.36, .17], [.33, .07], [.001, .07]], fabric(C === "#16141f" ? "#7b8fb0" : "#c2563b"), 0, 0, 0, 32);
      const dog = new THREE.Group(); anim(dog, "breathe"); g.add(dog); const fur = mat(C, { roughness: .9 });
      sph(dog, .2, fur, 0, .17, -.02, 1.2, .7, 1); sph(dog, .11, fur, .14, .24, .14); sph(dog, .06, fur, .2, .21, .22, 1, .8, 1.2); sph(dog, .02, mat(INK), .22, .23, .29);
      for (const s of [-1, 1]) { rot(sph(dog, .06, mat(shade(C, -.15)), .14 + s * .08, .27, .1, .4, 1, .8), 0, 0, s * .4); sph(dog, .012, mat(INK), .14 + s * .04, .28, .23); }
      for (const s of [-1, 1]) capsule(dog, .035, .08, fur, s * .1 + .05, .08, .2).rotation.x = PI / 2;
      const tail = new THREE.Group(); tail.position.set(-.22, .16, -.1); anim(tail, "wag"); dog.add(tail); tube(tail, [[0, 0, 0], [-.08, .06, .02], [-.12, .03, .08]], .02, fur, 8);
      break;
    }
    case "aquario-redondo": {
      legs(g, .36, .36, .55, wood(WALNUT), .018, .04, .03); cyl(g, .2, .2, .04, wood(WALNUT), 0, .55, 0, 24);
      lathe(g, [[.08, .59], [.18, .65], [.22, .78], [.18, .93], [.14, .96]], glass("#cfefff", .28), 0, 0, 0, 28);
      lathe(g, [[.08, .6], [.18, .66], [.215, .78], [.19, .88]], mat("#4fb3e8", { transparent: true, opacity: .35, depthWrite: false }), 0, 0, 0, 28);
      cyl(g, .12, .14, .03, mat("#e8d6a8"), 0, .59, 0, 20); for (let i = 0; i < 3; i++) leaf(g, leafGeo(.02, .16, .05), leafMat("#3ccf7a"), -.05 + i * .04, .61, -.04, i, .2);
      const f = new THREE.Group(); f.position.y = .76; anim(f, "swim"); g.add(f); sph(f, .03, glow(C, .15), 0, 0, 0, 1.5, 1, .6); rot(cone(f, .025, .04, mat(C), -.06, -.02, 0, 6), 0, 0, PI / 2);
      break;
    }
    case "gaiola": {
      cyl(g, .025, .025, 1.15, metal(INK), 0, 0, 0, 10); for (let i = 0; i < 3; i++) { const a = i * 2.09; rot(box(g, .025, .25, .025, metal(INK), Math.sin(a) * .12, 0, Math.cos(a) * .12), Math.cos(a) * .7, 0, -Math.sin(a) * .7); }
      tube(g, [[0, 1.15, 0], [0, 1.3, .1], [0, 1.25, .2]], .012, metal(INK), 10);
      const cage = new THREE.Group(); cage.position.set(0, .7, .2); g.add(cage);
      cyl(cage, .2, .2, .03, metal(BRASS), 0, 0, 0, 24); for (let i = 0; i < 16; i++) { const a = i * PI / 8; cyl(cage, .004, .004, .3, metal(BRASS), Math.sin(a) * .19, .03, Math.cos(a) * .19, 4); }
      for (let i = 0; i < 4; i++) rot(torus(cage, .19, .004, metal(BRASS), 0, .33, 0, PI, 16), 0, i * PI / 4, 0); rot(torus(cage, .19, .006, metal(BRASS), 0, .18, 0), PI / 2);
      cyl(cage, .004, .004, .3, wood(OAK), 0, .14, 0, 6).rotation.z = PI / 2;
      const b = new THREE.Group(); b.position.y = .16; anim(b, "hop"); b.userData.hopY = .16; cage.add(b); sph(b, .045, mat(C), 0, .03, 0, 1.2, 1, 1); sph(b, .032, mat(C), .04, .07, 0); rot(cone(b, .01, .025, mat("#ffb21d"), .075, .065, 0, 6), 0, 0, -PI / 2); sph(b, .006, mat(INK), .055, .08, .022);
      break;
    }
    case "arranhador": {
      const plat = fabric(C); box(g, .6, .05, .6, plat, 0, 0, 0, .02);
      const sis = texMat("sisal", (x, s) => { x.fillStyle = SISAL; x.fillRect(0, 0, s, s); x.fillStyle = shade(SISAL, -.15); for (let j = 0; j < s; j += 4) x.fillRect(0, j, s, 1); });
      cyl(g, .05, .05, .5, sis, -.15, .05, -.12, 16); cyl(g, .05, .05, .85, sis, .16, .05, .1, 16);
      box(g, .4, .04, .36, plat, -.08, .55, -.08, .02); box(g, .36, .04, .34, plat, .12, .9, .1, .02);
      lathe(g, [[.001, 0], [.16, 0], [.18, .06], [.15, .08], [.13, .03], [.001, .03]], plat, .12, .94, .1, 24);
      const toy = new THREE.Group(); toy.position.set(-.25, .55, .05); anim(toy, "swing"); g.add(toy); cyl(toy, .002, .002, .2, mat(INK), 0, -.2, 0, 4); sph(toy, .03, fabric("#ff5d8f"), 0, -.22, 0);
      break;
    }
    /* ---------------- decoração ---------------- */
    case "caixas": {
      [[.38, .07, .28, C, 0], [.34, .06, .25, CREAM, .2], [.36, .08, .27, "#2aabee", -.15], [.3, .06, .22, "#ffb21d", .35]].reduce((y, [w, h, d, col, ry]) => {
        const b = new THREE.Group(); b.position.y = y as number; b.rotation.y = ry as number; g.add(b);
        box(b, w as number, h as number, d as number, paint(col as string), 0, 0, 0, .006); box(b, (w as number) - .02, (h as number) - .016, (d as number) + .002, paint(CREAM), .01, .008, 0, .002);
        return (y as number) + (h as number);
      }, 0);
      break;
    }
    case "globo": {
      cyl(g, .09, .11, .03, wood(WALNUT), 0, 0, 0, 20); cyl(g, .012, .012, .07, metal(BRASS), 0, .03, 0, 8);
      const gl = new THREE.Group(); gl.position.y = .24; gl.rotation.z = .41; g.add(gl); rot(torus(gl, .16, .006, metal(BRASS), 0, 0, 0, PI * 1.5), 0, PI / 2, -PI * .25);
      anim(sph(gl, .15, mat("#fff", { map: tex("earth" + C, earth), roughness: .45 }), 0, 0, 0), "spin", .4);
      break;
    }
    case "vaso-chao": {
      lathe(g, [[.1, 0], [.15, .1], [.17, .3], [.12, .55], [.07, .66], [.08, .7]], ceramic(C), 0, 0, 0, 28);
      const p = new THREE.Group(); anim(p, "sway"); g.add(p); const r = rnd(4);
      for (let i = 0; i < 9; i++) { const a = i * 2.4, tilt = .1 + r() * .35, h = 1.15 + r() * .4; const tx = Math.sin(a) * tilt * .9, tz = Math.cos(a) * tilt * .9;
        tube(p, [[0, .62, 0], [tx * .5, (h + .62) / 2, tz * .5], [tx, h, tz]], .004, mat("#b49a6a"), 8);
        rot(capsule(p, .035, .22, mat("#efe0c0", { roughness: 1 }), tx * 1.05, h + .1, tz * 1.05), tz * .6, 0, -tx * .6); }
      break;
    }
    case "caixotes": {
      const crate = (x: number, y: number, z: number, ry: number) => { const c0 = new THREE.Group(); c0.position.set(x, y, z); c0.rotation.y = ry; g.add(c0);
        for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { box(c0, .4, .06, .02, wood(C), 0, .02 + i * .095, s * .14, .005); box(c0, .02, .06, .28, wood(C), s * .19, .02 + i * .095, 0, .005); }
        box(c0, .38, .015, .26, wood(shade(C, -.1)), 0, .005, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(c0, .025, .29, .025, wood(shade(C, -.08)), sx * .18, 0, sz * .13); };
      crate(-.08, 0, 0, 0); crate(.1, 0, .03, .1); crate(0, .3, 0, -.08); books(g, -.15, .12, .32, 0, .2, 30, .18);
      break;
    }
    case "cestos": {
      const bm = (col: string) => texMat("basket" + col, (x, s) => { x.fillStyle = col; x.fillRect(0, 0, s, s); x.fillStyle = shade(col, -.15); for (let j = 0; j < s; j += 8) for (let i = 0; i < s; i += 16) x.fillRect(i + ((j / 8) % 2) * 8, j, 8, 4); }, { side: THREE.DoubleSide });
      lathe(g, [[.13, 0], [.17, .02], [.19, .36], [.2, .38], [.185, .38]], bm(C), -.18, 0, 0, 24); lathe(g, [[.1, 0], [.13, .02], [.15, .24], [.155, .25], [.14, .25]], bm("#d9b98c"), .2, 0, .05, 22);
      for (const s of [-1, 1]) rot(torus(g, .035, .008, mat(INK), -.18 + s * .19, .33, 0, PI), 0, PI / 2, 0);
      rot(capsule(g, .07, .15, fabric("#e8e1d4"), -.18, .4, 0), .5, 0, .3); sph(g, .07, fabric("#ff9ab8"), .2, .27, .05, 1, .6, 1);
      break;
    }
    case "caixas-org": {
      [[.46, .2, .36, C, 0], [.42, .18, .34, shade(C, -.08), .25]].forEach(([w, h, d, col, y], i) => { box(g, w as number, h as number, d as number, fabric(col as string), 0, (y as number) - i * .03 + i * .0, 0, .025); box(g, .1, .05, .005, metal(BRASS), 0, (y as number) + (h as number) * .45 - i * .03, (d as number) / 2 + .003); box(g, .08, .035, .006, paint(CREAM), 0, (y as number) + (h as number) * .45 - i * .03 + .007, (d as number) / 2 + .005); });
      box(g, .32, .14, .26, fabric("#e8e1d4"), .02, .4, 0, .02); box(g, .1, .02, .01, mat(INK), .02, .5, .13);
      break;
    }
    /* ---------------- parede ---------------- */
    case "janela": {
      const fr = paint(C); box(g, 1.3, 1.2, .02, sky(mood), 0, -.6, .01);
      for (const xx of [-.68, 0, .68]) box(g, .06, 1.32, .08, fr, xx, -.66, .03, .01); for (const yy of [-.66, -.08, .6]) box(g, 1.42, .06, .08, fr, 0, yy, .03, .01);
      box(g, 1.55, .05, .2, wood(OAK), 0, -.72, .08, .01); pot(g, .06, .1, ceramic(TERRA), .45, .12, -.67); succulentRosette(g, "#7bd389", .45, -.58, .12);
      box(g, 2.1, .03, .03, metal(BRASS), 0, .78, .14); for (const s of [-1, 1]) sph(g, .03, metal(BRASS), s * 1.06, .795, .14);
      for (const s of [-1, 1]) { const cur = new THREE.Group(); cur.position.set(s * .92, .76, .14); anim(cur, "sway"); g.add(cur); for (let i = 0; i < 5; i++) capsule(cur, .045, 1.75, fabric(i % 2 ? "#e8dcc8" : "#f2e8d6"), (i - 2) * .06, -.92, (i % 2) * .02); }
      break;
    }
    case "janela-arco": {
      flatShape(g, .9, 1.4, sky(mood));
      extrude(g, "arch-frame", archFrame(.9, 1.4, .07), .08, paint(C), 0, -.75, .04, .005);
      box(g, .05, 1.4, .05, paint(C), 0, -.72, .04); box(g, .9, .05, .05, paint(C), 0, -.05, .04); box(g, 1.1, .05, .2, wood(OAK), 0, -.8, .09, .01);
      pot(g, .05, .09, ceramic(CREAM), -.3, .12, -.75); succulentRosette(g, "#9fc7b0", -.3, -.66, .12, .9);
      break;
    }
    case "quadro": { box(g, 1.24, .94, .05, wood(C === "#e0a458" ? OAK : shade(C, -.3)), 0, -.47, 0, .008); box(g, 1.12, .82, .02, mat("#fff", { map: tex("art-abs" + C, artAbstract(C)), roughness: .7 }), 0, -.41, .045); break; }
    case "galeria": {
      const fm = paint(C); const frames: [number, number, number, number, Draw, string][] = [[-.45, .05, .4, .5, artMountain("#2f5d62"), "m1"], [.05, .12, .45, .34, artAbstract("#c2563b"), "a1"], [.05, -.32, .3, .36, artPlant, "p1"], [.45, -.05, .26, .34, artCircles("#ff5d8f"), "c1"], [-.45, -.42, .32, .24, artAbstract("#2aabee"), "a2"]];
      for (const [x, y, w, h, d, k] of frames) { box(g, w, h, .03, fm, x, y - h / 2, 0, .004); box(g, w - .05, h - .05, .01, paint(CREAM), x, y - h / 2 + .025, .03); box(g, w - .1, h - .1, .005, mat("#fff", { map: tex("gal-" + k, d) }), x, y - h / 2 + .05, .04); }
      break;
    }
    case "poster": {
      box(g, .6, .85, .006, mat("#fff", { map: tex("poster" + C, (x, s) => { x.fillStyle = C; x.fillRect(0, 0, s, s); x.fillStyle = CREAM; disc(x, s / 2, s * .4, s * .24); x.fillStyle = shade(C, -.2); disc(x, s / 2, s * .4, s * .14); x.fillStyle = INK; x.fillRect(s * .2, s * .76, s * .6, s * .05); x.fillRect(s * .3, s * .84, s * .4, s * .03); }) }), 0, -.42, .005);
      for (const [x, y] of [[-.27, -.02], [.27, -.02], [-.27, -.82], [.27, -.82]]) rot(box(g, .08, .03, .002, mat("#f3e6b0", { transparent: true, opacity: .8 }), x, y, .01), 0, 0, x * y > 0 ? .6 : -.6);
      break;
    }
    case "poster-espaco": {
      box(g, .6, .85, .006, mat("#fff", { map: tex("space" + C, (x, s) => {
        x.fillStyle = C; x.fillRect(0, 0, s, s); const r = rnd(17); x.fillStyle = "#fff"; for (let i = 0; i < 70; i++) x.fillRect(r() * s, r() * s, r() < .2 ? 3 : 1, r() < .2 ? 3 : 1);
        x.fillStyle = "#ff8a00"; disc(x, s * .3, s * .3, s * .14); x.fillStyle = "#ffcb3d"; x.fillRect(s * .1, s * .29, s * .4, 4);
        x.fillStyle = "#b6e8ff"; disc(x, s * .74, s * .18, s * .06); x.fillStyle = CREAM; x.fillRect(s * .56, s * .5, s * .1, s * .26); x.fillStyle = "#ff5d8f"; diamond(x, s * .61, s * .48, s * .05); x.fillRect(s * .53, s * .7, s * .04, s * .07); x.fillRect(s * .65, s * .7, s * .04, s * .07); x.fillStyle = "#ffcb3d"; x.fillRect(s * .58, s * .77, s * .06, s * .06);
      }) }), 0, -.42, .005);
      box(g, .62, .87, .02, paint(INK), 0, -.435, -.005, .004);
      break;
    }
    case "mapa-mundi": { box(g, 1.34, .78, .03, wood(WALNUT), 0, -.39, 0, .006); box(g, 1.28, .72, .006, mat("#fff", { map: tex("worldmap" + C, (x, s) => { earth(x, s); x.fillStyle = C; x.globalAlpha = .55; x.fillRect(0, 0, s, s); x.globalAlpha = 1; x.fillStyle = shade(C, -.35); for (let i = 1; i < 6; i++) x.fillRect(0, i * s / 6, s, 1); for (let i = 1; i < 8; i++) x.fillRect(i * s / 8, 0, 1, s); }) }), 0, -.36, .03); for (const s of [-1, 1]) for (const y of [-.02, -.76]) sph(g, .012, metal(BRASS), s * .64, y, .04); break; }
    case "mural": {
      box(g, 1, .7, .03, wood(C === INK ? INK : WALNUT), 0, -.35, 0, .006); box(g, .94, .64, .01, texMat("cork", (x, s) => { x.fillStyle = "#c99a62"; x.fillRect(0, 0, s, s); const r = rnd(2); for (let i = 0; i < 900; i++) { x.fillStyle = r() < .5 ? "#a97a45" : "#dcb27a"; x.fillRect(r() * s, r() * s, 2, 2); } }), 0, -.32, .03);
      const notes: [number, number, number, string, number][] = [[-.3, -.1, .16, "#ffcb3d", .1], [-.05, -.15, .14, "#ff9ab8", -.08], [.25, -.08, .2, CREAM, .05], [-.25, -.42, .22, "#7fd3ff", -.04], [.12, -.45, .18, "#b6f09c", .1]];
      for (const [x, y, sz, col, r] of notes) { rot(box(g, sz, sz * .9, .004, paint(col), x, y - sz / 2, .04), 0, 0, r); sph(g, .014, plastic(["#c2563b", "#2aabee", "#3ccf7a"][Math.abs(Math.round(x * 10)) % 3]), x, y - .02, .05); }
      box(g, .14, .1, .004, mat("#fff", { map: tex("art-mtn-mini", artMountain("#c2563b")) }), .25, -.18, .046);
      break;
    }
    case "espelho": {
      rot(torus(g, .33, .035, C === INK ? metal(INK) : metal(C), 0, 0, .04), 0, 0, 0);
      rot(cyl(g, .32, .32, .01, mat("#fff", { map: tex("mirror", (x, s) => { for (let i = 0; i < 32; i++) { x.fillStyle = mix("#e8f2f8", "#9fb6c8", i / 32); x.fillRect(0, i * s / 32, s, s / 32 + 1); } x.fillStyle = "#ffffff"; x.globalAlpha = .4; for (let i = 0; i < 40; i++) x.fillRect(s * .2 + i * 2, s * .15 + i * 3, 10, 3); x.globalAlpha = 1; }), roughness: .05, metalness: .2 }), 0, -.005, .035, 40), PI / 2);
      break;
    }
    case "prateleira": wallShelf(g, 1, wood(C), 40); break;
    case "prateleira-livros": {
      box(g, 1.2, .035, .24, wood(C), 0, 0, .12, .006); for (const s of [-1, 1]) box(g, .02, .14, .02, metal(INK), s * .45, -.14, .02);
      for (const s of [-1, 1]) box(g, .02, .16, .14, metal(INK), s * .55, .035, .12, .004);
      books(g, -.53, .52, .035, .12, .18, 41, .24);
      break;
    }
    case "relogio": {
      const fr = C === CREAM ? paint(WALNUT) : paint(C); rot(torus(g, .22, .025, fr, 0, 0, .04), 0, 0, 0);
      rot(cyl(g, .21, .21, .01, paint(CREAM), 0, -.005, .035, 40), PI / 2);
      for (let i = 0; i < 12; i++) { const a = i * PI / 6; rot(box(g, .012, i % 3 ? .025 : .045, .004, paint(INK), Math.sin(a) * .17, Math.cos(a) * .17 - (i % 3 ? .0125 : .0225), .045), 0, 0, -a); }
      const hh = new THREE.Group(); hh.position.z = .05; anim(hh, "hand", .02); g.add(hh); box(hh, .018, .11, .004, paint(INK), 0, 0, 0);
      const mm = new THREE.Group(); mm.position.z = .055; anim(mm, "hand", .25); g.add(mm); box(mm, .012, .16, .004, paint(INK), 0, 0, 0);
      const ss = new THREE.Group(); ss.position.z = .06; anim(ss, "hand", 1.05); g.add(ss); box(ss, .005, .17, .003, paint("#c2563b"), 0, -.02, 0); sph(g, .014, metal(BRASS), 0, 0, .065);
      break;
    }
    case "relogio-sol": {
      for (let i = 0; i < 16; i++) { const a = i * PI / 8, l = i % 2 ? .2 : .3; rot(box(g, .012, l, .01, metal(C), Math.sin(a) * (.12 + l / 2), Math.cos(a) * (.12 + l / 2) - l / 2, .02), 0, 0, -a); sph(g, .015, metal(C), Math.sin(a) * (.12 + l), Math.cos(a) * (.12 + l), .02); }
      rot(cyl(g, .13, .13, .02, metal(C), 0, -.01, .03, 32), PI / 2); rot(cyl(g, .1, .1, .01, paint(CREAM), 0, -.005, .045, 32), PI / 2);
      const hh = new THREE.Group(); hh.position.z = .055; anim(hh, "hand", .02); g.add(hh); box(hh, .01, .06, .003, paint(INK), 0, 0, 0);
      const mm = new THREE.Group(); mm.position.z = .058; anim(mm, "hand", .25); g.add(mm); box(mm, .008, .085, .003, paint(INK), 0, 0, 0);
      break;
    }
    case "tv": {
      box(g, 1.12, .66, .04, plastic(INK), 0, -.33, .02, .012); anim(box(g, 1.06, .6, .005, screen("tv", .55), 0, -.3, .042), "screen");
      box(g, .7, .07, .08, plastic(DARK), 0, -.55, .06, .02); box(g, .68, .05, .004, fabric(INK), 0, -.54, .1);
      break;
    }
    case "luzinhas": {
      const n = 14, pts: [number, number, number][] = []; for (let i = 0; i <= 20; i++) { const k = i / 20; pts.push([-.9 + k * 1.8, -.16 * Math.sin(k * PI), .035]); }
      tube(g, pts, .003, mat("#3a3a3a"), 40);
      for (let i = 0; i < n; i++) { const k = (i + .5) / n; const b = sph(g, .028, glow(i % 2 ? C : "#fff3c4", 1.2), -.9 + k * 1.8, -.16 * Math.sin(k * PI) - .035, .04, 1, 1.25, 1); b.castShadow = false; anim(b, "twinkle", i); cyl(g, .012, .012, .02, metal(STEEL), -.9 + k * 1.8, -.16 * Math.sin(k * PI) - .02, .04, 6); }
      break;
    }
    case "bandeirinhas": {
      const pts: [number, number, number][] = []; for (let i = 0; i <= 20; i++) { const k = i / 20; pts.push([-.9 + k * 1.8, -.2 * Math.sin(k * PI), .04]); }
      tube(g, pts, .003, mat(INK), 40); const cols = [C, "#2aabee", "#ffb21d", "#3ccf7a", "#ff5d8f", CREAM];
      for (let i = 0; i < 12; i++) { const k = (i + .5) / 12; const f = flatShape(g, .13, .16, mat(cols[i % cols.length], { side: THREE.DoubleSide, roughness: .9 }), "tri"); f.position.set(-.9 + k * 1.8, -.2 * Math.sin(k * PI), .045); f.rotation.z = (k - .5) * .35; }
      break;
    }
    case "estrelas-parede": {
      const r = rnd(33); for (let i = 0; i < 14; i++) { const s = .03 + r() * .05; const st = extrude(g, "star", starShape, .2, glow(C, .5), -.55 + r() * 1.1, -.35 + r() * .5, .01, .02); st.scale.setScalar(s); anim(st, "twinkle", i); st.castShadow = false; }
      const moon = new THREE.Group(); moon.position.set(.45, .02, .02); g.add(moon); sph(moon, .09, glow(C, .6), 0, 0, 0, 1, 1, .2).castShadow = false; sph(moon, .08, paint("#2a2638"), .05, .03, .01, 1, 1, .2);
      break;
    }
    case "neon": {
      rot(box(g, .86, .42, .01, glass("#ffffff", .12), 0, -.42, .01, .02), 0, 0, 0);
      for (const s of [-1, 1]) anim(torus(g, .15, .018, glow(C, 1.6), s * .2, -.22, .04), "neon"); anim(torus(g, .06, .018, glow(C, 1.6), 0, -.18, .04, PI), "neon");
      for (const s of [-1, 1]) anim(tube(g, [[s * .35, -.18, .04], [s * .42, -.12, .04], [s * .44, -.05, .04]], .016, glow(C, 1.6), 8), "neon");
      lamp(g, C, .8, 0, -.2, .4);
      break;
    }
    case "neon-raio": { box(g, .42, .58, .01, glass("#ffffff", .12), 0, -.29, .01, .02); anim(tube(g, boltPts.map(([x, y, z]) => [x * 1.6, y * 1.2 - .02, z + .01] as [number, number, number]), .02, glow(C, 1.8), 16), "neon"); lamp(g, C, .7, 0, -.02, .4); break; }
    case "neon-planeta": {
      box(g, .8, .6, .01, glass("#ffffff", .12), 0, -.3, .01, .02); anim(torus(g, .17, .018, glow(C, 1.6), 0, 0, .045), "neon");
      const ring = torus(g, .32, .014, glow(shade(C, .15), 1.6), 0, 0, .05); ring.scale.set(1, .28, 1); ring.rotation.z = -.25; anim(ring, "neon");
      for (const [x, y] of [[-.3, .2], [.32, -.18], [.25, .22]]) sph(g, .018, glow("#ffffff", 1.4), x, y, .04);
      lamp(g, C, .8, 0, 0, .4);
      break;
    }
    /* ---------------- conquistas ---------------- */
    case "c-livro": {
      const w = wood(WALNUT); for (const s of [-1, 1]) box(g, .035, 1.1, .38, w, s * .48, 0, 0); box(g, 1, .035, .38, w, 0, 1.07, 0); box(g, .96, .06, .36, w, 0, 0, 0); box(g, .96, 1.08, .012, paint(shade(WALNUT, -.15)), 0, .02, -.18);
      for (let i = 0; i < 2; i++) box(g, .93, .025, .34, w, 0, .37 + i * .35, .01);
      books(g, -.44, .44, .06, .02, .26, 50 + C.length, .27); books(g, -.44, .1, .395, .02, .26, 51, .26); books(g, -.44, .44, .745, .02, .26, 52, .26);
      const fav = new THREE.Group(); fav.position.set(.27, .45, .1); fav.rotation.set(0, -.3, 0); g.add(fav); box(fav, .2, .26, .04, paint(C), 0, 0, 0, .006); box(fav, .19, .25, .035, paint(CREAM), .006, .005, 0); box(fav, .12, .03, .042, metal(BRASS), 0, .16, 0);
      break;
    }
    case "c-violao": {
      for (const s of [-1, 1]) rot(box(g, .025, .42, .025, wood(WALNUT), s * .14, 0, .1), .25, 0, s * .2); rot(box(g, .025, .6, .025, wood(WALNUT), 0, 0, -.14), -.3, 0, 0);
      box(g, .34, .03, .07, wood(WALNUT), 0, .26, .08, .01);
      const v = new THREE.Group(); v.position.set(0, .56, .05); v.rotation.x = -.2; g.add(v); acoustic(v, C);
      break;
    }
    case "c-telescopio": {
      for (let i = 0; i < 3; i++) { const a = i * 2.09; rot(box(g, .03, .95, .03, wood(OAK), Math.sin(a) * .2, 0, Math.cos(a) * .2), Math.cos(a) * .22, 0, -Math.sin(a) * .22); }
      cyl(g, .07, .07, .04, metal(INK), 0, .92, 0, 16); box(g, .2, .02, .2, wood(OAK), 0, .5, 0).rotation.y = PI / 4;
      const tb = new THREE.Group(); tb.position.y = 1.0; tb.rotation.x = -.55; anim(tb, "scan"); g.add(tb);
      rot(cyl(tb, .08, .065, .8, paint(C), 0, -.4, 0, 28), PI / 2); rot(cyl(tb, .095, .095, .16, paint(C === "#8a02fc" ? CREAM : "#8a02fc"), 0, -.08, .4 - .08, 28), PI / 2);
      rot(cyl(tb, .02, .02, .12, metal(INK), 0, .02, -.44, 12), PI / 2); rot(cyl(tb, .012, .012, .16, metal(INK), 0, .1, .05, 8), PI / 2); cyl(tb, .01, .01, .1, metal(INK), 0, 0, .05, 8);
      for (const z of [-.2, .15]) rot(torus(tb, .082, .012, metal(BRASS), 0, 0, z), 0, 0, 0);
      break;
    }
    case "c-computador": {
      const w = wood(WALNUT); box(g, .7, .03, .5, w, 0, .7, 0, .01); for (const s of [-1, 1]) box(g, .04, .7, .46, w, s * .32, 0, 0, .008);
      box(g, .36, .1, .32, plastic(C === INK ? "#d8d2c4" : C), 0, .73, -.04, .02); box(g, .38, .3, .3, plastic(C === INK ? "#d8d2c4" : C), 0, .83, -.06, .04); anim(box(g, .28, .2, .01, screen("code", .9), 0, .87, .095, .01), "screen");
      box(g, .36, .02, .13, plastic(shade(C === INK ? "#d8d2c4" : C, -.08)), 0, .73, .17, .008); for (let i = 0; i < 4; i++) box(g, .32, .004, .022, plastic("#bdb6a8"), 0, .75, .12 + i * .027);
      cyl(g, .03, .025, .08, ceramic(TERRA), .26, .73, .1); for (let i = 0; i < 3; i++) cyl(g, .003, .003, .1, paint(BOOKC[i]), .25 + i * .008, .79, .1, 6);
      break;
    }
    case "c-artefato": {
      box(g, .44, .78, .44, paint("#e8e1d4"), 0, 0, 0, .02); box(g, .48, .04, .48, paint("#d8d0c0"), 0, .78, 0, .01);
      lathe(g, [[.06, 0], [.11, .06], [.14, .18], [.1, .3], [.05, .34], [.055, .4], [.07, .42]], ceramic(C), 0, .82, 0, 28);
      for (const s of [-1, 1]) torus(g, .045, .009, ceramic(C), s * .11, 1.15, 0, PI * 1.2).rotation.set(0, PI / 2, s > 0 ? -.3 : PI + .3);
      for (let i = 0; i < 3; i++) rot(torus(g, .125 - i * .01, .006, ceramic(INK), 0, .93 + i * .05, 0), PI / 2);
      lathe(g, [[.2, 0], [.2, .4], [.16, .5], [.001, .54]], glass("#e8f6ff", .18), 0, .82, 0, 28);
      box(g, .2, .05, .01, metal(BRASS), 0, .55, .225);
      break;
    }
    case "c-tsuru": {
      box(g, .3, .48, .3, paint("#e8e1d4"), 0, 0, 0, .015); box(g, .34, .03, .34, paint("#d8d0c0"), 0, .48, 0, .008);
      const b = new THREE.Group(); b.position.y = .62; anim(b, "bob"); b.userData.bobY = .62; g.add(b); crane(b, C);
      break;
    }
    case "c-tabuleiro": {
      lathe(g, [[.18, 0], [.12, .04], [.05, .1], [.05, .5], [.09, .56], [.1, .58]], wood(WALNUT), 0, 0, 0, 24);
      box(g, .78, .04, .78, wood(C), 0, .58, 0, .01); box(g, .7, .006, .7, mat("#fff", { map: tex("chess", (x, s) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? "#5e3d26" : "#ead6b0"; x.fillRect(i * s / 8, j * s / 8, s / 8, s / 8); } }) }), 0, .62, 0);
      const piece = (x: number, z: number, col: string, king = false) => { lathe(g, [[.03, 0], [.03, .015], [.015, .03], [.012, king ? .09 : .06], [.022, king ? .1 : .07], [.001, king ? .1 : .07]], ceramic(col), x, .626, z, 16); sph(g, king ? .022 : .018, ceramic(col), x, .626 + (king ? .11 : .08), z); if (king) { box(g, .008, .04, .008, ceramic(col), x, .626 + .12, z); box(g, .025, .008, .008, ceramic(col), x, .626 + .145, z); } };
      piece(.13, .13, CREAM, true); piece(-.22, -.05, INK, true); piece(-.05, .22, CREAM); piece(.04, -.13, INK); piece(.22, -.22, INK); piece(-.13, .04, CREAM);
      break;
    }
    case "c-camera": {
      for (let i = 0; i < 3; i++) { const a = i * 2.09; rot(box(g, .022, 1.08, .022, metal(INK), Math.sin(a) * .17, 0, Math.cos(a) * .17), Math.cos(a) * .17, 0, -Math.sin(a) * .17); }
      cyl(g, .05, .05, .05, metal(INK), 0, 1.04, 0, 12);
      box(g, .26, .17, .12, paint(C), 0, 1.09, 0, .02); box(g, .1, .05, .08, paint(C), -.04, 1.26, 0, .015); box(g, .26, .06, .124, fabric(INK), 0, 1.12, 0, .01);
      rot(cyl(g, .065, .06, .12, metal(INK), 0, 1.115, .12, 24), PI / 2); rot(cyl(g, .05, .05, .005, glass("#7fb6ff", .7), 0, 1.115, .182, 24), PI / 2); rot(torus(g, .065, .006, metal(STEEL), 0, 1.175, .14), 0, 0, 0);
      const fl = sph(g, .018, mat("#fff", { emissive: "#fff", emissiveIntensity: 0 }), .09, 1.28, .04); anim(fl, "flash"); cyl(g, .018, .018, .02, metal(STEEL), .08, 1.26, 0, 10);
      break;
    }
    case "c-planta": monstera(g, C, 1.45, ceramic(TERRA)); break;
    case "c-trofeu": {
      box(g, .4, .86, .4, paint(INK), 0, 0, 0, .02); box(g, .44, .04, .44, paint(DARK), 0, .86, 0, .01);
      const t = new THREE.Group(); t.position.y = .9; anim(t, "spin"); g.add(t); const gold = metal(C);
      box(t, .18, .06, .18, paint(INK), 0, 0, 0, .01); lathe(t, [[.05, .06], [.02, .1], [.018, .16], [.04, .18], [.11, .24], [.12, .36], [.115, .37]], gold, 0, 0, 0, 28);
      for (const s of [-1, 1]) rot(torus(t, .055, .01, gold, s * .13, .3, 0, PI * 1.2), 0, 0, s > 0 ? -PI * .6 : PI * 1.6);
      extrude(t, "star", starShape, .2, gold, 0, .3, .12, .02).scale.setScalar(.04);
      box(t, .12, .03, .005, metal(BRASS), 0, .015, .092);
      break;
    }
    case "c-medalha": {
      const m = new THREE.Group(); anim(m, "swing"); g.add(m);
      rot(box(m, .05, .26, .006, fabric("#8a02fc"), -.045, -.25, 0), 0, 0, .3); rot(box(m, .05, .26, .006, fabric("#2aabee"), .045, -.25, 0), 0, 0, -.3);
      rot(cyl(m, .1, .1, .018, metal(C), 0, -.39, .02, 32), PI / 2); rot(cyl(m, .075, .075, .02, metal(shade(C, -.12)), 0, -.39, .021, 32), PI / 2);
      extrude(m, "star", starShape, .2, metal(C), 0, -.3, .035, .02).scale.setScalar(.045);
      break;
    }
    default: { g.userData.fallback = true; box(g, .2, .2, .2, mat("#ff00ff")); }
  }
  return g;
}

/* ---------- peças nomeadas usadas acima e pelas memórias ---------- */
/** forma plana com UV normalizado 0..1 (o céu da janela em arco não repete) */
function flatShape(g: G, w: number, h: number, m: M, k: "tri" | "arch" = "arch") {
  const geo = once("flat-" + k + key(w, h), () => {
    let s: THREE.Shape; if (k === "tri") { s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, -h); s.lineTo(-w / 2, 0); } else s = archShape(w, h)();
    const geo = new THREE.ShapeGeometry(s, 16); const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, k === "tri" ? (p.getY(i) + h) / h : p.getY(i) / h);
    return geo;
  });
  const mesh = new THREE.Mesh(geo, typeof m === "string" ? mat(m) : m); if (k === "arch") mesh.position.set(0, -.75, .015); mesh.castShadow = false; mesh.receiveShadow = true; g.add(mesh); return mesh;
}
function monitorOn(g: G, w: number, h: number, x: number, y: number, z: number, kind: string, ry: number, bezel = INK) {
  const mon = new THREE.Group(); mon.position.set(x, y, z); mon.rotation.y = ry; g.add(mon);
  box(mon, .2, .015, .14, plastic(DARK), 0, 0, 0, .006); box(mon, .04, h * .6, .03, plastic(DARK), 0, .015, -.03, .01);
  box(mon, w, h, .03, plastic(bezel), 0, .1, 0, .01); anim(box(mon, w - .03, h - .03, .004, screen(kind, .75), 0, .115, .017), "screen");
}
function monsteraMini(g: G, c: string, x: number, y: number, z: number) { const lg = leafGeo(.06, .12, .1, 2); for (let i = 0; i < 6; i++) leaf(g, lg, leafMat(i % 2 ? c : shade(c, -.06)), x, y, z, i * 1.05, .6 + (i % 3) * .2); }
function palmMini(g: G, c: string, x: number, y: number, z: number) { const lg = leafGeo(.015, .16, .1); for (let i = 0; i < 9; i++) leaf(g, lg, leafMat(c), x, y, z, i * .7, .5 + (i % 3) * .25); }
/** violão acústico detalhado (corpo em 8, boca, cavalete, trastes, tarraxas, cordas) */
export function acoustic(v: G, c: string, s = 1) {
  const g = new THREE.Group(); g.scale.setScalar(s); v.add(g);
  extrude(g, "acoustic", acousticShape, .09, wood(c), 0, 0, 0, .008); extrude(g, "acoustic-top", acousticShape, .004, wood(mix(c, "#f3d9a8", .35)), 0, 0, .048, .001).scale.set(.97, .97, 1);
  rot(torus(g, .052, .006, wood(WALNUT), 0, .07, .052), 0, 0, 0); rot(cyl(g, .045, .045, .004, mat(INK), 0, .068, .05, 24), PI / 2);
  box(g, .12, .02, .01, wood(INK), 0, -.15, .054, .004);
  box(g, .05, .5, .025, wood(OAK), 0, .2, .02, .006); box(g, .046, .46, .006, wood(INK), 0, .22, .036);
  for (let i = 0; i < 10; i++) box(g, .046, .002, .003, metal(STEEL), 0, .24 + i * .042, .04);
  box(g, .08, .14, .025, wood(WALNUT), 0, .7, .02, .01);
  for (let i = 0; i < 6; i++) { const sd = i % 2 ? 1 : -1; cyl(g, .007, .007, .025, metal(STEEL), sd * .052, .66 + Math.floor(i / 2) * .04, .02, 6).rotation.z = PI / 2; }
  for (let i = 0; i < 6; i++) box(g, .0015, .84, .0015, metal("#e8e1d4"), -.0125 + i * .005, -.15 + .0, .042);
}
/** tsuru de papel facetado */
export function crane(b: G, c: string, s = 1) {
  const p = mat(c, { flatShading: true, side: THREE.DoubleSide, roughness: .7 }), q = mat(shade(c, -.06), { flatShading: true, side: THREE.DoubleSide, roughness: .7 });
  const g = new THREE.Group(); g.scale.setScalar(s); b.add(g);
  rot(cone(g, .05, .16, p, 0, -.08, 0, 4), 0, 0, PI / 2); rot(cone(g, .012, .16, p, .1, .0, 0, 3), 0, 0, -.6); rot(cone(g, .012, .16, p, -.1, .0, 0, 3), 0, 0, .7);
  rot(cone(g, .01, .04, p, .16, .08, 0, 3), 0, 0, -2.2);
  for (const sd of [-1, 1]) { const w = new THREE.Group(); w.position.set(0, .02, sd * .02); w.rotation.x = sd * 1.0; anim(w, "flap", sd); g.add(w); rot(cone(w, .06, .2, q, 0, 0, 0, 3), 0, 0, 0).scale.set(1, 1, .15); }
}
