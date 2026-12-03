"use client";
import { useMemo, useState } from "react";
import { INTERESTS, CATEGORIES, searchInterests, styleFor } from "@/lib/catalog";
import { setState, now, type AgeBand } from "@/lib/store";

const AGES: { v: AgeBand; label: string }[] = [
  { v: "11-12", label: "11–12" }, { v: "13-15", label: "13–15" }, { v: "16-17", label: "16–17" }, { v: "18+", label: "18+" },
];
const FORMATS = [
  { v: "video", label: "🎬 Vídeos longos" }, { v: "book", label: "📚 Livros" },
  { v: "watch", label: "🍿 Filmes e séries" }, { v: "activity", label: "🛠️ Mão na massa" },
];
const TIMES = ["Menos de 30 min", "30 min a 1 h", "1 a 2 h", "Mais de 2 h"];

function Btn({ disabled, onClick, children }: { disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick}
      className="w-full rounded-full bg-verde py-3.5 font-bold text-bg transition disabled:opacity-40">{children}</button>
  );
}

export function Onboarding() {
  const [step, setStep] = useState(0);
  const [age, setAge] = useState<AgeBand | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [formats, setFormats] = useState<string[]>([]);
  const [time, setTime] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [requested, setRequested] = useState<string[]>([]);

  const floor = age === "11-12" ? 11 : age === "13-15" ? 13 : 99;
  const available = INTERESTS.filter((i) => i.minAge <= floor);
  const results = useMemo(() => searchInterests(q).filter((i) => i.minAge <= floor), [q, floor]);
  const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  function finish() {
    setState((s) => ({
      ...s, onboardedAt: now(), ageBand: age, formats, freeTime: time,
      interests: Object.fromEntries(picked.map((p) => [p, 1])), requested,
      history: picked.map((slug) => ({ slug, at: now() })),
    }));
    window.scrollTo(0, 0);
  }

  return (
    <div className="flex min-h-[85vh] flex-col">
      <div className="mb-6 flex items-center justify-between">
        <span className="text-xl font-extrabold tracking-tight">Nerd<span className="text-verde">Out</span></span>
        {step > 0 && <span className="text-sm text-muted">{step}/3</span>}
      </div>

      {step === 0 && (
        <div className="rise flex flex-1 flex-col">
          <h1 className="text-[42px] font-extrabold leading-[1.02] tracking-tight">
            <span className="text-muted line-through decoration-roxo decoration-4">Stop scrolling.</span><br />
            <span className="text-verde">Start exploring.</span>
          </h1>
          <p className="mt-4 text-lg text-muted">Diga do que você curte. A gente monta um <b className="text-txt">Kit de Início</b> com vídeo, livro, filme e uma atividade <b className="text-txt">longe da tela</b>.</p>
          <ul className="mt-6 space-y-2 text-sm text-muted">
            <li>✓ Sem feed infinito e sem autoplay</li>
            <li>✓ Só conteúdo real e verificado</li>
            <li>✓ Sem cadastro: seus dados ficam só neste aparelho</li>
          </ul>
          <div className="mt-8">
            <p className="mb-3 font-semibold">Qual a sua idade?</p>
            <div className="grid grid-cols-4 gap-2">
              {AGES.map((a) => (
                <button key={a.v} type="button" onClick={() => setAge(a.v)} aria-pressed={age === a.v}
                  className={`rounded-xl border py-3 font-semibold ${age === a.v ? "border-roxo bg-roxo" : "border-line bg-card"}`}>{a.label}</button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">Usamos só para mostrar conteúdos adequados à sua idade (classificação indicativa).</p>
          </div>
          <div className="mt-auto pt-8"><Btn disabled={!age} onClick={() => setStep(1)}>Começar</Btn></div>
        </div>
      )}

      {step === 1 && (
        <div className="rise flex flex-1 flex-col">
          <h2 className="text-2xl font-bold">Do que você curte?</h2>
          <p className="mt-1 text-muted">Escolha quantos quiser. Basta 1 para começar.</p>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar: espaço, Minecraft, vikings, anime…"
            className="mt-4 w-full rounded-xl border border-line bg-card px-4 py-3 outline-none focus:border-roxo" />
          {q.trim() && (
            <div className="mt-3 rounded-xl border border-line bg-card2 p-3">
              {results.length ? (
                <div className="flex flex-wrap gap-2">
                  {results.slice(0, 8).map((i) => (
                    <button key={i.slug} type="button" onClick={() => { setPicked(toggle(picked, i.slug)); setQ(""); }}
                      className={`rounded-full border px-3 py-1.5 text-sm ${picked.includes(i.slug) ? "border-roxo bg-roxo" : "border-line bg-card"}`}>
                      {styleFor(i.category).emoji} {i.name}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-sm">
                  <p className="text-muted">Ainda não temos um kit para “{q.trim()}”.</p>
                  <button type="button" className="mt-2 text-verde underline"
                    onClick={() => { setRequested([...requested, q.trim()]); setQ(""); }}>Anotar este interesse no meu perfil</button>
                </div>
              )}
            </div>
          )}
          {requested.length > 0 && <p className="mt-2 text-xs text-muted">Anotados: {requested.join(", ")}</p>}
          <div className="mt-5 space-y-5">
            {CATEGORIES.map((c) => {
              const list = available.filter((i) => i.category === c);
              if (!list.length) return null;
              return (
                <div key={c}>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{c}</p>
                  <div className="flex flex-wrap gap-2">
                    {list.map((i) => (
                      <button key={i.slug} type="button" onClick={() => setPicked(toggle(picked, i.slug))} aria-pressed={picked.includes(i.slug)}
                        className={`rounded-full border px-3.5 py-2 text-sm transition ${picked.includes(i.slug) ? "border-roxo bg-roxo" : "border-line bg-card"}`}>
                        {styleFor(i.category).emoji} {i.name}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="sticky bottom-4 mt-8"><Btn disabled={!picked.length} onClick={() => setStep(2)}>Continuar {picked.length ? `(${picked.length})` : ""}</Btn></div>
        </div>
      )}

      {step === 2 && (
        <div className="rise flex flex-1 flex-col">
          <h2 className="text-2xl font-bold">Como você prefere descobrir?</h2>
          <p className="mt-1 text-muted">Isso muda a ordem das recomendações. Pode pular.</p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            {FORMATS.map((f) => (
              <button key={f.v} type="button" onClick={() => setFormats(toggle(formats, f.v))} aria-pressed={formats.includes(f.v)}
                className={`rounded-xl border px-3 py-4 text-left font-medium ${formats.includes(f.v) ? "border-roxo bg-roxo" : "border-line bg-card"}`}>{f.label}</button>
            ))}
          </div>
          <div className="mt-auto pt-8"><Btn onClick={() => setStep(3)}>Continuar</Btn></div>
        </div>
      )}

      {step === 3 && (
        <div className="rise flex flex-1 flex-col">
          <h2 className="text-2xl font-bold">Quanto tempo livre você tem por dia?</h2>
          <p className="mt-1 text-muted">Para sugerir coisas que cabem na sua rotina.</p>
          <div className="mt-5 space-y-2">
            {TIMES.map((t) => (
              <button key={t} type="button" onClick={() => setTime(t)} aria-pressed={time === t}
                className={`w-full rounded-xl border px-4 py-3.5 text-left font-medium ${time === t ? "border-roxo bg-roxo" : "border-line bg-card"}`}>{t}</button>
            ))}
          </div>
          <div className="mt-auto pt-8"><Btn onClick={finish}>Ver meus Kits de Início ✨</Btn></div>
        </div>
      )}

      {step > 0 && (
        <button type="button" onClick={() => setStep(step - 1)} className="mt-3 py-2 text-sm text-muted">← Voltar</button>
      )}
    </div>
  );
}
