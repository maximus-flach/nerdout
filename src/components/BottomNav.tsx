"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppState } from "@/lib/store";

const TABS = [
  { href: "/", label: "Início", icon: "🏠" },
  { href: "/explorar/", label: "Explorar", icon: "🧭" },
  { href: "/biblioteca/", label: "Biblioteca", icon: "📚" },
  { href: "/perfil/", label: "Perfil", icon: "👤" },
];

export function BottomNav() {
  const path = usePathname();
  const s = useAppState();
  if (!s?.onboardedAt) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/90 backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-xl justify-around">
        {TABS.map((t) => {
          const active = t.href === "/" ? path === "/" : path.startsWith(t.href.replace(/\/$/, ""));
          return (
            <li key={t.href}>
              <Link href={t.href} className={`flex flex-col items-center gap-0.5 px-4 py-2.5 text-xs ${active ? "text-verde" : "text-muted"}`}
                aria-current={active ? "page" : undefined}>
                <span className="text-xl leading-none" aria-hidden>{t.icon}</span>{t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
