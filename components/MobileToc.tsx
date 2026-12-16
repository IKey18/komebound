'use client';

import { useState } from 'react';
import { BRIEFING_PHASES, Briefing } from '@/lib/types';
import { plainTitle } from '@/lib/text';
import Icon from './ui/Icon';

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
          'border border-ink bg-lime text-ink ' +
          'flex items-center justify-center'
        }
        aria-label={open ? '目次を閉じる' : '目次を開く'}
        aria-expanded={open}
      >
        <Icon name={open ? 'close' : 'menu'} size={22} />
      </button>

      {open && (
        <div
          className="lg:hidden no-print fixed inset-0 z-30 bg-forest/60"
          onClick={() => setOpen(false)}
        >
          <div
            className="absolute bottom-20 right-5 left-5 max-w-sm ml-auto rounded-lg border border-line bg-surface shadow-overlay overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-line">
              <p className="text-sm font-bold text-ink">
                目次
              </p>
            </div>
            <nav className="p-2 max-h-[60vh] overflow-y-auto">
              {BRIEFING_PHASES.map((phase) => (
                <div key={phase.id} className="mb-3 last:mb-0">
                  <button
                    type="button"
                    onClick={() => handleJump(`phase-${phase.id}`)}
                    className="w-full text-left px-3 py-2 text-sm font-bold text-ink hover:bg-sunken"
                  >
                    {phase.label}
                  </button>
                  <ul className="ml-3 border-l border-line mt-1">
                    {phase.sections.map((key) => {
                      const sec = briefing.sections[key];
                      if (!sec) return null;
                      const cleanTitle = plainTitle(sec.title);
                      return (
                        <li key={key}>
                          <button
                            type="button"
                            onClick={() => handleJump(`section-${key}`)}
                            className="block w-full text-left pl-3 py-2 text-sm text-ink rounded hover:bg-sunken"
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
