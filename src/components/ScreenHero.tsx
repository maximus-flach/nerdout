"use client";
/* eslint-disable @next/next/no-img-element */
/* Faixa fotográfica para telas que eram só texto (Entrar, Guia, Planos, Piloto, vazios). Foto licenciada do acervo
   editorial, gradiente para leitura e Ken Burns lento (parado com "reduzir movimento"). */
import { interestMedia, missionMedia } from "@/lib/editorial-media";

export function ScreenHero({ topic, title, kicker, small = false }: { topic?: string; title?: string; kicker?: string; small?: boolean }) {
  const src = (topic && interestMedia(topic)) || missionMedia;
  if (!src) return null;
  return (
    <div className={`screen-hero brut ${small ? "screen-hero-sm" : ""}`} data-testid="screen-hero">
      <img src={src} alt="" decoding="async" />
      <span className="screen-hero-fade" aria-hidden />
      {(title || kicker) && (
        <div className="screen-hero-copy">
          {kicker && <span className="label text-[10px] text-creme">{kicker}</span>}
          {title && <span className="display block text-[40px] leading-[0.9] md:text-[56px]">{title}</span>}
        </div>
      )}
    </div>
  );
}
