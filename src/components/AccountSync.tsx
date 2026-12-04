"use client";
import { useAccount } from "@/lib/account";
/** Mantém a sessão e a sincronização ativas em todas as páginas. */
export function AccountSync() { useAccount(); return null; }
