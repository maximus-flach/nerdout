"use client";
import Link from "next/link";
import { syncText, useAccount } from "@/lib/account";

/** Conta no topo da home e do perfil: mostra o estado real (verificando, conectado, só neste aparelho). */
export function AccountBar() {
  const acc = useAccount();
  return (
    <section aria-label="Conta" className="flex min-h-[84px] flex-wrap items-center gap-x-6 gap-y-3 border-l-4 border-roxo bg-card2 p-4 md:px-6">
      {!acc.ready ? <p role="status" className="text-white/80">Verificando conta…</p> : acc.session ? (
        <>
          <div className="min-w-0 flex-1 basis-52">
            <p className="truncate">Conectado como <b>{acc.session.user.email}</b></p>
            <p role="status" className="text-sm text-white/75">{syncText(acc)}</p>
          </div>
          <Link href="/entrar/" className="inline-flex min-h-11 items-center border-2 border-white/60 px-4 font-semibold hover:border-white">{acc.sync === "conflict" ? "Escolher agora" : "Ver conta"}</Link>
        </>
      ) : (
        <>
          <div className="min-w-0 flex-1 basis-52">
            <p className="font-semibold">Guarde seu progresso em uma conta</p>
            <p className="text-sm text-white/75">Agora ele está só neste aparelho. A conta é opcional.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/entrar/?modo=criar" className="inline-flex min-h-11 items-center border-2 border-white bg-roxo px-4 font-semibold hover:bg-white hover:text-black">Criar conta</Link>
            <Link href="/entrar/" className="inline-flex min-h-11 items-center border-2 border-white/60 px-4 font-semibold hover:border-white">Entrar</Link>
          </div>
        </>
      )}
    </section>
  );
}

/** Versão curta para o topo do onboarding. */
export function AccountLink() {
  const acc = useAccount();
  return (
    <Link href="/entrar/" aria-label={acc.session ? `Conta conectada: ${acc.session.user.email}` : undefined}
      className="inline-flex min-h-11 max-w-[180px] items-center border-2 border-white bg-card2 px-4 font-semibold hover:bg-white hover:text-black">
      <span className="truncate">{!acc.ready ? "Conta" : acc.session ? `✓ ${acc.session.user.email}` : "Entrar"}</span>
    </Link>
  );
}
