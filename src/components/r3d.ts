import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export type G = THREE.Group;
type C = string | THREE.Material;
type V3 = [number, number, number];

const memo = new Map<string, unknown>();
const shared = new WeakSet<object>();
/** cache por chave: objetos repetidos compartilham geometria, material e textura (menos memória e GPU) */
export const once = <T>(k: string, f: () => T): T => { if (!memo.has(k)) { const v = f(); memo.set(k, v); if (v && typeof v === "object") shared.add(v); } return memo.get(k) as T; };
export const key = (...n: number[]) => n.map((v) => Math.round(v * 1000)).join(",");
export const rot = <T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
export const anim = <T extends THREE.Object3D>(o: T, k: string, v: unknown = true) => { o.userData[k] = v; return o; };

/** libera só o que é do objeto: geometria/material/textura do cache (once) continuam vivos para os outros objetos e renderizadores */
export function disposeTree(root: THREE.Object3D) {
  const seen = new Set<object>();
  const free = (r: { dispose(): void } | null | undefined) => { if (r && !shared.has(r) && !seen.has(r)) { seen.add(r); r.dispose(); } };
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    free(m.geometry);
    for (const mm of (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[]) {
      if (shared.has(mm)) continue; free(mm.map); free(mm.emissiveMap); free(mm);
    }
  });
  root.removeFromParent();
}

export const mat = (c: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => {
  const make = () => new THREE.MeshStandardMaterial({ color: c, roughness: .8, metalness: 0, ...o });
  // emissivos são animados um a um no tick, e texturas não viram chave: esses ficam fora do cache
  return o.emissive !== undefined || Object.values(o).some((v) => v !== null && typeof v === "object") ? make() : once("m" + c + JSON.stringify(o), make);
};
const asMat = (c: C) => (typeof c === "string" ? mat(c) : c);
function put(g: G, geo: THREE.BufferGeometry, c: C, x: number, y: number, z: number) { const m = new THREE.Mesh(geo, asMat(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; }

/** caixa com cantos arredondados; r opcional deixa mais "fofo" (almofadas, colchões) */
export function box(g: G, w: number, h: number, d: number, c: C, x = 0, y = 0, z = 0, r?: number) {
  const rr = r === undefined ? Math.min(.03, w / 4, h / 4, d / 4) : Math.max(0, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001));
  return put(g, once("b" + key(w, h, d, rr), () => (rr > .006 ? new RoundedBoxGeometry(w, h, d, rr > .04 ? 4 : 2, rr) : new THREE.BoxGeometry(w, h, d))), c, x, y + h / 2, z);
}
export function cyl(g: G, rt: number, rb: number, h: number, c: C, x = 0, y = 0, z = 0, seg = 20) {
  return put(g, once("c" + key(rt, rb, h, seg), () => new THREE.CylinderGeometry(rt, rb, h, seg)), c, x, y + h / 2, z);
}
export function sph(g: G, r: number, c: C, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = put(g, once("s" + key(r), () => new THREE.SphereGeometry(r, 20, 14)), c, x, y, z); m.scale.set(sx, sy, sz); return m;
}
export function torus(g: G, r: number, t: number, c: C, x = 0, y = 0, z = 0, arc = Math.PI * 2, seg = 32) {
  return put(g, once("t" + key(r, t, arc, seg), () => new THREE.TorusGeometry(r, t, 10, seg, arc)), c, x, y, z);
}
export function cone(g: G, r: number, h: number, c: C, x = 0, y = 0, z = 0, seg = 16) {
  return put(g, once("k" + key(r, h, seg), () => new THREE.ConeGeometry(r, h, seg)), c, x, y + h / 2, z);
}
export function capsule(g: G, r: number, l: number, c: C, x = 0, y = 0, z = 0) {
  return put(g, once("p" + key(r, l), () => new THREE.CapsuleGeometry(r, l, 4, 14)), c, x, y, z);
}
/** sólido de revolução a partir de um perfil [raio, altura] (vasos, cúpulas, bases); phi abre a peça (ex.: cadeira-ovo) */
export function lathe(g: G, pts: [number, number][], c: C, x = 0, y = 0, z = 0, seg = 28, phi0 = 0, phi = Math.PI * 2) {
  return put(g, once("l" + key(...pts.flat(), seg, phi0, phi), () => new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg, phi0, phi)), c, x, y, z);
}
/** cano/fio suave passando pelos pontos (cabos, arcos de luminária, galhos) */
export function tube(g: G, pts: V3[], r: number, c: C, seg = 24) {
  return put(g, once("u" + key(...pts.flat(), r, seg), () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 7)), c, 0, 0, 0);
}
/** folha achatada e curvada (base na origem, ponta em +y); furos = folha de costela-de-adão */
export function leafGeo(w: number, l: number, bend = .2, holes = 0) {
  return once("f" + key(w, l, bend, holes), () => {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(w * .9, l * .12, w * 1.15, l * .62, 0, l); s.bezierCurveTo(-w * 1.15, l * .62, -w * .9, l * .12, 0, 0);
    const n = holes / 2; for (let i = 0; i < holes; i++) { const sd = i % 2 ? 1 : -1, j = Math.floor(i / 2), hp = new THREE.Path(); hp.absellipse(sd * w * .52, l * (.3 + .42 * (n > 1 ? j / (n - 1) : .5)), w * .2, l * .045, 0, Math.PI * 2, false, sd * .45); s.holes.push(hp); }
    const geo = new THREE.ShapeGeometry(s, 6); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const yy = p.getY(i) / l, xx = p.getX(i) / w; p.setZ(i, bend * l * yy * yy + Math.abs(xx) * w * .22); }
    geo.computeVertexNormals(); return geo;
  });
}
/** coloca uma folha num pivô: gira em y (direção) e inclina para fora (tilt) */
export function leaf(g: G, geo: THREE.BufferGeometry, c: C, x: number, y: number, z: number, ry: number, tilt: number, s = 1) {
  const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = ry; g.add(p);
  const m = new THREE.Mesh(geo, asMat(c)); m.rotation.x = tilt; m.scale.setScalar(s); m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
}
export function leaves(g: G, c: string, y: number, n = 7, len = .5) {
  const leaf = new THREE.Group(); leaf.userData.sway = true;
  for (let i = 0; i < n; i++) {
    const l = new THREE.Mesh(once("s" + key(.5), () => new THREE.SphereGeometry(.5, 20, 14)), mat(c)); l.scale.set(.09, len, .22);
    const a = (i / n) * Math.PI * 2; l.position.set(Math.cos(a) * .12, y + len * .45, Math.sin(a) * .12); l.rotation.set(Math.sin(a) * .7, a, Math.cos(a) * .7); l.castShadow = true; leaf.add(l);
  }
  g.add(leaf); return leaf;
}
export function canvasTex(draw: (g: CanvasRenderingContext2D, s: number) => void, rep = 1, s = 256) {
  const c = document.createElement("canvas"); c.width = c.height = s; draw(c.getContext("2d")!, s);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const shade = (hex: string, k: number) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return "#" + c.getHexString(); };
export const mix = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
/** círculo feito só de fillRect (o mini-canvas do celular só entende retângulos) */
export const disc = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number, step = 2) => { for (let yy = -r; yy <= r; yy += step) { const w = Math.sqrt(Math.max(0, r * r - yy * yy)); x.fillRect(cx - w, cy + yy, w * 2, step); } };
/** textura compartilhada (cache por chave) */
export const tex = (k: string, draw: (g: CanvasRenderingContext2D, s: number) => void, rep = 1, s = 256) => once("tx-" + k, () => canvasTex(draw, rep, s));
/** material compartilhado com textura */
export const texMat = (k: string, draw: (g: CanvasRenderingContext2D, s: number) => void, o: Partial<THREE.MeshStandardMaterialParameters> = {}, s = 256) => once("tm-" + k, () => new THREE.MeshStandardMaterial({ map: tex(k, draw, 1, s), roughness: .85, ...o }));
/** gerador pseudoaleatório fixo: texturas e plantas saem iguais em todo aparelho */
export const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
/** sombra de contato suave (só fillRect): redonda ou retangular */
export const blobTex = (round: boolean) => tex("blob" + round, (x, s) => {
  x.fillStyle = "#000";
  for (let i = 0; i < 14; i++) {
    const k = 1 - i / 14; x.globalAlpha = .075;
    if (round) disc(x, s / 2, s / 2, s * .48 * k, 2);
    else { const m = s * (.04 + .44 * (1 - k)); x.fillRect(m, m, s - 2 * m, s - 2 * m); }
  }
  x.globalAlpha = 1;
}, 1, 64);
/** âncora de luz: o quarto acende um pool fixo de PointLights nessas posições (sem recompilar shader) */
export function lamp(g: G, color: string, power: number, x: number, y: number, z: number) {
  const a = new THREE.Object3D(); a.position.set(x, y, z); a.userData.lamp = { color, power }; g.add(a); return a;
}
/** forma extrudada (silhuetas: guitarra, laterais de fliperama, molduras em arco) */
export function extrude(g: G, k: string, shape: () => THREE.Shape, depth: number, c: C, x = 0, y = 0, z = 0, bevel = .006) {
  return put(g, once("e" + k + key(depth, bevel), () => { const geo = new THREE.ExtrudeGeometry(shape(), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 18 }); geo.translate(0, 0, -depth / 2); return geo; }), c, x, y, z);
}
// materiais por tipo de superfície: madeira com veio, tecido com trama, metal, cerâmica, plástico, vidro
const grain = () => once("tx-grain", () => canvasTex((x, s) => { x.fillStyle = "#fff"; x.fillRect(0, 0, s, s); for (let i = 0; i < 70; i++) { x.globalAlpha = .05 + (i % 4) * .025; x.fillStyle = i % 3 ? "#d8c6ae" : "#b39a7c"; x.fillRect(0, (i * 37) % s, s, 1 + (i % 3)); } x.globalAlpha = 1; }, 1, 128));
const weave = () => once("tx-weave", () => canvasTex((x, s) => { x.fillStyle = "#fff"; x.fillRect(0, 0, s, s); x.fillStyle = "#000"; x.globalAlpha = .05; for (let i = 0; i < s; i += 4) { x.fillRect(i, 0, 2, s); x.fillRect(0, i + 1, s, 1); } x.globalAlpha = 1; }, 1, 64));
export const wood = (c: string) => once("w" + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: .6, map: grain() }));
export const fabric = (c: string) => once("fa" + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: .97, map: weave() }));
export const paint = (c: string) => mat(c, { roughness: .5 });
export const metal = (c: string) => mat(c, { metalness: .75, roughness: .3 });
export const ceramic = (c: string) => mat(c, { roughness: .26 });
export const plastic = (c: string) => mat(c, { roughness: .42 });
export const glass = (c = "#cfe9ff", op = .3) => mat(c, { transparent: true, opacity: op, roughness: .05, metalness: .1, depthWrite: false });
export const glow = (c: string, k = 1, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => mat(c, { emissive: c, emissiveIntensity: k, ...o });
export const leafMat = (c: string) => mat(c, { roughness: .6, side: THREE.DoubleSide });

/** junta as peças estáticas de um objeto por material (centenas de peças viram poucas chamadas de desenho).
 *  Peças com userData (animadas) ficam como estão; peças dentro de um grupo animado são juntadas no espaço desse grupo. */
export function bake(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const anchorOf = (o: THREE.Object3D) => { for (let p = o.parent; p && p !== root; p = p.parent) if (Object.keys(p.userData).length) return p; return root; };
  const bins = new Map<string, { anchor: THREE.Object3D; mat: THREE.Material; list: THREE.Mesh[]; cast: boolean }>();
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || Array.isArray(m.material) || Object.keys(m.userData).length || m.children.length) return;
    const anchor = anchorOf(m); const k = anchor.uuid + m.material.uuid + m.castShadow;
    if (!bins.has(k)) bins.set(k, { anchor, mat: m.material, list: [], cast: m.castShadow }); bins.get(k)!.list.push(m);
  });
  const inv = new THREE.Matrix4(), rel = new THREE.Matrix4();
  for (const b of bins.values()) {
    if (b.list.length < 2) continue;
    inv.copy(b.anchor.matrixWorld).invert();
    const geos = b.list.map((m) => { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const n of Object.keys(g.attributes)) if (n !== "position" && n !== "normal" && n !== "uv") g.deleteAttribute(n); g.applyMatrix4(rel.multiplyMatrices(inv, m.matrixWorld)); return g; });
    const merged = geos.every((g) => g.attributes.uv && g.attributes.normal) ? mergeGeometries(geos) : null; geos.forEach((g) => g.dispose());
    if (!merged) continue;
    b.list.forEach((m) => m.removeFromParent());
    const mm = new THREE.Mesh(merged, b.mat); mm.castShadow = b.cast; mm.receiveShadow = true; b.anchor.add(mm);
  }
}
