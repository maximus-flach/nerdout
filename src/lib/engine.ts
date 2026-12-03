"use client";
/**
 * Motor de "temas abertos": monta um kit para QUALQUER assunto, direto do navegador, só com fontes abertas
 * e verificáveis (nada inventado por IA). Separa por tipo, como os kits da curadoria:
 *   Leitura (Wikipedia PT) · Vídeos/canais (do kit da curadoria mais próximo + busca no YouTube)
 *   Livros (Apple Books Brasil, em português) · Filmes/séries/docs/jogos (Wikidata "tema principal" + pôster da Wikipedia)
 *   Podcasts (Apple Podcasts Brasil) · Mão na massa (atividades da curadoria + desafios do tema)
 * Cache no aparelho por 7 dias.
 */
import { ITEMS, getItem, norm, searchInterests, type Item, type Kind, type Section } from "./catalog";

export interface TopicKit {
  title: string;
  qid?: string;
  extract: string;
  image?: string;
  url: string;
  related: string[];
  alternatives: string[];
  sections: Partial<Record<Section | "read", Item[]>>;
  nearest?: string; // slug do kit da curadoria mais próximo
  fetchedAt: number;
  adult?: boolean;
}

const TTL = 7 * 24 * 3600 * 1000;
const CK = (t: string) => `nerdout:tema3:${norm(t)}`;
const enc = encodeURIComponent;

async function j<T = unknown>(url: string, ms = 12000): Promise<T | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
    if (!r.ok) return null;
    return (await r.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/** termos que tornam um tema impróprio para menores (filtro conservador) */
const ADULT = /\b(sexo|sexual|pornogra|er[oó]tic|prostitu|nudez|bdsm|fetich|drogas? il[ií]citas|coca[ií]na|hero[ií]na|suic[ií]d)/i;
export const isAdultText = (s: string) => ADULT.test(s);
const NOISE = /^(Lista d|Anexo:|Campeonato .* de \d{4}|Grande Prêmio .* de \d{4}|Temporada |\d{4} )/;
const PT_WORDS = /\b(que|não|uma|para|com|como|mais|dos|das|pelo|pela|você|também|livro|história)\b|ção|ões/gi;
const EN_WORDS = /\b(the|and|with|from|this|that|book|which|their|your)\b/gi;
const isPt = (s: string) => (s.match(PT_WORDS)?.length ?? 0) > (s.match(EN_WORDS)?.length ?? 0);
const stripHtml = (s?: string) => (s ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

interface WikiSearch { query?: { search: { title: string }[] } }
interface WikiSummary { title: string; type?: string; extract?: string; thumbnail?: { source: string }; wikibase_item?: string; content_urls?: { desktop?: { page?: string } } }

export async function resolveTopic(q: string): Promise<{ title: string; alternatives: string[] } | null> {
  const s = await j<WikiSearch>(`https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${enc(q)}&srlimit=6&format=json&origin=*`);
  const hits = s?.query?.search?.map((h) => h.title) ?? [];
  if (!hits.length) return null;
  return { title: hits[0], alternatives: hits.slice(1, 6) };
}

export function cachedKit(title: string): TopicKit | null {
  try {
    const raw = localStorage.getItem(CK(title));
    if (!raw) return null;
    const k = JSON.parse(raw) as TopicKit;
    return Date.now() - k.fetchedAt < TTL ? k : null;
  } catch {
    return null;
  }
}

export async function buildKit(query: string): Promise<TopicKit | null> {
  const hit = cachedKit(query);
  if (hit) return hit;
  const res = await resolveTopic(query);
  if (!res) return null;
  let { title } = res;
  const cached = cachedKit(title);
  if (cached) return cached;

  let sum = await j<WikiSummary>(`https://pt.wikipedia.org/api/rest_v1/page/summary/${enc(title.replace(/ /g, "_"))}`);
  if (sum?.type === "disambiguation" && res.alternatives[0]) {
    title = res.alternatives[0];
    sum = await j<WikiSummary>(`https://pt.wikipedia.org/api/rest_v1/page/summary/${enc(title.replace(/ /g, "_"))}`);
  }
  if (!sum) return null;
  title = sum.title || title;
  const qid = sum.wikibase_item;
  const extract = sum.extract ?? "";
  const url = sum.content_urls?.desktop?.page ?? `https://pt.wikipedia.org/wiki/${enc(title.replace(/ /g, "_"))}`;
  const slug = norm(title).replace(/[^a-z0-9]+/g, "-");
  const nearest = searchInterests(query)[0] ?? searchInterests(title)[0];

  const [related, works, books, pods] = await Promise.all([
    relatedTopics(title),
    qid ? worksAbout(qid) : Promise.resolve([] as Item[]),
    booksAbout(title, query),
    podcasts(title),
  ]);

  const fromNearest = (k: Section) => (nearest?.sections[k] ?? []).map(getItem).filter(Boolean).slice(0, 6) as Item[];
  const base = { lang: "pt" as const, minAge: 11, interests: [] as string[] };
  const sections: TopicKit["sections"] = {
    read: [{ ...base, id: `wp-${slug}`, kind: "read", title: `Verbete: ${title}`, creator: "Wikipedia em português", description: extract, url, image: null, source: "Wikipedia" }],
    video: [
      ...fromNearest("video"),
      { ...base, id: `yt-busca-${slug}`, kind: "video", format: "Busca", title: `Mais vídeos longos sobre ${title}`, creator: "Busca no YouTube (mais de 20 min)",
        description: "", url: `https://www.youtube.com/results?search_query=${enc(title + " documentário")}&sp=EgIYAg%253D%253D`, image: null, source: "YouTube" },
    ],
    book: books,
    film: works.filter((w) => w.kind === "film"),
    series: works.filter((w) => w.kind === "series"),
    game: works.filter((w) => w.kind === "game"),
    podcast: pods,
    channel: fromNearest("channel"),
    activity: [
      { ...base, id: `act-${slug}-explique`, kind: "activity", title: `Explique ${title} para alguém em 2 minutos, sem olhar o celular`, creator: "Desafio NerdOut",
        cost: "R$ 0", duration: "10 min", description: "Ensinar é o jeito mais rápido de descobrir o que você entendeu de verdade.", url: null, image: null, source: "Curadoria NerdOut" },
      { ...base, id: `act-${slug}-mapa`, kind: "activity", title: `Desenhe à mão um mapa do que você já sabe sobre ${title} e marque 3 dúvidas`, creator: "Desafio NerdOut",
        cost: "R$ 0", duration: "20 min", description: "Papel e caneta. As dúvidas viram os próximos temas para explorar.", url: null, image: null, source: "Curadoria NerdOut" },
      { ...base, id: `act-${slug}-biblioteca`, kind: "activity", title: `Vá à biblioteca e peça um livro sobre ${title}`, creator: "Desafio NerdOut",
        cost: "R$ 0", duration: "1 h", description: "", url: null, image: null, source: "Curadoria NerdOut" },
      ...fromNearest("activity"),
    ],
  };
  const kit: TopicKit = {
    title, qid, extract, image: sum.thumbnail?.source, url, related, sections, nearest: nearest?.slug,
    alternatives: res.alternatives.filter((a) => a !== title).slice(0, 4), fetchedAt: Date.now(), adult: isAdultText(title + " " + extract),
  };
  try { localStorage.setItem(CK(title), JSON.stringify(kit)); if (norm(query) !== norm(title)) localStorage.setItem(CK(query), JSON.stringify(kit)); } catch {}
  return kit;
}

async function relatedTopics(title: string): Promise<string[]> {
  const r = await j<WikiSearch>(`https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${enc("morelike:" + title)}&srlimit=14&format=json&origin=*`);
  const seen = new Set<string>();
  return (r?.query?.search ?? []).map((h) => h.title)
    .filter((t) => !NOISE.test(t) && !isAdultText(t))
    .filter((t) => { const k = norm(t).split(" ").slice(0, 2).join(" "); if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, 8);
}

interface ITunes { results: Record<string, unknown>[] }
/** livros em português (Apple Books Brasil), filtrando edições estrangeiras e materiais de baixa qualidade */
async function booksAbout(title: string, query: string): Promise<Item[]> {
  const r = await j<ITunes>(`https://itunes.apple.com/search?term=${enc(title)}&media=ebook&country=BR&lang=pt_br&limit=40`);
  const key = norm(title).split(/\s+/).filter((w) => w.length > 3);
  const q2 = norm(query).split(/\s+/).filter((w) => w.length > 3);
  const out: Item[] = [];
  const seen = new Set<string>();
  for (const b of r?.results ?? []) {
    const name = String(b.trackName ?? ""), desc = stripHtml(String(b.description ?? ""));
    const genres = (b.genres as string[] | undefined) ?? [];
    if (!isPt(name + " " + desc.slice(0, 400))) continue;
    if (/resumo|caderno|apostila|concurso|enem|vestibular|box|kit /i.test(name)) continue;
    const hay = norm(name + " " + genres.join(" ") + " " + desc.slice(0, 300));
    if (![...key, ...q2].some((k) => hay.includes(k))) continue;
    if (isAdultText(name + " " + genres.join(" "))) continue;
    const k = norm(name).slice(0, 30);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({
      id: `ab-${b.trackId}`, kind: "book", format: "Livro", title: name, creator: String(b.artistName ?? ""),
      year: Number(String(b.releaseDate ?? "").slice(0, 4)) || null, description: desc.slice(0, 500),
      image: String(b.artworkUrl100 ?? "").replace("100x100bb", "400x600bb") || null, url: String(b.trackViewUrl ?? ""),
      lang: "pt", hasPt: true, genres: genres.filter((g) => g !== "Livros").slice(0, 3), minAge: 13, source: "Apple Books", interests: [],
    });
    if (out.length >= 8) break;
  }
  return out;
}

interface SparqlRes { results: { bindings: Record<string, { value: string }>[] } }
const TYPE_KIND: Record<string, { kind: Kind; format: string }> = {
  Q11424: { kind: "film", format: "Filme" }, Q5398426: { kind: "series", format: "Série" }, Q93204: { kind: "series", format: "Documentário" },
  Q7889: { kind: "game", format: "Videogame" }, Q131436: { kind: "game", format: "Jogo de tabuleiro" },
};
/** filmes, séries, documentários e jogos cujo TEMA PRINCIPAL (P921) é o assunto, ordenados por relevância (nº de Wikipedias) */
async function worksAbout(qid: string): Promise<Item[]> {
  const q = `SELECT ?w ?wLabel ?type (MIN(?y) AS ?year) (SAMPLE(?ciLabel) AS ?ci) (SAMPLE(?pt) AS ?ptwiki) (SAMPLE(?en) AS ?enwiki) ?links WHERE {
    ?w wdt:P921 wd:${qid} . VALUES ?type { wd:Q11424 wd:Q5398426 wd:Q93204 wd:Q7889 wd:Q131436 } ?w wdt:P31 ?type .
    ?w wikibase:sitelinks ?links . FILTER(?links >= 6)
    OPTIONAL { ?w wdt:P577 ?d . BIND(YEAR(?d) AS ?y) }
    OPTIONAL { ?w wdt:P3216 ?c . ?c rdfs:label ?ciLabel . FILTER(LANG(?ciLabel) = "pt") }
    OPTIONAL { ?pt schema:about ?w ; schema:isPartOf <https://pt.wikipedia.org/> . }
    OPTIONAL { ?en schema:about ?w ; schema:isPartOf <https://en.wikipedia.org/> . }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "pt-br,pt,en". }
  } GROUP BY ?w ?wLabel ?type ?links ORDER BY DESC(?links) LIMIT 18`;
  const r = await j<SparqlRes>(`https://query.wikidata.org/sparql?format=json&query=${enc(q)}`, 15000);
  const seen = new Set<string>();
  const rows: { it: Item; en?: string }[] = [];
  for (const b of r?.results.bindings ?? []) {
    const id = b.w.value.split("/").pop()!;
    const t = TYPE_KIND[b.type.value.split("/").pop()!];
    if (!t || seen.has(id)) continue;
    seen.add(id);
    const label = /^Q\d+$/.test(b.wLabel?.value ?? "") && b.ptwiki ? decodeURIComponent(b.ptwiki.value.split("/wiki/")[1]).replace(/_/g, " ").replace(/\s*\([^)]*\)$/, "") : b.wLabel?.value ?? "";
    if (/^Q\d+$/.test(label)) continue;
    const m = (b.ci?.value ?? "").match(/\b(10|12|14|16|18)\b/);
    const ci = m ? Number(m[1]) : /livre/i.test(b.ci?.value ?? "") ? 0 : null;
    rows.push({
      en: b.enwiki?.value,
      it: {
        id: "wd-" + id.toLowerCase(), kind: t.kind, format: t.format, title: label, year: b.year ? Number(b.year.value) : null,
        description: "", classind: ci, ageSource: ci !== null ? "ClassInd" : "estimativa conservadora",
        url: b.ptwiki?.value ?? b.enwiki?.value ?? `https://www.wikidata.org/wiki/${id}`, lang: b.ptwiki ? "pt" : "en",
        minAge: ci ?? 18, source: "Wikidata/Wikipedia", image: null, interests: [],
      },
    });
  }
  // pôsteres: resumo da Wikipedia em inglês (inclui pôster/capa oficial)
  await Promise.all(rows.slice(0, 14).map(async (row) => {
    if (!row.en) return;
    const t = decodeURIComponent(row.en.split("/wiki/")[1]);
    const s = await j<WikiSummary>(`https://en.wikipedia.org/api/rest_v1/page/summary/${enc(t)}`, 8000);
    if (s?.thumbnail?.source) row.it.image = s.thumbnail.source;
    if (s?.extract && !row.it.description) row.it.description = s.extract.slice(0, 400);
  }));
  return rows.map((r) => r.it);
}

async function podcasts(title: string): Promise<Item[]> {
  const r = await j<ITunes>(`https://itunes.apple.com/search?term=${enc(title)}&media=podcast&country=BR&lang=pt_br&limit=20`);
  const key = norm(title).split(" ").filter((w) => w.length > 2);
  return (r?.results ?? [])
    .filter((p) => key.some((k) => norm(String(p.collectionName ?? "")).includes(k)))
    .filter((p) => Number(p.trackCount ?? 0) >= 8 && !isAdultText(String(p.collectionName ?? "")))
    .slice(0, 6)
    .map((p) => ({
      id: `pod-${p.collectionId}`, kind: "podcast" as Kind, format: "Podcast", title: String(p.collectionName), creator: String(p.artistName ?? "Podcast"),
      description: `${p.trackCount ?? "?"} episódios · ${p.primaryGenreName ?? ""}`, url: String(p.collectionViewUrl ?? ""), lang: "pt" as const,
      minAge: 13, source: "Apple Podcasts", image: String(p.artworkUrl600 ?? p.artworkUrl100 ?? "") || null, interests: [],
    }));
}

/** temas abertos sugeridos: cada um vira um kit gerado na hora */
export const OPEN_TOPICS: { group: string; topics: string[] }[] = [
  { group: "Universo", topics: ["Buraco negro", "Sistema Solar", "Exoplaneta", "Estação Espacial Internacional", "Big Bang", "Marte"] },
  { group: "Planeta Terra", topics: ["Vulcão", "Tubarão", "Floresta Amazônica", "Terremoto", "Pantanal", "Antártida"] },
  { group: "Corpo e mente", topics: ["Sono", "Memória", "Sistema imunológico", "Estoicismo", "Sonho", "Emoção"] },
  { group: "História", topics: ["Revolução Francesa", "Império Inca", "Império Mongol", "Guerra Fria", "Piratas", "Astecas"] },
  { group: "Tecnologia", topics: ["Computador quântico", "Internet", "Criptografia", "Linux", "Energia solar", "Carro elétrico"] },
  { group: "Esportes", topics: ["Surfe", "Escalada", "Jiu-jitsu brasileiro", "Basquetebol", "Vôlei", "Olimpíadas"] },
  { group: "Arte e cultura", topics: ["Jazz", "Samba", "Cordel", "Bossa nova", "Barroco", "Arte de rua"] },
  { group: "Mãos à obra", topics: ["Cerâmica", "Apicultura", "Café", "Cervejaria caseira", "Bonsai", "Encadernação"] },
  { group: "Mistérios", topics: ["Triângulo das Bermudas", "Stonehenge", "Ilha de Páscoa", "Atlântida", "Manuscrito Voynich", "Área 51"] },
];

/** itens que existem tanto no catálogo quanto num kit aberto usam a versão do catálogo (mais completa) */
export const preferCatalog = (it: Item): Item => getItem(it.id) ?? ITEMS.find((x) => x.id === it.id) ?? it;
