"use client";
import { useState } from "react";
import { INTERESTS, CATALOG_DATE, ITEMS } from "@/lib/catalog";
import { useAppState, setState, exportData, followTopic, type AgeBand } from "@/lib/store";
import { resetDevice, useAccount } from "@/lib/account";
import { stats, allowedInterest } from "@/lib/reco";
import { usePractice } from "@/lib/practice-store";
import { InterestChip } from "@/components/Interest";
import { Loading } from "@/components/Loading";
import { BackupRestore } from '@/components/BackupRestore';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SectionTitle } from "@/components/Brand";
import { AccountLink } from "@/components/AccountBar";
import { PracticeLink } from '@/components/Practice';
import { MyProfile, PeopleSidebar } from "@/components/Social";

const FORMATS = [
  { v: "video", label: "Vídeos" }, { v: "book", label: "Livros" }, { v: "film", label: "Filmes" }, { v: "series", label: "Séries e docs" },
  { v: "game", label: "Jogos" }, { v: "podcast", label: "Podcasts" }, { v: "activity", label: "Mão na massa" },
];
const AGES: AgeBand[] = ["11-12", "13-15", "16-17", "18+"];

function Stat({ n, label, big }: { n: number; label: string; big?: boolean }) {
  return (
    <div className={`${big ? "brut-roxo col-span-2 md:row-span-2 md:flex md:flex-col md:justify-end" : "bg-card2"} p-4 md:p-5`}>
      <p className={`display ${big ? "text-[96px]" : "text-[44px]"} leading-none`}>{String(n).padStart(big ? 3 : 2, "0")}</p>
      <p className="label mt-1 text-[10px]">{label}</p>
    </div>
  );
}

export default function Perfil() {
  const s = useAppState();
  const [confirm, setConfirm] = useState(false);
  const router = useRouter();
  const acc = useAccount();
  const practice = usePractice();
  if (!s) return <Loading />;
  const st = stats(s, practice.sessions);

  function download() {
    const blob = new Blob([exportData()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `nerdout-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  const pill = (on: boolean) => `min-h-12 border-2 px-3 text-left text-sm font-semibold transition ${on ? "border-white bg-roxo" : "border-white/35 hover:border-white"}`;

  return (
    <main className="grid gap-x-8 gap-y-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="min-w-0 space-y-12 lg:col-start-1 lg:row-start-1">
      <div className="lg:col-span-2"><PracticeLink /> <Link className="inline-flex min-h-11 items-center px-4 underline" href="/wrapped/#pratica">Minha evolução e relatórios →</Link></div>
      <h1 className={acc.session ? "sr-only" : "display text-[64px] leading-[0.86] md:text-[96px]"}>Per<span className="text-roxo-claro">fil</span></h1>
      <MyProfile />
      </div>
      <div className="min-w-0 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1"><PeopleSidebar /></div>
      <div className="min-w-0 space-y-12 lg:col-start-1 lg:row-start-2">
      <div className="space-y-4">
        <AccountLink />
        <Link href="/mapa/" className="flex min-h-14 items-center justify-between gap-4 bg-card2 px-4 font-semibold hover:bg-roxo md:px-6"><span>Mapa de interesses: veja como seus assuntos se conectam</span><span aria-hidden>→</span></Link>
      </div>

      <section>
        <SectionTitle n="01" sub="Aqui não contamos tempo de tela. Contamos o que você começou e fez.">Seu progresso</SectionTitle>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          <Stat n={st.discoveries} label="Descobertas iniciadas" big />
          <Stat n={st.activitiesDone} label="Feitas fora da tela" />
          <Stat n={st.streak} label="Dias de ofensiva" />
          <Stat n={st.booksDone} label="Livros lidos" />
          <Stat n={st.watched} label="Filmes, séries e vídeos" />
          <Stat n={st.gamesDone} label="Jogos" />
          <Stat n={st.podcastsDone} label="Podcasts" />
          <Stat n={st.explored} label="Assuntos explorados" />
          <Stat n={st.week} label="Registros nesta semana" />
        </div>
      </section>

      <section>
        <SectionTitle n="02" sub="Toque para adicionar ou remover.">Seus interesses</SectionTitle>
        <div className="flex flex-wrap gap-2">{INTERESTS.filter((i) => allowedInterest(i, s)).map((i) => <InterestChip key={i.slug} i={i} />)}</div>
        {Object.keys(s.topics).length > 0 && (
          <>
            <p className="label mb-2 mt-5 text-white/50">Temas abertos seguidos</p>
            <div className="flex flex-wrap gap-2">
              {Object.values(s.topics).map((t) => (
                <button key={t.title} type="button" onClick={() => followTopic(t.title, t.qid, false)}
                  className="min-h-11 border-2 border-white bg-roxo px-3.5 text-sm font-medium">✓ {t.title} ×</button>
              ))}
            </div>
          </>
        )}
      </section>

      <section>
        <SectionTitle n="03">Preferências</SectionTitle>
        <p className="label mb-2 text-white/50">Formatos favoritos (aparecem primeiro)</p>
        <div className="grid max-w-2xl grid-cols-2 gap-2 md:grid-cols-4">
          {FORMATS.map((f) => {
            const on = s.formats.includes(f.v) || (f.v !== "video" && f.v !== "book" && s.formats.includes("watch") && (f.v === "film" || f.v === "series"));
            return (
              <button key={f.v} type="button" aria-pressed={on} className={pill(on)}
                onClick={() => setState((x) => ({ ...x, formats: on ? x.formats.filter((v) => v !== f.v && !(v === "watch" && (f.v === "film" || f.v === "series"))) : [...x.formats, f.v] }))}>{f.label}</button>
            );
          })}
        </div>
        <p className="label mb-2 mt-5 text-white/50">Faixa de idade</p>
        <div className="grid max-w-md grid-cols-4 gap-2">
          {AGES.map((a) => (
            <button key={a} type="button" aria-pressed={s.ageBand === a} onClick={() => setState((x) => ({ ...x, ageBand: a }))}
              className={`display min-h-12 border-2 text-[18px] ${s.ageBand === a ? "border-white bg-roxo" : "border-white/35"}`}>{a}</button>
          ))}
        </div>
      </section>

      <section className="painel max-w-3xl p-5 md:p-8">
        <h2 className="display text-[30px]">Privacidade</h2>
        <p className="mt-2 text-sm leading-relaxed">
          {acc.session ? <>Você está conectado: seu perfil fica neste aparelho e uma cópia fica <b>na sua conta</b>.</> : <>Sem conta, seu perfil fica <b>só neste aparelho</b> e nada é enviado para servidores do NerdOut.</>} Não usamos
          rastreadores nem anúncios. Ao abrir um tema, o app consulta diretamente Wikipedia, Wikidata, Apple Books e Apple Podcasts. Se você limpar os dados do navegador, o perfil deste aparelho é apagado.
        </p>
        <div className="mt-5 flex flex-col gap-3 md:flex-row">
          <button type="button" onClick={download} className="btn-tinta cheio">Baixar meus dados</button>
          {!confirm ? (
            <button type="button" onClick={() => setConfirm(true)} className="btn-tinta">Apagar tudo e recomeçar</button>
          ) : (
            <button type="button" onClick={async () => { try { await resetDevice(); setConfirm(false); router.replace("/"); } catch { window.alert('Não foi possível apagar o histórico local. Tente novamente.'); } }} className="btn-tinta bg-tinta text-white">Confirmar: apagar todos os meus dados</button>
          )}
        </div>
        {confirm && <p role="status" className="mt-4 text-sm font-semibold">{acc.session
          ? "Isso limpa este aparelho e sai da conta aqui. A cópia salva na conta continua lá e só volta se você entrar de novo. Para apagá-la, use Ver conta → Excluir conta."
          : "Isso limpa interesses, biblioteca, diário e conquistas deste aparelho. Não dá para desfazer; baixe seus dados antes se quiser guardar."}</p>}
      </section>

      <BackupRestore />
      <footer className="label pb-4 text-center text-[10px] leading-relaxed text-white/60">
        NerdOut beta · {INTERESTS.length} kits · {ITEMS.length} conteúdos verificados · curadoria de {new Date(CATALOG_DATE + "T12:00:00").toLocaleDateString("pt-BR")}<br />
        Livros: Apple Books / Open Library · Filmes, séries e jogos: Wikipedia / Wikidata · Vídeos e canais: YouTube · Podcasts: Apple<br />
        Idade: classificação indicativa (ClassInd) quando disponível; senão, indicação da curadoria NerdOut.
      </footer>
      </div>
    </main>
  );
}
