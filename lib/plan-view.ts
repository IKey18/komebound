import { COUNTRY_INFO_AS_OF } from './countries';
import { safeHttpUrl } from './safe-url';
import { RaceTravel } from './travel';
import { TimelineItem } from './prep-timeline';
import { Briefing, BriefingSection, RaceMeta, SectionKey } from './types';

/**
 * How a saved plan is read by the result page: which lines still need checking, what to put
 * first, who published a source, and which preparation step comes next. No React and no
 * model calls; the plan itself is never changed.
 */

/* ---------- Section text ---------- */

export interface ContentLine {
  type: 'bullet' | 'heading' | 'text';
  text: string;
  /** The line itself says it could not be confirmed. */
  unverified: boolean;
}

const UNVERIFIED = /未確認|要確認|未取得|未検証|確認できず|確認できません|確認できなかった/;

export function contentLines(content: string): ContentLine[] {
  return content
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const heading = line.match(/^\*\*([^*]+)\*\*$/) ?? line.match(/^#{1,4}\s*(.+)/) ?? line.match(/^【(.+)】$/);
      if (heading) return { type: 'heading', text: heading[1], unverified: false };
      const bullet = line.match(/^[・\-*•]\s*(.+)/) ?? line.match(/^\d+[.．]\s*(.+)/);
      const text = bullet ? bullet[1] : line;
      return { type: bullet ? 'bullet' : 'text', text, unverified: UNVERIFIED.test(text) };
    });
}

export function unverifiedCount(section: BriefingSection): number {
  return contentLines(section.content).filter((l) => l.unverified).length;
}

/** lib/briefing-parse.ts fills a section the research returned nothing for with this sentence. */
export function isMissing(section: BriefingSection | undefined): boolean {
  return !section?.content?.trim() || section.content.startsWith('この項目の情報を取得できませんでした');
}

/* ---------- Sources ---------- */

// Second-level domains that only public bodies can register.
const GOVERNMENT =
  /(^|\.)(gov|mil|gov\.[a-z]{2}|go\.[a-z]{2}|gob\.[a-z]{2}|gouv\.[a-z]{2}|govt\.nz|gc\.ca|gv\.at|admin\.ch|europa\.eu|bund\.de|auswaertiges-amt\.de)$/;

export type SourceKind = 'government' | 'race' | 'other';
export interface Source {
  url: string;
  host: string;
  path: string;
  kind: SourceKind;
}

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, '');

/**
 * Sorts a section's sources, public bodies and the race organiser first. `raceSite` has to be
 * the directory's own link: a site the research called official is not proof that it is.
 */
export function classifySources(sources: readonly unknown[] | undefined, raceSite?: string): Source[] {
  const raceHost = raceSite ? hostOf(raceSite) : undefined;
  const rank: Record<SourceKind, number> = { government: 0, race: 1, other: 2 };
  return [...new Set((sources ?? []).map(safeHttpUrl))]
    .filter((url): url is string => Boolean(url))
    .map((url) => {
      const host = hostOf(url);
      const kind: SourceKind = GOVERNMENT.test(host)
        ? 'government'
        : raceHost && (host === raceHost || host.endsWith(`.${raceHost}`))
          ? 'race'
          : 'other';
      return { url, host, path: new URL(url).pathname.replace(/\/$/, ''), kind };
    })
    .sort((a, b) => rank[a.kind] - rank[b.kind]);
}

/* ---------- What to check first ---------- */

export interface CriticalItem {
  id: 'entry' | 'goods' | 'equipment' | 'insurance';
  title: string;
  /** legal: a rule of the country. advice: worth doing, nobody requires it. */
  level: 'legal' | 'advice';
  text: string;
  unverified: boolean;
  /** Where the text comes from, in words. */
  basis: string;
  officialUrl?: string;
  /** Section with the full text. */
  section?: SectionKey;
}

const GOODS = /サプリ|プロテイン|食品|補給食|肉|検疫|バイオセキュリティ|税関|持ち込み(禁止|不可|制限)/;
const strip = (text: string) => text.replace(/\*\*(.+?)\*\*/g, '$1');

/**
 * Entry rules, goods at customs, equipment and insurance. Lines from the generated plan are
 * quoted as they are and flagged when they name no source or say they are unconfirmed.
 */
export function criticalItems(briefing: Briefing, travel: RaceTravel | undefined, japanesePassport: boolean): CriticalItem[] {
  const { visa, safety, equipment } = briefing.sections;
  const items: CriticalItem[] = [];

  const quote = (section: BriefingSection | undefined, pattern?: RegExp) => {
    if (!section || isMissing(section)) return undefined;
    const lines = contentLines(section.content).filter((l) => l.type !== 'heading');
    return pattern ? lines.find((l) => pattern.test(l.text)) : lines[0];
  };
  const fromPlan = (
    item: Pick<CriticalItem, 'id' | 'title' | 'level'>,
    key: SectionKey,
    line: ContentLine | undefined,
  ) => {
    if (!line) return false;
    const hasSource = classifySources(briefing.sections[key].sources).length > 0;
    items.push({
      ...item,
      text: strip(line.text),
      unverified: line.unverified || !hasSource,
      basis: hasSource ? '検索した情報のまとめ' : '参照元なし（一般的な内容）',
      section: key,
    });
    return true;
  };

  const entry = japanesePassport ? travel?.country?.entry : undefined;
  if (entry) {
    items.push({
      id: 'entry',
      title: '入国・渡航認証',
      level: 'legal',
      text: entry.summary,
      unverified: false,
      basis: `${COUNTRY_INFO_AS_OF}時点の目安`,
      officialUrl: entry.url,
      section: 'visa',
    });
  } else if (!fromPlan({ id: 'entry', title: '入国・渡航認証', level: 'legal' }, 'visa', quote(visa))) {
    // Never leave this one out: a missing line would read as "nothing to do".
    items.push({
      id: 'entry',
      title: '入国・渡航認証',
      level: 'legal',
      text: 'ビザや渡航認証の情報を集められませんでした。渡航先の大使館や入国管理局のサイトで、必要な手続きを確認してください。',
      unverified: true,
      basis: '情報なし',
    });
  }

  const goods = { id: 'goods', title: '食品・サプリの持ち込み', level: 'legal' } as const;
  if (!fromPlan(goods, 'visa', quote(visa, GOODS))) fromPlan(goods, 'safety', quote(safety, GOODS));

  fromPlan({ id: 'equipment', title: '機材・用具の輸送', level: 'advice' }, 'equipment', quote(equipment));

  items.push({
    id: 'insurance',
    title: '海外旅行保険',
    level: 'advice',
    text: 'レース中の事故や救急搬送が補償されるかを確認する。競技中は対象外の保険もあります。',
    unverified: false,
    basis: '一般的な準備',
  });
  return items;
}

/* ---------- Preparation progress ---------- */

/**
 * Puts the entry deadline the plan found into the timeline. Without a place in the race there
 * is nothing to book, so it must not be missing from "what to do next".
 */
export function withEntryDeadline(items: TimelineItem[], meta: RaceMeta | undefined): TimelineItem[] {
  const deadline = parseDay(meta?.registrationDeadline);
  const raceDay = parseDay(meta?.raceDate);
  const enterable = meta?.registrationStatus === 'open' || meta?.registrationStatus === 'not_yet';
  if (!enterable || !deadline || !raceDay || deadline >= raceDay) return items;
  const entry: TimelineItem = {
    daysBefore: daysBetween(deadline, raceDay),
    title: '大会にエントリー',
    detail: '検索で見つかった締切日です。申込期間と方法は公式サイトで確認してください。',
    tag: 'race',
    tasks: ['entry'],
    deadline: true,
  };
  return [...items, entry].sort((a, b) => b.daysBefore - a.daysBefore);
}

/** done: every linked task is ticked. overdue: its time has passed and a task is still open. */
export type StepState = 'done' | 'past' | 'overdue' | 'upcoming';

export interface Progress {
  states: StepState[];
  /** Index of the step to do now; -1 when there is none or today is not known yet. */
  next: number;
}

const DAY = 24 * 60 * 60 * 1000;

/** Both dates are UTC midnights of a calendar day. */
export function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY);
}

export function stepProgress(
  items: TimelineItem[],
  checked: ReadonlySet<string>,
  today: Date | null,
  raceDay: Date | null,
): Progress {
  const left = today && raceDay ? daysBetween(today, raceDay) : null;
  const states = items.map((item): StepState => {
    const linked = item.tasks ?? [];
    if (linked.length > 0 && linked.every((id) => checked.has(id))) return 'done';
    if (left === null || item.daysBefore <= left) return 'upcoming';
    // Nobody books a flight for a race that is over.
    return linked.length > 0 && left >= 0 ? 'overdue' : 'past';
  });
  return {
    states,
    next: today ? states.findIndex((s) => s === 'overdue' || s === 'upcoming') : -1,
  };
}

/** A calendar day as UTC midnight, or null for anything that is not a real YYYY-MM-DD. */
export function parseDay(value: string | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

export function shortDate(date: Date): string {
  return `${date.getUTCMonth() + 1}/${date.getUTCDate()}(${WEEKDAYS[date.getUTCDay()]})`;
}
