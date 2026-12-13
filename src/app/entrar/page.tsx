"use client";
import { ScreenHero } from "@/components/ScreenHero";
import { BackupRestore } from "@/components/BackupRestore";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { deleteAccount, resolveConflict, signIn, signOut, signUp, syncText, useAccount } from "@/lib/account";
import { setState, useAppState, type AgeBand } from "@/lib/store";
import { LEGAL_VERSION } from "@/lib/legal";

const field = "w-full min-h-12 border border-white/60 bg-card px-3 text-white focus:outline focus:outline-2 focus:outline-roxo-claro";

function Login() {
  const params = useSearchParams();
  const acc = useAccount();
  const s = useAppState();
  const [mode, setMode] = useState<"in" | "up">(params.get("modo") === "criar" ? "up" : "in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [guardian, setGuardian] = useState(false);
  const [band, setBand] = useState<AgeBand | "">("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState("");

  const age = (band || s?.ageBand || "") as AgeBand | "";
  const child = age === "11-12";
  const teen = age === "13-15" || age === "16-17";

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null); setMsg(null);
    if (mode === "up" && password.length < 8) { setErr("A senha precisa ter pelo menos 8 caracteres."); return; }
    if (mode === "up" && !age) { setErr("Escolha sua idade."); return; }
    if (mode === "up" && !agree) { setErr("Para criar a conta, aceite os termos e a política de privacidade."); return; }
    if (mode === "up" && (child || teen) && !guardian) { setErr(child ? "Menores de 13 anos precisam da autorização de um responsável." : "Seu responsável precisa estar ciente da conta."); return; }
    setBusy(true);
    try {
      if (mode === "up") { if (!s?.ageBand) setState((x) => ({ ...x, ageBand: age as AgeBand }));
        const r = await signUp(email.trim(), password, { age_band: age, consent_version: LEGAL_VERSION, consent_at: new Date().toISOString(), guardian_consent: child || teen ? guardian : false }); if (r.needsConfirmation) setMsg("Conta criada. Abra o link que enviamos ao seu e-mail para ativar."); }
      else await signIn(email.trim(), password);
      setPassword("");
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  }

  if (!acc.ready) return <main><p role="status">Verificando conta…</p></main>;

  if (acc.session) {
    return (
      <main className="max-w-2xl space-y-6">
        <h1 className="display text-5xl">Sua conta</h1>
        <p>Conectado como <strong className="break-all">{acc.session.user.email}</strong></p>
        <p role="status" className="brut p-4">Sincronização: {syncText(acc)}{acc.cloudAt && acc.sync === "synced" ? ` · ${new Date(acc.cloudAt).toLocaleString("pt-BR")}` : ""}</p>
        {acc.sync === "conflict" && (
          <section aria-label="Conflito de biblioteca" className="brut space-y-3 p-5">
            <p>Este aparelho e sua conta têm bibliotecas diferentes. Qual você quer manter? A outra será substituída.</p>
            <div className="flex flex-wrap gap-3">
              <button className="brut-roxo min-h-12 px-4" onClick={() => void resolveConflict("cloud")}>Usar a da conta</button>
              <button className="brut min-h-12 px-4" onClick={() => void resolveConflict("device")}>Usar a deste aparelho</button>
            </div>
            <p className="text-sm text-white/70">Dica: antes de escolher, você pode baixar um backup no Perfil.</p>
          </section>
        )}
        <div className="flex flex-wrap gap-3">
          <Link href="/" className="brut-roxo inline-flex min-h-12 items-center px-4">Voltar ao app</Link>
          <button className="brut min-h-12 px-4" onClick={() => void signOut()}>Sair</button>
        </div>
        <details className="brut p-5">
          <summary className="min-h-11 cursor-pointer">Excluir conta</summary>
          <p className="mt-3">Apaga a conta e a biblioteca salva nela. O que está neste aparelho continua aqui até você limpar no Perfil.</p>
          <label className="mt-3 block">Digite EXCLUIR para confirmar
            <input className={field} value={confirmDelete} onChange={(e) => setConfirmDelete(e.target.value)} />
          </label>
          <button disabled={confirmDelete !== "EXCLUIR" || busy} className="mt-3 min-h-12 border border-white px-4 disabled:opacity-40"
            onClick={async () => { setBusy(true); try { await deleteAccount(); setMsg("Conta excluída."); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); } }}>
            Excluir definitivamente
          </button>
        </details>
        {err && <p role="alert">{err}</p>}
        <section id="backup"><BackupRestore /></section>
    </main>
    );
  }

  return (
    <main className="max-w-xl space-y-6">
      <ScreenHero topic="caminhada" small />
      <h1 className="display text-5xl">{mode === "in" ? "Entrar" : "Criar conta"}</h1>
      <p>A conta guarda sua biblioteca, interesses e progresso para usar em outros aparelhos. Sem ela, tudo continua funcionando neste aparelho.</p>
      {msg && <p role="status">{msg}</p>}
        <>
          <div role="tablist" className="flex gap-2">
            <button role="tab" aria-selected={mode === "in"} className={`min-h-12 px-4 ${mode === "in" ? "brut-roxo" : "brut"}`} onClick={() => { setMode("in"); setErr(null); }}>Entrar</button>
            <button role="tab" aria-selected={mode === "up"} className={`min-h-12 px-4 ${mode === "up" ? "brut-roxo" : "brut"}`} onClick={() => { setMode("up"); setErr(null); }}>Criar conta</button>
          </div>
          <form onSubmit={submit} className="space-y-4" noValidate>
            <label className="block">E-mail<input className={field} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label className="block">Senha<input className={field} type="password" autoComplete={mode === "up" ? "new-password" : "current-password"} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            {mode === "up" && (
              <>
                <label className="block">Sua idade
                  <select className={field} value={age} onChange={(e) => { setBand(e.target.value as AgeBand); setGuardian(false); }}>
                    <option value="">Escolha</option>
                    <option value="11-12">11 a 12 anos</option>
                    <option value="13-15">13 a 15 anos</option>
                    <option value="16-17">16 a 17 anos</option>
                    <option value="18+">18 anos ou mais</option>
                  </select>
                </label>
                <label className="flex min-h-11 items-start gap-3">
                  <input type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                  <span>Li e aceito os <Link className="underline" href="/legal/termos/">termos de uso</Link> e a <Link className="underline" href="/legal/privacidade/">política de privacidade</Link>. O NerdOut guarda só meu e-mail, minha faixa de idade e minha biblioteca, e posso excluir tudo quando quiser.</span>
                </label>
                {(child || teen) && (
                  <label className="flex min-h-11 items-start gap-3">
                    <input type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={guardian} onChange={(e) => setGuardian(e.target.checked)} />
                    <span>{child ? "Sou pai, mãe ou responsável e autorizo a criação desta conta." : "Meu pai, mãe ou responsável sabe que estou criando esta conta."}</span>
                  </label>
                )}
              </>
            )}
            <button disabled={busy} className="brut-roxo min-h-12 w-full px-4 disabled:opacity-50">{busy ? "Aguarde…" : mode === "in" ? "Entrar" : "Criar conta"}</button>
          </form>
          {err && <p role="alert">{err}</p>}
          <p className="text-sm text-white/70">Recuperação de senha por e-mail indisponível. Se você tem um backup, pode restaurá-lo neste aparelho.</p>
        </>
      <Link className="inline-flex min-h-11 items-center underline" href="/">Continuar sem conta</Link>
      <section id="backup"><BackupRestore /></section>
    </main>
  );
}

export default function Page() { return <Suspense fallback={<main><p role="status">Verificando conta…</p></main>}><Login /></Suspense>; }
