"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppState } from "@/lib/store";
import { Logo } from "./Brand";

const TABS = [
  { href: "/", label: "Início", glyph: "◧" },
  { href: "/explorar/", label: "Explorar", glyph: "⌕" },
  { href: "/fazer/", label: "Fazer", glyph: "✶" },
  { href: "/missoes/", label: "Missões", glyph: "☄" },
  { href: "/biblioteca/", label: "Biblioteca", glyph: "▤" },
  { href: "/perfil/", label: "Perfil", glyph: "◎" },
];

function isActive(path: string, href: string) {
  if (href === "/") return path === "/";
  return path.startsWith(href.replace(/\/$/, "")) || (href === "/missoes/" && path.startsWith("/comunidade")) || (href === "/explorar/" && (path.startsWith("/tema") || path.startsWith("/interesse")));
}

/** Celular: barra fixa embaixo (alcance do polegar). Tablet/notebook: barra no topo com logo. */
export function Nav() {
  const path = usePathname();
  const s = useAppState();
  // sem perfil, só o onboarding (em /) fica sem menu; nas outras telas ele é a única saída
  if (!s || (!s.onboardedAt && path === "/")) return null;
  return (
    <>
      <header className="sticky top-0 z-40 hidden border-b border-white/25 bg-bg/95 backdrop-blur md:block">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-6 px-8 py-3 lg:max-w-6xl">
          <Logo size={34} />
          <nav aria-label="Principal">
            <ul className="flex gap-1">
              {TABS.map((t) => {
                const on = isActive(path, t.href);
                return (
                  <li key={t.href}>
                    <Link href={t.href} aria-current={on ? "page" : undefined}
                      className={`label flex min-h-11 items-center gap-2 border-2 px-3.5 text-[12px] transition lg:px-4 ${on ? "border-white bg-roxo text-white" : "border-transparent text-white/70 hover:border-white/40 hover:text-white"}`}>
                      <span aria-hidden className="text-base leading-none">{t.glyph}</span>{t.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </header>

      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/25 bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-6">
          {TABS.map((t) => {
            const on = isActive(path, t.href);
            return (
              <li key={t.href} className="border-r border-white/15 last:border-r-0">
                <Link href={t.href} aria-current={on ? "page" : undefined}
                  className={`flex min-h-14 flex-col items-center justify-center gap-0.5 ${on ? "bg-roxo text-white" : "text-white/60"}`}>
                  <span className="text-lg leading-none" aria-hidden>{t.glyph}</span>
                  <span className="label" style={{ fontSize: 10, letterSpacing: 0 }}>{t.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
