"use client";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { interestMedia, missionMedia } from "@/lib/editorial-media";
import "./practice-visual.css";
import { getInterest, getItem, INTERESTS } from "@/lib/catalog";
import { useAppState, ageFloor } from "@/lib/store";
import { useAccount } from "@/lib/account";
import { allowedItem } from "@/lib/reco";
import { calendarDay, shiftDay } from "@/lib/day";
import {
  createSession,
  manualSession,
  transition,
  elapsedSeconds,
  sessionDay,
  summarizePractice,
  missionProgress,
  timeReceipt,
  practiceRange,
  validPracticeRecord,
  type PracticeSession,
  type PersonalMission,
} from "@/lib/practice";
import { usePractice } from "@/lib/practice-store";
const button =
  "min-h-11 rounded-full border border-white/30 px-4 py-2 text-sm font-semibold hover:border-white";
const field =
  "min-h-11 w-full min-w-0 rounded-xl border border-white/30 bg-card2 px-3 py-2";
const minutes = (seconds: number) =>
  Number((seconds / 60).toFixed(1)).toLocaleString("pt-BR");
const inputLabel = "grid gap-1 text-sm";
function download(data: Blob, name: string) {
  const url = URL.createObjectURL(data);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function PracticeLink({ itemId }: { itemId?: string }) {
  return (
    <Link
      className={button}
      href={`/praticar/${itemId ? `?item=${encodeURIComponent(itemId)}` : ""}`}
    >
      Iniciar prática ou registrar sessão →
    </Link>
  );
}
export function PracticeHub({
  mode = "practice",
}: {
  mode?: "practice" | "missions" | "reports";
}) {
  const account = useAccount();
  if (!account.ready) return <p role="status">Identificando seu histórico…</p>;
  return <PracticeView key={account.session?.user.id ?? "guest"} mode={mode} />;
}
function PracticeView({
  mode = "practice",
}: {
  mode?: "practice" | "missions" | "reports";
}) {
  const store = usePractice();
  const state = useAppState();
  const [now, setNow] = useState(() => Date.now());
  const [interest, setInterest] = useState("");
  const [title, setTitle] = useState("");
  const [itemId, setItemId] = useState<string>();
  const [duration, setDuration] = useState("15");
  const [manual, setManual] = useState(false);
  const [date, setDate] = useState("");
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState<PracticeSession | null>(null);
  const [note, setNote] = useState("");
  const [rating, setRating] = useState<PracticeSession["rating"]>("neutral");
  const [period, setPeriod] = useState<"week" | "mes" | "ano">("week");
  const [offset, setOffset] = useState(0);
  const [filter, setFilter] = useState("");
  const [selectedDay, setSelectedDay] = useState("");
  const [missionTitle, setMissionTitle] = useState("");
  const [unit, setUnit] = useState<PersonalMission["unit"]>("sessions");
  const [target, setTarget] = useState("3");
  const [frequency, setFrequency] = useState("week");
  const [privateInterests, setPrivateInterests] = useState<string[]>([]);
  const [showInterests, setShowInterests] = useState(false);
  useEffect(() => {
    if (!message.startsWith("✦")) return;
    const t = setTimeout(() => setMessage(""), 3000);
    return () => clearTimeout(t);
  }, [message]);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    const resume = () => setNow(Date.now());
    window.addEventListener("focus", resume);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", resume);
    };
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => {
      const id = new URLSearchParams(window.location.search).get("item");
      const item = id ? getItem(id) : null;
      if (item) {
        setTitle(item.title);
        setInterest(item.interests[0] ?? "");
        setItemId(item.id);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  const timezone = state?.personalization?.timezone ?? "America/Sao_Paulo";
  const today = calendarDay(now, timezone);
  const active = store.sessions.find(
    (s) => !s.deleted && ["active", "paused", "review"].includes(s.status),
  );
  const chosenInterest =
    interest || Object.keys(state?.interests ?? {})[0] || "desenho";
  const options = INTERESTS.filter(
    (i) => i.minAge <= ageFloor(state?.ageBand ?? null),
  );
  const range = practiceRange(today, period, offset);
  const report = summarizePractice(
    store.sessions,
    range.from,
    range.to,
    filter || undefined,
  );
  const previousLength = Math.round(
    (Date.parse(range.to) - Date.parse(range.from)) / 86400000,
  );
  const busy = useRef(false);
  const run = async (fn: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    try {
      await fn();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      busy.current = false;
    }
  };
  const input = () => {
    if (!options.some((i) => i.slug === chosenInterest))
      throw new Error("Escolha um interesse disponível para sua faixa.");
    const item = itemId ? getItem(itemId) : undefined;
    if (item && state && !allowedItem(item, state))
      throw new Error("Este conteúdo não está disponível para sua faixa.");
    return {
      id: crypto.randomUUID(),
      interest: chosenInterest,
      title: title || getInterest(chosenInterest)?.name || "Minha prática",
      timezone,
      targetMinutes: Number(duration),
      itemId,
    };
  };
  async function start() {
    if (active)
      throw new Error(
        "Encerre ou cancele a sessão atual antes de iniciar outra.",
      );
    await store.save(createSession(input()));
    setMessage("");
  }
  async function saveManual() {
    const session = manualSession(
      { ...input(), id: editing?.id ?? crypto.randomUUID() },
      date || today,
      Number(duration),
    );
    await store.save({
      ...session,
      note: note.slice(0, 1000),
      rating,
      updatedAt: Math.max(now, (editing?.updatedAt ?? 0) + 1),
    });
    setEditing(null);
    setNote("");
    setTitle("");
    setMessage("✦ Prática salva!");
  }
  async function act(action: Parameters<typeof transition>[1]) {
    if (!active) return;
    let next = transition(active, action);
    if (action === "confirm")
      next = { ...next, note: note.slice(0, 1000), rating };
    await store.save(next);
    if (action === "confirm") {
      setNote("");
      setMessage("✦ Prática salva!");
    }
  }
  async function addMission() {
    const n = Number(target);
    if (!Number.isInteger(n) || n < 1 || n > 10000)
      throw new Error("A meta deve ser de 1 a 10.000.");
    const days = frequency === "day" ? 1 : frequency === "month" ? 30 : 7;
    await store.save(
      {
        id: crypto.randomUUID(),
        version: 1,
        title:
          missionTitle.trim().slice(0, 100) ||
          `Minha prática: ${n} ${unit === "minutes" ? "minutos" : unit === "days" ? "dias" : "sessões"}`,
        from: today,
        to: shiftDay(today, days),
        unit,
        target: n,
        interest: filter || undefined,
        updatedAt: now,
      },
      "mission",
    );
    setMessage(
      "Missão pessoal criada. Só sessões confirmadas dentro do período contam.",
    );
  }
  async function exportPNG() {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#16141f";
    g.fillRect(0, 0, 1080, 1350);
    g.fillStyle = "#b66dff";
    g.font = "bold 42px sans-serif";
    g.fillText("NERDOUT · MINHA PRÁTICA", 70, 110);
    g.fillStyle = "#f6f0e4";
    g.font = "30px sans-serif";
    g.fillText(`${range.from} → ${shiftDay(range.to, -1)}`, 70, 180);
    g.font = "bold 110px sans-serif";
    g.fillText(`${minutes(report.seconds)} min`, 70, 350);
    g.font = "34px sans-serif";
    g.fillText(
      `${report.rows.length} ${report.rows.length === 1 ? "sessão" : "sessões"} · ${report.days} ${report.days === 1 ? "dia" : "dias"}`,
      70,
      430,
    );
    g.fillText(`Timer: ${minutes(report.timerSeconds)} min`, 70, 540);
    g.fillText(
      `Informado por mim: ${minutes(report.manualSeconds)} min`,
      70,
      600,
    );
    if (showInterests) {
      g.font = "32px sans-serif";
      Object.entries(report.byInterest)
        .filter(([id]) => !privateInterests.includes(id))
        .slice(0, 5)
        .forEach(([id, s], i) =>
          g.fillText(
            `${getInterest(id)?.name ?? id}: ${minutes(s)} min`,
            70,
            730 + i * 65,
            940,
          ),
        );
    }
    g.font = "24px sans-serif";
    g.fillText(
      "Somente sessões confirmadas. Não comprova habilidade.",
      70,
      1210,
    );
    g.fillText("Notas, avaliações e baseline não são incluídos.", 70, 1250);
    const blob = await new Promise<Blob>((ok, no) =>
      canvas.toBlob(
        (b) => (b ? ok(b) : no(new Error("Falha na imagem."))),
        "image/png",
      ),
    );
    download(blob, `nerdout-pratica-${range.from}.png`);
    setMessage("Imagem baixada. Nada foi publicado automaticamente.");
  }
  if (!state || !store.ready)
    return <p role="status">Abrindo seu histórico privado…{store.error}</p>;
  return (
    <section
      className="practice-screen space-y-5"
      aria-label={
        mode === "missions"
          ? "Missões pessoais"
          : mode === "reports"
            ? "Relatórios de prática"
            : "Prática e evolução"
      }
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-roxo-claro">Seu tempo, suas descobertas</p>
          <h2 className="display text-3xl md:text-4xl">
            {mode === "missions"
              ? "Missões pessoais"
              : mode === "reports"
                ? "Minha prática em números"
                : "Praticar e evoluir"}
          </h2>
        </div>
        <nav className="flex flex-wrap gap-2" aria-label="Prática">
          <Link href="/praticar/" className={button}>
            Praticar
          </Link>
          <Link href="/missoes/#pessoais" className={button}>
            Missões
          </Link>
          <Link href="/wrapped/#pratica" className={button}>
            Relatórios
          </Link>
        </nav>
      </header>
      {(message || store.error) && (
        <p role="status" className="rounded-xl border border-roxo-claro p-3">
          {store.error || message}
          <button
            className="ml-3 min-h-11 underline"
            onClick={() => setMessage("")}
          >
            Fechar aviso
          </button>
        </p>
      )}
      <details className="practice-tools">
        <summary className="min-h-11 cursor-pointer text-sm text-white/60">
          Dados e backup
        </summary>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span>
            {store.syncStatus}
            {store.pending > 0
              ? ` · ${store.pending} ${store.owner === "guest" ? "registros somente neste aparelho" : "registros locais pendentes"}`
              : ""}
          </span>
          {store.owner !== "guest" && (
            <button className={button} onClick={() => void store.sync()}>
              Sincronizar histórico
            </button>
          )}
          <button
            className={button}
            onClick={() =>
              download(
                new Blob(
                  [
                    JSON.stringify(
                      {
                        version: 1,
                        owner: store.owner,
                        sessions: store.sessions,
                        missions: store.missions,
                      },
                      null,
                      2,
                    ),
                  ],
                  { type: "application/json" },
                ),
                "nerdout-pratica-backup.json",
              )
            }
          >
            Exportar backup privado
          </button>
          <label className={button}>
            Restaurar backup
            <input
              className="sr-only"
              type="file"
              accept="application/json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file)
                  void run(async () => {
                    if (file.size > 10000000)
                      throw new Error("Backup muito grande.");
                    const data = JSON.parse(await file.text());
                    if (data.version !== 1 || data.owner !== store.owner)
                      throw new Error(
                        "Este backup pertence a outra identidade. Entre na conta correta.",
                      );
                    if (
                      !Array.isArray(data.sessions) ||
                      !Array.isArray(data.missions)
                    )
                      throw new Error("Backup inválido.");
                    if (
                      data.sessions.some(
                        (s: unknown) => !validPracticeRecord(s, "session"),
                      ) ||
                      data.missions.some(
                        (m: unknown) => !validPracticeRecord(m, "mission"),
                      )
                    )
                      throw new Error(
                        "Registro inválido no backup. Nenhuma alteração foi feita.",
                      );
                    for (const s of data.sessions) await store.save(s);
                    for (const m of data.missions)
                      await store.save(m, "mission");
                    setMessage(
                      "Backup restaurado nesta identidade. IDs repetidos não criam novas sessões.",
                    );
                  });
              }}
            />
          </label>
        </div>
      </details>
      {mode === "practice" && (
        <>
          {active ? (
            <div
              className="practice-clock rounded-2xl border border-white/20 bg-card"
              data-paused={active.status !== "active"}
            >
              <div className="practice-clock-media">
                <PracticeArt
                  interest={active.interest}
                  className="practice-clock-photo"
                />
                <PracticeDial session={active} now={now} />
              </div>
              <div className="practice-clock-controls">
                <button
                  className={button}
                  onClick={(e) => {
                    const panel = e.currentTarget.closest(
                      ".practice-clock",
                    ) as HTMLElement;
                    if (document.fullscreenElement)
                      void document.exitFullscreen();
                    else if (panel.requestFullscreen)
                      void panel
                        .requestFullscreen()
                        .catch(() =>
                          setMessage(
                            "Tela cheia indisponível neste navegador. O timer continua funcionando.",
                          ),
                        );
                  }}
                >
                  Tela cheia
                </button>
                <p className="text-sm text-roxo-claro">
                  {getInterest(active.interest)?.name} ·{" "}
                  {active.status === "review"
                    ? "Confirme sua experiência"
                    : active.status === "paused"
                      ? "Pausada"
                      : "Em prática"}
                </p>
                <h3 className="mt-2 text-xl font-bold">{active.title}</h3>
                <p className="practice-target">
                  {active.targetMinutes} min{" "}
                  {elapsedSeconds(active, now) >= active.targetMinutes * 60
                    ? "✓"
                    : ""}
                </p>
                {active.status === "review" ? (
                  <div className="mt-4 grid gap-3">
                    <label className={inputLabel}>
                      Como foi?
                      <select
                        className={field}
                        value={rating}
                        onChange={(e) =>
                          setRating(e.target.value as PracticeSession["rating"])
                        }
                      >
                        <option value="again">Quero continuar</option>
                        <option value="neutral">Foi uma experiência</option>
                        <option value="not-now">Não quero repetir agora</option>
                      </select>
                    </label>
                    <label className={inputLabel}>
                      Nota privada (opcional)
                      <textarea
                        maxLength={1000}
                        className={field}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                      />
                    </label>
                    <button
                      disabled={active.seconds < 1}
                      className={`${button} bg-roxo`}
                      onClick={() => void run(() => act("confirm"))}
                    >
                      Confirmar prática
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      className={button}
                      onClick={() =>
                        void run(() =>
                          act(active.status === "paused" ? "resume" : "pause"),
                        )
                      }
                    >
                      {active.status === "paused" ? "Retomar" : "Pausar"}
                    </button>
                    <button
                      className={`${button} bg-roxo`}
                      onClick={() => void run(() => act("finish"))}
                    >
                      Encerrar e revisar
                    </button>
                  </div>
                )}
                <button
                  className={`${button} mt-3`}
                  onClick={() => void run(() => act("cancel"))}
                >
                  Cancelar sem registrar prática
                </button>
              </div>
            </div>
          ) : (
            <div className="practice-setup rounded-2xl border border-white/20 bg-card p-5">
              <PracticeArt
                interest={chosenInterest}
                className="practice-setup-photo"
              />
              <div className="practice-setup-form">
                <div className="mb-4 flex gap-2">
                  <button
                    aria-pressed={!manual}
                    className={`${button} ${!manual ? "bg-roxo" : ""}`}
                    onClick={() => setManual(false)}
                  >
                    Usar timer
                  </button>
                  <button
                    aria-pressed={manual}
                    className={`${button} ${manual ? "bg-roxo" : ""}`}
                    onClick={() => setManual(true)}
                  >
                    Registrar manualmente
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className={inputLabel}>
                    Interesse
                    <select
                      className={field}
                      value={chosenInterest}
                      onChange={(e) => setInterest(e.target.value)}
                    >
                      {options.map((i) => (
                        <option key={i.slug} value={i.slug}>
                          {i.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={inputLabel}>
                    O que vai praticar?
                    <input
                      className={field}
                      maxLength={160}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Ex.: acordes no violão"
                    />
                  </label>
                  <label className={inputLabel}>
                    {manual
                      ? "Minutos praticados"
                      : "Tempo escolhido (minutos)"}
                    <input
                      className={field}
                      type="number"
                      min="1"
                      max="720"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                    />
                  </label>
                  {manual && (
                    <label className={inputLabel}>
                      Dia da prática
                      <input
                        className={field}
                        type="date"
                        min="2000-01-01"
                        max={today}
                        value={date || today}
                        onChange={(e) => setDate(e.target.value)}
                      />
                    </label>
                  )}
                  {manual && (
                    <label className={`${inputLabel} sm:col-span-2`}>
                      Nota privada (opcional)
                      <textarea
                        maxLength={1000}
                        className={field}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                      />
                    </label>
                  )}
                </div>
                <button
                  className={`${button} mt-4 bg-roxo`}
                  onClick={() =>
                    void run(() => (manual ? saveManual() : start()))
                  }
                >
                  {manual
                    ? editing
                      ? "Salvar edição"
                      : "Confirmar registro manual"
                    : "Iniciar sessão"}
                </button>
                {editing && (
                  <button
                    className={button}
                    onClick={() => {
                      setEditing(null);
                      setTitle("");
                      setNote("");
                    }}
                  >
                    Cancelar edição
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      )}
      {mode === "missions" && (
        <div className="space-y-4">
          <PracticeArt className="practice-mission-intro" />
          <div className="grid gap-3 rounded-2xl border border-white/20 bg-card p-4 sm:grid-cols-2">
            <label className={inputLabel}>
              Nome da missão
              <input
                className={field}
                value={missionTitle}
                maxLength={100}
                onChange={(e) => setMissionTitle(e.target.value)}
              />
            </label>
            <label className={inputLabel}>
              Período
              <select
                className={field}
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
              >
                <option value="day">Hoje</option>
                <option value="week">Próximos 7 dias</option>
                <option value="month">Próximos 30 dias</option>
              </select>
            </label>
            <label className={inputLabel}>
              Unidade
              <select
                className={field}
                value={unit}
                onChange={(e) =>
                  setUnit(e.target.value as PersonalMission["unit"])
                }
              >
                <option value="sessions">Sessões</option>
                <option value="minutes">Minutos</option>
                <option value="days">Dias com prática</option>
              </select>
            </label>
            <label className={inputLabel}>
              Meta
              <input
                className={field}
                type="number"
                min="1"
                max="10000"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              />
            </label>
            <label className={inputLabel}>
              Interesse
              <select
                className={field}
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="">Qualquer interesse</option>
                {options.map((i) => (
                  <option key={i.slug} value={i.slug}>
                    {i.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              className={`${button} bg-roxo`}
              onClick={() => void run(() => addMission())}
            >
              Criar missão
            </button>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {store.missions
              .filter((m) => !m.deleted)
              .map((m) => {
                const progress = missionProgress(store.sessions, m);
                return (
                  <article
                    className="practice-mission rounded-xl border border-white/20 bg-card p-4"
                    key={m.id}
                  >
                    <PracticeArt
                      interest={m.interest}
                      className="practice-mission-photo"
                    />
                    <h3 className="mt-2 font-bold">{m.title}</h3>
                    <p className="my-2">
                      {progress} / {m.target}{" "}
                      {m.unit === "minutes"
                        ? "minutos"
                        : m.unit === "days"
                          ? "dias"
                          : "sessões"}{" "}
                      ·{" "}
                      {m.interest
                        ? getInterest(m.interest)?.name
                        : "Qualquer interesse"}
                    </p>
                    <progress
                      className="w-full accent-purple-500"
                      max={m.target}
                      value={Math.min(progress, m.target)}
                      aria-label={m.title}
                    />
                    <p>
                      {progress >= m.target
                        ? "✦ Missão concluída!"
                        : today >= m.to
                          ? "Encerrada"
                          : "No seu ritmo."}
                    </p>
                    <button
                      className={`${button} mt-3`}
                      onClick={() =>
                        void run(() =>
                          store.save(
                            { ...m, deleted: true, updatedAt: Date.now() },
                            "mission",
                          ),
                        )
                      }
                    >
                      Arquivar missão
                    </button>
                  </article>
                );
              })}
          </div>
          {!store.missions.some((m) => !m.deleted) && (
            <p>
              Escolha uma meta pequena para começar. Não há punição por pausa.
            </p>
          )}
        </div>
      )}
      {mode !== "missions" && (
        <>
          <div className="flex flex-wrap gap-2">
            <button className={button} onClick={() => setOffset(offset - 1)}>
              ← Período anterior
            </button>
            {(["week", "mes", "ano"] as const).map((p) => (
              <button
                className={`${button} ${period === p ? "bg-roxo" : ""}`}
                aria-pressed={period === p}
                key={p}
                onClick={() => {
                  setPeriod(p);
                  setOffset(0);
                  setSelectedDay("");
                }}
              >
                {p === "week" ? "Semana" : p === "mes" ? "Mês" : "Ano"}
              </button>
            ))}
            <button
              className={button}
              disabled={offset >= 0}
              onClick={() => setOffset(offset + 1)}
            >
              Próximo período →
            </button>
            <label className={inputLabel}>
              Filtrar interesse
              <select
                className={field}
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setSelectedDay("");
                }}
              >
                <option value="">Todos</option>
                {options.map((i) => (
                  <option key={i.slug} value={i.slug}>
                    {i.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              [minutes(report.seconds), "minutos"],
              [report.rows.length, "sessões"],
              [report.days, "dias"],
              [Object.keys(report.byInterest).length, "interesses"],
            ].map(([n, label], index) => (
              <div className="practice-stat" key={label}>
                <PracticeArt
                  interest={
                    [
                      filter || "astronomia",
                      "desenho",
                      "observacao-aves",
                      "robotica",
                    ][index]
                  }
                  className="practice-stat-photo"
                />
                <p className="display text-3xl">{n}</p>
                <p className="text-sm text-white/80">{label}</p>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-white/20 p-4">
            <h3 className="mb-3 font-bold">Calendário</h3>
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: Math.min(previousLength, 366) }, (_, i) =>
                shiftDay(range.from, i),
              ).map((day) => (
                <button
                  key={day}
                  title={`${day}: ${minutes(report.byDay[day] ?? 0)} min`}
                  aria-label={`${day}: ${minutes(report.byDay[day] ?? 0)} minutos`}
                  aria-pressed={selectedDay === day}
                  className={`min-h-11 rounded border text-sm ${report.byDay[day] ? "border-roxo-claro bg-roxo/40" : "border-white/10 bg-card"} ${selectedDay === day ? "outline-2 outline-white" : ""}`}
                  onClick={() => setSelectedDay(selectedDay === day ? "" : day)}
                >
                  {day.slice(8)}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-2">
            {Object.entries(report.byInterest)
              .sort((a, b) => b[1] - a[1])
              .map(([id, seconds]) => (
                <div
                  className="flex justify-between gap-2 border-b border-white/15 py-2"
                  key={id}
                >
                  <span>{getInterest(id)?.name ?? id}</span>
                  <span>{minutes(seconds)} min</span>
                </div>
              ))}
          </div>
          <details open={mode === "practice"}>
            <summary className="min-h-11 cursor-pointer font-bold">
              Sessões registradas {selectedDay && `· ${selectedDay}`}
            </summary>
            <ul className="space-y-3">
              {report.rows
                .filter((s) => !selectedDay || sessionDay(s) === selectedDay)
                .map((s) => (
                  <li
                    className="practice-session rounded-xl border border-white/15 bg-card p-4"
                    key={s.id}
                  >
                    <PracticeArt
                      interest={s.interest}
                      className="practice-session-art"
                    />
                    <h3 className="font-bold">{s.title}</h3>
                    <p className="text-sm text-white/70">
                      {sessionDay(s)} · {getInterest(s.interest)?.name} ·{" "}
                      {minutes(s.seconds)} min ·{" "}
                      {s.source === "manual" ? "Informado por você" : "Timer"}
                    </p>
                    {s.note && (
                      <p className="mt-2 whitespace-pre-wrap text-sm">
                        Nota privada: {s.note}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        className={button}
                        onClick={() => {
                          if (mode !== "practice") {
                            setMessage(
                              "Abra Praticar para editar seus registros.",
                            );
                            return;
                          }
                          setEditing(s);
                          setManual(true);
                          setTitle(s.title);
                          setInterest(s.interest);
                          setItemId(s.itemId);
                          setDuration(String(s.seconds / 60));
                          setDate(sessionDay(s));
                          setNote(s.note ?? "");
                          setRating(s.rating ?? "neutral");
                          window.scrollTo({ top: 0, behavior: "instant" });
                        }}
                      >
                        Editar como autodeclarado
                      </button>
                      <button
                        className={button}
                        onClick={() =>
                          void run(async () => {
                            await store.save({
                              ...s,
                              deleted: true,
                              updatedAt: Math.max(now, s.updatedAt + 1),
                            });
                            setMessage(
                              "Registro excluído. Calendário e missões foram recalculados.",
                            );
                          })
                        }
                      >
                        Excluir registro
                      </button>
                    </div>
                  </li>
                ))}
            </ul>
            {!report.rows.length && (
              <div className="practice-empty">
                <PracticeArt interest={chosenInterest} />
                <div>
                  <p className="display text-2xl">Seu próximo começo.</p>
                  <Link className={button} href="/praticar/">
                    Praticar →
                  </Link>
                </div>
              </div>
            )}
          </details>
        </>
      )}
      {mode === "reports" && (
        <div className="space-y-4 rounded-2xl border border-roxo-claro/50 bg-card p-5">
          <div className="practice-share-visual">
            <PracticeArt interest={filter || chosenInterest} />
            <div>
              <h3 className="display text-2xl">Seu ritmo.</h3>
              <p className="display text-4xl">{minutes(report.seconds)} min</p>
            </div>
          </div>
          <details>
            <summary className="min-h-11 cursor-pointer text-sm text-white/70">
              Privacidade
            </summary>
            <p className="text-sm">
              Notas e avaliações ficam fora da imagem. Você escolhe os
              interesses.
            </p>
          </details>
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={showInterests}
              onChange={(e) => setShowInterests(e.target.checked)}
            />
            Incluir interesses no card
          </label>
          {showInterests &&
            Object.keys(report.byInterest).map((id) => (
              <label className="flex min-h-11 items-center gap-2" key={id}>
                <input
                  type="checkbox"
                  checked={!privateInterests.includes(id)}
                  onChange={(e) =>
                    setPrivateInterests(
                      e.target.checked
                        ? privateInterests.filter((x) => x !== id)
                        : [...privateInterests, id],
                    )
                  }
                />
                {getInterest(id)?.name ?? id}
              </label>
            ))}
          <button
            className={`${button} bg-roxo`}
            onClick={() => void run(exportPNG)}
          >
            Baixar PNG deste período
          </button>
          <details>
            <summary className="min-h-11 cursor-pointer text-sm text-white/70">
              Recibo do tempo
            </summary>
            <TimeReceipt
              baseline={state.personalization?.baseline}
              days={previousLength}
            />
          </details>
        </div>
      )}
    </section>
  );
}
function PracticeArt({
  interest,
  className = "",
}: {
  interest?: string;
  className?: string;
}) {
  const src = (interest && interestMedia(interest)) || missionMedia;
  return (
    <div className={`practice-art ${className}`} aria-hidden="true">
      {src && (
        <Image
          src={src}
          alt=""
          fill
          sizes="(min-width: 768px) 500px, 95vw"
          className="object-cover"
        />
      )}
    </div>
  );
}
function PracticeDial({
  session,
  now,
}: {
  session: PracticeSession;
  now: number;
}) {
  const seconds = elapsedSeconds(session, now);
  const fraction = Math.min(1, seconds / (session.targetMinutes * 60));
  return (
    <div className="practice-dial">
      <svg viewBox="0 0 240 240" aria-hidden="true">
        <circle cx="120" cy="120" r="106" className="practice-dial-track" />
        <circle
          cx="120"
          cy="120"
          r="106"
          pathLength="1"
          strokeDasharray={`${fraction} 1`}
          className="practice-dial-fill"
        />
        <circle cx="120" cy="14" r="5" className="practice-dial-spark" />
      </svg>
      <p className="display" aria-label="Tempo ativo">
        {String(Math.floor(seconds / 60)).padStart(2, "0")}:
        {String(seconds % 60).padStart(2, "0")}
      </p>
    </div>
  );
}
function TimeReceipt({
  baseline,
  days,
}: {
  baseline?: { range: string; declaredAt: number };
  days: number;
}) {
  const r = timeReceipt(baseline, days);
  return (
    <div className="border-t border-white/20 pt-4">
      <h3 className="font-bold">Recibo do tempo disponível</h3>
      {r ? (
        <>
          <p className="mt-2">
            Base autodeclarada em{" "}
            {new Date(r.declaredAt).toLocaleDateString("pt-BR")}. Se esse padrão
            ocorresse em {days} dias:{" "}
            {r.hours[1] === null
              ? `mais de ${r.hours[0]} h`
              : r.open
                ? `menos de ${r.hours[1]} h`
                : `${r.hours[0]} a ${r.hours[1]} h`}{" "}
            em redes sociais. Isso equivaleria a{" "}
            {r.hours[1] === null
              ? `mais de ${Number(r.hours[0]) * 2}`
              : r.open
                ? `menos de ${r.hours[1] * 2}`
                : `${Number(r.hours[0]) * 2} a ${r.hours[1] * 2}`}{" "}
            sessões de 30 minutos, apenas como cenário.
          </p>
          <p className="text-sm text-white/70">
            Cenário estimado, não uso medido nem tempo recuperado. Lazer digital
            não é automaticamente desperdício. Essa declaração não prova seu
            comportamento neste período.
          </p>
        </>
      ) : (
        <p className="mt-2">
          Sem baseline informado. Não estimamos seu uso de redes sociais.
        </p>
      )}
    </div>
  );
}
