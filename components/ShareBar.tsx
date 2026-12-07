'use client';

import { useEffect, useState } from 'react';
import { Briefing } from '@/lib/types';

interface ShareBarProps {
  briefing: Briefing;
}

function buildShareText(briefing: Briefing): string {
  return `🏁 ${briefing.raceName} の遠征プランをKomeBoundで作成。\nビザ・移動・食事・天気・機材・通貨まで1ページに集約。\n\n#KomeBound #海外レース`;
}

export default function ShareBar({ briefing }: ShareBarProps) {
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [shareUrl, setShareUrl] = useState('');

  useEffect(() => {
    setCanNativeShare(typeof navigator !== 'undefined' && 'share' in navigator);
    setShareUrl(window.location.href);
  }, []);

  const text = buildShareText(briefing);
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`;
  const lineUrl = `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(text)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard API unavailable
    }
  };

  const handlePrint = () => window.print();

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: `${briefing.raceName} — KomeBound`,
        text,
        url: shareUrl,
      });
    } catch {
      // user cancelled
    }
  };

  const btn =
    'flex items-center gap-1.5 px-3 py-2 rounded-full border border-zinc-700 bg-zinc-900/70 backdrop-blur text-[11px] uppercase tracking-[0.16em] text-zinc-300 hover:border-lime-400/60 hover:text-white hover:bg-zinc-900 transition-all font-semibold';

  return (
    <div className="no-print flex flex-col sm:flex-row gap-2 sm:items-center">
      {/* Mobile: native share = primary lime CTA */}
      {canNativeShare && (
        <button
          onClick={handleNativeShare}
          className="sm:hidden flex items-center justify-center gap-2 w-full px-4 py-3 rounded-lg bg-lime-400 hover:bg-lime-300 text-zinc-950 text-xs font-black uppercase tracking-[0.18em] shadow-[0_4px_16px_-4px_rgba(163,230,53,0.5)]"
          aria-label="このプランをシェア"
        >
          <span>↗</span>
          <span>このプランをシェア</span>
        </button>
      )}

      {/* Secondary buttons (visible on both, but role differs) */}
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={handleCopy} className={btn} aria-label="URLをコピー">
          <span>{copied ? '✓' : '🔗'}</span>
          <span>{copied ? 'Copied' : 'URL'}</span>
        </button>

        <a
          href={twitterUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={btn}
        >
          {/* Plain text so the accessible name matches what is on screen. */}
          <span className="font-black">X</span>
          <span>でシェア</span>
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
      </div>
    </div>
  );
}
