"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { INTERESTS, CATEGORIES, searchInterests } from "@/lib/catalog";
import { setState, now, type AgeBand, type TopicRef } from "@/lib/store";
import { resolveTopic, isAdultText } from "@/lib/engine";
import { useAccount } from "@/lib/account";
import { Glasses, Tape } from "./Brand";
import { AccountLink } from "./AccountBar";

/* eslint-disable @next/next/no-img-element */
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

const AGES: { v: AgeBand; label: string }[] = [
  { v: "11-12", label: "11–12" }, { v: "13-15", label: "13–15" }, { v: "16-17", label: "16–17" }, { v: "18+", label: "18+" },
];
const FORMATS = [
  { v: "video", label: "Vídeos longos" }, { v: "book", label: "Livros" }, { v: "watch", label: "Filmes e séries" },
  { v: "podcast", label: "Podcasts" }, { v: "activity", label: "Mão na massa" }, { v: "game", label: "Jogos" },
];
const TIMES = ["Menos de 30 min", "30 min a 1 h", "1 a 2 h", "Mais de 2 h"];

function Next({ disabled, onClick, children }: { disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick}
      className="brut-roxo display w-full py-4 text-[24px] text-white">{children}</button>
  );
}
function Opt({ on, onClick, children, className = "" }: { on: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`min-h-11 border-2 text-left font-semibold transition ${on ? "border-white bg-roxo text-white" : "border-white/35 text-white hover:border-white"} ${className}`}>
      {children}
    </button>
  );
}

export function Onboarding() {
  const acc = useAccount();
  const [step, setStep] = useState(0);
  const [age, setAge] = useState<AgeBand | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [topics, setTopics] = useState<TopicRef[]>([]);
  const [formats, setFormats] = useState<string[]>([]);
  const [time, setTime] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const floor = age === "11-12" ? 11 : age === "13-15" ? 13 : 99;
  const available = INTERESTS.filter((i) => i.minAge <= floor);
  const results = useMemo(() => searchInterests(q).filter((i) => i.minAge <= floor), [q, floor]);
  const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const total = picked.length + topics.length;

  async function addOpenTopic() {
    const text = q.trim();
    if (!text) return;
    setBusy(true); setMsg("");
    const r = await resolveTopic(text);
    setBusy(false);
    if (!r) { setMsg("Não encontrei esse assunto na Wikipedia. Tente outra palavra."); return; }
    if (age !== "18+" && isAdultText(r.title)) { setMsg("Esse tema não está disponível para a sua idade."); return; }
    if (!topics.some((t) => t.title === r.title)) setTopics([...topics, { title: r.title, at: now() }]);
    setQ("");
  }

  function finish() {
    setState((s) => ({
      ...s, onboardedAt: now(), ageBand: age, formats, freeTime: time,
      interests: Object.fromEntries(picked.map((p) => [p, 1])),
      topics: Object.fromEntries(topics.map((t) => [t.title, t])),
      history: picked.map((slug) => ({ slug, at: now() })),
    }));
    window.scrollTo(0, 0);
  }

  return (
    <div className="mx-auto flex min-h-[88vh] max-w-2xl flex-col md:min-h-[80vh]">
      <div className="mb-6 flex items-center justify-between">
        <span className="flex items-center gap-2">
          <img src={`${base}/logo-mark.png`} alt="" className="h-7 w-auto" />
          <span className="display text-[22px]">Nerd<span className="text-roxo-claro">Out</span></span>
        </span>
        {step > 0 ? <span className="label text-white/60">Passo {step}/3</span> : <AccountLink />}
      </div>

      {step === 0 && (
        <div className="rise flex flex-1 flex-col">
          <h1 className="display text-[76px] leading-[0.86] md:text-[120px]">
            <span className="strike">Stop</span><br /><span className="strike">scrolling.</span><br />
            <span className="text-roxo-claro">Start</span><br />exploring.
          </h1>
          <p className="mt-5 max-w-[56ch] text-[17px] leading-relaxed text-white/80 md:text-[19px]">
            Diga do que você curte, de <b className="text-white">qualquer assunto</b>. O NerdOut monta um <b className="text-white">Kit de Início</b> com
            vídeos, livros, filmes, séries, jogos, podcasts e desafios para fazer <b className="text-white">longe da tela</b>.
          </p>
          <Tape words={["Sem feed infinito", "Sem autoplay", "Conta opcional", "Só conteúdo real"]} className="my-8" />
          <p className="label mb-3 text-white/70">Qual a sua idade?</p>
          <div className="grid grid-cols-4 gap-2">
            {AGES.map((a) => <Opt key={a.v} on={age === a.v} onClick={() => setAge(a.v)} className="display py-3 !text-center text-[22px]">{a.label}</Opt>)}
          </div>
          <p className="mt-2 text-xs text-white/50">Só para mostrar conteúdos adequados à sua idade. {acc.session ? "Fica neste aparelho e na sua conta." : "Fica salvo só neste aparelho, a menos que você crie uma conta."}</p>
          <div className="mt-auto pt-8"><Next disabled={!age} onClick={() => setStep(1)}>Começar →</Next>
            {acc.ready && !acc.session && <Link href="/entrar/" className="mt-4 flex min-h-12 items-center justify-center border-2 border-white/60 px-4 text-center font-semibold hover:border-white">Já tenho conta: entrar e recuperar meu progresso</Link>}
            {acc.session && <p role="status" className="mt-4 text-center text-sm text-white/75">Você já está conectado. Depois destas perguntas, seu perfil será salvo na conta.</p>}
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="rise flex flex-1 flex-col">
          <h2 className="display text-[44px]">Do que você curte?</h2>
          <p className="mt-1 text-white/70">Escolha da lista ou digite <b className="text-white">qualquer coisa</b>: tubarões, Fórmula 1, samurais, K-pop…</p>
          <div className="mt-4 flex gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addOpenTopic()}
              placeholder="Digite um assunto" aria-label="Digite um assunto"
              className="min-h-12 min-w-0 flex-1 border-2 border-white bg-card px-4 text-white outline-none placeholder:text-white/60 focus:border-roxo" />
          </div>
          {q.trim() && (
            <div className="mt-2 border-2 border-white/30 p-3">
              {results.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-2">
                  {results.slice(0, 6).map((i) => (
                    <Opt key={i.slug} on={picked.includes(i.slug)} onClick={() => { setPicked(toggle(picked, i.slug)); setQ(""); }} className="px-3 py-1.5 text-sm">{i.name}</Opt>
                  ))}
                </div>
              )}
              <button type="button" onClick={addOpenTopic} disabled={busy}
                className="label min-h-11 w-full border-2 border-roxo px-3 text-left text-white hover:bg-roxo">
                {busy ? "Procurando…" : <>+ Explorar “{q.trim()}” como tema aberto</>}
              </button>
              {msg && <p className="mt-2 text-sm text-white/70">{msg}</p>}
            </div>
          )}
          {topics.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {topics.map((t) => (
                <button key={t.title} type="button" onClick={() => setTopics(topics.filter((x) => x.title !== t.title))}
                  className="min-h-11 border-2 border-white bg-roxo px-3.5 text-sm font-semibold">✓ {t.title} ×</button>
              ))}
            </div>
          )}
          <div className="mt-6 space-y-5">
            {CATEGORIES.map((c) => {
              const list = available.filter((i) => i.category === c);
              if (!list.length) return null;
              return (
                <div key={c}>
                  <p className="label mb-2 text-white/50">{c}</p>
                  <div className="flex flex-wrap gap-2">
                    {list.map((i) => <Opt key={i.slug} on={picked.includes(i.slug)} onClick={() => setPicked(toggle(picked, i.slug))} className="px-3 py-1.5 text-sm">{i.name}</Opt>)}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="sticky bottom-4 mt-8"><Next disabled={!total} onClick={() => setStep(2)}>Continuar {total ? `(${total})` : ""} →</Next></div>
        </div>
      )}

      {step === 2 && (
        <div className="rise flex flex-1 flex-col">
          <h2 className="display text-[44px]">Como você prefere descobrir?</h2>
          <p className="mt-1 text-white/70">Muda a ordem das recomendações. Pode pular.</p>
          <div className="mt-6 grid grid-cols-2 gap-2 md:grid-cols-3">
            {FORMATS.map((f) => <Opt key={f.v} on={formats.includes(f.v)} onClick={() => setFormats(toggle(formats, f.v))} className="px-3 py-4">{f.label}</Opt>)}
          </div>
          <div className="mt-auto pt-8"><Next onClick={() => setStep(3)}>Continuar →</Next></div>
        </div>
      )}

      {step === 3 && (
        <div className="rise flex flex-1 flex-col">
          <h2 className="display text-[44px]">Quanto tempo livre por dia?</h2>
          <p className="mt-1 text-white/70">Para sugerir coisas que cabem na sua rotina.</p>
          <div className="mt-6 space-y-2">
            {TIMES.map((t) => <Opt key={t} on={time === t} onClick={() => setTime(t)} className="w-full px-4 py-3.5">{t}</Opt>)}
          </div>
          <div className="mt-auto pt-8"><Next onClick={finish}>Ver meus kits <Glasses className="ml-1 inline h-4 w-10" /></Next></div>
        </div>
      )}

      {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="label mt-4 min-h-11 self-start px-1 text-white/60 hover:text-white">← Voltar</button>}
    </div>
  );
}
