import { mediaCredits } from "@/lib/editorial-media";

export default function ImageCredits() {
  return (
    <main className="space-y-5">
      <h1 className="display text-4xl">Créditos das imagens</h1>
      <ul className="space-y-3">
        {mediaCredits.map((credit) => (
          <li key={credit.path}>
            <a href={credit.source} className="break-words underline">{credit.title}</a>
            {" · "}{credit.author}
            {" · "}
            <a href={credit.licenseUrl} className="underline">{credit.license}</a>
            {" · Redimensionada e convertida para WebP"}
          </li>
        ))}
      </ul>
    </main>
  );
}

