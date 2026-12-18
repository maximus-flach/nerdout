/** Vitrine "Para começar": produtos por kit, compra de livros/jogos (tabuleiro e videogame em mídia física) e materiais
 *  das atividades (Shopee). Lista FIXA, igual para todos (sem personalizar por perfil). Regra de segurança: produto com
 *  idade mínima acima da faixa da pessoa não aparece (faixa desconhecida conta como 11).
 *  Link, nesta ordem: shop-links.json (colado à mão na planilha) → anúncio específico revisado do Feed de produto
 *  (shop-picks.json, scripts/shop-picks.py) → busca na Shopee. Os dois últimos usam o link longo oficial de afiliado
 *  (an_redir + affiliate_id), que dá comissão sem gerar link no painel. sub_id = origem-kit (ex.: site-astronomia). */
import shop from "@/data/shop.json";
import links from "@/data/shop-links.json";
import picks from "@/data/shop-picks.json";

export interface ShopProduct { k: string; n: string; q: string; p: string; a: number; o: number }
export interface ShopMaterial { n: string; q: string; a: number }
const KITS = shop.kits as Record<string, ShopProduct[]>;
const ITEMS = shop.items as Record<string, { q: string; s?: string }>;
const ACTS = (shop as { acts?: Record<string, ShopMaterial[]> }).acts ?? {};
const LINKS = links as Record<string, string>;
const PICKS = picks as Record<string, string>;
/** ID de afiliado da NerdOut no Programa de Afiliados Shopee (público: aparece em todo link de afiliado) */
export const AFFILIATE_ID = "18395271384";
const ORIGIN = typeof navigator !== "undefined" && navigator.product === "ReactNative" ? "app" : "site";
/** sub_id: só letras/números por parte; o hífen separa as partes (origem-kit) */
const subId = (tag: string) => [ORIGIN, tag.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 40) || "geral"].join("-");
export const affiliateUrl = (target: string, tag: string) =>
  `https://s.shopee.com.br/an_redir?origin_link=${encodeURIComponent(target)}&affiliate_id=${AFFILIATE_ID}&sub_id=${subId(tag)}`;
const search = (q: string, tag: string) => affiliateUrl("https://shopee.com.br/search?keyword=" + encodeURIComponent(q), tag);
/** link final de uma chave: manual → anúncio revisado → busca */
const linkFor = (key: string, q: string, tag: string) =>
  LINKS[key] ?? (PICKS[key] ? affiliateUrl("https://shopee.com.br/product/" + PICKS[key], tag) : search(q, tag));

/** idade a partir da faixa do app (18+ = sem limite; desconhecida = 11) */
export const shopAge = (band: string | null | undefined) => (band === "18+" ? 99 : band === "16-17" ? 16 : band === "13-15" ? 13 : 11);

export function kitProducts(slug: string, age: number, limit = 6): (ShopProduct & { url: string })[] {
  return (KITS[slug] ?? []).filter((p) => p.a <= age).slice(0, limit).map((p) => ({ ...p, url: linkFor(p.k, p.q, slug) }));
}

/** compra de um item do catálogo (livro, jogo de tabuleiro ou videogame em mídia física), respeitando a idade mínima do item */
export function itemBuyUrl(id: string, itemMinAge: number, age: number): string | null {
  const it = ITEMS[id];
  if (!it || itemMinAge > age) return null;
  return linkFor(id, it.q, it.s ?? (id.startsWith("ol-") || id.startsWith("ab-") ? "livro" : "jogo"));
}

/** materiais à venda de uma atividade com custo (lista fechada e segura; a idade da atividade já foi aplicada) */
export function activityMaterials(id: string, age: number, kit = "atividade"): (ShopMaterial & { url: string })[] {
  return (ACTS[id] ?? []).filter((m) => m.a <= age).map((m, i) => ({ ...m, url: linkFor(`${id}:${i}`, m.q, kit) }));
}
