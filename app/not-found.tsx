import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-5 py-20">
      <div className="inline-flex items-center gap-2 px-3 py-1 mb-8 rounded-full border border-lime-400/30 bg-lime-400/5 text-[11px] uppercase tracking-[0.2em] text-lime-300">
        <span className="w-1.5 h-1.5 rounded-full bg-lime-400" />
        404 · Not Found
      </div>

      <h1 className="text-6xl sm:text-8xl font-black tracking-tighter leading-none mb-6">
        <span className="bg-gradient-to-r from-cyan-300 via-emerald-300 to-lime-300 bg-clip-text text-transparent">
          コース外
        </span>
      </h1>

      <p className="text-zinc-400 text-base max-w-md leading-relaxed mb-10">
        ページが見つかりませんでした。
        <br />
        コースから外れたみたいです。スタート地点に戻りましょう。
      </p>

      <div className="flex flex-wrap gap-3 justify-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-lime-400 hover:bg-lime-300 text-zinc-950 font-black uppercase text-xs tracking-[0.18em] transition shadow-[0_8px_30px_-6px_rgba(163,230,53,0.5)]"
        >
          <span>🏁</span>
          <span>ホームへ</span>
        </Link>
        <Link
          href="/races"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-zinc-700 bg-zinc-900/60 backdrop-blur text-zinc-300 hover:border-lime-400/60 hover:text-white font-bold uppercase text-xs tracking-[0.18em] transition"
        >
          <span>大会一覧を見る</span>
          <span>→</span>
        </Link>
      </div>
    </div>
  );
}
