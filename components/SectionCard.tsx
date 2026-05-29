'use client';

import { useState } from 'react';
import { BriefingSection } from '@/lib/types';

interface SectionCardProps {
  sectionKey: string;
  section: BriefingSection;
  defaultOpen?: boolean;
}

function renderContent(content: string) {
  const lines = content.split('\n').filter((l) => l.trim() !== '');
  const elements: React.ReactNode[] = [];

  lines.forEach((line, i) => {
    const trimmed = line.trim();

    const bulletMatch = trimmed.match(/^[・\-\*•]\s*(.+)/) || trimmed.match(/^\d+[.．]\s*(.+)/);
    if (bulletMatch) {
      elements.push(
        <li key={i} className="flex gap-2 text-sm text-zinc-300 leading-relaxed">
          <span className="mt-1.5 w-1 h-1 rounded-full bg-lime-400 flex-shrink-0" />
          <span>{renderInline(bulletMatch[1])}</span>
        </li>,
      );
      return;
    }

    const headingMatch = trimmed.match(/^\*\*(.+)\*\*$/) || trimmed.match(/^##\s*(.+)/);
    if (headingMatch) {
      elements.push(
        <p key={i} className="text-xs font-bold uppercase tracking-widest text-zinc-400 mt-3 mb-1">
          {headingMatch[1]}
        </p>,
      );
      return;
    }

    elements.push(
      <p key={i} className="text-sm text-zinc-300 leading-relaxed">
        {renderInline(trimmed)}
      </p>,
    );
  });

  const grouped: React.ReactNode[] = [];
  let bulletBuf: React.ReactNode[] = [];

  elements.forEach((el, i) => {
    const isLi = (el as React.ReactElement).type === 'li';
    if (isLi) {
      bulletBuf.push(el);
    } else {
      if (bulletBuf.length > 0) {
        grouped.push(
          <ul key={`ul-${i}`} className="space-y-1.5 my-2">
            {bulletBuf}
          </ul>,
        );
        bulletBuf = [];
      }
      grouped.push(el);
    }
  });
  if (bulletBuf.length > 0) {
    grouped.push(
      <ul key="ul-end" className="space-y-1.5 my-2">
        {bulletBuf}
      </ul>,
    );
  }

  return grouped;
}

function linkify(text: string): React.ReactNode[] {
  const urlPattern = /(https?:\/\/[^\s,)]+)/g;
  const parts = text.split(urlPattern);
  return parts.map((part, i) => {
    if (urlPattern.test(part)) {
      return (
        <a
          key={i}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-lime-400 hover:text-lime-300 underline underline-offset-2 decoration-lime-400/30 hover:decoration-lime-300"
        >
          {part}
        </a>
      );
    }
    return part;
  });
}

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-white">
        {linkify(part)}
      </strong>
    ) : (
      <span key={i}>{linkify(part)}</span>
    ),
  );
}

export function previewLine(content: string): string {
  const lines = content
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  for (const l of lines) {
    const m = l.match(/^[・\-\*•]\s*(.+)/) || l.match(/^\d+[.．]\s*(.+)/);
    if (m) return m[1].replace(/\*\*(.+?)\*\*/g, '$1');
  }
  return (lines[0] || '').replace(/\*\*(.+?)\*\*/g, '$1');
}

export default function SectionCard({ section, defaultOpen = true }: SectionCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const summary = previewLine(section.content);

  return (
    <div className="group relative bg-zinc-900/60 backdrop-blur rounded-xl border border-zinc-800 hover:border-lime-400/40 overflow-hidden transition-all duration-300">
      <div className="absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-lime-400/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-start justify-between gap-3 p-5 text-left hover:bg-zinc-900/40 transition-colors"
        aria-expanded={open}
      >
        <div className="flex-1 min-w-0">
          <h2 className="text-base font-bold text-white tracking-tight mb-1">
            {section.title}
          </h2>
          {!open && summary && (
            <p className="text-xs text-zinc-500 line-clamp-2 leading-relaxed">{summary}</p>
          )}
        </div>
        <span
          className={
            'flex-shrink-0 mt-0.5 w-6 h-6 flex items-center justify-center rounded-full border border-zinc-700 text-zinc-400 text-xs transition-transform ' +
            (open ? 'rotate-45 border-lime-400/60 text-lime-400' : '')
          }
          aria-hidden
        >
          +
        </span>
      </button>

      {open && (
        <div className="px-5 pb-5">
          <div className="space-y-1">{renderContent(section.content)}</div>

          {section.sources && section.sources.length > 0 && (
            <div className="mt-5 pt-4 border-t border-zinc-800">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-3">
                Sources · {section.sources.length}
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {section.sources.map((src, i) => {
                  let host = src;
                  try {
                    host = new URL(src).hostname.replace(/^www\./, '');
                  } catch {
                    // not a valid URL — show as-is
                  }
                  const favicon = `https://www.google.com/s2/favicons?domain=${host}&sz=32`;
                  return (
                    <li key={i}>
                      <a
                        href={src}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-900/60 text-xs text-zinc-300 hover:border-lime-400/50 hover:text-white hover:bg-zinc-900 transition-all"
                        title={src}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={favicon}
                          alt=""
                          width={14}
                          height={14}
                          className="rounded-sm"
                          loading="lazy"
                        />
                        <span className="truncate max-w-[200px]">{host}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
