'use client';

import { useState } from 'react';
import { BRIEFING_PHASES, Briefing } from '@/lib/types';

interface Props {
  briefing: Briefing;
}

export default function MobileToc({ briefing }: Props) {
  const [open, setOpen] = useState(false);

  const handleJump = (id: string) => {
    setOpen(false);
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    }, 50);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={
          'lg:hidden no-print fixed bottom-5 right-5 z-40 w-12 h-12 rounded-full ' +
          'bg-lime-400 text-zinc-950 text-xl font-black shadow-[0_8px_30px_-6px_rgba(163,230,53,0.6)] ' +
          'flex items-center justify-center transition-transform ' +
          (open ? 'rotate-45' : '')
        }
        aria-label="セクション目次を開く"
        aria-expanded={open}
      >
        {open ? '×' : '☰'}
      </button>

      {open && (
        <div
          className="lg:hidden no-print fixed inset-0 z-30 bg-zinc-950/80 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="absolute bottom-20 right-5 left-5 max-w-sm ml-auto rounded-xl border border-zinc-700 bg-zinc-900 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-zinc-800">
              <p className="text-[10px] uppercase tracking-[0.25em] text-lime-400 font-bold">
                セクションへジャンプ
              </p>
            </div>
            <nav className="p-2 max-h-[60vh] overflow-y-auto">
              {BRIEFING_PHASES.map((phase) => (
                <div key={phase.id} className="mb-3 last:mb-0">
                  <button
                    type="button"
                    onClick={() => handleJump(`phase-${phase.id}`)}
                    className="w-full text-left px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-lime-400 hover:text-lime-300"
                  >
                    {phase.label}
                  </button>
                  <ul className="ml-3 border-l border-zinc-800 mt-1">
                    {phase.sections.map((key) => {
                      const sec = briefing.sections[key];
                      if (!sec) return null;
                      const cleanTitle = sec.title.replace(
                        /^[\p{Emoji_Presentation}\p{Emoji}‍️]+\s*/u,
                        '',
                      );
                      return (
                        <li key={key}>
                          <button
                            type="button"
                            onClick={() => handleJump(`section-${key}`)}
                            className="block w-full text-left pl-3 py-2 text-sm text-zinc-300 hover:text-white border-l-2 border-transparent hover:border-lime-400 -ml-px transition-colors"
                          >
                            {cleanTitle}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
