"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { hasLocalProgress, useAppState } from "@/lib/store";
import { useAccount } from "@/lib/account";
import { getProfile, type SocialProfile } from "@/lib/social";
import { Logo } from "./Brand";
import { Avatar } from "./Avatars";
import { Obj3D } from "@/components/Obj3D";
import { NAV_OBJ } from "@/lib/objetos";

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

function SignedInProfile({ current }: { current: boolean }) {
  const [profile, setProfile] = useState<SocialProfile | null>(null);
  useEffect(() => {
    let active = true;
    let revision = 0;
    function refresh() {
      const request = ++revision;
      void getProfile().then((next) => {
        if (active && request === revision) setProfile(next);
      }).catch(() => {});
    }
    refresh();
    window.addEventListener("nerdout:profile-updated", refresh);
    return () => {
      active = false;
      window.removeEventListener("nerdout:profile-updated", refresh);
    };
  }, []);
  return (
    <Link href="/perfil/" aria-label="Seu perfil" aria-current={current ? "page" : undefined} className="nav-account">
      <Avatar username={profile?.username ?? "perfil"} theme={profile?.theme} avatarPath={profile?.avatar_path} size={34} label="" />
    </Link>
  );
}

/** Celular: barra fixa embaixo (alcance do polegar). Tablet/notebook: barra no topo com logo. */
export function Nav() {
  const path = usePathname();
  const s = useAppState();
  const acc = useAccount();
  // sem perfil, só o onboarding (em /) fica sem menu; nas outras telas ele é a única saída
  if (!s || (!hasLocalProgress(s) && path === "/")) return null;
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/15 bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-2 md:px-5 lg:max-w-6xl lg:gap-6 lg:px-8">
          <div className="shrink-0"><Logo size={34} /></div>
          <nav aria-label="Principal" className="hidden md:block">
            <ul className="flex lg:gap-1">
              {TABS.slice(0, acc.session ? -1 : undefined).map((t) => {
                const on = isActive(path, t.href);
                return (
                  <li key={t.href}>
                    <Link href={t.href} aria-current={on ? "page" : undefined}
                      className={`label flex min-h-11 items-center gap-2 border-b-2 px-2 text-[11px] transition lg:px-4 ${on ? "border-roxo-claro text-white" : "border-transparent text-white/70 hover:border-white/40 hover:text-white"}`}>
                      <Obj3D name={NAV_OBJ[t.href]} size={26} className="hidden lg:inline-block" />{t.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          {acc.session ? <SignedInProfile key={acc.session.user.id} current={isActive(path, "/perfil/")} /> :
            <Link href="/entrar/" className="nav-account text-sm font-semibold">Entrar</Link>}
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
                  <Obj3D name={NAV_OBJ[t.href]} size={on ? 30 : 26} className="transition-all" />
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
