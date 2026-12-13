import { ScreenHero } from "@/components/ScreenHero";
import Link from "next/link";

export default function About() {
  return (
    <main className="max-w-2xl space-y-6">
      <ScreenHero topic="viagens" small />
      <h1 className="display text-5xl md:text-7xl">O NerdOut é <span className="text-roxo-claro">gratuito</span></h1>
      <section className="painel space-y-4 p-5 md:p-8">
        <p>Todos os kits, o mapa, o guia, a biblioteca e as conquistas estão abertos para todo mundo, sem anúncios.</p>
        <p>A conta é opcional e serve só para guardar seu progresso e usar em outros aparelhos.</p>
        <Link href="/" className="btn-tinta cheio">Começar a explorar</Link>
      </section>
      <Link href="/perfil/" className="inline-flex min-h-11 items-center underline">Voltar ao perfil</Link>
    </main>
  );
}
