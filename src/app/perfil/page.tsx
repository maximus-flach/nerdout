"use client";
import { useState } from "react";
import { INTERESTS, CATALOG_DATE } from "@/lib/catalog";
import { useAppState, setState, exportData, resetAll, type AgeBand } from "@/lib/store";
import { stats, allowedInterest } from "@/lib/reco";
import { InterestChip } from "@/components/Interest";
import { Loading } from "@/components/Loading";

const FORMATS = [
  { v: "video", label: "🎬 Vídeos" }, { v: "book", label: "📚 Livros" },
  { v: "watch", label: "🍿 Filmes e séries" }, { v: "activity", label: "🛠️ Mão na massa" },
];
const AGES: AgeBand[] = ["11-12", "13-15", "16-17", "18+"];

function Stat({ n, label, hl }: { n: number; label: string; hl?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${hl ? "border-verde/40 bg-verde/10" : "border-line bg-card"}`}>
      <p className={`text-3xl font-extrabold ${hl ? "text-verde" : ""}`}>{n}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}

export default function Perfil() {
  const s = useAppState();
  const [confirm, setConfirm] = useState(false);
  if (!s) return <Loading />;
  const st = stats(s);

  function download() {
    const blob = new Blob([exportData()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `nerdout-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <main className="space-y-8">
      <h1 className="text-2xl font-extrabold tracking-tight">Perfil</h1>

      <section>
        <h2 className="mb-3 text-lg font-bold">Seu progresso</h2>
        <div className="grid grid-cols-2 gap-3">
          <Stat n={st.discoveries} label="Descobertas iniciadas" hl />
          <Stat n={st.activitiesDone} label="Atividades fora da tela" hl />
          <Stat n={st.done} label="Conteúdos concluídos" />
          <Stat n={st.explored} label="Interesses explorados" />
        </div>
        <p className="mt-2 text-xs text-muted">Aqui não contamos tempo de tela. Contamos o que você começou e fez.</p>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-bold">Seus interesses</h2>
        <p className="mb-3 text-sm text-muted">Toque para adicionar ou remover.</p>
        <div className="flex flex-wrap gap-2">{INTERESTS.filter((i) => allowedInterest(i, s)).map((i) => <InterestChip key={i.slug} i={i} />)}</div>
        {s.requested.length > 0 && <p className="mt-3 text-xs text-muted">Interesses anotados (ainda sem kit): {s.requested.join(", ")}</p>}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">Preferências</h2>
        <p className="mb-2 text-sm text-muted">Formatos favoritos</p>
        <div className="grid grid-cols-2 gap-2">
          {FORMATS.map((f) => {
            const on = s.formats.includes(f.v);
            return (
              <button key={f.v} type="button" aria-pressed={on}
                onClick={() => setState((x) => ({ ...x, formats: on ? x.formats.filter((v) => v !== f.v) : [...x.formats, f.v] }))}
                className={`rounded-xl border px-3 py-3 text-left text-sm ${on ? "border-roxo bg-roxo" : "border-line bg-card"}`}>{f.label}</button>
            );
          })}
        </div>
        <p className="mb-2 mt-4 text-sm text-muted">Faixa de idade</p>
        <div className="grid grid-cols-4 gap-2">
          {AGES.map((a) => (
            <button key={a} type="button" aria-pressed={s.ageBand === a} onClick={() => setState((x) => ({ ...x, ageBand: a }))}
              className={`rounded-xl border py-2.5 text-sm ${s.ageBand === a ? "border-roxo bg-roxo" : "border-line bg-card"}`}>{a}</button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-card p-5">
        <h2 className="text-lg font-bold">Privacidade e dados</h2>
        <p className="mt-1 text-sm text-muted">
          O NerdOut não tem cadastro. Tudo o que você escolhe fica <b className="text-txt">só neste aparelho</b>: nada é enviado para servidores
          e não usamos rastreadores nem anúncios. Se você limpar os dados do navegador, seu perfil será apagado.
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <button type="button" onClick={download} className="rounded-full border border-line py-3 text-sm font-semibold">⬇ Baixar meus dados</button>
          {!confirm ? (
            <button type="button" onClick={() => setConfirm(true)} className="rounded-full border border-red-400/40 py-3 text-sm text-red-300">Apagar tudo e recomeçar</button>
          ) : (
            <button type="button" onClick={() => { resetAll(); setConfirm(false); }} className="rounded-full bg-red-500 py-3 text-sm font-bold text-white">Confirmar: apagar todos os meus dados</button>
          )}
        </div>
      </section>

      <footer className="pb-4 text-center text-[11px] leading-relaxed text-muted">
        NerdOut beta · catálogo atualizado em {new Date(CATALOG_DATE + "T12:00:00").toLocaleDateString("pt-BR")}<br />
        Livros: Open Library · Filmes e séries: Wikidata/Wikipedia · Canais: YouTube<br />
        Classificação indicativa de acordo com o Wikidata (ClassInd); filmes sem classificação conhecida ficam ocultos para menores de 18.
      </footer>
    </main>
  );
}
