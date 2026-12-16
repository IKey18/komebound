'use client';

import { useState } from 'react';
import { plainTitle, previewLine } from '@/lib/text';
import { BriefingSection, SectionKey } from '@/lib/types';
import SourceChips from './SourceChips';
import Icon, { SECTION_ICONS } from './ui/Icon';
import { card } from './ui/styles';

interface SectionCardProps {
  sectionKey: SectionKey;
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
        <li key={i} className="flex gap-2 text-sm text-ink leading-relaxed">
          <span className="mt-1.5 w-1 h-1 rounded-full bg-moss flex-shrink-0" />
          <span>{renderInline(bulletMatch[1])}</span>
        </li>,
      );
      return;
    }

    const headingMatch = trimmed.match(/^\*\*(.+)\*\*$/) || trimmed.match(/^##\s*(.+)/);
    if (headingMatch) {
      elements.push(
        <p key={i} className="text-xs font-bold text-muted mt-3 mb-1">
          {headingMatch[1]}
        </p>,
      );
      return;
    }

    elements.push(
      <p key={i} className="text-sm text-ink leading-relaxed">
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
          className="text-moss hover:text-moss underline underline-offset-2  "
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
      <strong key={i} className="font-bold text-ink">
        {linkify(part)}
      </strong>
    ) : (
      <span key={i}>{linkify(part)}</span>
    ),
  );
}

export default function SectionCard({ sectionKey, section, defaultOpen = true }: SectionCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const summary = previewLine(section.content);

  return (
    <div className={`group ${card}`}>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-start justify-between gap-3 p-5 text-left rounded-lg hover:bg-sunken transition-colors"
        aria-expanded={open}
      >
        <div className="flex-1 min-w-0">
          <h2 className="flex items-center gap-2 text-base font-bold text-ink">
            <Icon name={SECTION_ICONS[sectionKey]} size={20} />
            {plainTitle(section.title)}
          </h2>
          {!open && summary && (
            <p className="mt-1.5 text-sm text-muted line-clamp-2 leading-relaxed">{summary}</p>
          )}
        </div>
        <Icon
          name="plus"
          size={20}
          className={`mt-0.5 transition-transform ${open ? 'rotate-45' : ''}`}
        />
      </button>

      {open && (
        <div className="px-5 pb-5">
          <div className="space-y-1">{renderContent(section.content)}</div>

          <SourceChips sources={section.sources} />
        </div>
      )}
    </div>
  );
}
