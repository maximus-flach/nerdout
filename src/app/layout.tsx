import type { Metadata, Viewport } from "next";
import { Anton, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";
import { SwRegister } from "@/components/SwRegister";

const display = Anton({ weight: "400", subsets: ["latin"], variable: "--font-display-face", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-mono-face", display: "swap" });

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const metadata: Metadata = {
  title: "NerdOut: Stop scrolling. Start exploring.",
  description: "Pare de rolar o feed. Descubra qualquer assunto, hobbies e conteúdos de verdade.",
  icons: { icon: `${base}/icon-192.png`, apple: `${base}/icon-192.png` },
  appleWebApp: { capable: true, title: "NerdOut", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#000000", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`h-full ${display.variable} ${body.variable} ${mono.variable}`}>
      <body className="grain min-h-full overflow-x-hidden font-sans">
        <div className="mx-auto max-w-xl px-4 pb-32 pt-4">{children}</div>
        <BottomNav />
        <SwRegister />
      </body>
    </html>
  );
}
