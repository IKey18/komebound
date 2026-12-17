'use client';

import { ReactNode, useState } from 'react';
import Link from 'next/link';
import { ContentLine, contentLines, isMissing, unverifiedCount } from '@/lib/plan-view';
import { plainTitle } from '@/lib/text';
import { BriefingSection, SECTION_TITLES, SectionKey } from '@/lib/types';
import AppList from './AppList';
import SourceChips from './SourceChips';
import Icon, { SECTION_ICONS } from './ui/Icon';
import { badge, button } from './ui/styles';

interface Props {
  sectionKey: SectionKey;
  section: BriefingSection | undefined;
  raceSite?: string;
  readOn: string;
  /** The form with this plan's race filled in. */
  retryHref: string;
}

/**
 * One topic of the plan. Open by default, because this is what people came to read; closing it
 * only hides it on screen, so a printed or saved PDF always has the whole text.
 */
export default function PlanSection({ sectionKey, section, raceSite, readOn, retryHref }: Props) {
  const [open, setOpen] = useState(true);
  const missing = isMissing(section);
  const unverified = section && !missing ? unverifiedCount(section) : 0;

  return (
    <article id={`section-${sectionKey}`} className="scroll-mt-12 border-t border-line py-6 lg:scroll-mt-0">
      <h3>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="-mx-2 flex min-h-[44px] w-[calc(100%+1rem)] items-center gap-3 rounded-md px-2 text-left hover:bg-sunken"
        >
          <Icon name={SECTION_ICONS[sectionKey]} size={22} />
          <span className="text-lg font-bold text-ink">{plainTitle(section?.title || SECTION_TITLES[sectionKey])}</span>
          {unverified > 0 && <span className={badge('caution')}>未確認・要確認 {unverified}</span>}
          <Icon name="chevronDown" size={20} className={`no-print ml-auto ${open ? 'rotate-180' : ''}`} />
        </button>
      </h3>

      <div className={`max-w-3xl pl-0 sm:pl-[34px] ${open ? '' : 'hidden print:block'}`}>
        {missing ? (
          <div className="mt-2">
            <p className="text-sm leading-relaxed text-ink">
              この項目の情報は集められませんでした。ほかの項目はそのまま使えます。
            </p>
            <Link href={retryHref} className={`${button('secondary', 'sm')} no-print mt-3 !min-h-[44px]`}>
              <Icon name="refresh" size={16} />
              この大会のプランを作り直す
            </Link>
          </div>
        ) : (
          <>
            {sectionKey === 'apps' && section!.items && <AppList items={section!.items} />}
            <PlanText content={section!.content} />
            <SourceChips sources={section!.sources} raceSite={raceSite} readOn={readOn} />
          </>
        )}
      </div>
    </article>
  );
}

/** The plan's plain text as lists and subheadings, with a mark on every line still to confirm. */
function PlanText({ content }: { content: string }) {
  const blocks: ContentLine[][] = [];
  for (const line of contentLines(content)) {
    const last = blocks.at(-1);
    if (line.type === 'bullet' && last?.[0].type === 'bullet') last.push(line);
    else blocks.push([line]);
  }

  return (
    <div className="mt-1">
      {blocks.map((block, i) => {
        if (block[0].type === 'heading') {
          return (
            <h4 key={i} className="mb-1 mt-4 text-sm font-bold text-ink">
              {block[0].text}
            </h4>
          );
        }
        if (block[0].type === 'text') {
          return (
            <div key={i}>
              <Line line={block[0]} />
            </div>
          );
        }
        return (
          <ul key={i}>
            {block.map((line, j) => (
              <li key={j}>
                <Line line={line} />
              </li>
            ))}
          </ul>
        );
      })}
    </div>
  );
}

function Line({ line }: { line: ContentLine }) {
  return (
    <p className="flex gap-2.5 py-1 text-base leading-relaxed text-ink">
      <span className="flex h-[1.625em] w-4 shrink-0 items-center justify-center">
        {line.unverified ? (
          <>
            <Icon name="alert" size={16} className="text-caution" />
            <span className="sr-only">未確認：</span>
          </>
        ) : (
          line.type === 'bullet' && <span className="h-1.5 w-1.5 rounded-full bg-ink" aria-hidden />
        )}
      </span>
      <span className="min-w-0">{renderInline(line.text)}</span>
    </p>
  );
}

function renderInline(text: string): ReactNode {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    i % 2 === 1 ? <strong key={i}>{linkify(part)}</strong> : <span key={i}>{linkify(part)}</span>,
  );
}

function linkify(text: string): ReactNode[] {
  return text.split(/(https?:\/\/[^\s,)）、。]+)/g).map((part, i) =>
    i % 2 === 1 ? (
      <a
        key={i}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="break-all text-moss underline underline-offset-2 hover:text-ink"
      >
        {part}
      </a>
    ) : (
      part
    ),
  );
}
