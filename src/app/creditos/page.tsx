/* eslint-disable @next/next/no-img-element */
import { mediaCredits } from "@/lib/editorial-media";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default function ImageCredits() {
  return (
    <main className="space-y-5">
      <h1 className="display text-4xl">Créditos das imagens</h1>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {mediaCredits.map((credit) => (
          <li key={credit.path} className="credit-card flex min-w-0 gap-3 border-2 border-white/25 p-2 text-sm">
            <img src={`${base}/${credit.path}`} alt="" loading="lazy" decoding="async" className="h-16 w-24 shrink-0 object-cover" />
            <span className="min-w-0 [overflow-wrap:anywhere]">
            <a href={credit.source} className="break-words underline">{credit.title}</a>
            {" · "}{credit.author}
            {" · "}
            <a href={credit.licenseUrl} className="underline">{credit.license}</a>
            {" · Redimensionada e convertida para WebP"}
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}

