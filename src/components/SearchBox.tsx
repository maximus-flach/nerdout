"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function SearchBox({ placeholder = "Qualquer assunto do mundo…", initial = "" }: { placeholder?: string; initial?: string }) {
  const r = useRouter();
  const [q, setQ] = useState(initial);
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) r.push(`/tema/?q=${encodeURIComponent(q.trim())}`); }}
      className="brut flex bg-black" role="search">
      <input type="search" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label="Explorar um assunto"
        className="min-h-12 min-w-0 flex-1 bg-transparent px-4 text-[16px] text-white outline-none placeholder:text-white/40" />
      <button type="submit" className="display min-w-16 border-l-2 border-white bg-roxo px-5 text-[20px] hover:bg-white hover:text-black">Ir →</button>
    </form>
  );
}
