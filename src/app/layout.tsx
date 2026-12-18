import Link from "next/link";
import { mediaCredits } from "@/lib/editorial-media";
import type { Metadata, Viewport } from "next";
import { Anton, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { SwRegister } from "@/components/SwRegister";
import { AccountSync } from "@/components/AccountSync";
import { SyncNotice } from "@/components/AccountBar";
import { Toast } from "@/components/Toast";
import { Intro } from "@/components/Intro";
import { WrappedPopup } from "@/components/WrappedPopup";
import { LegalFooter, StorageNotice } from "@/components/Legal";

const display = Anton({ weight: "400", subsets: ["latin"], variable: "--font-display-face", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-mono-face", display: "swap" });

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const metadata: Metadata = {
  title: "NerdOut: Stop scrolling. Start exploring.",
  description: "Pare de rolar o feed. Descubra qualquer assunto, hobbies e conteúdos de verdade.",
  icons: { icon: [{ url: `${base}/favicon.png?v=3`, sizes: "64x64" }, { url: `${base}/icon-192.png`, sizes: "192x192" }], apple: `${base}/apple-touch-icon.png?v=3` },
  appleWebApp: { capable: true, title: "NerdOut", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#16141f", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`h-full ${display.variable} ${body.variable} ${mono.variable}`}>
      <body className="grain min-h-full overflow-x-hidden font-sans">
        <Intro />
        <a href="#conteudo" className="skip label">Pular para o conteúdo</a>
        <Nav />
        <WrappedPopup />
        <div id="conteudo" className="mx-auto w-full max-w-xl px-4 pb-32 pt-4 md:max-w-3xl md:px-8 md:pb-20 md:pt-10 lg:max-w-6xl">
          <StorageNotice />
          <SyncNotice />
          {children}
          <LegalFooter />
          {mediaCredits.length > 0 && <Link className="block py-3 text-sm underline" href="/creditos/">Créditos das imagens</Link>}
        </div>
        <Toast />
        <SwRegister />
        <AccountSync />
      </body>
    </html>
  );
}
