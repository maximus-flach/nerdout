import type { Item } from "./catalog";
import { record } from "./personalization";

const linkHosts = new Set(["pt.wikipedia.org", "en.wikipedia.org", "www.wikidata.org",
  "books.apple.com", "podcasts.apple.com", "itunes.apple.com", "www.youtube.com", "openlibrary.org"]);
const imageHosts = new Set(["upload.wikimedia.org", "thumb.wikimedia.org", "covers.openlibrary.org", "i.ytimg.com"]);

function providerUrl(value: unknown, image = false) {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    if (image
      ? imageHosts.has(url.hostname) || /^is\d+-ssl\.mzstatic\.com$/.test(url.hostname)
      : linkHosts.has(url.hostname)) return url.href;
  } catch {}
  return null;
}

export function sanitizeExternalItems(input: unknown): Record<string, Item> {
  const kinds = new Set(["read", "book", "video", "series", "film", "game", "podcast", "activity"]);
  return Object.fromEntries(Object.entries(record(input)).flatMap(([id, value]) => {
    const item = record(value);
    if (!/^[a-z0-9_-]{1,180}$/.test(id) || item.id !== id || typeof item.title !== "string" ||
        typeof item.kind !== "string" || !kinds.has(item.kind)) return [];
    const url = providerUrl(item.url);
    const image = providerUrl(item.image, true);
    if (!url && item.kind !== "activity") return [];
    return [[id, {
      id, kind: item.kind as Item["kind"], title: item.title.slice(0, 500),
      creator: typeof item.creator === "string" ? item.creator.slice(0, 500) : undefined,
      description: typeof item.description === "string" ? item.description.slice(0, 4000) : undefined,
      duration: typeof item.duration === "string" ? item.duration.slice(0, 50) : undefined,
      cost: typeof item.cost === "string" ? item.cost.slice(0, 100) : undefined,
      materials: typeof item.materials === "string" ? item.materials.slice(0, 500) : undefined,
      source: typeof item.source === "string" ? item.source.slice(0, 100) : "Tema aberto",
      minAge: typeof item.minAge === "number" && item.minAge >= 11 && item.minAge <= 99 ? item.minAge : 18,
      classind: typeof item.classind === "number" && item.classind >= 0 && item.classind <= 18 ? item.classind : undefined,
      lang: item.lang === "pt" ? "pt" : "en",
      interests: Array.isArray(item.interests) ? item.interests.filter((slug): slug is string => typeof slug === "string" && /^[a-z0-9-]{1,90}$/.test(slug)).slice(0, 30) : [],
      url, image,
    }] as const];
  }));
}
