import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";
import { getBaseUrl } from "@/lib/url";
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
  metadataBase: new URL(getBaseUrl()),
  title: "KomeBound — 海外レース遠征プラン",
  description:
    "海外レース遠征の準備プランを1ページに。ビザ・移動・食事・天気・機材輸送・通貨・現地情報を集約。日本人アスリートのための遠征インテル。",
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  colorScheme: "dark",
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
        <header className="no-print sticky top-0 z-40 backdrop-blur-md bg-zinc-950/70 border-b border-zinc-800/80">
          <div className="max-w-6xl mx-auto px-5 py-4 flex items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group shrink-0">
              <span className="text-xl sm:text-2xl group-hover:rotate-12 transition-transform" aria-hidden>🏁</span>
              <span className="text-base sm:text-lg font-black tracking-[0.14em] sm:tracking-[0.18em] uppercase">
                Kome<span className="text-accent">Bound</span>
              </span>
            </Link>
            <nav
              aria-label="メイン"
              className="flex items-center gap-3 sm:gap-6 text-[11px] sm:text-xs uppercase tracking-[0.08em] sm:tracking-widest text-zinc-400 font-medium"
            >
              <Link href="/" className="hidden sm:inline hover:text-white transition-colors">Home</Link>
              <Link href="/races" className="hover:text-white transition-colors">Races</Link>
              <Link href="/sample" className="hover:text-white transition-colors">Sample</Link>
              <Link href="/about" className="hover:text-white transition-colors">About</Link>
            </nav>
          </div>
        </header>

        <main id="main" className="max-w-6xl mx-auto px-5 py-10">{children}</main>

        <Analytics />
        <footer className="mt-20 border-t border-zinc-800/80 py-10 no-print">
          <div className="max-w-6xl mx-auto px-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mb-8">
              <div className="col-span-2 sm:col-span-1">
                <Link href="/" className="inline-flex items-center gap-2 mb-3">
                  <span className="text-xl">🏁</span>
                  <span className="text-sm font-black tracking-[0.18em] uppercase">
                    Kome<span className="text-accent">Bound</span>
                  </span>
                </Link>
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  日本人エンデュランスアスリートの<br />
                  海外遠征を 1 ページで。
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-zinc-400 font-bold mb-3">
                  Pages
                </p>
                <ul className="space-y-1.5 text-xs">
                  <li><Link href="/" className="text-zinc-400 hover:text-white transition">ホーム</Link></li>
                  <li><Link href="/races" className="text-zinc-400 hover:text-white transition">レース一覧</Link></li>
                  <li><Link href="/sample" className="text-zinc-400 hover:text-white transition">サンプルプラン</Link></li>
                  <li><Link href="/about" className="text-zinc-400 hover:text-white transition">About</Link></li>
                </ul>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-zinc-400 font-bold mb-3">
                  Project
                </p>
                <ul className="space-y-1.5 text-xs">
                  <li>
                    <a
                      href="https://github.com/IKey18/komebound"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-zinc-400 hover:text-white transition"
                    >
                      GitHub Repo ↗
                    </a>
                  </li>
                  <li>
                    <Link href="/about" className="text-zinc-400 hover:text-white transition">
                      開発ストーリー
                    </Link>
                  </li>
                  <li>
                    <a
                      href="https://github.com/IKey18/komebound/issues"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-zinc-400 hover:text-white transition"
                    >
                      フィードバック ↗
                    </a>
                  </li>
                </ul>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-zinc-400 font-bold mb-3">
                  Built with
                </p>
                <ul className="space-y-1.5 text-xs text-zinc-400">
                  <li>Next.js 15</li>
                  <li>Anthropic Claude</li>
                  <li>Vercel + Upstash</li>
                </ul>
              </div>
            </div>

            <div className="pt-6 border-t border-zinc-800/60 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-[10px] uppercase tracking-[0.22em] text-zinc-400 font-bold">
                Race · Travel · Prepare
              </p>
              <p className="text-[10px] text-zinc-400 text-center sm:text-right">
                生成情報は参考です。ビザ等の重要事項は公式機関でご確認ください。
              </p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
