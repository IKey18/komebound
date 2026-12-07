'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { Briefing, BRIEFING_PHASES, RegistrationStatus } from '@/lib/types';
import SectionCard from './SectionCard';
import { previewLine } from '@/lib/text';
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
const TLDR_META: Record<string, { label: string; icon: string; tone: string }> = {
  visa: { label: 'Visa', icon: '🛂', tone: 'border-cyan-400/40' },
  weather: { label: 'Weather', icon: '🌡️', tone: 'border-amber-400/40' },
  equipment: { label: 'Gear', icon: '🚴', tone: 'border-lime-400/40' },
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

const STATUS_CONFIG: Record<RegistrationStatus, { label: string; dot: string; tone: string }> = {
  open: {
    label: '申込受付中',
    dot: 'bg-lime-400 animate-pulse',
    tone: 'border-lime-400/40 text-lime-300 bg-lime-400/5',
  },
  closed: {
    label: '申込終了・開催待ち',
    dot: 'bg-amber-400',
    tone: 'border-amber-400/40 text-amber-300 bg-amber-400/5',
  },
  not_yet: {
    label: '申込開始前',
    dot: 'bg-cyan-400',
    tone: 'border-cyan-400/40 text-cyan-300 bg-cyan-400/5',
  },
  completed: {
    label: '開催終了',
    dot: 'bg-zinc-500',
    tone: 'border-zinc-700 text-zinc-400 bg-zinc-800/40',
  },
  unknown: {
    label: '公式で要確認',
    dot: 'bg-zinc-600',
    tone: 'border-zinc-700 text-zinc-400 bg-zinc-800/40',
  },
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
      <section className="relative -mx-5 px-5 pt-10 pb-14 sm:pt-16 sm:pb-20 mb-10 overflow-hidden">
        <Image
          src={HERO_IMAGE_BY_SPORT[briefing.input?.sport ?? 'other'] ?? HERO_IMAGE_BY_SPORT.other}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/40 via-zinc-950/80 to-zinc-950" />
        <div className="absolute inset-0 grid-bg opacity-30" />

        <div className="relative max-w-5xl mx-auto">
          <div className="flex items-center gap-3 mb-5">
            <span className="text-[11px] uppercase tracking-[0.25em] text-lime-400 font-bold">
              Race Trip Plan
            </span>
            <span className="h-px flex-1 bg-gradient-to-r from-lime-400/40 to-transparent" />
            <span className="text-[11px] uppercase tracking-[0.18em] text-zinc-400">
              Generated {generatedDate}
            </span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tighter text-white mb-5 leading-[1.05] drop-shadow-[0_4px_20px_rgba(0,0,0,0.6)]">
            {briefing.raceName}
          </h1>

          {meta?.raceDate && days !== null && days > 0 && (
            <div className="mb-5">
              <Countdown raceDate={meta.raceDate} />
            </div>
          )}

          {(dateDisplay || statusCfg) && (
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-6">
              {dateDisplay && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-zinc-700 bg-zinc-900/70 backdrop-blur">
                  <span className="text-base">🗓</span>
                  <span className="text-sm font-bold text-white">{dateDisplay}</span>
                  {days !== null && days <= 0 && (
                    <span className="ml-2 text-[11px] uppercase tracking-[0.16em] text-zinc-400 font-semibold">
                      開催済み
                    </span>
                  )}
                </div>
              )}
              <div
                className={`flex items-center gap-2 px-3 py-1.5 rounded-md border backdrop-blur ${statusCfg.tone}`}
              >
                <span className={`w-2 h-2 rounded-full ${statusCfg.dot}`} />
                <span className="text-sm font-bold">{statusCfg.label}</span>
                {meta?.registrationDeadline && status === 'open' && (
                  <span className="ml-1 text-[11px] uppercase tracking-[0.16em] opacity-80">
                    〜 {meta.registrationDeadline}
                  </span>
                )}
              </div>
              {raceWebsite && (
                <a
                  href={raceWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-700 bg-zinc-900/70 backdrop-blur text-sm text-zinc-300 hover:border-lime-400/60 hover:text-white transition-all"
                >
                  <span>🔗</span>
                  <span className="font-semibold">公式サイト</span>
                </a>
              )}
              <AddToCalendarButton briefing={briefing} />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 mb-6">
            {BRIEFING_PHASES.map((phase) => (
              <a
                key={phase.id}
                href={`#phase-${phase.id}`}
                onClick={(e) => handleAnchor(e, `phase-${phase.id}`)}
                className="group flex items-center gap-2 px-3 py-1.5 rounded-full border border-zinc-700 bg-zinc-900/60 backdrop-blur text-xs text-zinc-300 hover:border-lime-400/60 hover:text-white transition-all"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-lime-400 group-hover:scale-150 transition-transform" />
                <span className="font-semibold">{phase.label}</span>
                <span className="text-zinc-500 text-[10px] uppercase tracking-widest">
                  {phase.sublabel}
                </span>
              </a>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-amber-500/30 bg-amber-500/5">
              <span className="text-amber-400">⚠</span>
              <p className="text-amber-300/90 text-xs">
                参考情報です。ビザ等の重要事項は必ず公式機関でご確認ください。
              </p>
            </div>
            <ShareBar briefing={briefing} />
          </div>

          <div className="mt-4 flex flex-wrap gap-2 no-print">
            <a
              href={`/?race=${encodeURIComponent(briefing.raceName)}&sport=${briefing.input?.sport ?? ''}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-700 bg-zinc-900/60 backdrop-blur text-[11px] uppercase tracking-[0.18em] text-zinc-300 hover:border-lime-400/60 hover:text-white transition-all font-semibold"
            >
              <span>⟲</span>
              <span>条件を変えて再生成</span>
            </a>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto lg:grid lg:grid-cols-[200px_1fr] lg:gap-10">
        <aside className="hidden lg:block no-print">
          <div className="sticky top-24">
            <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-bold mb-3">
              Contents
            </p>
            <nav className="space-y-1">
              {travel && (
                <a
                  href="#travel"
                  onClick={(e) => handleAnchor(e, 'travel')}
                  className="block py-1.5 text-xs font-bold uppercase tracking-widest text-zinc-300 hover:text-lime-300"
                >
                  渡航の基本
                </a>
              )}
              {BRIEFING_PHASES.map((phase) => (
                <div key={phase.id}>
                  <a
                    href={`#phase-${phase.id}`}
                    onClick={(e) => handleAnchor(e, `phase-${phase.id}`)}
                    className="block py-1.5 text-xs font-bold uppercase tracking-widest text-lime-400 hover:text-lime-300"
                  >
                    {phase.label}
                  </a>
                  <ul className="ml-3 border-l border-zinc-800 space-y-0.5 mb-2">
                    {phase.sections.map((key) => {
                      const sec = briefing.sections[key];
                      if (!sec) return null;
                      const cleanTitle = sec.title.split(' ').slice(1).join(' ') || sec.title;
                      return (
                        <li key={key}>
                          <a
                            href={`#section-${key}`}
                            onClick={(e) => handleAnchor(e, `section-${key}`)}
                            className="block pl-3 py-1 text-[11px] text-zinc-500 hover:text-zinc-200 border-l-2 border-transparent hover:border-lime-400 -ml-px transition-colors"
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
            <div className="flex items-center gap-3 mb-4">
              <p className="text-[10px] uppercase tracking-[0.25em] text-lime-400 font-bold">
                Quick Links</p>
              <span className="flex-1 h-px bg-gradient-to-r from-zinc-800 to-transparent" />
            </div>
            <QuickLinks raceName={briefing.raceName} input={briefing.input} />
          </section>

          <section className="scroll-mt-24">
            <div className="flex items-center gap-3 mb-4">
              <p className="text-[10px] uppercase tracking-[0.25em] text-lime-400 font-bold">
                TL;DR · 最重要3点
              </p>
              <span className="flex-1 h-px bg-gradient-to-r from-zinc-800 to-transparent" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {TLDR_KEYS.map((key) => {
                const sec = briefing.sections[key];
                if (!sec) return null;
                const summary = previewLine(sec.content);
                const meta = TLDR_META[key];
                return (
                  <a
                    key={key}
                    href={`#section-${key}`}
                    onClick={(e) => handleAnchor(e, `section-${key}`)}
                    className={`group block p-4 rounded-xl border bg-zinc-900/50 backdrop-blur hover:bg-zinc-900 transition-all ${meta.tone}`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-base">{meta.icon}</span>
                      <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-400 group-hover:text-white transition-colors">
                        {meta.label}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed line-clamp-3">
                      {summary || '詳細はセクションで確認'}
                    </p>
                  </a>
                );
              })}
            </div>
          </section>

          {travel && (
            <section id="travel" className="scroll-mt-24">
              <div className="flex items-center gap-3 mb-4">
                <p className="text-[10px] uppercase tracking-[0.25em] text-lime-400 font-bold">
                  Travel Essentials · 渡航の基本
                </p>
                <span className="flex-1 h-px bg-gradient-to-r from-zinc-800 to-transparent" />
              </div>
              <TravelEssentials travel={travel} whenLabel={raceDay ? 'レース当日' : `${travel.race.month}月の開催時期`} />
            </section>
          )}

          {BRIEFING_PHASES.map((phase, phaseIdx) => (
            <section key={phase.id} id={`phase-${phase.id}`} className="scroll-mt-24">
              <div className="flex items-center gap-4 mb-6">
                <span className="text-3xl font-black text-zinc-700 tabular-nums">
                  {String(phaseIdx + 1).padStart(2, '0')}
                </span>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.25em] text-lime-400 font-bold">
                    {phase.sublabel}
                  </p>
                  <h2 className="text-2xl font-black tracking-tight text-white">
                    {phase.label}
                  </h2>
                </div>
                <span className="hidden sm:block flex-1 h-px bg-gradient-to-r from-zinc-800 to-transparent ml-3" />
              </div>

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
            <div className="flex items-center gap-3 mb-4">
              <p className="text-[10px] uppercase tracking-[0.25em] text-lime-400 font-bold">
                Prep Timeline · 準備タイムライン
              </p>
              <span className="flex-1 h-px bg-gradient-to-r from-zinc-800 to-transparent" />
            </div>
            {!meta?.raceDate && (
              <p className="text-xs text-zinc-400 mb-4">大会日が確定していないため、レース日からの日数で表示しています。</p>
            )}
            <div className="max-w-3xl space-y-6">
              <PrepTimeline items={timeline} raceDate={meta?.raceDate} />
              {jetLagPlan && travel && <JetLagPlan plan={jetLagPlan} arrivalDays={travel.arrivalDays} />}
            </div>
          </section>

          <section className="scroll-mt-24">
            <div className="flex items-center gap-3 mb-4">
              <p className="text-[10px] uppercase tracking-[0.25em] text-lime-400 font-bold">
                Checklist
              </p>
              <span className="flex-1 h-px bg-gradient-to-r from-zinc-800 to-transparent" />
            </div>
            <Checklist sport={briefing.input?.sport ?? 'other'} briefingId={briefingId} />
          </section>
        </div>
      </div>

      <MobileToc briefing={briefing} />
    </div>
  );
}
