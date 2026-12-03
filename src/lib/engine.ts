"use client";
/**
 * Motor de "temas abertos": monta um Kit de Início para QUALQUER assunto, direto do navegador,
 * usando só fontes abertas e verificáveis (sem IA inventando nada):
 *   Wikipedia PT (resumo + temas relacionados) · Wikidata (filmes/séries/docs/jogos sobre o tema)
 *   Open Library (livros mais editados sobre o assunto) · iTunes (podcasts no Brasil)
 * Tudo vira cache no aparelho por 7 dias.
 */
import type { Item, Kind } from "./catalog";
import { norm } from "./catalog";

export type TopicRole = "start" | "deepen" | "offline";
export interface TopicItem extends Item { role: TopicRole }
export interface TopicKit {
  title: string;
  qid?: string;
  extract: string;
  image?: string;
  url: string;
  related: string[];
  alternatives: string[];
  items: TopicItem[];
  fetchedAt: number;
  adult?: boolean;
}

const TTL = 7 * 24 * 3600 * 1000;
const CK = (t: string) => `nerdout:tema2:${norm(t)}`;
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

const SPORTS_GENRES = /esporte|futebol|basquete|beisebol|hóquei|sports|football/i;
const NOISE = /^(Lista d|Anexo:|Campeonato .* de \d{4}|Grande Prêmio .* de \d{4}|Temporada |\d{4} )/;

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
  // página de desambiguação: tenta a próxima alternativa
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

  const [related, enLabel, works, pods] = await Promise.all([
    relatedTopics(title),
    qid ? englishLabel(qid) : Promise.resolve(null),
    qid ? worksAbout(qid) : Promise.resolve([] as TopicItem[]),
    podcasts(title, extract),
  ]);
  const books = await booksAbout(enLabel ?? title, title);

  const items: TopicItem[] = [
    {
      id: `wp-${slug}`, kind: "read", role: "start", title: `Verbete: ${title}`, creator: "Wikipedia em português",
      description: extract, url, lang: "pt", minAge: 11, source: "Wikipedia", image: null, interests: [],
    },
    {
      id: `yt-busca-${slug}`, kind: "video", role: "start", title: `Vídeos longos sobre ${title}`, creator: "Busca no YouTube (vídeos com mais de 20 min)",
      description: "Abre uma busca no YouTube filtrada por vídeos longos. Prefira documentários e aulas completas.",
      url: `https://www.youtube.com/results?search_query=${enc(title + " documentário OR aula")}&sp=EgIYAg%253D%253D`,
      lang: "pt", minAge: 11, source: "YouTube", image: null, interests: [],
    },
    ...books,
    ...works,
    ...pods,
    {
      id: `act-${slug}-explique`, kind: "activity", role: "offline", title: `Explique ${title} para alguém em 2 minutos, sem olhar o celular`,
      creator: "Desafio NerdOut", cost: "R$ 0", description: "Ensinar é o jeito mais rápido de descobrir o que você entendeu de verdade (técnica Feynman).",
      url: null, lang: "pt", minAge: 11, source: "Curadoria NerdOut", image: null, interests: [],
    },
    {
      id: `act-${slug}-mapa`, kind: "activity", role: "offline", title: `Desenhe à mão um mapa do que você já sabe sobre ${title} e marque 3 dúvidas`,
      creator: "Desafio NerdOut", cost: "R$ 0", description: "Papel e caneta. As dúvidas viram os próximos temas para explorar.",
      url: null, lang: "pt", minAge: 11, source: "Curadoria NerdOut", image: null, interests: [],
    },
  ];

  const kit: TopicKit = {
    title, qid, extract, image: sum.thumbnail?.source, url, related, alternatives: res.alternatives.filter((a) => a !== title).slice(0, 4),
    items, fetchedAt: Date.now(), adult: isAdultText(title + " " + extract),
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

async function englishLabel(qid: string): Promise<string | null> {
  const r = await j<{ entities?: Record<string, { labels?: Record<string, { value: string }> }> }>(
    `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${qid}&props=labels&languages=en&format=json&origin=*`);
  return r?.entities?.[qid]?.labels?.en?.value ?? null;
}

interface OLDoc { key: string; title: string; author_name?: string[]; first_publish_year?: number; language?: string[]; cover_i?: number; subject?: string[] }
async function booksAbout(subjectEn: string, titlePt: string): Promise<TopicItem[]> {
  const fields = "key,title,author_name,first_publish_year,language,cover_i,subject";
  const [a, b] = await Promise.all([
    j<{ docs: OLDoc[] }>(`https://openlibrary.org/search.json?q=${enc(`subject:"${subjectEn.toLowerCase()}"`)}&sort=editions&limit=8&fields=${fields}`),
    j<{ docs: OLDoc[] }>(`https://openlibrary.org/search.json?q=${enc(titlePt)}&language=por&limit=4&fields=${fields}`),
  ]);
  const docs = [...(a?.docs ?? []), ...(b?.docs ?? [])];
  const seen = new Set<string>();
  const out: TopicItem[] = [];
  for (const d of docs) {
    const k = norm(d.title);
    if (seen.has(k) || !d.author_name?.length) continue;
    seen.add(k);
    const subj = (d.subject ?? []).slice(0, 60).join(" ");
    // romances "de banca" marcados com o assunto por acaso não são um bom ponto de partida
    if (/love stories|harlequin|romance fiction|fiction, romance|contemporary romance/i.test(subj)) continue;
    const adult = isAdultText(subj);
    out.push({
      id: "ol-" + d.key.split("/").pop()!.toLowerCase(), kind: "book", role: "deepen", title: d.title,
      creator: d.author_name.slice(0, 2).join(", "), year: d.first_publish_year ?? null,
      description: "", url: `https://openlibrary.org${d.key}`, lang: d.language?.includes("por") ? "pt" : "en",
      hasPt: !!d.language?.includes("por"), minAge: adult ? 18 : 13, source: "Open Library",
      image: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : null, interests: [],
    });
    if (out.length >= 4) break;
  }
  return out;
}

interface SparqlRes { results: { bindings: Record<string, { value: string }>[] } }
const TYPE_KIND: Record<string, Kind> = { Q11424: "watch", Q5398426: "watch", Q93204: "watch", Q7889: "game" };
async function worksAbout(qid: string): Promise<TopicItem[]> {
  const q = `SELECT ?w ?wLabel ?type (MIN(?y) AS ?year) (SAMPLE(?ciLabel) AS ?ci) (SAMPLE(?pt) AS ?ptwiki) ?links WHERE {
    ?w wdt:P921 wd:${qid} . VALUES ?type { wd:Q11424 wd:Q5398426 wd:Q93204 wd:Q7889 } ?w wdt:P31 ?type .
    ?w wikibase:sitelinks ?links .
    OPTIONAL { ?w wdt:P577 ?d . BIND(YEAR(?d) AS ?y) }
    OPTIONAL { ?w wdt:P3216 ?c . ?c rdfs:label ?ciLabel . FILTER(LANG(?ciLabel) = "pt") }
    OPTIONAL { ?pt schema:about ?w ; schema:isPartOf <https://pt.wikipedia.org/> . }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "pt-br,pt,en". }
  } GROUP BY ?w ?wLabel ?type ?links ORDER BY DESC(?links) LIMIT 12`;
  const r = await j<SparqlRes>(`https://query.wikidata.org/sparql?format=json&query=${enc(q)}`, 15000);
  const seen = new Set<string>();
  const out: TopicItem[] = [];
  for (const b of r?.results.bindings ?? []) {
    const label0 = b.wLabel?.value ?? "";
    const id = b.w.value.split("/").pop()!;
    const label = /^Q\d+$/.test(label0) && b.ptwiki ? decodeURIComponent(b.ptwiki.value.split("/wiki/")[1]).replace(/_/g, " ").replace(/\s*\([^)]*\)$/, "") : label0;
    if (/^Q\d+$/.test(label) || seen.has(norm(label))) continue;
    seen.add(norm(label));
    const typeQ = b.type.value.split("/").pop()!;
    const m = (b.ci?.value ?? "").match(/\b(10|12|14|16|18)\b/) ;
    const livre = /livre/i.test(b.ci?.value ?? "");
    const ci = m ? Number(m[1]) : livre ? 0 : null;
    out.push({
      id: "wd-" + id.toLowerCase(), kind: TYPE_KIND[typeQ] ?? "watch", role: "deepen", title: label,
      year: b.year ? Number(b.year.value) : null,
      creator: typeQ === "Q7889" ? "Jogo" : typeQ === "Q93204" ? "Documentário" : typeQ === "Q5398426" ? "Série" : "Filme",
      description: "", classind: ci, classindKnown: ci !== null,
      url: b.ptwiki?.value ?? `https://www.wikidata.org/wiki/${id}`, lang: b.ptwiki ? "pt" : "en",
      minAge: TYPE_KIND[typeQ] === "game" ? (ci ?? 13) : (ci ?? 18), source: "Wikidata", image: null, interests: [],
    });
    if (out.length >= 5) break;
  }
  return out;
}

interface ITunes { results: { collectionId: number; collectionName: string; artistName?: string; collectionViewUrl: string; artworkUrl600?: string; artworkUrl100?: string; primaryGenreName?: string; trackCount?: number }[] }
async function podcasts(title: string, extract: string): Promise<TopicItem[]> {
  const r = await j<ITunes>(`https://itunes.apple.com/search?term=${enc(title)}&media=podcast&country=BR&limit=15`);
  const key = norm(title).split(" ").filter((w) => w.length > 2);
  const sporty = SPORTS_GENRES.test(extract);
  return (r?.results ?? [])
    .filter((p) => key.some((k) => norm(p.collectionName).includes(k)))
    .filter((p) => sporty || !SPORTS_GENRES.test(p.primaryGenreName ?? ""))
    .filter((p) => (p.trackCount ?? 0) >= 5 && !isAdultText(p.collectionName))
    .slice(0, 3)
    .map((p) => ({
      id: `pod-${p.collectionId}`, kind: "podcast" as Kind, role: "deepen" as TopicRole, title: p.collectionName,
      creator: p.artistName ?? "Podcast", description: `${p.trackCount ?? "?"} episódios · ${p.primaryGenreName ?? ""}`,
      url: p.collectionViewUrl, lang: "pt" as const, minAge: 13, source: "Apple Podcasts",
      image: p.artworkUrl600 ?? p.artworkUrl100 ?? null, interests: [],
    }));
}

/** Temas abertos sugeridos: cada um vira um Kit gerado na hora. */
export const OPEN_TOPICS: { group: string; topics: string[] }[] = [
  { group: "Universo", topics: ["Buraco negro", "Sistema Solar", "Exoplaneta", "Estação Espacial Internacional", "Big Bang", "Marte"] },
  { group: "Planeta Terra", topics: ["Vulcão", "Tubarão", "Oceano", "Floresta Amazônica", "Terremoto", "Dinossauro"] },
  { group: "Corpo e mente", topics: ["Sono", "Memória", "Cérebro humano", "Sistema imunológico", "Neurociência", "Estoicismo"] },
  { group: "História", topics: ["Vikings", "Samurai", "Antigo Egito", "Revolução Francesa", "Segunda Guerra Mundial", "Império Inca"] },
  { group: "Tecnologia", topics: ["Computador quântico", "Internet", "Criptografia", "Robótica", "Videogame", "Linux"] },
  { group: "Esportes", topics: ["Fórmula 1", "Skate", "Xadrez", "Surfe", "Escalada", "Jiu-jitsu brasileiro"] },
  { group: "Arte e cultura", topics: ["Anime", "Mangá", "Cinema", "Jazz", "Grafite", "Origami"] },
  { group: "Mãos à obra", topics: ["Marcenaria", "Fermentação", "Jardinagem", "Crochê", "Aquarismo", "Cerâmica"] },
  { group: "Mistérios", topics: ["Triângulo das Bermudas", "Stonehenge", "Ilha de Páscoa", "Atlântida", "Manuscrito Voynich", "Área 51"] },
];
