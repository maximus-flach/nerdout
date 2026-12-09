"use client";
/* Quarto 3D (three.js): objetos low-poly gerados em código, arrastar/girar no modo edição. */
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { DEF, ROOM, clampFloor, type Layout, type Placed } from "@/lib/room3d";

const H = ROOM / 2, WALL_H = 3;
import { mat, box, cyl, sph, leaves, canvasTex, shade, type G } from "./r3d";
import { buildMem } from "./r3dMem";
/** desenha cada tipo de objeto; origem no chão, frente para +z */
function build(p: Placed): G {
  if (p.t.startsWith("m-")) { const d0 = DEF[p.t]; return buildMem(p.t.slice(2), d0.colors[p.c ?? 0] ?? d0.colors[0]); }
  const g = new THREE.Group(); const d = DEF[p.t]; const c = d.colors[p.c ?? 0] ?? d.colors[0]; const dark = "#2b2833", wood = "#8a5a2b", cream = "#f6f0e4";
  switch (p.t) {
    case "cama": box(g, 1.6, .25, 2.1, dark, 0, .12, 0); box(g, 1.55, .22, 2, "#f2efe9", 0, .37, 0); box(g, 1.6, .9, .12, c, 0, 0, -1.02); box(g, 1.57, .12, 1.3, c, 0, .58, .35); box(g, .6, .14, .38, "#7b8fb0", -.4, .58, -.72); box(g, .6, .14, .38, "#7b8fb0", .4, .58, -.72); [[-.7, .95], [.7, .95], [-.7, -.95], [.7, -.95]].forEach(([x, z]) => cyl(g, .03, .03, .12, dark, x, 0, z)); break;
    case "beliche": box(g, 1, .3, 2, c, 0, .1, 0); box(g, .95, .18, 1.9, "#f2efe9", 0, .4, 0); box(g, 1, .7, .08, c, 0, .1, -.96); box(g, .5, .12, .3, "#9bb8e0", 0, .58, -.7); box(g, .97, .1, 1.1, shade(c, -.1), 0, .58, .4); break;
    case "escrivaninha": box(g, 1.4, .06, .7, c, 0, .72, 0); box(g, .45, .72, .66, shade(c, -.06), .45, 0, 0); box(g, .05, .72, .66, c, -.67, 0, 0); box(g, .42, .02, .02, cream, .45, .5, .34); break;
    case "cadeira": box(g, .45, .05, .45, c, 0, .45, 0); box(g, .45, .5, .05, c, 0, .45, -.2); [[-.19, .19], [.19, .19], [-.19, -.19], [.19, -.19]].forEach(([x, z]) => box(g, .04, .45, .04, c, x, 0, z)); break;
    case "gamer": cyl(g, .3, .3, .05, dark, 0, .05, 0, 5); cyl(g, .04, .04, .4, "#555", 0, .05, 0); box(g, .55, .12, .55, c, 0, .45, 0); box(g, .5, .85, .12, c, 0, .55, -.25); box(g, .3, .1, .1, dark, 0, 1.25, -.25); box(g, .08, .25, .4, dark, -.3, .55, 0); box(g, .08, .25, .4, dark, .3, .55, 0); break;
    case "criado": box(g, .5, .5, .45, c, 0, .05, 0); [[-.22, .2], [.22, .2], [-.22, -.2], [.22, -.2]].forEach(([x, z]) => box(g, .04, .05, .04, c, x, 0, z)); box(g, .46, .02, .02, cream, 0, .3, .23); break;
    case "estante": box(g, 1, 1.8, .4, c, 0, 0, 0); for (let i = 0; i < 4; i++) box(g, .94, .03, .36, shade(c, .08), 0, .3 + i * .42, .02); [["#8a02fc", -.35], ["#ffb21d", -.25], ["#3ccf7a", .1], ["#2aabee", .3]].forEach(([col, x], i) => box(g, .08, .3, .25, col as string, x as number, .33 + (i % 2) * .84, .03)); break;
    case "guarda": box(g, 1.2, 2, .6, c, 0, 0, 0); box(g, .01, 1.9, .01, shade(c, -.2), 0, .05, .3); box(g, .03, .25, .03, cream, -.06, 1, .31); box(g, .03, .25, .03, cream, .06, 1, .31); break;
    case "mesinha": box(g, .9, .06, .6, c, 0, .38, 0); [[-.4, .25], [.4, .25], [-.4, -.25], [.4, -.25]].forEach(([x, z]) => box(g, .05, .38, .05, c, x, 0, z)); box(g, .2, .08, .15, "#ff5d8f", .15, .44, 0); break;
    case "sofa": box(g, 1.9, .4, .85, c, 0, .08, 0); box(g, 1.9, .5, .2, c, 0, .48, -.33); box(g, .18, .3, .85, shade(c, -.05), -.86, .48, 0); box(g, .18, .3, .85, shade(c, -.05), .86, .48, 0); box(g, .4, .3, .12, "#8a02fc", -.5, .5, -.18); box(g, .4, .3, .12, "#ffb21d", .5, .5, -.18); break;
    case "poltrona": box(g, .85, .35, .8, c, 0, .12, 0); box(g, .85, .55, .18, c, 0, .47, -.31); box(g, .14, .25, .8, shade(c, -.06), -.36, .47, 0); box(g, .14, .25, .8, shade(c, -.06), .36, .47, 0); [[-.35, .32], [.35, .32], [-.35, -.32], [.35, -.32]].forEach(([x, z]) => cyl(g, .025, .02, .12, wood, x, 0, z)); break;
    case "pufe": sph(g, .35, c, 0, .28, 0, 1, .8, 1); break;
    case "almofadao": box(g, .9, .2, .9, c, 0, 0, 0); box(g, .7, .03, .7, shade(c, .08), 0, .2, 0); break;
    case "tapete": {
      const t = canvasTex((x, s) => { x.fillStyle = c; x.fillRect(0, 0, s, s); x.strokeStyle = "#16141f"; x.lineWidth = 10; x.strokeRect(14, 14, s - 28, s - 28); const acc = ["#c2563b", "#16141f", "#ffb21d"]; for (let i = 0; i < 9; i++) { x.fillStyle = acc[i % 3]; const cx = 50 + (i % 3) * 78, cy = 50 + Math.floor(i / 3) * 78; x.beginPath(); x.moveTo(cx, cy - 18); x.lineTo(cx + 18, cy); x.lineTo(cx, cy + 18); x.lineTo(cx - 18, cy); x.fill(); } });
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, .02, 1.7), mat("#fff", { map: t })); m.position.y = .011; m.receiveShadow = true; g.add(m); break;
    }
    case "tapete-redondo": { const m = cyl(g, .8, .8, .02, c, 0, 0, 0, 40); m.castShadow = false; cyl(g, .55, .55, .022, shade(c, .15), 0, 0, 0, 40).castShadow = false; break; }
    case "abajur": { cyl(g, .07, .1, .05, c, 0, 0, 0); for (let i = 0; i < 3; i++) sph(g, .06, c, 0, .1 + i * .1, 0); const sh = cyl(g, .12, .16, .2, mat(c, { emissive: "#ffd28a", emissiveIntensity: .25 }), 0, .34, 0); sh.userData.glow = true; const l = new THREE.PointLight("#ffd9a0", 1.2, 2.5, 2); l.position.set(0, .45, 0); g.add(l); break; }
    case "luminaria": { cyl(g, .18, .2, .04, c, 0, 0, 0); cyl(g, .02, .02, 1.5, c, 0, .04, 0); cyl(g, .15, .25, .25, mat("#f6f0e4", { emissive: "#ffd28a", emissiveIntensity: .4 }), 0, 1.5, 0); const l = new THREE.PointLight("#ffd9a0", 2, 4, 2); l.position.set(0, 1.5, 0); g.add(l); break; }
    case "vaso": cyl(g, .2, .15, .4, "#5a3e3a", 0, 0, 0); [[-.12, .12], [.12, -.12]].forEach(([x, z]) => cyl(g, .015, .015, .12, wood, x, -.12, z)); leaves(g, c, .38, 9, .75); break;
    case "cacto": cyl(g, .12, .1, .18, "#c2563b", 0, 0, 0); { const cc = new THREE.Group(); cc.userData.sway = true; cyl(cc, .07, .08, .45, c, 0, .18, 0); cyl(cc, .04, .04, .16, c, .1, .35, 0); g.add(cc); } break;
    case "caixas": [c, "#f6f0e4", "#2aabee", "#ffb21d"].forEach((col, i) => box(g, .38 - i * .03, .07, .28, col, (i % 2) * .02, i * .07, 0)); break;
    case "globo": cyl(g, .1, .12, .04, wood, 0, 0, 0); cyl(g, .015, .015, .15, "#555", 0, .04, 0); { const s = sph(g, .15, c, 0, .32, 0); s.userData.spin = true; sph(g, .06, "#3ccf7a", .1, .38, .07); } break;
    case "gato": { const cat = new THREE.Group(); cat.userData.breathe = true; sph(cat, .17, c, 0, .14, 0, 1, .8, 1.4); sph(cat, .11, c, 0, .26, .2); [[-.06, .36, .22], [.06, .36, .22]].forEach(([x, y, z]) => { const e = new THREE.Mesh(new THREE.ConeGeometry(.04, .08, 4), mat(c)); e.position.set(x, y, z); cat.add(e); }); const tail = new THREE.Mesh(new THREE.TorusGeometry(.14, .03, 6, 12, Math.PI), mat(c)); tail.position.set(.12, .1, -.15); tail.rotation.y = Math.PI / 2; tail.userData.wag = true; cat.add(tail); g.add(cat); break; }
    // parede (origem no centro, encostado na parede, frente +z)
    case "janela": {
      const sky = canvasTex((x, s) => { const gr = x.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, "#9fd3ff"); gr.addColorStop(1, "#ffe7c2"); x.fillStyle = gr; x.fillRect(0, 0, s, s); x.fillStyle = "#c2563b"; for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(40 + (i * 53) % 180, 60 + (i * 37) % 140, 14, 0, 7); x.fill(); } x.fillStyle = "#6b4a2f"; x.fillRect(118, 150, 12, 106); });
      box(g, 1.4, 1.3, .02, mat("#fff", { map: sky, emissive: "#ffffff", emissiveMap: sky, emissiveIntensity: .35 }), 0, -.65, 0);
      for (const xx of [-.7, -.233, .233, .7]) box(g, .05, 1.3, .05, c, xx, -.65, .02); for (const yy of [-.65, -.22, .22, .62]) box(g, 1.42, .05, .05, c, 0, yy, .02);
      box(g, .3, 1.9, .06, "#2b2440", -.92, -1.05, .06).userData.sway = true; box(g, .3, 1.9, .06, "#2b2440", .92, -1.05, .06); box(g, 2.2, .04, .04, "#b08a4a", 0, .8, .08); break;
    }
    case "quadro": { const art = canvasTex((x, s) => { x.fillStyle = "#f6f0e4"; x.fillRect(0, 0, s, s); [[c, 20, 20, 150, 80], ["#2f5d62", 90, 80, 140, 120], ["#16141f", 60, 150, 90, 70], ["#e8e1d4", 10, 120, 60, 80], [shade(c, .2), 170, 30, 70, 60]].forEach(([col, a, b, w, h]) => { x.fillStyle = col as string; x.fillRect(a as number, b as number, w as number, h as number); }); }); box(g, 1.2, .9, .04, mat("#fff", { map: art }), 0, -.45, 0); break; }
    case "poster": { const art = canvasTex((x, s) => { x.fillStyle = c; x.fillRect(0, 0, s, s); x.fillStyle = "#f6f0e4"; x.beginPath(); x.arc(s / 2, s * .4, s * .22, 0, 7); x.fill(); x.fillStyle = "#16141f"; x.fillRect(s * .2, s * .75, s * .6, s * .06); }); box(g, .6, .85, .02, mat("#fff", { map: art }), 0, -.42, 0); break; }
    case "prateleira": box(g, 1, .04, .25, c, 0, 0, .1); box(g, .12, .2, .14, "#8a02fc", -.3, .04, .1); box(g, .1, .25, .14, "#ffb21d", -.17, .04, .1); cyl(g, .07, .05, .12, "#3ccf7a", .3, .04, .1); break;
    case "relogio": { const f = cyl(g, .22, .22, .04, c, 0, -.02, 0, 32); f.rotation.x = Math.PI / 2; f.position.set(0, 0, .02); const hand = box(g, .02, .16, .01, "#16141f", 0, 0, .05); hand.geometry.translate(0, -.08 + .08, 0); hand.userData.tick = true; break; }
    case "tv": box(g, 1.1, .65, .05, "#16141f", 0, -.32, 0); box(g, 1.02, .57, .01, mat("#1b2a4a", { emissive: "#3b6bff", emissiveIntensity: .35 }), 0, -.28, .03).userData.screen = true; break;
    case "luzinhas": { const n = 12; for (let i = 0; i < n; i++) { const x = -.9 + (i / (n - 1)) * 1.8, y = -.12 * Math.sin((i / (n - 1)) * Math.PI); const b = sph(g, .035, mat(i % 2 ? c : "#fff3c4", { emissive: i % 2 ? c : "#ffe9a0", emissiveIntensity: 1 }), x, y, .03); b.userData.twinkle = i; } break; }
    case "neon": { const tube = (x: number) => { const t = new THREE.Mesh(new THREE.TorusGeometry(.16, .025, 8, 28), mat(c, { emissive: c, emissiveIntensity: 1.6 })); t.position.set(x, -.25, .03); t.userData.neon = true; g.add(t); }; tube(-.22); tube(.22); box(g, .12, .03, .03, mat(c, { emissive: c, emissiveIntensity: 1.6 }), 0, -.2, .03); break; }
    // conquistas
    case "c-livro": box(g, 1, 1.1, .38, wood, 0, 0, 0); for (let i = 0; i < 3; i++) box(g, .94, .03, .34, shade(wood, .1), 0, .1 + i * .33, .02); for (let i = 0; i < 8; i++) box(g, .07, .22 + (i % 3) * .03, .24, ["#8a02fc", "#ffb21d", "#3ccf7a", "#2aabee", c, "#ff5d8f"][i % 6], -.4 + i * .1, .13 + Math.floor(i / 4) * .33, .03); break;
    case "c-violao": { const v = new THREE.Group(); v.rotation.z = -.25; sph(v, .2, c, 0, .32, 0, 1, 1, .4); sph(v, .15, c, 0, .6, 0, 1, 1, .4); sph(v, .05, "#16141f", 0, .45, .07, 1, 1, .2); box(v, .06, .6, .05, "#5a3b22", 0, .72, 0); box(v, .1, .14, .06, "#16141f", 0, 1.32, 0); g.add(v); break; }
    case "c-telescopio": { [0, 2.1, 4.2].forEach((a) => { const l = box(g, .03, .9, .03, "#e0a458", Math.cos(a) * .2, 0, Math.sin(a) * .2); l.rotation.set(Math.sin(a) * .2, 0, -Math.cos(a) * .2); }); const tube = new THREE.Group(); tube.position.y = .95; tube.rotation.z = .5; tube.userData.scan = true; cyl(tube, .09, .07, .8, c, 0, -.4, 0).rotation.z = Math.PI / 2; cyl(tube, .1, .1, .1, "#8a02fc", -.35, -.05, 0).rotation.z = Math.PI / 2; g.add(tube); break; }
    case "c-computador": box(g, .7, .03, .5, "#8a5a2b", 0, .72, 0); box(g, .05, .72, .45, "#8a5a2b", -.32, 0, 0); box(g, .05, .72, .45, "#8a5a2b", .32, 0, 0); box(g, .6, .38, .03, c, 0, .82, -.12); box(g, .55, .32, .01, mat("#0c1d33", { emissive: "#2aabee", emissiveIntensity: .7 }), 0, .85, -.1).userData.screen = true; box(g, .45, .02, .15, "#2b2833", 0, .75, .1); break;
    case "c-artefato": box(g, .45, .8, .45, "#e8e1d4", 0, 0, 0); cyl(g, .1, .14, .25, c, 0, .8, 0); sph(g, .14, c, 0, 1.12, 0); cyl(g, .06, .1, .1, c, 0, 1.22, 0); break;
    case "c-tsuru": box(g, .3, .5, .3, "#e8e1d4", 0, 0, 0); { const b = new THREE.Group(); b.position.y = .62; b.userData.bob = true; const body = new THREE.Mesh(new THREE.ConeGeometry(.08, .2, 4), mat(c)); body.rotation.z = Math.PI / 2; b.add(body); [-1, 1].forEach((sd) => { const w = new THREE.Mesh(new THREE.ConeGeometry(.06, .22, 3), mat(shade(c, -.05))); w.position.set(0, .06, sd * .1); w.rotation.x = sd * 1.1; b.add(w); }); g.add(b); } break;
    case "c-tabuleiro": { cyl(g, .05, .08, .6, "#5a3b22", 0, 0, 0); const tex = canvasTex((x, s) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? "#16141f" : "#f6f0e4"; x.fillRect(i * s / 8, j * s / 8, s / 8, s / 8); } }); box(g, .75, .05, .75, mat("#fff", { map: tex }), 0, .6, 0); box(g, .8, .04, .8, c, 0, .58, 0); [["#f6f0e4", .2, .2], ["#16141f", -.2, -.1], ["#f6f0e4", -.1, .25]].forEach(([col, x, z]) => { cyl(g, .04, .05, .08, col as string, x as number, .65, z as number); sph(g, .035, col as string, x as number, .76, z as number); }); break; }
    case "c-camera": { [0, 2.1, 4.2].forEach((a) => { const l = box(g, .025, 1.1, .025, "#16141f", Math.cos(a) * .18, 0, Math.sin(a) * .18); l.rotation.set(Math.sin(a) * .16, 0, -Math.cos(a) * .16); }); box(g, .3, .2, .15, c, 0, 1.1, 0); cyl(g, .07, .07, .12, "#16141f", 0, 1.13, .12).rotation.x = Math.PI / 2; const fl = sph(g, .025, mat("#fff", { emissive: "#fff", emissiveIntensity: 0 }), -.1, 1.27, .05); fl.userData.flash = true; break; }
    case "c-planta": cyl(g, .28, .2, .5, "#c2563b", 0, 0, 0); leaves(g, c, .5, 11, 1); break;
    case "c-trofeu": box(g, .4, .9, .4, "#2b2833", 0, 0, 0); { const t = new THREE.Group(); t.userData.spin = true; t.position.y = .9; box(t, .18, .05, .18, c, 0, 0, 0); cyl(t, .03, .03, .1, c, 0, .05, 0); cyl(t, .12, .06, .18, mat(c, { metalness: .6, roughness: .3 }), 0, .15, 0); g.add(t); } break;
    case "m-book": { const b = new THREE.Group(); b.rotation.z = .12; box(b, .06, .3, .22, c, 0, 0, 0); box(b, .065, .26, .2, "#f6f0e4", .002, .02, .005); g.add(b); box(g, .25, .02, .22, "#8a5a2b", .05, 0, 0); break; }
    case "m-film": { box(g, .32, .2, .04, c, 0, 0, 0); const top = box(g, .32, .05, .04, "#f6f0e4", 0, .2, 0); top.rotation.z = .25; top.userData.clap = true; for (let i = 0; i < 4; i++) box(g, .04, .051, .041, c, -.12 + i * .08, .2, 0).rotation.z = .25; break; }
    case "m-series": { box(g, .42, .3, .3, c, 0, .06, 0); box(g, .3, .22, .01, mat("#1b2a4a", { emissive: "#7fd3ff", emissiveIntensity: .5 }), -.03, .1, .15).userData.screen = true; [[-.15, .13], [.15, .13], [-.15, -.13], [.15, -.13]].forEach(([x, z]) => box(g, .03, .06, .03, "#2b2833", x, 0, z)); cyl(g, .01, .01, .18, "#555", -.1, .36, 0).rotation.z = .5; cyl(g, .01, .01, .18, "#555", .06, .36, 0).rotation.z = -.5; break; }
    case "m-game": { const k = new THREE.Group(); k.userData.bob = true; k.userData.bobY = .05; box(k, .3, .06, .14, c, 0, 0, 0); sph(k, .07, c, -.14, .03, .02); sph(k, .07, c, .14, .03, .02); sph(k, .018, "#ff5d8f", .1, .07, 0); sph(k, .018, "#2aabee", .14, .07, -.03); box(k, .06, .02, .02, "#16141f", -.1, .065, 0); g.add(k); break; }
    case "m-podcast": cyl(g, .1, .12, .03, "#2b2833", 0, 0, 0); cyl(g, .012, .012, .25, "#555", 0, .03, 0); sph(g, .07, c, 0, .35, 0, 1, 1.3, 1); cyl(g, .072, .072, .03, "#8a02fc", 0, .3, 0); break;
    case "m-video": { box(g, .42, .02, .3, c, 0, 0, 0); const sc = box(g, .42, .28, .02, c, 0, .02, -.14); sc.rotation.x = -.2; box(g, .38, .24, .005, mat("#0c1d33", { emissive: "#ff5d5d", emissiveIntensity: .6 }), 0, .05, -.125).userData.screen = true; break; }
    case "m-read": { const r = cyl(g, .05, .05, .34, c, 0, .05, 0); r.rotation.z = Math.PI / 2; r.position.set(0, .05, 0); box(g, .26, .005, .16, c, 0, .005, .08); break; }
    case "m-activity": { cyl(g, .12, .11, .22, mat("#cfe9ff", { transparent: true, opacity: .45, roughness: .1 }), 0, 0, 0); cyl(g, .125, .125, .04, "#8a5a2b", 0, .22, 0); for (let i = 0; i < 5; i++) { const st = sph(g, .03, mat(c, { emissive: c, emissiveIntensity: .8 }), Math.cos(i * 1.3) * .06, .05 + i * .03, Math.sin(i * 1.3) * .06); st.userData.twinkle = i; } break; }
    case "c-medalha": { const m = new THREE.Group(); m.userData.swing = true; box(m, .04, .25, .01, "#8a02fc", -.04, -.25, 0).rotation.z = .3; box(m, .04, .25, .01, "#8a02fc", .04, -.25, 0).rotation.z = -.3; const disc = cyl(m, .1, .1, .03, mat(c, { metalness: .7, roughness: .25 }), 0, -.36, 0, 24); disc.rotation.x = Math.PI / 2; disc.position.set(0, -.3, .02); g.add(m); break; }
  }
  return g;
}

function placeObj(o: G, p: Placed) {
  const d = DEF[p.t];
  if (d.wall) {
    const along = p.x, y = p.y ?? 1.8;
    if (p.w === "l") { o.position.set(-H + .02, y, along); o.rotation.y = Math.PI / 2; } else { o.position.set(along, y, -H + .02); o.rotation.y = 0; }
  } else { o.position.set(p.x, p.y ?? 0, p.z); o.rotation.y = -p.r * Math.PI / 2; }
}

interface SceneApi { setLayout(l: Layout): void; setSelected(id: string | null): void }
export function Room3D({ layout, editable, selected, onSelect, onMove, className = "" }: { layout: Layout; editable: boolean; selected: string | null; onSelect: (id: string | null) => void; onMove: (id: string, patch: Partial<Placed>) => void; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<SceneApi | null>(null);
  const cb = useRef({ onSelect, onMove, editable });
  useEffect(() => { cb.current = { onSelect, onMove, editable }; });

  useEffect(() => {
    const el = host.current!; const w0 = el.clientWidth || 600;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio)); renderer.setSize(w0, w0 * .72); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement); renderer.domElement.style.touchAction = "none";
    const scene = new THREE.Scene();
    const VIEW = 9.6; const cam = new THREE.OrthographicCamera(-VIEW / 2, VIEW / 2, VIEW * .36, -VIEW * .36, .1, 100); cam.position.set(10, 8.4, 10); cam.zoom = 1;
    const ctl = new OrbitControls(cam, renderer.domElement); ctl.target.set(0, .8, 0); ctl.enableDamping = true; ctl.enablePan = false; ctl.minZoom = .8; ctl.maxZoom = 2.2; ctl.minPolarAngle = .5; ctl.maxPolarAngle = 1.3; ctl.minAzimuthAngle = -.15; ctl.maxAzimuthAngle = Math.PI / 2 + .15; ctl.autoRotate = false;
    const hemi = new THREE.HemisphereLight("#fff6ea", "#6a5a7a", 1.1); scene.add(hemi);
    const fill = new THREE.PointLight("#b66dff", 0, 9, 1.5); fill.position.set(-1.5, 2.6, -1.5); scene.add(fill);
    const sun = new THREE.DirectionalLight("#fff1dc", 2.2); sun.position.set(5, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.bias = -.0005; Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); scene.add(sun);
    const shell = new THREE.Group(); scene.add(shell); const objs = new THREE.Group(); scene.add(objs);
    const outline = new THREE.BoxHelper(new THREE.Object3D(), "#b66dff"); outline.visible = false; scene.add(outline);
    let current: Layout | null = null; let sel: string | null = null;

    const buildShell = (l: Layout) => {
      shell.clear();
      const wallTex = canvasTex((x, s) => {
        x.fillStyle = l.wall; x.fillRect(0, 0, s, s);
        if (l.wallTex === "tijolo") { for (let r = 0; r < 16; r++) for (let c = -1; c < 8; c++) { x.fillStyle = shade(l.wall, ((r * 7 + c * 13) % 5 - 2) * .025); x.fillRect(c * 36 + (r % 2) * 18 + 2, r * 16 + 2, 32, 12); } }
        if (l.wallTex === "listras") { x.fillStyle = shade(l.wall, -.06); for (let i = 0; i < 8; i++) x.fillRect(i * 32, 0, 14, s); }
      }, 1);
      wallTex.repeat.set(3, 1.5);
      const floorTex = canvasTex((x, s) => {
        x.fillStyle = l.floor; x.fillRect(0, 0, s, s);
        if (l.floorTex === "madeira") for (let i = 0; i < 8; i++) { x.fillStyle = shade(l.floor, ((i * 5) % 3 - 1) * .035); x.fillRect(i * 32, 0, 31, s); x.fillStyle = shade(l.floor, -.16); x.fillRect(i * 32 + 31, 0, 1, s); x.fillRect(i * 32, (i * 70) % s, 31, 1); x.fillRect(i * 32, (i * 70 + 128) % s, 31, 1); x.globalAlpha = .08; x.fillStyle = "#000"; for (let k = 0; k < 6; k++) x.fillRect(i * 32 + 4 + k * 4, 0, 1, s); x.globalAlpha = 1; }
        if (l.floorTex === "xadrez") for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { x.fillStyle = shade(l.floor, -.15); x.fillRect(i * 64, j * 64, 64, 64); }
      }, 3);
      const T = .28;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(ROOM + T + .5, .25, ROOM + T + .5), mat(l.mood === "noite" ? "#2a2638" : "#ece6f6")); plinth.position.set(-T / 2, -.47, -T / 2); plinth.receiveShadow = true; shell.add(plinth);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(ROOM + T, .35, ROOM + T), [mat(shade(l.floor, -.18)), mat(shade(l.floor, -.18)), mat("#fff", { map: floorTex }), mat(shade(l.floor, -.25)), mat(shade(l.floor, -.12)), mat(shade(l.floor, -.12))]);
      slab.position.set(-T / 2, -.175, -T / 2); slab.receiveShadow = true; slab.name = "floor"; shell.add(slab);
      floorTex.repeat.set(3.2, 3.2);
      const wm = mat("#fff", { map: wallTex }); const edge = mat(shade(l.wall, -.12)); const trim = mat(l.mood === "noite" ? "#3a2d4a" : "#b07a4a");
      const back = new THREE.Mesh(new THREE.BoxGeometry(ROOM + T, WALL_H, T), [edge, edge, edge, edge, wm, edge]); back.position.set(-T / 2, WALL_H / 2, -H - T / 2); back.receiveShadow = true; back.castShadow = true; back.name = "wall-b"; shell.add(back);
      const left = new THREE.Mesh(new THREE.BoxGeometry(T, WALL_H, ROOM), [wm, edge, edge, edge, edge, edge]); left.position.set(-H - T / 2, WALL_H / 2, 0); left.receiveShadow = true; left.castShadow = true; left.name = "wall-l"; shell.add(left);
      const capB = new THREE.Mesh(new THREE.BoxGeometry(ROOM + T + .06, .1, T + .06), trim); capB.position.set(-T / 2, WALL_H + .05, -H - T / 2); shell.add(capB);
      const capL = new THREE.Mesh(new THREE.BoxGeometry(T + .06, .1, ROOM + .06), trim); capL.position.set(-H - T / 2, WALL_H + .05, .03); shell.add(capL);
      const skB = new THREE.Mesh(new THREE.BoxGeometry(ROOM, .12, .03), mat("#f6f0e4")); skB.position.set(0, .06, -H + .015); shell.add(skB);
      const skL = new THREE.Mesh(new THREE.BoxGeometry(.03, .12, ROOM), mat("#f6f0e4")); skL.position.set(-H + .015, .06, 0); shell.add(skL);
      if (l.mood === "noite") {
        const led = mat(l.led, { emissive: l.led, emissiveIntensity: 2 });
        const stripB = new THREE.Mesh(new THREE.BoxGeometry(ROOM, .03, .03), led); stripB.position.set(0, WALL_H - .08, -H + .03); stripB.name = "led"; shell.add(stripB);
        const stripL = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, ROOM), led); stripL.position.set(-H + .03, WALL_H - .08, 0); stripL.name = "led"; shell.add(stripL);
      }
      hemi.intensity = l.mood === "noite" ? .35 : 1.1; sun.intensity = l.mood === "noite" ? .35 : 2.2; sun.color.set(l.mood === "noite" ? "#9db4ff" : "#fff1dc");
      fill.color.set(l.led); fill.intensity = l.mood === "noite" ? 9 : 0;
    };
    const buildObjs = (l: Layout) => {
      objs.clear();
      for (const p of l.items) {
        if (!DEF[p.t]) continue; const o = build(p); o.userData.id = p.id;
        // área de toque invisível do tamanho do objeto (objetos finos ficam fáceis de clicar)
        const bb = new THREE.Box3().setFromObject(o); const sz = bb.getSize(new THREE.Vector3()), ctr = bb.getCenter(new THREE.Vector3());
        const hit = new THREE.Mesh(new THREE.BoxGeometry(Math.max(sz.x, .25), Math.max(sz.y, .04), Math.max(sz.z, .25)), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
        hit.position.copy(ctr); hit.userData.hit = true; o.add(hit);
        placeObj(o, p); objs.add(o);
      }
      refreshSel();
    };
    const refreshSel = () => { const o = objs.children.find((c) => c.userData.id === sel); outline.visible = !!o; if (o) outline.setFromObject(o); };
    api.current = {
      setLayout(l) { if (!current || current.wall !== l.wall || current.floor !== l.floor || current.wallTex !== l.wallTex || current.floorTex !== l.floorTex || current.mood !== l.mood || current.led !== l.led) buildShell(l); buildObjs(l); current = l; },
      setSelected(id) { sel = id; refreshSel(); },
    };

    // picking + drag
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    let drag: { id: string; wall?: "b" | "l"; moved: boolean; sx: number; sy: number } | null = null;
    const toPtr = (e: PointerEvent) => { const r = renderer.domElement.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, cam); };
    const idOf = (o: THREE.Object3D | null): string | null => { while (o && o !== objs) { if (o.userData.id) return o.userData.id; o = o.parent; } return null; };
    const down = (e: PointerEvent) => {
      toPtr(e); const hit = ray.intersectObjects(objs.children, true)[0]; const id = hit ? idOf(hit.object) : null;
      if (id && cb.current.editable && id === sel) { const p = current?.items.find((i) => i.id === id); drag = { id, wall: DEF[p!.t].wall ? p!.w ?? "b" : undefined, moved: false, sx: e.clientX, sy: e.clientY }; ctl.enabled = false; renderer.domElement.setPointerCapture(e.pointerId); }
      else drag = null;
      (down as unknown as { start: [number, number, string | null] }).start = [e.clientX, e.clientY, id];
    };
    const move = (e: PointerEvent) => {
      if (!drag) return; if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 4) drag.moved = true; if (!drag.moved) return;
      toPtr(e);
      const o = objs.children.find((c) => c.userData.id === drag!.id) as G | undefined; const p = current!.items.find((i) => i.id === drag!.id)!; if (!o) return;
      if (drag.wall) {
        const hits = ray.intersectObjects(shell.children.filter((c) => c.name.startsWith("wall")));
        const h = hits[0]; if (!h) return; const w = h.object.name === "wall-l" ? "l" : "b"; const along = Math.max(-H + .6, Math.min(H - .6, w === "l" ? h.point.z : h.point.x));
        const np = { ...p, w: w as "b" | "l", x: Math.round(along * 10) / 10, y: Math.max(.9, Math.min(2.7, Math.round(h.point.y * 10) / 10)) }; placeObj(o, np); Object.assign(p, np);
      } else {
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(p.y ?? 0)); const pt = new THREE.Vector3(); if (!ray.ray.intersectPlane(plane, pt)) return;
        const [x, z] = clampFloor(DEF[p.t], pt.x, pt.z, p.r); p.x = x; p.z = z; placeObj(o, p);
      }
      refreshSel();
    };
    const up = (e: PointerEvent) => {
      const st = (down as unknown as { start?: [number, number, string | null] }).start;
      if (drag?.moved) { const p = current!.items.find((i) => i.id === drag!.id)!; cb.current.onMove(p.id, { x: p.x, z: p.z, w: p.w, y: p.y }); }
      else if (st && Math.hypot(e.clientX - st[0], e.clientY - st[1]) < 6) cb.current.onSelect(st[2]);
      drag = null; ctl.enabled = true;
    };
    renderer.domElement.addEventListener("pointerdown", down); renderer.domElement.addEventListener("pointermove", move); renderer.domElement.addEventListener("pointerup", up);

    const ro = new ResizeObserver(() => { const w = el.clientWidth; if (!w) return; const h = Math.min(w * .72, window.innerHeight * .7); renderer.setSize(w, h); const a = w / h; cam.left = -VIEW * a / 2 * .72; cam.right = VIEW * a / 2 * .72; cam.top = VIEW * .36; cam.bottom = -VIEW * .36; cam.updateProjectionMatrix(); });
    ro.observe(el);
    let raf = 0, frame = 0; const clock = new THREE.Clock();
    const loop = () => {
      const t = clock.getElapsedTime();
      objs.traverse((o) => {
        const u = o.userData;
        if (u.sway) o.rotation.z = Math.sin(t * 1.2 + o.id) * .05;
        if (u.spin) o.rotation.y = t * .6;
        if (u.bob) o.position.y = (u.bobY ?? .62) + Math.sin(t * 2) * .03;
        if (u.roll) o.rotation.x = t * .8;
        if (u.rise !== undefined) { const k = ((t * .6 + u.rise * .33) % 1); o.position.y = .34 + k * .25; o.scale.setScalar(1 - k * .6); }
        if (u.glow) ((o as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity = .3 + Math.sin(t * 2) * .2;
        if (u.pulse) o.scale.setScalar(1 + Math.sin(t * 3) * .03);
        if (u.hop) o.position.y = .16 + Math.max(0, Math.sin(t * 4)) * .04;
        if (u.blink) o.scale.y = (t % 3) < .12 ? .1 : 1;
        if (u.coin) { const k = (t * .5) % 1; o.position.y = .3 - k * .06; o.rotation.y = t * 4; }
        if (u.spinZ) o.rotation.z = t * .8;
        if (u.bank) { o.rotation.x = Math.sin(t) * .25; o.position.y = .22 + Math.sin(t * 1.3) * .02; }
        if (u.tumble) { o.rotation.x = t * .7; o.rotation.y = t * .5; }
        if (u.flicker) o.scale.setScalar(.9 + Math.sin(t * 13) * .1);
        if (u.swim) { o.position.x = Math.sin(t * .8) * .12; o.rotation.y = Math.cos(t * .8) > 0 ? 0 : Math.PI; }
        if (u.wheel) o.rotation.z = -t * 2;
        if (u.clap) o.rotation.z = .25 + Math.max(0, Math.sin(t * 2)) * .3;
        if (u.swing) o.rotation.z = Math.sin(t * 1.5) * .12;
        if (u.breathe) o.scale.y = 1 + Math.sin(t * 2.2) * .03;
        if (u.wag) o.rotation.z = Math.sin(t * 3) * .4;
        if (u.tick) o.rotation.z = -t * .5;
        if (u.scan) o.rotation.y = Math.sin(t * .5) * .5;
        if (u.twinkle !== undefined) ((o as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity = .6 + Math.sin(t * 3 + u.twinkle) * .5;
        if (u.neon) ((o as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity = 1.4 + (Math.sin(t * 9) > .97 ? -.9 : 0);
        if (u.screen) ((o as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity = .5 + Math.sin(t * 1.7) * .15;
        if (u.flash) ((o as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity = (t % 4) < .12 ? 3 : 0;
      });
      shell.children.forEach((o) => { if (o.name === "led") ((o as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity = 1.6 + Math.sin(t * 1.5) * .4; });
      if (outline.visible) { const o = objs.children.find((c) => c.userData.id === sel); if (o) outline.setFromObject(o); }
      ctl.update(); renderer.render(scene, cam);
      if (++frame % 30 === 0) { // posições na tela (para testes automáticos e leitores de tela futuros)
        const out: Record<string, [number, number]> = {}; const v = new THREE.Vector3(); const r = renderer.domElement.getBoundingClientRect();
        objs.children.forEach((o) => { new THREE.Box3().setFromObject(o).getCenter(v); v.project(cam); out[o.userData.id] = [Math.round((v.x + 1) / 2 * r.width), Math.round((1 - v.y) / 2 * r.height)]; });
        el.dataset.objs = JSON.stringify(out);
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); ro.disconnect(); ctl.dispose(); renderer.dispose(); scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); const list = (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) as THREE.MeshStandardMaterial[]; list.forEach((mm) => { mm.map?.dispose?.(); mm.dispose?.(); }); }); el.removeChild(renderer.domElement); api.current = null; };
  }, []);

  useEffect(() => { api.current?.setLayout(layout); }, [layout]);
  useEffect(() => { api.current?.setSelected(selected); }, [selected, layout]);
  return <div ref={host} className={`room3d w-full ${className}`} />;
}
