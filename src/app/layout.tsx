import type { Metadata } from "next";
import { Instrument_Serif, Inter_Tight, JetBrains_Mono } from "next/font/google";
import { PlayerProvider } from "@/components/player/PlayerProvider";
import { PlayerBar } from "@/components/player/PlayerBar";
import { SiteHeader } from "@/components/SiteHeader";
import { SampleBanner } from "@/components/SampleBanner";
import "./globals.css";

const display = Instrument_Serif({ variable: "--font-instrument-serif", subsets: ["latin"], weight: "400" });
const sans = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "JIGBA — Exclusive hip-hop productions", template: "%s · JIGBA" },
  description: "Exclusive hip-hop productions by JIGBA. Phase 0 prototype with sample data.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col pb-24">
        <PlayerProvider>
          <SampleBanner />
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <PlayerBar />
        </PlayerProvider>
      </body>
    </html>
  );
}
