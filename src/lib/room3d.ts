/** Meu Universo 3D: catálogo de objetos, layout padrão e validação. */
import { ROOM_OBJECTS, DUO_OBJECT } from "./universe";

export type Cat = "memorias" | "moveis" | "conforto" | "decoracao" | "parede" | "conquistas";
export interface Def {
  t: string; name: string; cat: Cat;
  wall?: boolean;               // fica preso na parede
  size: [number, number];       // pegada no chão (x, z) em metros, para colisão simples
  colors: string[];             // variações de cor
  unlock?: string;              // chave da conquista (lib/universe) necessária
}
export const CATS: [Cat, string][] = [["memorias", "O que eu fiz"], ["conquistas", "Conquistas"], ["moveis", "Móveis"], ["conforto", "Conforto"], ["decoracao", "Decoração"], ["parede", "Parede"]];

export const DEFS: Def[] = [
  // móveis
  { t: "cama", name: "Cama", cat: "moveis", size: [1.6, 2.1], colors: ["#4a4560", "#7a4b3a", "#2f5d62", "#8a02fc"] },
  { t: "beliche", name: "Cama de solteiro", cat: "moveis", size: [1, 2], colors: ["#e0a458", "#4a4560", "#3ccf7a"] },
  { t: "escrivaninha", name: "Escrivaninha", cat: "moveis", size: [1.4, .7], colors: ["#8a5a2b", "#e8e1d4", "#2b2833"] },
  { t: "cadeira", name: "Cadeira", cat: "moveis", size: [.5, .5], colors: ["#2b2833", "#8a02fc", "#e0a458", "#f6f0e4"] },
  { t: "gamer", name: "Cadeira gamer", cat: "moveis", size: [.7, .7], colors: ["#8a02fc", "#ff5d8f", "#2aabee", "#16141f"] },
  { t: "criado", name: "Criado-mudo", cat: "moveis", size: [.5, .45], colors: ["#2b2833", "#8a5a2b", "#e8e1d4"] },
  { t: "estante", name: "Estante", cat: "moveis", size: [1, .4], colors: ["#8a5a2b", "#e8e1d4", "#2b2833"] },
  { t: "guarda", name: "Guarda-roupa", cat: "moveis", size: [1.2, .6], colors: ["#e8e1d4", "#8a5a2b", "#4a4560"] },
  { t: "mesinha", name: "Mesa de centro", cat: "moveis", size: [.9, .6], colors: ["#8a5a2b", "#2b2833", "#f6f0e4"] },
  // conforto
  { t: "sofa", name: "Sofá", cat: "conforto", size: [1.9, .85], colors: ["#e8e1d4", "#4a4560", "#2f5d62", "#c2563b"] },
  { t: "poltrona", name: "Poltrona", cat: "conforto", size: [.85, .85], colors: ["#2aabee", "#c2563b", "#e0a458", "#4a4560"] },
  { t: "pufe", name: "Pufe", cat: "conforto", size: [.7, .7], colors: ["#8a02fc", "#ffb21d", "#3ccf7a", "#ff5d8f"] },
  { t: "tapete", name: "Tapete", cat: "conforto", size: [2.4, 1.7], colors: ["#f6f0e4", "#8a02fc", "#c2563b", "#2f5d62"] },
  { t: "tapete-redondo", name: "Tapete redondo", cat: "conforto", size: [1.6, 1.6], colors: ["#ffb21d", "#8a02fc", "#e8e1d4"] },
  { t: "almofadao", name: "Almofadão de chão", cat: "conforto", size: [.9, .9], colors: ["#ff5d8f", "#2aabee", "#f6f0e4"] },
  // decoração
  { t: "abajur", name: "Abajur", cat: "decoracao", size: [.3, .3], colors: ["#3a2340", "#f6f0e4", "#2f5d62"] },
  { t: "luminaria", name: "Luminária de chão", cat: "decoracao", size: [.4, .4], colors: ["#16141f", "#e0a458", "#f6f0e4"] },
  { t: "vaso", name: "Planta em vaso", cat: "decoracao", size: [.5, .5], colors: ["#3ccf7a", "#2f9e5b", "#7bd389"] },
  { t: "cacto", name: "Cacto", cat: "decoracao", size: [.3, .3], colors: ["#2f9e5b", "#7bd389"] },
  { t: "caixas", name: "Pilha de livros", cat: "decoracao", size: [.4, .3], colors: ["#8a02fc", "#ffb21d", "#3ccf7a"] },
  { t: "globo", name: "Globo terrestre", cat: "decoracao", size: [.35, .35], colors: ["#2aabee", "#3ccf7a"] },
  { t: "gato", name: "Gato", cat: "decoracao", size: [.4, .5], colors: ["#16141f", "#e0a458", "#f6f0e4"] },
  // parede
  { t: "janela", name: "Janela", cat: "parede", wall: true, size: [1.4, .1], colors: ["#16141f", "#f6f0e4", "#8a5a2b"] },
  { t: "quadro", name: "Quadro abstrato", cat: "parede", wall: true, size: [1.2, .05], colors: ["#e0a458", "#8a02fc", "#2f5d62", "#c2563b"] },
  { t: "poster", name: "Pôster", cat: "parede", wall: true, size: [.6, .05], colors: ["#8a02fc", "#ff5d8f", "#2aabee", "#ffb21d"] },
  { t: "prateleira", name: "Prateleira", cat: "parede", wall: true, size: [1, .25], colors: ["#8a5a2b", "#f6f0e4", "#16141f"] },
  { t: "relogio", name: "Relógio", cat: "parede", wall: true, size: [.45, .05], colors: ["#f6f0e4", "#ffb21d", "#16141f"] },
  { t: "tv", name: "TV de parede", cat: "parede", wall: true, size: [1.1, .05], colors: ["#16141f"] },
  { t: "luzinhas", name: "Varal de luzinhas", cat: "parede", wall: true, size: [1.8, .05], colors: ["#ffcb3d", "#ff5d8f", "#b66dff"] },
  { t: "neon", name: "Neon de óculos", cat: "parede", wall: true, size: [.9, .05], colors: ["#b66dff", "#2aabee", "#ff5d8f"] },
  // conquistas (só aparecem quando desbloqueadas)
  ...ROOM_OBJECTS.map((o): Def => ({
    t: "c-" + o.key, name: o.name, cat: "conquistas", unlock: o.key,
    size: ({ livro: [1, .4], violao: [.5, .4], telescopio: [.7, .7], computador: [.7, .5], artefato: [.45, .45], tsuru: [.3, .3], tabuleiro: [.8, .8], camera: [.5, .5], planta: [.7, .7], trofeu: [.4, .4] } as Record<string, [number, number]>)[o.key] ?? [.5, .5],
    colors: ({ livro: ["#8a02fc", "#ffb21d"], violao: ["#e0a458", "#c2563b", "#16141f"], telescopio: ["#f6f0e4", "#8a02fc"], computador: ["#16141f", "#f6f0e4"], artefato: ["#e0a458", "#2aabee"], tsuru: ["#f6f0e4", "#ff5d8f", "#8a02fc"], tabuleiro: ["#8a5a2b", "#16141f"], camera: ["#16141f", "#c2563b"], planta: ["#3ccf7a", "#2f9e5b"], trofeu: ["#ffcb3d", "#c0c0c8"] } as Record<string, string[]>)[o.key] ?? ["#f6f0e4"],
  })),
  // lembranças: um objeto para CADA coisa concluída (ref = id do item)
  { t: "m-book", name: "Livro lido", cat: "memorias", size: [.3, .25], colors: ["#8a02fc", "#ffb21d", "#3ccf7a", "#2aabee", "#c2563b"] },
  { t: "m-film", name: "Claquete do filme", cat: "memorias", size: [.35, .25], colors: ["#16141f", "#8a02fc"] },
  { t: "m-series", name: "TV retrô da série", cat: "memorias", size: [.45, .35], colors: ["#e0a458", "#2aabee", "#ff5d8f"] },
  { t: "m-game", name: "Controle do jogo", cat: "memorias", size: [.35, .25], colors: ["#2b2833", "#8a02fc", "#f6f0e4"] },
  { t: "m-podcast", name: "Microfone do podcast", cat: "memorias", size: [.25, .25], colors: ["#16141f", "#c0c0c8"] },
  { t: "m-video", name: "Notebook do vídeo", cat: "memorias", size: [.45, .35], colors: ["#c0c0c8", "#16141f"] },
  { t: "m-read", name: "Pergaminho da leitura", cat: "memorias", size: [.35, .2], colors: ["#f6f0e4", "#e8d6a8"] },
  { t: "m-activity", name: "Pote da atividade", cat: "memorias", size: [.3, .3], colors: ["#3ccf7a", "#ffb21d", "#8a02fc", "#ff5d8f", "#2aabee"] },
  { t: "c-" + DUO_OBJECT.key, name: DUO_OBJECT.name, cat: "conquistas", unlock: DUO_OBJECT.key, wall: true, size: [.4, .05], colors: ["#ffcb3d"] },
];
export const DEF = Object.fromEntries(DEFS.map((d) => [d.t, d])) as Record<string, Def>;

export interface Placed { id: string; t: string; ref?: string; x: number; z: number; r: number; c?: number; w?: "b" | "l"; y?: number }
export interface Layout { v: 1; wall: string; wallTex: "tijolo" | "liso" | "listras"; floor: string; floorTex: "madeira" | "liso" | "xadrez"; items: Placed[] }

export const WALLS = ["#e9b9a0", "#f6f0e4", "#2a2638", "#c9d8e8", "#d7e8cf", "#f3d38a", "#e8c6e8"];
export const FLOORS = ["#a5683f", "#d1a77a", "#5b3d2b", "#cfc6b8", "#3b3a44"];
export const ROOM = 6; // lado do quarto (m)
const H = ROOM / 2;

export const DEFAULT_LAYOUT: Layout = {
  v: 1, wall: WALLS[0], wallTex: "tijolo", floor: FLOORS[0], floorTex: "madeira",
  items: [
    { id: "d1", t: "tapete", x: .3, z: .4, r: 0, c: 0 },
    { id: "d2", t: "cama", x: .9, z: -1.7, r: 0, c: 0 },
    { id: "d3", t: "criado", x: -.3, z: -2.6, r: 0, c: 0 },
    { id: "d4", t: "criado", x: 2.1, z: -2.6, r: 0, c: 0 },
    { id: "d5", t: "abajur", x: -.3, z: -2.6, r: 0, c: 0, y: .55 },
    { id: "d6", t: "abajur", x: 2.1, z: -2.6, r: 0, c: 0, y: .55 },
    { id: "d7", t: "escrivaninha", x: -2.55, z: -.6, r: 1, c: 0 },
    { id: "d8", t: "cadeira", x: -1.9, z: -.6, r: 3, c: 0 },
    { id: "d9", t: "vaso", x: 2.55, z: -2.5, r: 0, c: 0 },
    { id: "d10", t: "vaso", x: -2.5, z: -2.5, r: 0, c: 1 },
    { id: "d11", t: "janela", x: 0, z: 0, r: 0, c: 0, w: "l", y: 1.6 },
    { id: "d12", t: "quadro", x: 1, z: 0, r: 0, c: 0, w: "b", y: 1.9 },
  ],
};

export const clampFloor = (d: Def, x: number, z: number, r: number): [number, number] => {
  const [sx, sz] = r % 2 ? [d.size[1], d.size[0]] : d.size;
  const lim = (v: number, s: number) => Math.max(-H + s / 2 + .02, Math.min(H - s / 2 - .02, v));
  return [Math.round(lim(x, sx) * 10) / 10, Math.round(lim(z, sz) * 10) / 10];
};

/** valida layout vindo do armazenamento/servidor; descarta o que não reconhece */
export function sanitize(raw: unknown): Layout {
  const l = (raw && typeof raw === "object" ? raw : {}) as Partial<Layout>;
  const items = Array.isArray(l.items) ? l.items.filter((p): p is Placed => !!p && typeof p === "object" && typeof p.t === "string" && !!DEF[p.t] && Number.isFinite(p.x) && Number.isFinite(p.z)).slice(0, 80) : DEFAULT_LAYOUT.items;
  const hex = (v: unknown, d: string) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
  return {
    v: 1, wall: hex(l.wall, DEFAULT_LAYOUT.wall), floor: hex(l.floor, DEFAULT_LAYOUT.floor),
    wallTex: (["tijolo", "liso", "listras"] as const).includes(l.wallTex as never) ? l.wallTex! : "tijolo",
    floorTex: (["madeira", "liso", "xadrez"] as const).includes(l.floorTex as never) ? l.floorTex! : "madeira",
    items: items.map((p) => ({ id: String(p.id).slice(0, 24), t: p.t, ...(typeof p.ref === "string" ? { ref: p.ref.slice(0, 60) } : {}), x: +p.x, z: +p.z, r: ((Math.round(+p.r || 0) % 4) + 4) % 4, c: Math.max(0, Math.min(DEF[p.t].colors.length - 1, Math.round(+(p.c ?? 0)))), ...(p.w === "b" || p.w === "l" ? { w: p.w } : {}), ...(Number.isFinite(p.y) ? { y: Math.max(0, Math.min(2.6, +p.y!)) } : {}) })),
  };
}

/** tipo de lembrança para um item concluído */
export const memoryType = (kind: string) => ({ book: "m-book", film: "m-film", series: "m-series", game: "m-game", podcast: "m-podcast", video: "m-video", channel: "m-video", read: "m-read", activity: "m-activity" } as Record<string, string>)[kind] ?? "m-activity";
