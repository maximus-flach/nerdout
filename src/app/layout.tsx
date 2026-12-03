import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";
import { SwRegister } from "@/components/SwRegister";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const metadata: Metadata = {
  title: "NerdOut: descubra seu próximo hobby",
  description: "Pare de rolar o feed. Descubra interesses, hobbies e conteúdos de verdade, feitos para você.",
  icons: { icon: `${base}/icon-192.png`, apple: `${base}/icon-192.png` },
  appleWebApp: { capable: true, title: "NerdOut", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#10111B", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className="h-full">
      <body className="min-h-full font-sans">
        <div className="mx-auto max-w-xl px-4 pb-28 pt-4">{children}</div>
        <BottomNav />
        <SwRegister />
      </body>
    </html>
  );
}
