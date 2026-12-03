"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppState } from "@/lib/store";

const TABS = [
  { href: "/", label: "Início", glyph: "◧" },
  { href: "/explorar/", label: "Explorar", glyph: "⌕" },
  { href: "/biblioteca/", label: "Biblioteca", glyph: "▤" },
  { href: "/perfil/", label: "Perfil", glyph: "◎" },
];

export function BottomNav() {
  const path = usePathname();
  const s = useAppState();
  if (!s?.onboardedAt) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-white bg-black pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto grid max-w-xl grid-cols-4">
        {TABS.map((t) => {
          const active = t.href === "/" ? path === "/" : path.startsWith(t.href.replace(/\/$/, "")) || (t.href === "/explorar/" && path.startsWith("/tema"));
          return (
            <li key={t.href} className="border-r border-white/15 last:border-r-0">
              <Link href={t.href} aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-2.5 ${active ? "bg-roxo text-white" : "text-white/60"}`}>
                <span className="text-lg leading-none" aria-hidden>{t.glyph}</span>
                <span className="label text-[10px]">{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
