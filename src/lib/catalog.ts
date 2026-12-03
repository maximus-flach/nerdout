import raw from "@/data/catalog.json";

export type Kind = "video" | "book" | "watch" | "activity";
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
  video: "Vídeos",
  book: "Livro",
  watch: "Filme/Série",
  activity: "Fora da tela",
};
export const KIND_ICON: Record<Kind, string> = { video: "▶️", book: "📚", watch: "🍿", activity: "🛠️" };
export const ROLE_LABEL: Record<Role, string> = { start: "Comece", deepen: "Aprofunde", offline: "Faça fora da tela" };

export const CATEGORY_STYLE: Record<string, { emoji: string; from: string; to: string }> = {
  "Ciência": { emoji: "🔭", from: "#2b2470", to: "#7957EF" },
  "História": { emoji: "🏛️", from: "#4a2a12", to: "#c27a2c" },
  "Mitologia": { emoji: "⚡", from: "#1f2d52", to: "#4f7dd9" },
  "Humanidades": { emoji: "🧠", from: "#3b1d4a", to: "#b05cc7" },
  "Tecnologia": { emoji: "💻", from: "#0f3b3a", to: "#22a39a" },
  "Jogos": { emoji: "🎲", from: "#3d1630", to: "#e0457b" },
  "Arte": { emoji: "🎨", from: "#4a1f1f", to: "#e46a4b" },
  "Literatura": { emoji: "📖", from: "#2a2f12", to: "#93a832" },
  "Idiomas": { emoji: "🗾", from: "#3a1220", to: "#d64561" },
  "Mão na massa": { emoji: "🍳", from: "#3b2e0f", to: "#d9a72b" },
  "Música": { emoji: "🎸", from: "#1c1b4a", to: "#6c63ff" },
  "Esporte": { emoji: "🏃", from: "#123a24", to: "#3fbf6e" },
  "Ar livre": { emoji: "🌿", from: "#163a1a", to: "#7fc94a" },
};
export const styleFor = (category: string) =>
  CATEGORY_STYLE[category] ?? { emoji: "✨", from: "#202236", to: "#7957EF" };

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
