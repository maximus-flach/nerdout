"use client";
/* "Para começar": produtos do kit (lista fixa por kit, filtrada pela idade mínima de cada produto). Visual, com
   ícone por produto e faixa de preço; abre a loja em nova aba. */
import type { CSSProperties } from "react";
import { kitProducts, shopAge } from "@/lib/shop";
import { Obj3D } from "@/components/Obj3D";
import { shopObj } from "@/lib/objetos";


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
              <span className="shop-ico" aria-hidden><Obj3D name={shopObj(p.n)} size={46} /></span>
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
