import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export type G = THREE.Group;
export const mat = (c: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, metalness: 0, ...o });
export function box(g: G, w: number, h: number, d: number, c: string | THREE.Material, x = 0, y = 0, z = 0) {
  const r = Math.min(.03, w / 4, h / 4, d / 4); const m = new THREE.Mesh(r > .008 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), typeof c === "string" ? mat(c) : c); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; g.add(m); return m;
}
export function cyl(g: G, rt: number, rb: number, h: number, c: string | THREE.Material, x = 0, y = 0, z = 0, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof c === "string" ? mat(c) : c); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; g.add(m); return m;
}
export function sph(g: G, r: number, c: string | THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), typeof c === "string" ? mat(c) : c); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; g.add(m); return m;
}
export function leaves(g: G, c: string, y: number, n = 7, len = .5) {
  const leaf = new THREE.Group(); leaf.userData.sway = true;
  for (let i = 0; i < n; i++) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(.5, 10, 8), mat(c)); l.scale.set(.09, len, .22);
    const a = (i / n) * Math.PI * 2; l.position.set(Math.cos(a) * .12, y + len * .45, Math.sin(a) * .12); l.rotation.set(Math.sin(a) * .7, a, Math.cos(a) * .7); l.castShadow = true; leaf.add(l);
  }
  g.add(leaf); return leaf;
}
export function canvasTex(draw: (g: CanvasRenderingContext2D, s: number) => void, rep = 1, s = 256) {
  const c = document.createElement("canvas"); c.width = c.height = s; draw(c.getContext("2d")!, s);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const shade = (hex: string, k: number) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return "#" + c.getHexString(); };

