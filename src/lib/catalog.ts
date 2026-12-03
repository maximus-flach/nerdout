import raw from "@/data/catalog.json";

export type Kind = "video" | "book" | "watch" | "activity" | "podcast" | "game" | "read";
export type Role = "start" | "deepen" | "offline";

export interface Item {
  id: string;
  kind: Kind;
  title: string;
  originalTitle?: string;
  creator?: string;
  year?: number | null;
  description?: string;
  url: string | null;
  lang: "pt" | "en";
  hasPt?: boolean;
  minAge: number;
  classind?: number | null;
  classindKnown?: boolean;
  cost?: string;
  source: string;
  image: string | null;
  interests: string[];
}

export interface Interest {
  slug: string;
  name: string;
  category: string;
  minAge: number;
  why: string;
  related: string[];
  kit: { role: Role; item: string }[];
}

const data = raw as unknown as { generatedAt: string; interests: Interest[]; items: Item[] };

export const INTERESTS = data.interests;
export const ITEMS = data.items;
export const CATALOG_DATE = data.generatedAt;

const iBySlug = new Map(INTERESTS.map((i) => [i.slug, i]));
const itById = new Map(ITEMS.map((i) => [i.id, i]));
export const getInterest = (slug: string) => iBySlug.get(slug);
export const getItem = (id: string) => itById.get(id);

export const CATEGORIES = Array.from(new Set(INTERESTS.map((i) => i.category)));

export const KIND_LABEL: Record<Kind, string> = {
  video: "Vídeo",
  book: "Livro",
  watch: "Filme/Série",
  activity: "Faça",
  podcast: "Podcast",
  game: "Jogo",
  read: "Leitura",
};
/** marcadores tipográficos (sem emoji: a paleta é só preto, branco e roxo) */
export const KIND_ICON: Record<Kind, string> = { video: "▶", book: "▤", watch: "◉", activity: "✶", podcast: "◖", game: "◆", read: "¶" };
export const ROLE_LABEL: Record<Role, string> = { start: "Comece", deepen: "Aprofunde", offline: "Faça fora da tela" };

/** cada categoria ganha um código curto, estilo etiqueta de laboratório */
export const CATEGORY_CODE: Record<string, string> = {
  "Ciência": "CIE", "História": "HIS", "Mitologia": "MIT", "Humanidades": "HUM", "Tecnologia": "TEC",
  "Jogos": "JOG", "Arte": "ART", "Literatura": "LIT", "Idiomas": "IDI", "Mão na massa": "MAO",
  "Música": "MUS", "Esporte": "ESP", "Ar livre": "LIV",
};
export const codeFor = (category: string) => CATEGORY_CODE[category] ?? "NRD";
export const interestIndex = (slug: string) => String(INTERESTS.findIndex((i) => i.slug === slug) + 1).padStart(3, "0");

/** normaliza texto para busca: minúsculas, sem acento */
export const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

const SYNONYMS: Record<string, string[]> = {
  astronomia: ["espaco", "universo", "planetas", "estrelas", "nasa", "cosmos"],
  "imperio-romano": ["roma", "romanos", "gladiador", "cesar"],
  "mitologia-nordica": ["vikings", "thor", "loki", "odin", "nordica"],
  "mitologia-grega": ["grecia", "zeus", "percy jackson", "deuses gregos"],
  programacao: ["codigo", "java", "python", "javascript", "dev", "software", "computacao"],
  "dev-jogos": ["game dev", "unity", "godot", "roblox", "criar jogo"],
  minecraft: ["construir", "construcao", "blocos"],
  arquitetura: ["castelos", "castelo", "medieval", "construcoes", "predios"],
  xadrez: ["chess"],
  "rpg-de-mesa": ["d&d", "dnd", "dungeons", "ordem paranormal"],
  manga: ["anime", "otaku", "quadrinhos", "hq"],
  idiomas: ["japones", "ingles", "lingua", "linguas", "coreano"],
  culinaria: ["cozinhar", "receitas", "comida", "confeitaria"],
  violao: ["guitarra", "musica", "instrumento", "tocar"],
  "producao-musical": ["beat", "beats", "funk", "trap", "dj"],
  "inteligencia-artificial": ["ia", "ai", "chatgpt", "machine learning"],
  fisica: ["ciencia", "experimentos"],
  financas: ["dinheiro", "investir", "investimentos"],
  geopolitica: ["guerra", "paises", "mapas", "politica"],
  corrida: ["correr", "exercicio", "academia", "esporte"],
  caminhada: ["trilha", "natureza", "acampar"],
  fotografia: ["fotos", "camera"],
  paleontologia: ["dinossauros", "fosseis", "jurassic"],
  robotica: ["arduino", "eletronica", "robos"],
  "jogos-tabuleiro": ["board game", "tabuleiro", "catan"],
  "historia-brasil": ["brasil", "historia"],
};

export function searchInterests(q: string): Interest[] {
  const n = norm(q);
  if (!n) return [];
  const scored = INTERESTS.map((i) => {
    const hay = [norm(i.name), i.slug.replace(/-/g, " "), norm(i.category), ...(SYNONYMS[i.slug] ?? [])];
    let s = 0;
    for (const h of hay) {
      if (h === n) s = Math.max(s, 10);
      else if (h.startsWith(n) || n.startsWith(h)) s = Math.max(s, 6);
      else if (h.includes(n) || (n.length > 3 && n.includes(h))) s = Math.max(s, 4);
    }
    return { i, s };
  }).filter((x) => x.s > 0);
  return scored.sort((a, b) => b.s - a.s).map((x) => x.i);
}

export function searchItems(q: string): Item[] {
  const n = norm(q);
  if (!n) return [];
  return ITEMS.filter((it) =>
    [it.title, it.originalTitle ?? "", it.creator ?? "", it.description ?? ""].some((f) => norm(f).includes(n)),
  );
}
