'use client';

import { useEffect, useState } from 'react';
import { Briefing } from '@/lib/types';
import { copyText } from '@/lib/copy-text';
import Icon from './ui/Icon';
import { button, field } from './ui/styles';

interface ShareBarProps {
  briefing: Briefing;
}

function buildShareText(briefing: Briefing): string {
  return `🏁 ${briefing.raceName} の遠征プランをKomeBoundで作成。\nビザ・移動・食事・天気・機材・通貨まで1ページに集約。\n\n#KomeBound #海外レース`;
}

export default function ShareBar({ briefing }: ShareBarProps) {
  const [copyResult, setCopyResult] = useState<'copied' | 'failed' | null>(null);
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
    setCopyResult((await copyText(shareUrl)) ? 'copied' : 'failed');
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

  const btn = button('onDark', 'sm');

  return (
    <div className="no-print flex flex-col gap-2">
      {/* Mobile: native share = primary lime CTA */}
      {canNativeShare && (
        <button
          onClick={handleNativeShare}
          className={`${button('primary')} w-full sm:hidden`}
          aria-label="このプランをシェア"
        >
          <Icon name="share" />
          このプランをシェア
        </button>
      )}

      {/* Secondary buttons (visible on both, but role differs) */}
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={handleCopy} className={btn}>
          <Icon name={copyResult === 'copied' ? 'check' : 'link'} />
          <span>URLをコピー</span>
        </button>

        <a
          href={twitterUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={btn}
        >
          {/* Plain text so the accessible name matches what is on screen. */}
          <span className="font-bold">X</span>
          <span>でシェア</span>
        </a>

        <a
          href={lineUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={btn}
          aria-label="LINEでシェア"
        >
          <Icon name="chat" />
          LINE
        </a>

        <button onClick={handlePrint} className={btn} aria-label="PDFとして保存">
          <Icon name="file" />
          PDF
        </button>
      </div>

      {/* The URL itself is always shown after a press, so it can be taken by hand when the
          browser refuses the copy. */}
      <div role="status" className={copyResult ? 'w-full sm:max-w-md' : 'sr-only'}>
        {copyResult && (
          <>
            <p className="mb-1.5 text-sm font-bold">
              {copyResult === 'copied'
                ? 'URLをコピーしました'
                : '自動でコピーできませんでした。下のURLを選択してコピーしてください。'}
            </p>
            <input
              readOnly
              value={shareUrl}
              aria-label="共有URL"
              onFocus={(e) => e.currentTarget.select()}
              className={field}
            />
          </>
        )}
      </div>
    </div>
  );
}
