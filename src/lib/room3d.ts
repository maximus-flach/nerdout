/** Meu Universo 3D: catálogo de objetos, layout padrão e validação. */
import { ROOM_OBJECTS, DUO_OBJECT } from "./universe";
import { MEM } from "./memories";

export type Cat = "memorias" | "moveis" | "conforto" | "luzes" | "plantas" | "tech" | "hobbies" | "pets" | "decoracao" | "parede" | "conquistas";
export interface Def {
  t: string; name: string; cat: Cat;
  wall?: boolean;               // fica preso na parede
  size: [number, number];       // pegada no chão (x, z) em metros, para colisão simples
  colors: string[];             // variações de cor
  unlock?: string;              // chave da conquista (lib/universe) necessária
  icon?: string;                // emoji do catálogo
  y?: number;                   // altura inicial (parede: centro do objeto)
  top?: boolean;                // objeto de mesa: ao adicionar, vai para cima de um móvel com tampo
  surf?: number;                // altura do tampo deste móvel (onde objetos de mesa pousam)
  flat?: boolean;               // sem sombra de contato (tapetes, luminária pendente)
  round?: boolean;              // sombra de contato redonda
  win?: boolean;                // janela: projeta luz no chão
}
export const CATS: [Cat, string][] = [["memorias", "O que eu fiz"], ["conquistas", "Conquistas"], ["moveis", "Móveis"], ["conforto", "Conforto"], ["luzes", "Luzes"], ["plantas", "Plantas"], ["tech", "Tecnologia"], ["hobbies", "Hobbies"], ["pets", "Pets"], ["decoracao", "Decoração"], ["parede", "Parede"]];

const WOODS = ["#c8955f", "#8a5a2b", "#5e3d26", "#e8e1d4"];
export const DEFS: Def[] = [
  // móveis
  { t: "cama", name: "Cama", cat: "moveis", icon: "🛏️", size: [1.6, 2.1], colors: ["#4a4560", "#7a4b3a", "#2f5d62", "#8a02fc"] },
  { t: "cama-estofada", name: "Cama estofada", cat: "moveis", icon: "🛏️", size: [1.7, 2.15], colors: ["#7b8fb0", "#c2563b", "#2f5d62", "#e0a458", "#b66dff"] },
  { t: "cama-madeira", name: "Cama de madeira", cat: "moveis", icon: "🛏️", size: [1.6, 2.1], colors: WOODS },
  { t: "beliche", name: "Cama de solteiro", cat: "moveis", icon: "🛏️", size: [1, 2], colors: ["#e0a458", "#4a4560", "#3ccf7a"] },
  { t: "escrivaninha", name: "Escrivaninha", cat: "moveis", icon: "🗄️", size: [1.4, .7], surf: .75, colors: ["#8a5a2b", "#e8e1d4", "#2b2833"] },
  { t: "mesa-cavalete", name: "Mesa de cavalete", cat: "moveis", icon: "📐", size: [1.3, .65], surf: .75, colors: ["#f6f0e4", "#c8955f", "#16141f"] },
  { t: "cadeira", name: "Cadeira", cat: "moveis", icon: "🪑", size: [.5, .5], colors: ["#2b2833", "#8a02fc", "#e0a458", "#f6f0e4"] },
  { t: "gamer", name: "Cadeira gamer", cat: "moveis", icon: "🎮", size: [.7, .7], colors: ["#8a02fc", "#ff5d8f", "#2aabee", "#16141f"] },
  { t: "criado", name: "Criado-mudo", cat: "moveis", icon: "🗄️", size: [.5, .45], surf: .55, colors: ["#2b2833", "#8a5a2b", "#e8e1d4"] },
  { t: "comoda", name: "Cômoda", cat: "moveis", icon: "🗄️", size: [1.1, .5], surf: .86, colors: ["#e8e1d4", "#2f5d62", "#c8955f", "#ff9ab8"] },
  { t: "estante", name: "Estante", cat: "moveis", icon: "📚", size: [1, .4], colors: ["#8a5a2b", "#e8e1d4", "#2b2833"] },
  { t: "estante-nichos", name: "Estante de nichos", cat: "moveis", icon: "📚", size: [1.1, .38], surf: 1.1, colors: ["#f6f0e4", "#c8955f", "#2b2833"] },
  { t: "estante-escada", name: "Estante escada", cat: "moveis", icon: "🪜", size: [.7, .45], colors: ["#c8955f", "#16141f", "#f6f0e4"] },
  { t: "guarda", name: "Guarda-roupa", cat: "moveis", icon: "🚪", size: [1.2, .6], colors: ["#e8e1d4", "#8a5a2b", "#4a4560"] },
  { t: "rack", name: "Rack de TV", cat: "moveis", icon: "📺", size: [1.5, .45], surf: .5, colors: ["#c8955f", "#2b2833", "#f6f0e4"] },
  { t: "mesinha", name: "Mesa de centro", cat: "moveis", icon: "☕", size: [.9, .6], surf: .44, colors: ["#8a5a2b", "#2b2833", "#f6f0e4"] },
  { t: "bau", name: "Baú", cat: "moveis", icon: "🧰", size: [.9, .5], surf: .5, colors: ["#8a5a2b", "#2f5d62", "#c2563b"] },
  // conforto
  { t: "sofa", name: "Sofá", cat: "conforto", icon: "🛋️", size: [1.9, .85], colors: ["#e8e1d4", "#4a4560", "#2f5d62", "#c2563b"] },
  { t: "sofa-retro", name: "Sofá retrô", cat: "conforto", icon: "🛋️", size: [1.8, .8], colors: ["#2f5d62", "#e0a458", "#c2563b", "#8a02fc"] },
  { t: "poltrona", name: "Poltrona", cat: "conforto", icon: "🛋️", size: [.85, .85], colors: ["#2aabee", "#c2563b", "#e0a458", "#4a4560"] },
  { t: "poltrona-suspensa", name: "Cadeira suspensa", cat: "conforto", icon: "🥚", size: [.9, .9], round: true, colors: ["#f6f0e4", "#ffb21d", "#3ccf7a", "#ff9ab8"] },
  { t: "pufe", name: "Pufe", cat: "conforto", icon: "🟣", size: [.7, .7], round: true, colors: ["#8a02fc", "#ffb21d", "#3ccf7a", "#ff5d8f"] },
  { t: "pufe-gota", name: "Pufe gota", cat: "conforto", icon: "💧", size: [.8, .8], round: true, colors: ["#ff5d8f", "#2aabee", "#3ccf7a", "#4a4560"] },
  { t: "almofadao", name: "Almofadão de chão", cat: "conforto", icon: "🟪", size: [.9, .9], colors: ["#ff5d8f", "#2aabee", "#f6f0e4"] },
  { t: "almofadas-chao", name: "Almofadas de chão", cat: "conforto", icon: "🧺", size: [1.2, .9], colors: ["#e0a458", "#ff9ab8", "#7b8fb0"] },
  { t: "cesto-mantas", name: "Cesto de mantas", cat: "conforto", icon: "🧶", size: [.5, .5], round: true, colors: ["#c2563b", "#2f5d62", "#e8e1d4"] },
  { t: "cabaninha", name: "Cabaninha", cat: "conforto", icon: "⛺", size: [1.3, 1.3], round: true, colors: ["#f6f0e4", "#ffcfb8", "#c9d8e8"] },
  { t: "tapete", name: "Tapete", cat: "conforto", icon: "🟫", size: [2.4, 1.7], flat: true, colors: ["#f6f0e4", "#8a02fc", "#c2563b", "#2f5d62"] },
  { t: "tapete-redondo", name: "Tapete redondo", cat: "conforto", icon: "⭕", size: [1.6, 1.6], flat: true, colors: ["#ffb21d", "#8a02fc", "#e8e1d4"] },
  { t: "tapete-listras", name: "Tapete listrado", cat: "conforto", icon: "🟧", size: [2.2, 1.4], flat: true, colors: ["#2f5d62", "#c2563b", "#4a4560"] },
  { t: "tapete-xadrez", name: "Tapete xadrez", cat: "conforto", icon: "🏁", size: [1.8, 1.8], flat: true, colors: ["#16141f", "#2f5d62", "#c2563b"] },
  { t: "tapete-nuvem", name: "Tapete nuvem", cat: "conforto", icon: "☁️", size: [1.8, 1.2], flat: true, colors: ["#f6f0e4", "#c9d8e8", "#ffcfb8"] },
  { t: "tapete-pelo", name: "Tapete felpudo", cat: "conforto", icon: "🐑", size: [1.5, 1.5], flat: true, colors: ["#f6f0e4", "#e8c6e8", "#4a4560"] },
  // luzes
  { t: "abajur", name: "Abajur", cat: "luzes", icon: "💡", size: [.3, .3], top: true, round: true, colors: ["#3a2340", "#f6f0e4", "#2f5d62"] },
  { t: "luminaria", name: "Luminária de chão", cat: "luzes", icon: "💡", size: [.4, .4], round: true, colors: ["#16141f", "#e0a458", "#f6f0e4"] },
  { t: "luminaria-arco", name: "Luminária de arco", cat: "luzes", icon: "🌙", size: [1, .45], colors: ["#16141f", "#d9a845", "#f6f0e4"] },
  { t: "luminaria-mesa", name: "Luminária de mesa", cat: "luzes", icon: "🔦", size: [.3, .3], top: true, round: true, colors: ["#16141f", "#ff5d8f", "#2aabee", "#f6f0e4"] },
  { t: "pendente", name: "Luminária pendente", cat: "luzes", icon: "🛎️", size: [.4, .4], flat: true, colors: ["#16141f", "#d9a845", "#3ccf7a"] },
  { t: "lava", name: "Luminária de lava", cat: "luzes", icon: "🫧", size: [.2, .2], top: true, round: true, colors: ["#ff5d8f", "#8a02fc", "#ff8a00"] },
  { t: "velas", name: "Velas", cat: "luzes", icon: "🕯️", size: [.3, .3], top: true, round: true, colors: ["#f6f0e4", "#ff9ab8", "#e0a458"] },
  { t: "arandela", name: "Arandela", cat: "luzes", icon: "🏮", wall: true, y: 1.7, size: [.3, .2], colors: ["#d9a845", "#16141f", "#f6f0e4"] },
  // plantas
  { t: "vaso", name: "Planta em vaso", cat: "plantas", icon: "🪴", size: [.5, .5], round: true, colors: ["#3ccf7a", "#2f9e5b", "#7bd389"] },
  { t: "costela-adao", name: "Costela-de-adão", cat: "plantas", icon: "🌿", size: [.8, .8], round: true, colors: ["#2f9e5b", "#3ccf7a", "#1f7a4a"] },
  { t: "espada", name: "Espada-de-são-jorge", cat: "plantas", icon: "🌱", size: [.4, .4], round: true, colors: ["#2f7a4a", "#4f9e5b"] },
  { t: "palmeira", name: "Palmeira", cat: "plantas", icon: "🌴", size: [.7, .7], round: true, colors: ["#3ccf7a", "#2f9e5b"] },
  { t: "cacto", name: "Cacto", cat: "plantas", icon: "🌵", size: [.3, .3], round: true, colors: ["#2f9e5b", "#7bd389"] },
  { t: "suculentas", name: "Suculentas", cat: "plantas", icon: "🌵", size: [.45, .25], top: true, colors: ["#7bd389", "#9fc7b0", "#c9a0dc"] },
  { t: "bonsai", name: "Bonsai", cat: "plantas", icon: "🌳", size: [.4, .3], top: true, colors: ["#3ccf7a", "#ff9ab8"] },
  { t: "planta-pendurada", name: "Planta pendurada", cat: "plantas", icon: "🍃", wall: true, y: 2, size: [.5, .3], colors: ["#3ccf7a", "#2f9e5b"] },
  // tecnologia
  { t: "setup-gamer", name: "Setup gamer", cat: "tech", icon: "🖥️", size: [1.6, .8], colors: ["#8a02fc", "#2aabee", "#ff5d8f", "#3ccf7a"] },
  { t: "monitor", name: "Monitor e teclado", cat: "tech", icon: "⌨️", size: [.7, .35], top: true, colors: ["#16141f", "#f6f0e4"] },
  { t: "videogame", name: "Videogame", cat: "tech", icon: "🕹️", size: [.5, .35], top: true, colors: ["#16141f", "#f6f0e4", "#8a02fc"] },
  { t: "toca-discos", name: "Toca-discos", cat: "tech", icon: "💿", size: [.75, .45], surf: .72, colors: ["#c8955f", "#2b2833", "#f6f0e4"] },
  { t: "caixas-som", name: "Caixas de som", cat: "tech", icon: "🔊", size: [1, .3], colors: ["#c8955f", "#16141f", "#f6f0e4"] },
  { t: "tv-tubo", name: "TV de tubo", cat: "tech", icon: "📺", size: [.7, .55], colors: ["#e0a458", "#c2563b", "#e8e1d4"] },
  { t: "fliperama", name: "Fliperama", cat: "tech", icon: "👾", size: [.7, .7], colors: ["#8a02fc", "#ff5d8f", "#2aabee"] },
  // hobbies
  { t: "cavalete", name: "Cavalete de pintura", cat: "hobbies", icon: "🎨", size: [.7, .6], colors: ["#c8955f", "#5e3d26"] },
  { t: "luneta", name: "Luneta", cat: "hobbies", icon: "🔭", size: [.8, .8], round: true, colors: ["#d9a845", "#16141f", "#f6f0e4"] },
  { t: "guitarra", name: "Guitarra no suporte", cat: "hobbies", icon: "🎸", size: [.5, .45], colors: ["#c2563b", "#2aabee", "#16141f", "#f6f0e4"] },
  { t: "teclado", name: "Teclado musical", cat: "hobbies", icon: "🎹", size: [1.2, .45], colors: ["#16141f", "#f6f0e4"] },
  { t: "bateria", name: "Bateria eletrônica", cat: "hobbies", icon: "🥁", size: [1, .8], colors: ["#16141f", "#c2563b"] },
  { t: "globo-chao", name: "Globo de chão", cat: "hobbies", icon: "🌍", size: [.6, .6], round: true, colors: ["#2aabee", "#e0a458"] },
  { t: "microscopio", name: "Microscópio", cat: "hobbies", icon: "🔬", size: [.3, .3], top: true, colors: ["#f6f0e4", "#16141f"] },
  // pets
  { t: "gato", name: "Gato", cat: "pets", icon: "🐈", size: [.4, .5], round: true, colors: ["#16141f", "#e0a458", "#f6f0e4"] },
  { t: "cachorro", name: "Cachorro na caminha", cat: "pets", icon: "🐕", size: [.9, .7], round: true, colors: ["#e0a458", "#16141f", "#f6f0e4", "#8a5a2b"] },
  { t: "aquario-redondo", name: "Aquário redondo", cat: "pets", icon: "🐠", size: [.45, .45], round: true, colors: ["#ff8a00", "#ff5d8f", "#ffcb3d"] },
  { t: "gaiola", name: "Gaiola com passarinho", cat: "pets", icon: "🐦", size: [.55, .45], round: true, colors: ["#2aabee", "#ffb21d", "#3ccf7a"] },
  { t: "arranhador", name: "Arranhador", cat: "pets", icon: "🧶", size: [.6, .6], colors: ["#e8e1d4", "#7b8fb0", "#c9a0dc"] },
  // decoração
  { t: "caixas", name: "Pilha de livros", cat: "decoracao", icon: "📚", size: [.4, .3], colors: ["#8a02fc", "#ffb21d", "#3ccf7a"] },
  { t: "globo", name: "Globo terrestre", cat: "decoracao", icon: "🌎", size: [.35, .35], top: true, round: true, colors: ["#2aabee", "#3ccf7a"] },
  { t: "vaso-chao", name: "Vaso com capim-dos-pampas", cat: "decoracao", icon: "🏺", size: [.4, .4], round: true, colors: ["#e8e1d4", "#c2563b", "#2f5d62"] },
  { t: "caixotes", name: "Caixotes", cat: "decoracao", icon: "📦", size: [.6, .45], colors: ["#c8955f", "#8a5a2b"] },
  { t: "cestos", name: "Cestos", cat: "decoracao", icon: "🧺", size: [.75, .4], colors: ["#d9b98c", "#c2563b", "#2f5d62"] },
  { t: "caixas-org", name: "Caixas organizadoras", cat: "decoracao", icon: "🗃️", size: [.5, .4], colors: ["#f6f0e4", "#ff9ab8", "#7b8fb0"] },
  // parede
  { t: "janela", name: "Janela", cat: "parede", icon: "🪟", wall: true, win: true, y: 1.6, size: [1.4, .1], colors: ["#16141f", "#f6f0e4", "#8a5a2b"] },
  { t: "janela-arco", name: "Janela em arco", cat: "parede", icon: "🪟", wall: true, win: true, y: 1.6, size: [1.1, .1], colors: ["#f6f0e4", "#16141f", "#2f5d62"] },
  { t: "quadro", name: "Quadro abstrato", cat: "parede", icon: "🖼️", wall: true, y: 1.9, size: [1.2, .05], colors: ["#e0a458", "#8a02fc", "#2f5d62", "#c2563b"] },
  { t: "galeria", name: "Galeria de quadros", cat: "parede", icon: "🖼️", wall: true, y: 1.9, size: [1.4, .05], colors: ["#16141f", "#c8955f", "#f6f0e4"] },
  { t: "poster", name: "Pôster", cat: "parede", icon: "📜", wall: true, y: 1.9, size: [.6, .05], colors: ["#8a02fc", "#ff5d8f", "#2aabee", "#ffb21d"] },
  { t: "poster-espaco", name: "Pôster do espaço", cat: "parede", icon: "🚀", wall: true, y: 1.9, size: [.6, .05], colors: ["#1b1a3a", "#2f5d62", "#4a1f4f"] },
  { t: "mapa-mundi", name: "Mapa-múndi", cat: "parede", icon: "🗺️", wall: true, y: 1.9, size: [1.3, .05], colors: ["#e8d6a8", "#c9d8e8"] },
  { t: "mural", name: "Mural de cortiça", cat: "parede", icon: "📌", wall: true, y: 1.6, size: [1, .05], colors: ["#c8955f", "#16141f"] },
  { t: "espelho", name: "Espelho redondo", cat: "parede", icon: "🪞", wall: true, y: 1.7, size: [.7, .05], colors: ["#d9a845", "#16141f", "#c8955f"] },
  { t: "prateleira", name: "Prateleira", cat: "parede", icon: "➖", wall: true, y: 1.7, size: [1, .25], colors: ["#8a5a2b", "#f6f0e4", "#16141f"] },
  { t: "prateleira-livros", name: "Prateleira de livros", cat: "parede", icon: "📚", wall: true, y: 1.8, size: [1.2, .25], colors: ["#c8955f", "#16141f", "#f6f0e4"] },
  { t: "relogio", name: "Relógio", cat: "parede", icon: "🕒", wall: true, y: 2.1, size: [.45, .05], colors: ["#f6f0e4", "#ffb21d", "#16141f"] },
  { t: "relogio-sol", name: "Relógio sol", cat: "parede", icon: "☀️", wall: true, y: 2, size: [.7, .05], colors: ["#d9a845", "#16141f"] },
  { t: "tv", name: "TV de parede", cat: "parede", icon: "📺", wall: true, y: 1.5, size: [1.1, .05], colors: ["#16141f"] },
  { t: "luzinhas", name: "Varal de luzinhas", cat: "parede", icon: "✨", wall: true, y: 2.6, size: [1.8, .05], colors: ["#ffcb3d", "#ff5d8f", "#b66dff"] },
  { t: "bandeirinhas", name: "Bandeirinhas", cat: "parede", icon: "🎏", wall: true, y: 2.5, size: [1.8, .05], colors: ["#ff5d8f", "#2aabee", "#ffb21d"] },
  { t: "estrelas-parede", name: "Estrelas que brilham", cat: "parede", icon: "⭐", wall: true, y: 2.2, size: [1.2, .05], colors: ["#e8ffb0", "#b6e8ff"] },
  { t: "neon", name: "Neon de óculos", cat: "parede", icon: "🤓", wall: true, y: 2, size: [.9, .05], colors: ["#b66dff", "#2aabee", "#ff5d8f"] },
  { t: "neon-raio", name: "Neon de raio", cat: "parede", icon: "⚡", wall: true, y: 2, size: [.5, .05], colors: ["#ffcb3d", "#2aabee", "#ff5d8f"] },
  { t: "neon-planeta", name: "Neon de planeta", cat: "parede", icon: "🪐", wall: true, y: 2, size: [.8, .05], colors: ["#b66dff", "#3ccf7a", "#ff8a00"] },
  // conquistas (só aparecem quando desbloqueadas)
  ...ROOM_OBJECTS.map((o): Def => ({
    t: "c-" + o.key, name: o.name, cat: "conquistas", unlock: o.key, icon: "★",
    size: ({ livro: [1, .4], violao: [.5, .4], telescopio: [.7, .7], computador: [.7, .5], artefato: [.45, .45], tsuru: [.3, .3], tabuleiro: [.8, .8], camera: [.5, .5], planta: [.7, .7], trofeu: [.4, .4] } as Record<string, [number, number]>)[o.key] ?? [.5, .5],
    colors: ({ livro: ["#8a02fc", "#ffb21d"], violao: ["#e0a458", "#c2563b", "#16141f"], telescopio: ["#f6f0e4", "#8a02fc"], computador: ["#16141f", "#f6f0e4"], artefato: ["#e0a458", "#2aabee"], tsuru: ["#f6f0e4", "#ff5d8f", "#8a02fc"], tabuleiro: ["#8a5a2b", "#16141f"], camera: ["#16141f", "#c2563b"], planta: ["#3ccf7a", "#2f9e5b"], trofeu: ["#ffcb3d", "#c0c0c8"] } as Record<string, string[]>)[o.key] ?? ["#f6f0e4"],
  })),
  // lembranças temáticas: um objeto para CADA coisa concluída (ref = id do item)
  ...Object.entries(MEM).map(([k, v]): Def => ({ t: "m-" + k, name: v.name, cat: "memorias", size: v.size ?? [.4, .4], colors: v.colors })),
  { t: "c-" + DUO_OBJECT.key, name: DUO_OBJECT.name, cat: "conquistas", unlock: DUO_OBJECT.key, icon: "🏅", wall: true, y: 1.9, size: [.4, .05], colors: ["#ffcb3d"] },
];
export const DEF = Object.fromEntries(DEFS.map((d) => [d.t, d])) as Record<string, Def>;

export type WallTex = "tijolo" | "liso" | "listras" | "lambri" | "painel" | "papel" | "degrade" | "estrelas";
export type FloorTex = "madeira" | "liso" | "xadrez" | "carpete" | "ladrilho" | "espinha";
export type Mood = "dia" | "entardecer" | "noite";
export const WALL_TEX: [WallTex, string][] = [["tijolo", "Tijolo"], ["liso", "Liso"], ["listras", "Listras"], ["lambri", "Lambri"], ["painel", "Painel de madeira"], ["papel", "Papel de parede"], ["degrade", "Degradê"], ["estrelas", "Estrelas"]];
export const FLOOR_TEX: [FloorTex, string][] = [["madeira", "Tábuas"], ["espinha", "Parquet"], ["ladrilho", "Ladrilho"], ["carpete", "Carpete"], ["xadrez", "Xadrez"], ["liso", "Liso"]];
export const MOODS: [Mood, string][] = [["dia", "☀ Dia"], ["entardecer", "🌅 Entardecer"], ["noite", "☾ Noite"]];

export interface Placed { id: string; t: string; ref?: string; x: number; z: number; r: number; c?: number; w?: "b" | "l"; y?: number; h?: 1 | 2 }
export interface Layout { v: 1; wall: string; wallTex: WallTex; floor: string; floorTex: FloorTex; mood: Mood; led: string; items: Placed[] }

export const WALLS = ["#e9b9a0", "#f6f0e4", "#2a2638", "#c9d8e8", "#d7e8cf", "#f3d38a", "#e8c6e8", "#9fb8a0", "#3b4a6b", "#c87a5a", "#b9a7d6"];
export const FLOORS = ["#a5683f", "#d1a77a", "#5b3d2b", "#cfc6b8", "#3b3a44", "#e2c9a0", "#7a4a3a", "#8a8f99"];
export const LEDS = ["#b66dff", "#ff2e7a", "#2aabee", "#3ccf7a", "#ff8a00"];
export const ROOM = 6; // lado do quarto (m)
const H = ROOM / 2;

export const DEFAULT_LAYOUT: Layout = {
  v: 1, wall: WALLS[0], wallTex: "tijolo", floor: FLOORS[0], floorTex: "madeira", mood: "dia", led: "#b66dff",
  items: [
    { id: "d1", t: "tapete", x: .3, z: .4, r: 0, c: 0 },
    { id: "d2", t: "cama", x: .9, z: -1.7, r: 0, c: 0 },
    { id: "d3", t: "criado", x: -.3, z: -2.6, r: 0, c: 0 },
    { id: "d4", t: "criado", x: 2.1, z: -2.6, r: 0, c: 0 },
    { id: "d5", t: "abajur", x: -.3, z: -2.6, r: 0, c: 0, y: .55 },
    { id: "d6", t: "abajur", x: 2.1, z: -2.6, r: 0, c: 0, y: .55 },
    { id: "d7", t: "escrivaninha", x: -2.55, z: -.6, r: 1, c: 0 },
    { id: "d8", t: "cadeira", x: -1.9, z: -.6, r: 3, c: 0 },
    { id: "d9", t: "costela-adao", x: 2.5, z: -2.45, r: 0, c: 0 },
    { id: "d10", t: "vaso", x: -2.5, z: -2.5, r: 0, c: 1 },
    { id: "d11", t: "janela", x: 0, z: 0, r: 0, c: 0, w: "l", y: 1.6 },
    { id: "d12", t: "quadro", x: 1, z: 0, r: 0, c: 0, w: "b", y: 1.9 },
    { id: "d13", t: "estante", x: -2.75, z: 1.6, r: 1, c: 0 },
    { id: "d14", t: "prateleira", x: -1.2, z: 0, r: 0, c: 0, w: "b", y: 1.7 },
    { id: "d15", t: "luzinhas", x: .6, z: 0, r: 0, c: 0, w: "b", y: 2.6 },
    { id: "d16", t: "pufe", x: 1.6, z: 1.6, r: 0, c: 1 },
    { id: "d17", t: "monitor", x: -2.6, z: -.6, r: 1, c: 0, y: .75 },
    { id: "d18", t: "gato", x: .6, z: .9, r: 3, c: 1 },
    { id: "d19", t: "poltrona", x: 1.9, z: .5, r: 3, c: 2 },
  ],
};

export const clampFloor = (d: Def, x: number, z: number, r: number): [number, number] => {
  const [sx, sz] = r % 2 ? [d.size[1], d.size[0]] : d.size;
  const lim = (v: number, s: number) => Math.max(-H + s / 2 + .02, Math.min(H - s / 2 - .02, v));
  return [Math.round(lim(x, sx) * 10) / 10, Math.round(lim(z, sz) * 10) / 10];
};

/** móvel com tampo (surf) embaixo do ponto x,z, para objetos de mesa pousarem em cima */
export function surfaceAt(items: Placed[], x: number, z: number, except?: string): Placed | undefined {
  return items.find((f) => {
    const d = DEF[f.t]; if (f.id === except || !d?.surf || d.wall) return false;
    const [sx, sz] = f.r % 2 ? [d.size[1], d.size[0]] : d.size; return Math.abs(x - f.x) <= sx / 2 && Math.abs(z - f.z) <= sz / 2;
  });
}
/** onde um objeto novo entra: objeto de mesa vai para o tampo mais livre; o resto para um canto livre do chão */
export function spotFor(items: Placed[], d: Def): Pick<Placed, "x" | "z" | "y"> {
  if (d.top) {
    const tops = items.filter((f) => DEF[f.t]?.surf && !DEF[f.t].wall && !(f.t === "toca-discos"));
    const load = (f: Placed) => items.filter((i) => i.id !== f.id && i.y && Math.abs(i.x - f.x) < .8 && Math.abs(i.z - f.z) < .8).length;
    const f = tops.sort((a, b) => load(a) - load(b))[0];
    if (f) { const fd = DEF[f.t]; const [sx] = f.r % 2 ? [fd.size[1], fd.size[0]] : fd.size; const k = load(f); const off = Math.max(-sx / 2 + .15, Math.min(sx / 2 - .15, (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .25)); return f.r % 2 ? { x: f.x, z: f.z + off, y: fd.surf } : { x: f.x + off, z: f.z, y: fd.surf }; }
  }
  const n = items.length; const [x, z] = clampFloor(d, ((n * .37) % 2) - 1, ((n * .61) % 2) - .5, 0); return { x, z };
}
export const MAX_ITEMS = 80;
/** ambientes prontos: só mudam parede/piso/luz, nunca os objetos */
export const ENVS: { name: string; l: Pick<Layout, "wall" | "wallTex" | "floor" | "floorTex" | "mood" | "led"> }[] = [
  { name: "Aconchegante", l: { wall: "#e9b9a0", wallTex: "tijolo", floor: "#a5683f", floorTex: "madeira", mood: "dia", led: "#ff8a00" } },
  { name: "Jardim", l: { wall: "#9fb8a0", wallTex: "lambri", floor: "#e2c9a0", floorTex: "espinha", mood: "dia", led: "#3ccf7a" } },
  { name: "Pôr do sol", l: { wall: "#f3d38a", wallTex: "degrade", floor: "#7a4a3a", floorTex: "madeira", mood: "entardecer", led: "#ff2e7a" } },
  { name: "Gamer neon", l: { wall: "#2a2638", wallTex: "painel", floor: "#3b3a44", floorTex: "carpete", mood: "noite", led: "#b66dff" } },
  { name: "Observatório", l: { wall: "#3b4a6b", wallTex: "estrelas", floor: "#8a8f99", floorTex: "ladrilho", mood: "noite", led: "#2aabee" } },
  { name: "Ateliê", l: { wall: "#f6f0e4", wallTex: "papel", floor: "#d1a77a", floorTex: "espinha", mood: "dia", led: "#ffcb3d" } },
];

const pick = <T extends string>(v: unknown, list: [T, string][], d: T): T => (list.some(([k]) => k === v) ? (v as T) : d);
/** valida layout vindo do armazenamento/servidor; descarta o que não reconhece (layouts antigos continuam válidos) */
export function sanitize(raw: unknown): Layout {
  const l = (raw && typeof raw === "object" ? raw : {}) as Partial<Layout>;
  const items = Array.isArray(l.items) ? l.items.filter((p): p is Placed => !!p && typeof p === "object" && typeof p.t === "string" && !!DEF[p.t] && Number.isFinite(p.x) && Number.isFinite(p.z)).slice(0, 80) : DEFAULT_LAYOUT.items;
  const hex = (v: unknown, d: string) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
  return {
    v: 1, wall: hex(l.wall, DEFAULT_LAYOUT.wall), floor: hex(l.floor, DEFAULT_LAYOUT.floor),
    wallTex: pick(l.wallTex, WALL_TEX, "tijolo"), floorTex: pick(l.floorTex, FLOOR_TEX, "madeira"),
    mood: pick(l.mood, MOODS, "dia"), led: hex(l.led, "#b66dff"),
    items: items.map((p) => ({ id: String(p.id).slice(0, 24), t: p.t, ...(typeof p.ref === "string" ? { ref: p.ref.slice(0, 60) } : {}), x: +p.x, z: +p.z, r: ((Math.round(+p.r || 0) % 4) + 4) % 4, c: Math.max(0, Math.min(DEF[p.t].colors.length - 1, Math.round(+(p.c ?? 0)))), ...(p.w === "b" || p.w === "l" ? { w: p.w } : {}), ...(Number.isFinite(p.y) ? { y: Math.max(0, Math.min(2.7, +p.y!)) } : {}), ...(p.h === 1 || p.h === 2 ? { h: p.h } : {}) })),
  };
}
