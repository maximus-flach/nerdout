"use client";
/* "Para começar": produtos do kit (lista fixa por kit, filtrada pela idade mínima de cada produto). Visual, com
   ícone por produto e faixa de preço; abre a loja em nova aba. */
import type { CSSProperties } from "react";
import { kitProducts, shopAge } from "@/lib/shop";

const ICON: [RegExp, string][] = [[/lanterna/i, "🔦"], [/saco de dormir/i, "🛌"], [/canivete|multiferramenta|ferramentas|chave/i, "🧰"], [/garrafa/i, "🧴"], [/kit de primeiros|manta/i, "⛑️"], [/relógio|timer|cronômetro/i, "⏱️"], [/luminária/i, "💡"], [/binóc|telesc|luneta/i, "🔭"], [/violão|guitarra|afinador|capotraste|palheta|encordo/i, "🎸"], [/xadrez/i, "♟️"], [/cubo/i, "🧩"], [/livro|box|atlas|guia|antologia|mangá|duna/i, "📚"],
  [/jogo|catan|ticket|dixit|codenames|azul|war|santorini|carcassonne|detetive/i, "🎲"], [/dado|rpg|escudo do mestre|grid/i, "🎲"], [/papel|origami/i, "📄"], [/aquarela|tinta|pincel|pintar/i, "🎨"],
  [/lápis|caneta|nanquim|marcador|sketch|caderno|planner|diário|fichas|bloco/i, "✏️"], [/arduino|robô|raspberry|micro:bit|protoboard|solda|multímetro|circuito/i, "🤖"], [/microsc|lupa|lâmina/i, "🔬"],
  [/semente|vaso|terrário|jardin|regador|bonsai/i, "🌱"], [/aquário|filtro|aquecedor|planta aquática/i, "🐠"], [/bola|gol|cone|caneleira/i, "⚽"], [/skate/i, "🛹"], [/bike|capacete|farol|bomba de ar|cadeado/i, "🚲"],
  [/barraca|saco de dormir|lanterna|isolante|mochila|bastão|bússola/i, "🏕️"], [/câmera|tripé|lente|ring light|gimbal|rebatedor|claquete|iluminador/i, "📷"], [/microfone|fone|interface|midi|pop filter|caixa de som/i, "🎧"],
  [/baqueta|pad|cajón|metrônomo/i, "🥁"], [/lego|blocos|maquete|modelismo|miniatura|castelo|catapulta/i, "🧱"], [/argila|esteca|torno|gesso/i, "🏺"], [/crochê|tricô|costura|bordado/i, "🧶"],
  [/balança|batedeira|forma|utensíl|faca|avental|banneton|raspador|pote|termômetro|bico/i, "🍳"], [/kit de química|tubo|béquer|óculos de proteção|ph/i, "🧪"], [/ímã|prisma|pêndulo/i, "🧲"],
  [/mapa|globo|planisfério|pôster/i, "🗺️"], [/tapete|almofada|ioga|ampulheta/i, "🧘"], [/luva|kimono|bandagem|protetor/i, "🥊"], [/natação|snorkel|touca|prancha/i, "🏊"], [/mágica|baralho/i, "🎩"]];
const icon = (n: string) => ICON.find(([r]) => r.test(n))?.[1] ?? "🛒";

export function KitShop({ slug, ageBand, name }: { slug: string; ageBand: string | null | undefined; name: string }) {
  const list = kitProducts(slug, shopAge(ageBand));
  if (!list.length) return null;
  return (
    <section className="mt-12" aria-label={`Para começar: ${name}`} data-testid="kit-shop">
      <h2 className="display text-[34px] leading-none md:text-[44px]">Para <span className="text-roxo-claro">começar</span></h2>
      <ul className="no-scrollbar mt-4 flex gap-3 overflow-x-auto pb-2">
        {list.map((p, i) => (
          <li key={p.k} className="shop-card" style={{ "--i": i } as CSSProperties}>
            <a href={p.url} target="_blank" rel="noopener noreferrer sponsored" className="flex h-full flex-col gap-2 p-3">
              <span className="shop-ico" aria-hidden>{icon(p.n)}</span>
              <span className="font-semibold leading-tight">{p.n}</span>
              <span className="label mt-auto text-[10px] text-white/60">R$ {p.p}</span>
              <span className="shop-cta">Ver na Shopee ↗</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
