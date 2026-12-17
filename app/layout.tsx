import type { Metadata, Viewport } from "next";
import { Barlow_Condensed } from "next/font/google";
import localFont from "next/font/local";
import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";
import SiteFooter from "@/components/SiteFooter";
import SiteNav from "@/components/SiteNav";
import Logo from "@/components/ui/Logo";
import { getBaseUrl } from "@/lib/url";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
// Headlines, race names and large numbers. Downloaded at build time and served from this site.
const display = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["700"],
  style: ["normal", "italic"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  metadataBase: new URL(getBaseUrl()),
  title: "KomeBound — 海外レース遠征プラン",
  description:
    "海外レース遠征の準備プランを1ページに。ビザ・移動・食事・天気・機材輸送・通貨・現地情報を集約。日本人アスリートのための遠征インテル。",
};

export const viewport: Viewport = {
  themeColor: "#F5F4EF",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className={`${geistSans.variable} ${display.variable} antialiased`}>
        <a href="#main" className="skip-to-content">メインコンテンツへスキップ</a>
        <header className="no-print sticky top-0 z-40 border-b border-line bg-paper">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-2">
            <Link
              href="/"
              aria-label="KomeBound ホーム"
              className="inline-flex min-h-[44px] shrink-0 items-center"
            >
              <Logo className="text-2xl sm:text-3xl" />
            </Link>
            <SiteNav />
          </div>
        </header>

        <main
          id="main"
          className="mx-auto max-w-6xl px-5 py-10 has-[>[data-wide]]:max-w-none has-[>[data-wide]]:p-0"
        >{children}</main>

        <Analytics />
        <SiteFooter />
      </body>
    </html>
  );
}
