import type { Metadata } from "next";
import { Archivo, Inter_Tight, JetBrains_Mono } from "next/font/google";
import { PlayerProvider } from "@/components/player/PlayerProvider";
import { PlayerBar } from "@/components/player/PlayerBar";
import { SiteHeader } from "@/components/SiteHeader";
import { SampleBanner } from "@/components/SampleBanner";
import { AccountProvider } from "@/components/account/AccountProvider";
import Link from "next/link";
import "./globals.css";

const display = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });
const sans = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "JIGBA — Exclusive hip-hop productions", template: "%s · JIGBA" },
  description: "Exclusive hip-hop productions by JIGBA..",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col pb-24">
        <PlayerProvider>
          <AccountProvider>
            <SampleBanner />
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <footer className="mx-auto w-full max-w-6xl px-4 py-8 text-xs text-[var(--muted)]">
              <Link href="/legal/privacy" className="hover:text-[var(--text)]">
                Privacy
              </Link>
            </footer>
            <PlayerBar />
          </AccountProvider>
        </PlayerProvider>
      </body>
    </html>
  );
}
