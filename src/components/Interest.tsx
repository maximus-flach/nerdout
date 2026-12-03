"use client";
import Link from "next/link";
import { styleFor, type Interest } from "@/lib/catalog";
import { useAppState, toggleInterest } from "@/lib/store";

export function InterestTile({ i, note }: { i: Interest; note?: string }) {
  const st = styleFor(i.category);
  return (
    <Link href={`/interesse/${i.slug}/`}
      className="rise relative flex min-h-28 flex-col justify-end overflow-hidden rounded-2xl p-3.5 transition active:scale-[.98]"
      style={{ background: `linear-gradient(150deg, ${st.from}, ${st.to})` }}>
      <span className="absolute right-3 top-2 text-3xl opacity-80" aria-hidden>{st.emoji}</span>
      {note && <span className="mb-1 text-[11px] font-medium text-white/80">{note}</span>}
      <span className="font-bold leading-tight text-white">{i.name}</span>
    </Link>
  );
}

export function InterestChip({ i }: { i: Interest }) {
  const s = useAppState();
  const on = !!s && s.interests[i.slug] !== undefined;
  return (
    <button type="button" onClick={() => toggleInterest(i.slug)} aria-pressed={on}
      className={`rounded-full border px-3.5 py-2 text-sm transition ${on ? "border-roxo bg-roxo text-white" : "border-line bg-card text-txt"}`}>
      {styleFor(i.category).emoji} {i.name}
    </button>
  );
}
