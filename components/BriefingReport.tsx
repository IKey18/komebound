'use client';

import { ReactNode, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { prepKind, GUIDE_CHECKS } from '@/lib/athlete-prep';
import { buildChecklist, useChecklist } from '@/lib/checklist';
import { daysBetween, isoDay, longDate, parseDay, plainDate, shortDate, todayInJapan } from '@/lib/day';
import { buildJetLagPlan } from '@/lib/jetlag-plan';
import { criticalItems, stepProgress, withDeparture, withEntryDeadline } from '@/lib/plan-view';
import { addDays, buildPrepTimeline } from '@/lib/prep-timeline';
import { checkPlanRace, RaceIssue, raceSite } from '@/lib/race-check';
import { EDITION_STATES } from '@/lib/race-data/facts';
import { raceDetails, raceReference, raceWeekKnown, recordPages, resolveRace, startConditions } from '@/lib/race-facts';
import { MOFA_URL } from '@/lib/countries';
import { countryDanger, raceDanger } from '@/lib/danger';
import { venueDanger } from '@/lib/danger-name';
import { safeHttpUrl } from '@/lib/safe-url';
import { plainTitle } from '@/lib/text';
import { entryView, indexEntryView, travelRecordOn } from '@/lib/travel-facts';
import { Briefing, BRIEFING_PHASES, RegistrationStatus, SECTION_TITLES, SPORT_LABELS } from '@/lib/types';
import AddToCalendarButton from './AddToCalendarButton';
import Checklist from './Checklist';
import CriticalInfo from './CriticalInfo';
import JetLagPlan from './JetLagPlan';
import NextStep from './NextStep';
import { NavGroup, PlanSidebar, PlanTabs } from './PlanNav';
import PlanSection from './PlanSection';
import PracticalInfo from './PracticalInfo';
import PrepTimeline from './PrepTimeline';
import QuickLinks from './QuickLinks';
import RaceDetails from './RaceDetails';
import RecordFact, { StateBadge } from './RecordFact';
import { offsetLabel } from './RaceRow';
import SectionHeading from './SectionHeading';
import ShareBar from './ShareBar';
import TravelEssentials from './TravelEssentials';
import TravelRules from './TravelRules';
import DangerNotice from './DangerNotice';
import Icon, { IconName, SPORT_ICONS } from './ui/Icon';
import { card, link } from './ui/styles';

const STATUS_LABEL: Record<RegistrationStatus, string> = {
  open: '受付中',
  closed: '受付終了・開催待ち',
  not_yet: '受付開始前',
  completed: '前回の大会は終了',
  unknown: '未確認（公式サイトで要確認）',
};

const GROUP_ICONS: Record<string, IconName> = { pre: 'check', travel: 'plane', local: 'pin' };
/** The first group now also holds the checklist and timeline, hence "準備" instead of "出発前". */
const GROUP_LABELS: Record<string, string> = { pre: '準備', travel: '渡航', local: '現地' };

const isJapan = (value: string | undefined) => value === undefined || value === '日本' || value === 'Japan';

interface Props {
  briefing: Briefing;
  briefingId: string;
  /** The public example: no "new plan" link, because the page has its own. */
  sample?: boolean;
}

export default function BriefingReport({ briefing, briefingId, sample = false }: Props) {
  // Read after mount, so the prerendered sample never disagrees with the browser.
  const [today, setToday] = useState<Date | null>(null);
  // The day the race database's facts are aged by: the plan's own until the page is mounted.
  const [factDay, setFactDay] = useState(() => todayInJapan(new Date(briefing.generatedAt)));
  useEffect(() => {
    const now = new Date();
    setToday(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
    setFactDay(todayInJapan(now));
  }, []);
  const { checked, setItems, saved } = useChecklist(briefingId);

  const { input, raceRecord: record } = briefing;
  // The race database's confirmed date and entry over what the search found (lib/race-facts.ts).
  const resolved = useMemo(() => resolveRace(briefing, factDay), [briefing, factDay]);
  const meta = resolved.meta;
  const shown = useMemo(
    () => (meta === briefing.raceMeta ? briefing : { ...briefing, raceMeta: meta }),
    [briefing, meta],
  );
  const conditions = useMemo(() => startConditions(record, factDay), [record, factDay]);
  const readOn = new Date(briefing.generatedAt).toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Tokyo', // the sample is prerendered on a UTC server
  });

  // What the search found, checked against the directory. A race that is not listed, or whose
  // town is in doubt, simply shows fewer facts.
  const { race, raceDay, dateFromRaceSite: fromSite, lastRaceDay, placeText, booking, travel, country, issues: found } = useMemo(
    () => checkPlanRace(shown),
    [shown],
  );
  const dateFromRaceSite = resolved.date === 'record' || (resolved.date === 'search' && fromSite);
  const issues = [...resolved.issues, ...found];
  const departure = useMemo(() => parseDay(input?.travelDate), [input?.travelDate]);
  // Time difference, flight time and arrival advice are all measured from Japan.
  const fromJapan = isJapan(input?.departureCountry);
  const japanesePassport = isJapan(input?.passportCountry);
  const sport = input?.sport ?? race?.sport ?? 'other';
  // Whether an ultramarathon is on roads or trails is only known for a listed race of that sport.
  const kind = prepKind(sport, race?.sport === sport ? race.discipline : undefined);
  const checklist = useMemo(() => buildChecklist(kind, record, factDay), [kind, record, factDay]);
  const lag = fromJapan ? travel?.jetLag : undefined;
  const arrivalDays = (fromJapan && travel?.arrivalDays) || 3;

  // Today's level, not the one of the day the plan was made: a safety warning has to reach old plans.
  // The venue counts too: an unlisted race, or one that the search puts somewhere else.
  const danger = race?.ended ? undefined : ((race && raceDanger(race)) ?? venueDanger(briefing.raceMeta?.venue) ?? countryDanger(country));

  // The travel facts stored with the plan, unless the search puts the race in another country.
  const stored = briefing.travelRecord;
  const rules = stored && (travel?.race.country ?? country) === stored.country ? stored : undefined;
  const tripDay = input?.travelDate ?? (raceDay ? isoDay(raceDay) : undefined);
  const travelFacts = useMemo(() => {
    if (rules) {
      const now = travelRecordOn(rules, factDay, tripDay);
      return { entry: entryView(now), food: now.customs.find((i) => i.topic === 'food') };
    }
    // Plans made before the travel facts were stored: the short rule, which is for Japanese passports.
    const entry = japanesePassport ? travel?.country?.entry : undefined;
    return { entry: entry && indexEntryView(entry, factDay) };
  }, [rules, factDay, tripDay, japanesePassport, travel]);

  const timeline = useMemo(
    () =>
      withDeparture(
        withEntryDeadline(
          buildPrepTimeline({
            kind,
            jetLag: lag,
            arrivalDays,
            entrySummary: travelFacts.entry?.action,
          }),
          meta,
        ),
        departure,
        raceDay,
      ),
    [kind, lag, arrivalDays, travelFacts, meta, departure, raceDay],
  );
  const progress = stepProgress(timeline, checked, today, raceDay);
  const jetLagPlan = lag ? buildJetLagPlan(lag, arrivalDays) : null;
  const critical = criticalItems(briefing, travel, japanesePassport, sport, travelFacts);

  const days = raceDay && today ? daysBetween(today, raceDay) : null;
  const arrival = raceDay ? addDays(raceDay, -arrivalDays) : null;
  const departureProblem =
    !departure || !raceDay || !arrival
      ? null
      : departure > raceDay
        ? `出発予定日（${shortDate(departure)}）が、大会日（${shortDate(raceDay)}）より後です。日付を確認してください。`
        : departure > arrival
          ? `出発予定日（${shortDate(departure)}）が、現地入りの目安より後です。到着日を確認してください。`
          : null;

  const site = raceSite(race, safeHttpUrl(meta?.raceWebsite));
  const pages = recordPages(record);
  const builtOn = todayInJapan(new Date(briefing.generatedAt));
  const current = record && !record.ended ? record : undefined;
  const stayDetails = current ? raceDetails(current, ['stay']) : [];
  const raceWeek = current ? raceDetails(current, ['flow', 'course']) : [];
  const reference = raceReference(current);
  const entry = resolved.entry;
  const edition = record && !record.ended ? record.edition : undefined;
  const deadline = parseDay(meta?.registrationDeadline);
  const status = meta?.registrationStatus ?? 'unknown';
  const raceOver = days !== null && days < 0;
  const recordEntry = entry && entry.trust !== 'unknown' && !raceOver ? entry : undefined;
  const deadlineText = deadline && (status === 'open' || status === 'not_yet') ? longDate(deadline) : undefined;

  const retryHref = `/?race=${encodeURIComponent(briefing.raceName)}&sport=${input?.sport ?? ''}`;

  const groups: NavGroup[] = [
    { id: 'overview', label: '概要', icon: 'flag', items: [{ id: 'critical', label: '優先して確認' }] },
    ...BRIEFING_PHASES.map((phase) => ({
      id: `phase-${phase.id}`,
      label: GROUP_LABELS[phase.id] ?? phase.label,
      icon: GROUP_ICONS[phase.id] ?? 'list',
      items: [
        ...(phase.id === 'pre'
          ? [
              { id: 'checklist', label: 'チェックリスト' },
              { id: 'timeline', label: 'タイムライン' },
            ]
          : []),
        ...(phase.id === 'travel'
          ? [
              ...(travel ? [{ id: 'travel', label: '渡航の基本' }] : []),
              ...(rules?.practical ? [{ id: 'practical', label: '現地での生活' }] : []),
              ...(rules ? [{ id: 'rules', label: '入国と持ち込み' }] : []),
              ...(stayDetails.length > 0 ? [{ id: 'race-stay', label: '会場への移動と宿泊' }] : []),
              ...(danger ? [] : [{ id: 'booking', label: '予約・検索' }]),
            ]
          : []),
        ...(phase.id === 'local' ? [{ id: 'race-week', label: '大会の案内' }] : []),
        ...phase.sections.map((key) => ({
          id: `section-${key}`,
          label: plainTitle(briefing.sections[key]?.title || SECTION_TITLES[key]),
        })),
      ],
    })),
  ];

  const about: { icon: IconName; text: string }[] = [
    {
      icon: 'calendar',
      text: raceDay
        ? `${longDate(raceDay)}${dateFromRaceSite ? '' : '（公式サイトで要確認）'}`
        : lastRaceDay
          ? `次回の開催日は未確認（前回は${longDate(lastRaceDay)}）`
          : race && !race.ended
            ? `開催日は未確認（例年${race.month}月）`
            : '開催日は未確認',
    },
    ...(placeText ? [{ icon: 'pin' as const, text: placeText }] : []),
    {
      icon: SPORT_ICONS[sport],
      text: [SPORT_LABELS[sport], race?.sport === sport && race.distance].filter(Boolean).join(' '),
    },
    ...(input?.departureCity
      ? [{ icon: 'plane' as const, text: `${input.departureCity}発${departure ? `・${shortDate(departure)}出発予定` : ''}` }]
      : []),
  ];

  return (
    <div className="lg:grid lg:grid-cols-[12.5rem_minmax(0,1fr)] lg:gap-x-10">
      <PlanSidebar groups={groups} />

      <div className="min-w-0">
        <PlanHeader
          name={briefing.raceName}
          readOn={readOn}
          about={about}
          links={
            <>
              <Link href={retryHref} className={`${link} inline-flex min-h-[36px] items-center gap-1.5 text-sm`}>
                <Icon name="refresh" size={16} />
                条件を変えて作り直す
              </Link>
              {!sample && (
                <Link href="/" className={`${link} inline-flex min-h-[36px] items-center gap-1.5 text-sm`}>
                  <Icon name="plus" size={16} />
                  新しいプラン
                </Link>
              )}
            </>
          }
        >
          <ShareBar briefing={briefing} />
        </PlanHeader>

        <PlanTabs groups={groups} />

        <section id="overview" aria-label="概要" className="scroll-mt-12 pt-6 focus:outline-none lg:scroll-mt-0">
          {danger && <DangerNotice danger={danger} className="mb-6" />}
          {!race && !danger && (
            <p className="mb-6 flex max-w-2xl items-start gap-2 text-sm leading-relaxed text-ink">
              <Icon name="alert" className="mt-0.5 text-caution" />
              <span>
                大会一覧に無い大会のため、開催地の危険情報を確かめていません。予約の前に
                <a href={MOFA_URL} target="_blank" rel="noopener noreferrer" className={link}>
                  外務省 海外安全ホームページ
                </a>
                で確認してください。
              </span>
            </p>
          )}
          <RaceIssues issues={issues} successor={race?.ended?.successor} />
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-y border-line py-5 sm:grid-cols-4">
            <Fact label="レースまで">
              {!raceDay ? (
                <span className="text-base">未確定</span>
              ) : days === null ? (
                '–'
              ) : days > 0 ? (
                <>
                  {days}
                  <Unit>日</Unit>
                </>
              ) : (
                <span className="text-base">{days === 0 ? '今日' : '開催済み'}</span>
              )}
            </Fact>
            <Fact
              label="現地入りの目安"
              note={arrival ? shortDate(arrival) : undefined}
            >
              {arrivalDays}
              <Unit>日前</Unit>
            </Fact>
            {lag && (
              <Fact label="時差" note={lag.direction === 'none' ? '時差ボケの心配は少なめ' : `体内時計で約${lag.shiftHours}時間`}>
                {offsetLabel(lag.offsetHours).replace('時間', '')}
                {lag.offsetHours !== 0 && <Unit>時間</Unit>}
              </Fact>
            )}
            {fromJapan && travel?.flightHours !== undefined && race?.country !== 'Japan' && (
              <Fact label="移動（直行便換算）" note="距離で計算した目安">
                <span className="mr-0.5 text-base">約</span>
                {travel.flightHours}
                <Unit>時間</Unit>
              </Fact>
            )}
          </dl>

          {departureProblem && (
            <p className="mt-4 flex items-start gap-2 text-sm font-bold text-caution">
              <Icon name="alert" className="mt-0.5" />
              {departureProblem}
            </p>
          )}

          <div className="mt-6 grid gap-4 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <NextStep
              items={timeline}
              progress={progress}
              raceDay={raceDay}
              finished={raceOver}
              ready={today !== null}
              onDone={(tasks) => setItems(tasks, true)}
            />

            <section aria-labelledby="race-heading" className={`${card} p-5`}>
              <h2 id="race-heading" className="text-sm font-bold text-ink">
                大会の情報
              </h2>
              <dl className="mt-3 space-y-3 text-sm">
                {edition && (
                  <div>
                    <dt className="text-muted">開催状況</dt>
                    <dd className="font-bold text-ink">
                      {edition.year}年大会：{EDITION_STATES[edition.state]}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-muted">エントリー</dt>
                  <dd className="font-bold text-ink">
                    {recordEntry && <span className="font-normal text-muted">受付状況：</span>}
                    {raceOver ? '開催済み' : (STATUS_LABEL[status] ?? STATUS_LABEL.unknown)}
                  </dd>
                  {recordEntry && (
                    <dd className="mt-2">
                      {/* The state below is about this text (how and when to enter), not the line above. */}
                      <p className="mb-1 flex flex-wrap items-center gap-2 text-muted">
                        公式ページの記載
                        <StateBadge item={recordEntry} />
                      </p>
                      <RecordFact item={recordEntry} small />
                    </dd>
                  )}
                </div>
                {deadlineText && (
                  <div>
                    <dt className="text-muted">締切</dt>
                    <dd className="font-bold text-ink">
                      {deadlineText}
                      {deadline && today && deadline < today && <span className="block text-caution">締切日を過ぎています</span>}
                    </dd>
                  </div>
                )}
              </dl>
              <p className="mt-3 text-xs leading-relaxed text-muted">
                {resolved.entryFromRecord && entry?.checkedOn
                  ? `エントリーは${plainDate(entry.checkedOn)}に公式ページで確認した情報です。`
                  : `${readOn}時点の検索結果です。`}
                最新の日程と申込状況は{site ? '下の' : '大会の'}サイトで確認してください。
              </p>
              <div className="no-print mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
                {site && (
                  <a
                    href={site.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${link} inline-flex min-h-[40px] items-center gap-1.5 text-sm`}
                  >
                    {site.listed ? '公式サイト' : '大会サイト（検索結果）'}
                    <Icon name="external" size={14} />
                  </a>
                )}
                {pages.map((page) => (
                  <a
                    key={page.url}
                    href={safeHttpUrl(page.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${link} inline-flex min-h-[40px] items-center gap-1.5 text-sm`}
                  >
                    {page.label}
                    <Icon name="external" size={14} />
                  </a>
                ))}
                {raceDay && <AddToCalendarButton raceName={briefing.raceName} raceDay={raceDay} siteUrl={site?.url} />}
              </div>
            </section>
          </div>

          <CriticalInfo items={critical} conditions={conditions} officialUrl={site?.url} />
        </section>

        {BRIEFING_PHASES.map((phase) => (
          <section
            key={phase.id}
            id={`phase-${phase.id}`}
            aria-label={GROUP_LABELS[phase.id] ?? phase.label}
            className="pt-16 focus:outline-none"
          >
            <SectionHeading title={GROUP_LABELS[phase.id] ?? phase.label} />

            {phase.id === 'pre' && (
              <>
                <div className="grid gap-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-8">
                  <div id="checklist" className="scroll-mt-12 lg:scroll-mt-0">
                    <Checklist items={checklist} checked={checked} onToggle={(id, done) => setItems([id], done)} saved={saved} />
                  </div>
                  <div id="timeline" className="scroll-mt-12 lg:scroll-mt-0">
                    <h3 className="text-lg font-bold text-ink">準備タイムライン</h3>
                    <p className="mb-5 mt-1 text-sm leading-relaxed text-muted">
                      {raceDay
                        ? '日付は大会日から逆算した目安です。受付の日時は大会の案内を優先してください。'
                        : '大会日が確定していないため、レース日からの日数で表示しています。'}
                    </p>
                    <PrepTimeline items={timeline} arrivalDays={arrivalDays} raceDay={raceDay} progress={progress} />
                  </div>
                </div>
                {jetLagPlan && (
                  <div className="mt-8">
                    <JetLagPlan plan={jetLagPlan} arrivalDays={arrivalDays} />
                  </div>
                )}
                <div className="h-8" />
              </>
            )}

            {phase.id === 'travel' && (
              <>
                {travel && (
                  <div id="travel" className="mb-8 scroll-mt-12 lg:scroll-mt-0">
                    <h3 className="mb-3 text-lg font-bold text-ink">渡航の基本</h3>
                    <TravelEssentials
                      travel={travel}
                      whenLabel={raceDay ? 'レース当日' : `${travel.race.month}月の開催時期`}
                      fromJapan={fromJapan}
                      entry={travelFacts.entry}
                      details={rules ? '#rules' : undefined}
                      japanesePassport={japanesePassport}
                    />
                  </div>
                )}
                {rules?.practical && (
                  <div id="practical" className="mb-8 scroll-mt-12 lg:scroll-mt-0">
                    <h3 className="mb-3 text-lg font-bold text-ink">現地での移動・支払い・通信</h3>
                    <PracticalInfo record={rules} today={factDay} />
                  </div>
                )}
                {rules && (
                  <div id="rules" className="mb-8 scroll-mt-12 lg:scroll-mt-0">
                    <h3 className="mb-4 text-lg font-bold text-ink">入国と持ち込み</h3>
                    <TravelRules record={rules} today={factDay} tripDay={tripDay} />
                  </div>
                )}
                {stayDetails.length > 0 && (
                  <div id="race-stay" className="mb-8 scroll-mt-12 lg:scroll-mt-0">
                    <h3 className="mb-3 text-lg font-bold text-ink">会場への移動と宿泊</h3>
                    <RaceDetails groups={stayDetails} builtOn={builtOn} heading="h4" />
                  </div>
                )}
                {!danger && (
                  <div id="booking" className="no-print mb-8 scroll-mt-12 lg:scroll-mt-0">
                    <h3 className="mb-3 text-lg font-bold text-ink">予約・検索</h3>
                    <QuickLinks place={booking} departureCity={input?.departureCity} />
                  </div>
                )}
              </>
            )}

            {phase.id === 'local' && (
              <div id="race-week" className="mb-8 scroll-mt-12 lg:scroll-mt-0">
                <h3 className="text-lg font-bold text-ink">大会の案内</h3>
                {(raceWeek.length > 0 || reference) && (
                  <>
                    <p className="mb-5 mt-1 text-sm leading-relaxed text-muted">
                      大会の公式ページで確認した内容を、確認した日と一緒に表示しています。直前の変更は公式の案内を優先してください。
                    </p>
                    <RaceDetails groups={raceWeek} reference={reference} builtOn={builtOn} heading="h4" />
                  </>
                )}
                {!raceWeekKnown(current) && (
                  <p className="mt-3 max-w-3xl text-base leading-relaxed text-ink">
                    当日の案内は、まだ確認できていない項目があります。選手向けの案内が出たら、次のことを確かめてください：
                    {GUIDE_CHECKS[kind]}。
                  </p>
                )}
              </div>
            )}

            <div className="border-b border-line">
              {phase.sections.map((key) => (
                <PlanSection
                  key={key}
                  sectionKey={key}
                  section={briefing.sections[key]}
                  raceSite={race?.website}
                  readOn={readOn}
                  retryHref={retryHref}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

/** Where the search and the directory disagree, said before anything that depends on it. */
function RaceIssues({ issues, successor }: { issues: RaceIssue[]; successor?: string }) {
  if (issues.length === 0) return null;
  return (
    <div role="note" aria-label="大会の情報について" className="mb-6 space-y-3">
      {issues.map((issue) => (
        <div key={issue.kind} className="flex items-start gap-3 rounded-lg bg-caution-soft p-4">
          <Icon name="alert" size={20} className="mt-0.5 text-caution" />
          <div className="min-w-0">
            <p className="text-base font-bold text-caution">{issue.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-ink">{issue.text}</p>
            {issue.kind === 'ended' && (
              <Link
                href={successor ? `/races/${successor}` : '/races'}
                className={`${link} no-print mt-1 inline-flex min-h-[40px] items-center gap-1.5 text-sm`}
              >
                {successor ? '現在の大会を見る' : 'ほかの大会を探す'}
                <Icon name="arrowRight" size={16} />
              </Link>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

interface HeaderProps {
  name: string;
  readOn: string;
  about: { icon: IconName; text: string }[];
  links: ReactNode;
  children: ReactNode;
}

function PlanHeader({ name, readOn, about, links, children }: HeaderProps) {
  return (
    <div className="pb-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6">
        <p className="text-sm text-muted">遠征プラン（{readOn}に作成）</p>
        <div className="no-print flex flex-wrap gap-x-5">{links}</div>
      </div>
      <h1
        className={`font-display font-bold leading-none text-ink ${name.length > 24 ? 'text-4xl sm:text-5xl' : 'text-5xl sm:text-6xl'}`}
      >
        {name}
      </h1>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        {about.map((item) => (
          <li key={item.icon} className="flex items-center gap-2 text-sm font-bold text-ink sm:text-base">
            <Icon name={item.icon} />
            {item.text}
          </li>
        ))}
      </ul>
      <div className="mt-5">{children}</div>
    </div>
  );
}

function Fact({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-bold text-muted">{label}</dt>
      <dd className="mt-1">
        <span className="block font-display text-4xl font-bold leading-none tabular-nums text-ink">{children}</span>
        {note && <span className="mt-1.5 block text-xs text-muted">{note}</span>}
      </dd>
    </div>
  );
}

function Unit({ children }: { children: ReactNode }) {
  return <span className="ml-0.5 text-base">{children}</span>;
}
