import type { Metadata } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "KomeBound — 海外レース遠征プラン",
  description:
    "海外レース遠征の準備プランを1ページに。ビザ・移動・食事・天気・機材輸送・通貨・現地情報を集約。日本人アスリートのための遠征インテル。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className="dark">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased text-zinc-100`}>
        <a href="#main" className="skip-to-content">メインコンテンツへスキップ</a>
        <header className="sticky top-0 z-40 backdrop-blur-md bg-white/90 dark:bg-zinc-950/70 border-b border-gray-200/80 dark:border-zinc-800/80">
          <div className="max-w-6xl mx-auto px-5 py-4 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5 group">
              <span className="text-2xl group-hover:rotate-12 transition-transform">🏁</span>
              <span className="text-lg font-black tracking-[0.18em] uppercase">
                Kome<span className="text-accent">Bound</span>
              </span>
            </Link>
            <nav className="hidden sm:flex items-center gap-6 text-xs uppercase tracking-widest text-zinc-400 font-medium">
              <Link href="/" className="hover:text-white transition-colors">Home</Link>
              <Link href="/races" className="hover:text-white transition-colors">Races</Link>
              <Link href="/about" className="hover:text-white transition-colors">About</Link>
            </nav>
          </div>
        </header>

        <main id="main" className="max-w-6xl mx-auto px-5 py-10">{children}</main>

        <Analytics />
        <footer className="mt-20 border-t border-gray-200/80 dark:border-zinc-800/80 py-8">
          <div className="max-w-6xl mx-auto px-5 text-center">
            <p className="text-[11px] uppercase tracking-[0.25em] text-gray-400 dark:text-zinc-500 mb-2">
              Race · Travel · Prepare
            </p>
            <p className="text-xs text-gray-400 dark:text-zinc-600">
              本サービスの情報は参考情報です。ビザ等の重要事項は必ず公式機関でご確認ください。
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
