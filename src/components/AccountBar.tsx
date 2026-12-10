"use client";
import Link from "next/link";
import { syncText, useAccount } from "@/lib/account";

export function SyncNotice() {
  const acc = useAccount();
  if (!acc.session || (acc.sync !== "conflict" && acc.sync !== "error")) return null;
  return (
    <section aria-label="Sincronização" className="mb-5 flex flex-wrap items-center justify-between gap-x-5 gap-y-1 border-l-2 border-roxo-claro bg-card px-4 py-2">
      <p role="status" className="text-sm">{syncText(acc)}</p>
      <Link href="/entrar/" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">
        {acc.sync === "conflict" ? "Escolher agora" : "Ver sincronização"}
      </Link>
    </section>
  );
}

export function AccountLink() {
  const acc = useAccount();
  return (
    <Link href="/entrar/" className="inline-flex min-h-11 items-center px-3 text-sm font-semibold underline underline-offset-4">
      {!acc.ready || acc.session ? "Conta" : "Entrar"}
    </Link>
  );
}
