import type { Metadata } from "next";
import { Suspense } from "react";
import { Anton, Inter_Tight } from "next/font/google";
import { PlayerProvider } from "@/components/player/PlayerProvider";
import { PlayerBar } from "@/components/player/PlayerBar";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AccountProvider } from "@/components/account/AccountProvider";
import { PicksProvider } from "@/components/bundle/PicksProvider";
import { PicksBar } from "@/components/bundle/PicksBar";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const display = Anton({ variable: "--font-anton", weight: "400", subsets: ["latin"] });
const sans = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "JIGBA — Exclusive hip-hop productions", template: "%s · JIGBA" },
  description: "Hip-hop production for independent artists. Every beat sold once.",
  openGraph: { siteName: "JIGBA", type: "website" },
  twitter: { card: "summary_large_image" },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col pb-24">
        <PlayerProvider>
          <AccountProvider>
            <PicksProvider>
              <SiteHeader />
              <main className="flex-1">{children}</main>
              <SiteFooter />
              <div className="fixed inset-x-0 bottom-0 z-40">
                <Suspense>
                  <PicksBar />
                </Suspense>
                <PlayerBar />
              </div>
            </PicksProvider>
          </AccountProvider>
        </PlayerProvider>
      </body>
    </html>
  );
}
