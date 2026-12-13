/** Vitrine "Para começar": produtos por kit e compra de livros/jogos de tabuleiro (Shopee).
 *  Lista FIXA por kit, igual para todos (sem personalizar por perfil). Regra de segurança: produto com idade mínima
 *  acima da faixa da pessoa não aparece (faixa desconhecida conta como 11). Link: de afiliado quando preenchido em
 *  shop-links.json (scripts/afiliados-shopee.py --importar); senão, busca na Shopee. */
import shop from "@/data/shop.json";
import links from "@/data/shop-links.json";

export interface ShopProduct { k: string; n: string; q: string; p: string; a: number; o: number }
const KITS = shop.kits as Record<string, ShopProduct[]>;
const ITEMS = shop.items as Record<string, { q: string }>;
const LINKS = links as Record<string, string>;
const search = (q: string) => "https://shopee.com.br/search?keyword=" + encodeURIComponent(q);

/** idade a partir da faixa do app (18+ = sem limite; desconhecida = 11) */
export const shopAge = (band: string | null | undefined) => (band === "18+" ? 99 : band === "16-17" ? 16 : band === "13-15" ? 13 : 11);

export function kitProducts(slug: string, age: number, limit = 6): (ShopProduct & { url: string })[] {
  return (KITS[slug] ?? []).filter((p) => p.a <= age).slice(0, limit).map((p) => ({ ...p, url: LINKS[p.k] ?? search(p.q) }));
}

/** compra de um item do catálogo (livro ou jogo de tabuleiro), respeitando a idade mínima do item */
export function itemBuyUrl(id: string, itemMinAge: number, age: number): string | null {
  const it = ITEMS[id];
  if (!it || itemMinAge > age) return null;
  return LINKS[id] ?? search(it.q);
}
