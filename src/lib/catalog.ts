import raw from "@/data/catalog.json";

export type Kind = "video" | "channel" | "book" | "film" | "series" | "game" | "podcast" | "activity" | "read";
export type Section = Kind;

export interface Item {
  id: string;
  kind: Kind;
  format?: string;          // "Filme", "Série", "Documentário", "Videogame", "Jogo de tabuleiro", ...
  title: string;
  originalTitle?: string;
  creator?: string | null;
  year?: number | null;
  description?: string;
  image: string | null;
  imageLabel?: string;
  imageCredit?: string;
  url: string | null;
  olUrl?: string | null;
  lang: "pt" | "en";
  hasPt?: boolean;
  minAge: number;
  classind?: number | null;
  ageSource?: string;
  cost?: string;
  duration?: string;
  materials?: string;
  activityStyle?: string;
  minutes?: number;
  views?: number;
  subs?: number;
  subsText?: string;
  genres?: string[];
  source: string;
  interests: string[];
}

export interface Interest {
  slug: string;
  name: string;
  category: string;
  minAge: number;
  why: string;
  related: string[];
  kw: string;
  sections: Record<Section, string[]>;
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
export const ACTIVITIES = ITEMS.filter((i) => i.kind === "activity");

/** ordem e nomes das seções de um kit */
export const SECTIONS: { key: Section; title: string; verb: string; short: string }[] = [
  { key: "read", title: "Leituras introdutórias", verb: "ler", short: "Leituras" },
  { key: "video", title: "Vídeos para começar", verb: "assistir", short: "Vídeos" },
  { key: "book", title: "Livros", verb: "ler", short: "Livros" },
  { key: "film", title: "Filmes", verb: "assistir", short: "Filmes" },
  { key: "series", title: "Séries e documentários", verb: "maratonar", short: "Séries" },
  { key: "game", title: "Jogos", verb: "jogar", short: "Jogos" },
  { key: "podcast", title: "Podcasts", verb: "ouvir", short: "Podcasts" },
  { key: "channel", title: "Canais para seguir", verb: "seguir", short: "Canais" },
  { key: "activity", title: "Mão na massa", verb: "fazer", short: "Fazer" },
];

export const KIND_LABEL: Record<Kind, string> = {
  video: "Vídeo", channel: "Canal", book: "Livro", film: "Filme", series: "Série", game: "Jogo",
  podcast: "Podcast", activity: "Mão na massa", read: "Leitura",
};
/** marcadores tipográficos da interface (sem emoji) */
export const KIND_ICON: Record<Kind, string> = {
  video: "▶", channel: "◎", book: "▤", film: "◉", series: "▣", game: "◆", podcast: "◖", activity: "✶", read: "¶",
};

export const CATEGORY_CODE: Record<string, string> = {
  "Ciência": "CIE", "História": "HIS", "Mitologia": "MIT", "Humanidades": "HUM", "Tecnologia": "TEC",
  "Jogos": "JOG", "Arte": "ART", "Literatura": "LIT", "Idiomas": "IDI", "Mão na massa": "MAO",
  "Música": "MUS", "Esporte": "ESP", "Ar livre": "LIV",
};
export const codeFor = (category: string) => CATEGORY_CODE[category] ?? "NRD";
export const interestIndex = (slug: string) => String(INTERESTS.findIndex((i) => i.slug === slug) + 1).padStart(3, "0");

/** rótulos de ação por tipo (o que significa "quero / comecei / fiz") */
export function statusWords(kind: Kind): { saved: string; started: string; done: string } {
  switch (kind) {
    case "book": return { saved: "Quero ler", started: "Lendo", done: "Li" };
    case "film": return { saved: "Quero ver", started: "Vendo", done: "Vi" };
    case "series": return { saved: "Quero ver", started: "Vendo", done: "Vi" };
    case "video": return { saved: "Depois", started: "Vendo", done: "Vi" };
    case "game": return { saved: "Quero jogar", started: "Jogando", done: "Joguei" };
    case "podcast": return { saved: "Quero ouvir", started: "Ouvindo", done: "Ouvi" };
    case "channel": return { saved: "Seguir", started: "Seguindo", done: "Curti" };
    case "activity": return { saved: "Vou fazer", started: "Fazendo", done: "Fiz!" };
    default: return { saved: "Quero", started: "Comecei", done: "Feito" };
  }
}

export function ctaFor(it: Item): string {
  if (!it.url) return "";
  if (it.url.includes("books.apple.com")) return "Ver no Apple Books";
  if (it.url.includes("podcasts.apple.com")) return "Ouvir no Apple Podcasts";
  if (it.url.includes("youtube.com/channel")) return "Abrir o canal";
  if (it.url.includes("youtube.com")) return "Assistir no YouTube";
  if (it.url.includes("openlibrary.org")) return "Ver na Open Library";
  if (it.url.includes("wikipedia.org")) return "Saiba mais na Wikipedia";
  return "Abrir";
}

/** normaliza texto para busca: minúsculas, sem acento */
export const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

const SYNONYMS: Record<string, string[]> = {
  astronomia: ["espaco", "universo", "planetas", "estrelas", "cosmos", "galaxia"],
  "exploracao-espacial": ["nasa", "foguete", "astronauta", "lua", "marte", "spacex"],
  "imperio-romano": ["roma", "romanos", "gladiador", "cesar"],
  "mitologia-nordica": ["vikings", "viking", "thor", "loki", "odin", "nordica"],
  "mitologia-grega": ["grecia", "zeus", "percy jackson", "deuses gregos", "olimpo"],
  "grecia-antiga": ["atenas", "esparta", "socrates"],
  programacao: ["codigo", "java", "python", "javascript", "dev", "software", "computacao", "programar"],
  "dev-jogos": ["game dev", "unity", "godot", "roblox", "criar jogo", "fazer jogo"],
  minecraft: ["construir", "construcao", "blocos"],
  arquitetura: ["predios", "casas", "construcoes"],
  "idade-media": ["castelos", "castelo", "medieval", "cavaleiros", "reis"],
  xadrez: ["chess"],
  "rpg-de-mesa": ["d&d", "dnd", "dungeons", "ordem paranormal", "rpg"],
  manga: ["anime", "otaku", "ghibli", "naruto", "one piece"],
  quadrinhos: ["hq", "gibi", "marvel", "dc", "turma da monica"],
  idiomas: ["japones", "ingles", "lingua", "linguas", "coreano", "espanhol"],
  culinaria: ["cozinhar", "receitas", "comida"],
  confeitaria: ["bolo", "doces", "chocolate", "cookies"],
  violao: ["guitarra", "instrumento", "tocar"],
  "producao-musical": ["beat", "beats", "funk", "trap", "dj", "musica eletronica"],
  "inteligencia-artificial": ["ia", "ai", "chatgpt", "machine learning", "robo"],
  fisica: ["ciencia", "experimentos", "einstein"],
  quimica: ["experimentos", "reacoes", "laboratorio"],
  financas: ["dinheiro", "investir", "investimentos", "poupar"],
  geopolitica: ["guerra", "paises", "mapas", "politica"],
  corrida: ["correr", "exercicio", "academia", "maratona"],
  caminhada: ["trilha", "natureza", "montanha"],
  acampamento: ["acampar", "sobrevivencia", "escoteiro", "bushcraft"],
  fotografia: ["fotos", "camera"],
  paleontologia: ["dinossauros", "dinossauro", "fosseis", "jurassic"],
  robotica: ["arduino", "eletronica", "robos"],
  "jogos-tabuleiro": ["board game", "tabuleiro", "catan", "cartas"],
  "historia-brasil": ["brasil", "historia"],
  oceanos: ["mar", "tubarao", "tubaroes", "baleia", "peixes", "polvo"],
  geologia: ["vulcao", "vulcoes", "terremoto", "rochas", "pedras"],
  "corpo-humano": ["medicina", "medico", "saude", "anatomia"],
  neurociencia: ["cerebro", "mente", "memoria", "sono"],
  "segunda-guerra": ["guerra mundial", "nazismo", "hitler"],
  "japao-samurais": ["samurai", "samurais", "ninja", "japao"],
  arqueologia: ["piramides", "ruinas", "indiana jones"],
  ciberseguranca: ["hacker", "hacking", "seguranca", "senha"],
  "formula-1": ["f1", "carros", "corrida de carro", "senna", "kart"],
  futebol: ["bola", "time", "copa"],
  skate: ["skatista"],
  danca: ["dancar", "coreografia"],
  "k-pop": ["kpop", "bts", "coreia"],
  meditacao: ["ioga", "yoga", "respiracao", "calma"],
  "artes-marciais": ["judo", "karate", "jiu-jitsu", "luta", "kung fu"],
  misterio: ["detetive", "sherlock", "agatha christie", "suspense"],
  terror: ["medo", "horror", "assombracao"],
  "pokemon-colecao": ["pokemon", "cartas", "tcg", "magic"],
  lego: ["blocos de montar"],
  aviacao: ["avioes", "aviao", "voar", "piloto"],
  origami: ["dobradura", "papel"],
  "costura-croche": ["croche", "trico", "costurar", "linha"],
  magica: ["magico", "truques", "ilusionismo"],
};

// Uma busca de navegação pode ser aproximada. Para preencher recomendações,
// use somente identidade do assunto ou uma ponte editorial explícita.
const TOPIC_BRIDGES: Readonly<Record<string, string>> = {
  tafonomia: "paleontologia",
  fossilizacao: "paleontologia",
  "registro fossil": "paleontologia",
  tubarao: "oceanos",
  "buraco negro": "astronomia",
  vikings: "mitologia-nordica",
};

export function matchTopicKit(canonicalTitle: string): { interest: Interest; exact: boolean } | undefined {
  const key = norm(canonicalTitle);
  if (!key) return;
  const exact = INTERESTS.find((i) => [norm(i.name), i.slug.replace(/-/g, " "), norm(i.kw)].includes(key));
  if (exact) return { interest: exact, exact: true };
  const bridge = getInterest(TOPIC_BRIDGES[key] ?? "");
  if (bridge) return { interest: bridge, exact: false };
}

export function searchInterests(q: string): Interest[] {
  const n = norm(q);
  if (!n) return [];
  const scored = INTERESTS.map((i) => {
    const hay = [norm(i.name), i.slug.replace(/-/g, " "), norm(i.kw), ...(SYNONYMS[i.slug] ?? [])];
    let s = 0;
    for (const h of hay) {
      if (h === n) s = Math.max(s, 10);
      else if (n.length >= 3 && (h.startsWith(n) || h.includes(` ${n}`))) s = Math.max(s, 6);
      else if (h.length >= 3 && ` ${n} `.includes(` ${h} `)) s = Math.max(s, 4);
    }
    return { i, s };
  }).filter((x) => x.s > 0);
  return scored.sort((a, b) => b.s - a.s).map((x) => x.i);
}

export function searchItems(q: string): Item[] {
  const n = norm(q);
  if (n.length < 2) return [];
  return ITEMS.filter((it) => [it.title, it.originalTitle ?? "", it.creator ?? ""].some((f) => norm(f).includes(n))).slice(0, 40);
}
