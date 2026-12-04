import Link from "next/link";
import { notFound } from "next/navigation";
import { DOCS, LEGAL_VERSION, getDoc } from "@/lib/legal";

export const dynamicParams = false;
export function generateStaticParams() { return DOCS.map((d) => ({ doc: d.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }) {
  const d = getDoc((await params).doc); return { title: d ? `${d.title} · NerdOut` : "NerdOut" };
}

export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const d = getDoc((await params).doc); if (!d) notFound();
  return (
    <main className="max-w-2xl space-y-6">
      <h1 className="display text-4xl md:text-5xl">{d.title}</h1>
      <p className="text-lg">{d.intro}</p>
      {d.blocks.map((b, i) => (
        <section key={i} className="space-y-2">
          {b.h && <h2 className="display text-2xl">{b.h}</h2>}
          {b.p?.map((t, j) => <p key={j} className="leading-relaxed">{t}</p>)}
          {b.li && <ul className="list-disc space-y-1 pl-6 leading-relaxed">{b.li.map((t, j) => <li key={j}>{t}</li>)}</ul>}
        </section>
      ))}
      <p className="text-sm text-white/70">Versão {LEGAL_VERSION}.</p>
      <nav aria-label="Documentos legais" className="flex flex-wrap gap-x-4">
        {DOCS.filter((x) => x.slug !== d.slug).map((x) => <Link key={x.slug} href={`/legal/${x.slug}/`} className="inline-flex min-h-11 items-center underline">{x.title}</Link>)}
      </nav>
    </main>
  );
}
