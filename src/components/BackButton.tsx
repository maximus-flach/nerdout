"use client";
import { useRouter } from "next/navigation";

export function BackButton() {
  const r = useRouter();
  return (
    <button type="button" onClick={() => (history.length > 1 ? r.back() : r.push("/"))}
      className="mb-3 -ml-1 rounded-full px-2 py-1 text-sm text-muted hover:text-txt">← Voltar</button>
  );
}
