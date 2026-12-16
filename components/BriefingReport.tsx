'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { Briefing, BRIEFING_PHASES, RegistrationStatus } from '@/lib/types';
import SectionCard from './SectionCard';
import SectionHeading from './SectionHeading';
import Icon, { SECTION_ICONS } from './ui/Icon';
import { button, cardLink } from './ui/styles';
import { plainTitle, previewLine } from '@/lib/text';
import AppsCard from './AppsCard';
import ShareBar from './ShareBar';
import MobileToc from './MobileToc';
import Countdown from './Countdown';
import AddToCalendarButton from './AddToCalendarButton';
import QuickLinks from './QuickLinks';
import Checklist from './Checklist';
import { safeHttpUrl } from '@/lib/safe-url';
import { findRaceByName, raceTravel, typicalRaceDate } from '@/lib/travel';
import { buildPrepTimeline } from '@/lib/prep-timeline';
import TravelEssentials from './TravelEssentials';
import PrepTimeline from './PrepTimeline';
import JetLagPlan from './JetLagPlan';
import { buildJetLagPlan } from '@/lib/jetlag-plan';

const TLDR_KEYS = ['visa', 'weather', 'equipment'] as const;
const TLDR_LABELS: Record<(typeof TLDR_KEYS)[number], string> = {
  visa: '入国',
  weather: '気候',
  equipment: '機材',
};
const DEFAULT_OPEN_KEYS = new Set(['visa', 'weather', 'equipment']);

interface BriefingReportProps {
  briefing: Briefing;
  briefingId: string;
}

const HERO_IMAGE_BY_SPORT: Record<string, string> = {
  triathlon: 'https://images.unsplash.com/photo-1530549387789-4c1017266635?w=2400&q=70&auto=format&fit=crop',
  marathon: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=2400&q=70&auto=format&fit=crop',
  hyrox: 'https://images.unsplash.com/photo-1534258936925-c58bed479fcb?w=2400&q=70&auto=format&fit=crop',
  ultramarathon: 'https://images.unsplash.com/photo-1486218119243-13883505764c?w=2400&q=70&auto=format&fit=crop',
  other: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=2400&q=70&auto=format&fit=crop',
};

const STATUS_CONFIG: Record<RegistrationStatus, { label: string; dot: string }> = {
  open: { label: '申込受付中', dot: 'bg-lime' },
  closed: { label: '申込終了・開催待ち', dot: 'bg-control' },
  not_yet: { label: '申込開始前', dot: 'border-2 border-lime' },
  completed: { label: '開催終了', dot: 'bg-control' },
  unknown: { label: '申込状況は公式で要確認', dot: 'border-2 border-muted-on-dark' },
};

function daysUntil(dateStr: string | undefined, now: number | null): number | null {
  if (!dateStr || now === null) return null;
  const t = Date.parse(dateStr);
  if (Number.isNaN(t)) return null;
  return Math.ceil((t - now) / (1000 * 60 * 60 * 24));
}

export default function BriefingReport({ briefing, briefingId }: BriefingReportProps) {
  const generatedDate = new Date(briefing.generatedAt).toLocaleString('ja-JP', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    // Fixed zone: the sample page is prerendered on a UTC server.
    timeZone: 'Asia/Tokyo',
  });

  // Anything that depends on the current time is computed after mount, so prerendered
  // HTML (the sample page) never disagrees with the browser.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);

  const meta = briefing.raceMeta;
  const status = meta?.registrationStatus || 'unknown';
  const statusCfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.unknown;
  const days = daysUntil(meta?.raceDate, now);
  const dateDisplay = meta?.raceDateDisplay || meta?.raceDate;
  const raceWebsite = safeHttpUrl(meta?.raceWebsite);

  // Static travel facts when the race is in the directory; the timeline works for any race.
  const directoryRace = findRaceByName(briefing.raceName);
  const raceDay = meta?.raceDate ? new Date(meta.raceDate + 'T12:00:00Z') : undefined;
  const travel = directoryRace
    ? raceTravel(directoryRace, raceDay ?? typicalRaceDate(directoryRace))
    : undefined;
  const timeline = buildPrepTimeline({
    sport: briefing.input?.sport ?? directoryRace?.sport ?? 'other',
    jetLag: travel?.jetLag,
    arrivalDays: travel?.arrivalDays ?? 3,
    entrySummary: travel?.country?.entry.action,
  });
  const jetLagPlan = travel ? buildJetLagPlan(travel.jetLag, travel.arrivalDays) : null;

  const handleAnchor = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  return (
    <div>
      <section className="on-dark relative -mx-5 mb-10 overflow-hidden bg-forest px-5 pb-10 pt-10 text-white sm:mx-0 sm:rounded-lg sm:px-10 sm:pt-14">
        <Image
          src={HERO_IMAGE_BY_SPORT[briefing.input?.sport ?? 'other'] ?? HERO_IMAGE_BY_SPORT.other}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-20"
        />

        <div className="relative">
          <p className="mb-3 text-sm text-muted-on-dark">遠征プラン（{generatedDate} 作成）</p>

          <h1 className="mb-5 font-display text-5xl font-bold leading-none text-white sm:text-7xl">
            {briefing.raceName}
          </h1>

          {meta?.raceDate && days !== null && days > 0 && (
            <div className="mb-5">
              <Countdown raceDate={meta.raceDate} />
            </div>
          )}

          {(dateDisplay || statusCfg) && (
            <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              {dateDisplay && (
                <span className="inline-flex items-center gap-2 font-bold">
                  <Icon name="calendar" />
                  {dateDisplay}
                  {days !== null && days <= 0 && (
                    <span className="text-sm font-normal text-muted-on-dark">開催済み</span>
                  )}
                </span>
              )}
              <span className="inline-flex items-center gap-2 font-bold">
                <span className={`h-2.5 w-2.5 rounded-full ${statusCfg.dot}`} aria-hidden />
                {statusCfg.label}
                {meta?.registrationDeadline && status === 'open' && (
                  <span className="text-sm font-normal text-muted-on-dark">〜 {meta.registrationDeadline}</span>
                )}
              </span>
              {raceWebsite && (
                <a
                  href={raceWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={button('onDark', 'sm')}
                >
                  公式サイト
                  <Icon name="external" size={16} />
                </a>
              )}
              <AddToCalendarButton briefing={briefing} />
            </div>
          )}

          <nav aria-label="時期別の項目" className="mb-6 flex flex-wrap gap-x-5 gap-y-1">
            {BRIEFING_PHASES.map((phase) => (
              <a
                key={phase.id}
                href={`#phase-${phase.id}`}
                onClick={(e) => handleAnchor(e, `phase-${phase.id}`)}
                className="inline-flex min-h-[36px] items-center text-sm font-bold underline decoration-muted-on-dark underline-offset-4 hover:decoration-lime"
              >
                {phase.label}
              </a>
            ))}
          </nav>

          <p className="mb-6 flex max-w-2xl items-start gap-2 text-sm">
            <Icon name="alert" className="mt-0.5" />
            参考情報です。ビザ等の重要事項は必ず公式機関でご確認ください。
          </p>

          <ShareBar briefing={briefing} />

          <a
            href={`/?race=${encodeURIComponent(briefing.raceName)}&sport=${briefing.input?.sport ?? ''}`}
            className="no-print mt-4 inline-flex min-h-[36px] items-center gap-2 text-sm font-bold underline-offset-4 hover:underline"
          >
            <Icon name="refresh" size={16} />
            条件を変えて作り直す
          </a>
        </div>
      </section>

      <div className="max-w-6xl mx-auto lg:grid lg:grid-cols-[200px_1fr] lg:gap-10">
        <aside className="hidden lg:block no-print">
          <div className="sticky top-24">
            <p className="mb-3 text-sm font-bold text-muted">目次</p>
            <nav className="space-y-1" aria-label="目次">
              {travel && (
                <a
                  href="#travel"
                  onClick={(e) => handleAnchor(e, 'travel')}
                  className="block py-1.5 text-sm font-bold text-ink underline-offset-4 hover:underline"
                >
                  渡航の基本
                </a>
              )}
              {BRIEFING_PHASES.map((phase) => (
                <div key={phase.id}>
                  <a
                    href={`#phase-${phase.id}`}
                    onClick={(e) => handleAnchor(e, `phase-${phase.id}`)}
                    className="block py-1.5 text-sm font-bold text-ink underline-offset-4 hover:underline"
                  >
                    {phase.label}
                  </a>
                  <ul className="ml-3 border-l border-line space-y-0.5 mb-2">
                    {phase.sections.map((key) => {
                      const sec = briefing.sections[key];
                      if (!sec) return null;
                      const cleanTitle = plainTitle(sec.title);
                      return (
                        <li key={key}>
                          <a
                            href={`#section-${key}`}
                            onClick={(e) => handleAnchor(e, `section-${key}`)}
                            className="block py-1.5 pl-3 text-sm text-muted hover:text-ink"
                          >
                            {cleanTitle}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>
          </div>
        </aside>

        <div className="space-y-14">
          <section className="scroll-mt-24">
            <SectionHeading title="予約・検索" />
            <QuickLinks raceName={briefing.raceName} input={briefing.input} />
          </section>

          <section className="scroll-mt-24">
            <SectionHeading title="先に確認したい3点" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {TLDR_KEYS.map((key) => {
                const sec = briefing.sections[key];
                if (!sec) return null;
                const summary = previewLine(sec.content);
                                return (
                  <a
                    key={key}
                    href={`#section-${key}`}
                    onClick={(e) => handleAnchor(e, `section-${key}`)}
                    className={`${cardLink} block p-4`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Icon name={SECTION_ICONS[key]} />
                      <span className="text-sm font-bold text-ink">{TLDR_LABELS[key]}</span>
                    </div>
                    <p className="line-clamp-3 text-sm leading-relaxed text-muted">
                      {summary || '詳細はセクションで確認'}
                    </p>
                  </a>
                );
              })}
            </div>
          </section>

          {travel && (
            <section id="travel" className="scroll-mt-24">
              <SectionHeading title="渡航の基本" />
              <TravelEssentials travel={travel} whenLabel={raceDay ? 'レース当日' : `${travel.race.month}月の開催時期`} />
            </section>
          )}

          {BRIEFING_PHASES.map((phase) => (
            <section key={phase.id} id={`phase-${phase.id}`} className="scroll-mt-24">
              <SectionHeading title={phase.label} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {phase.sections.map((key) => {
                  const section = briefing.sections[key];
                  if (!section) return null;
                  return (
                    <div key={key} id={`section-${key}`} className="scroll-mt-24 contents">
                      {key === 'apps' ? (
                        <AppsCard section={section} />
                      ) : (
                        <SectionCard
                          sectionKey={key}
                          section={section}
                          defaultOpen={DEFAULT_OPEN_KEYS.has(key)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}

          <section id="timeline" className="scroll-mt-24">
            <SectionHeading title="準備タイムライン" />
            {!meta?.raceDate && (
              <p className="mb-4 text-sm text-muted">大会日が確定していないため、レース日からの日数で表示しています。</p>
            )}
            <div className="max-w-3xl space-y-6">
              <PrepTimeline items={timeline} raceDate={meta?.raceDate} />
              {jetLagPlan && travel && <JetLagPlan plan={jetLagPlan} arrivalDays={travel.arrivalDays} />}
            </div>
          </section>

          <section className="scroll-mt-24">
            <Checklist sport={briefing.input?.sport ?? 'other'} briefingId={briefingId} />
          </section>
        </div>
      </div>

      <MobileToc briefing={briefing} />
    </div>
  );
}
