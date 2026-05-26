'use client';

import { useState } from 'react';
import { Briefing } from '@/lib/types';

interface ShareBarProps {
  briefing: Briefing;
}

function buildShareText(briefing: Briefing): string {
  return `🏁 ${briefing.raceName} の遠征プランをKomeBoundで作成。\nビザ・移動・食事・天気・機材・通貨まで1ページに集約。\n\n#KomeBound #海外レース`;
}

export default function ShareBar({ briefing }: ShareBarProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildShareText(briefing));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard API unavailable
    }
  };

  const homeUrl = typeof window !== 'undefined' ? window.location.href : '';
  const text = buildShareText(briefing);

  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(homeUrl)}`;
  const lineUrl = `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(homeUrl)}&text=${encodeURIComponent(text)}`;

  const handlePrint = () => {
    window.print();
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({
          title: `${briefing.raceName} — KomeBound`,
          text,
          url: homeUrl,
        });
      } catch {
        // user cancelled or unsupported
      }
    }
  };

  const btn =
    'flex items-center gap-1.5 px-3 py-2 rounded-full border border-zinc-700 bg-zinc-900/70 backdrop-blur text-[11px] uppercase tracking-[0.16em] text-zinc-300 hover:border-lime-400/60 hover:text-white hover:bg-zinc-900 transition-all font-semibold';

  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <button onClick={handleCopy} className={btn} aria-label="テキストをコピー">
        <span>{copied ? '✓' : '📋'}</span>
        <span>{copied ? 'Copied' : 'Copy'}</span>
      </button>

      <a
        href={twitterUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={btn}
        aria-label="Xでシェア"
      >
        <span className="font-black">𝕏</span>
        <span>Share</span>
      </a>

      <a
        href={lineUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={btn}
        aria-label="LINEでシェア"
      >
        <span className="text-lime-400">●</span>
        <span>LINE</span>
      </a>

      <button onClick={handlePrint} className={btn} aria-label="PDFとして保存">
        <span>📄</span>
        <span>PDF</span>
      </button>

      {typeof navigator !== 'undefined' && 'share' in navigator && (
        <button onClick={handleNativeShare} className={`${btn} sm:hidden`} aria-label="シェア">
          <span>↗</span>
          <span>Share</span>
        </button>
      )}
    </div>
  );
}
