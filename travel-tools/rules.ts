import ISO from '../data/country-iso.json';
import { daysBetween, parseDay } from '../lib/day';
import type { Race } from '../lib/races';
import { isPublicBody } from '../lib/source-kind';
import { appliesTo } from '../lib/travel-data/facts';
import { Destination, Fact, PASSPORTS, Rule, RULE_TOPICS } from '../lib/travel-data/schema';
import type { TravelData } from './files';

/** What is wrong with the travel data (error) and what a person should look at (warning). */

export interface Problem {
  level: 'error' | 'warning';
  place: string;
  at: string;
  message: string;
}
type Report = (level: Problem['level'], at: string, message: string) => void;
type HostRace = Pick<Race, 'slug' | 'country' | 'ended'>;

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, '');
const isUrl = (url: unknown): url is string => typeof url === 'string' && /^https?:\/\/[^\s]+$/.test(url) && URL.canParse(url);

function checkEvidence(at: string, fact: { status?: string; source?: string; checkedOn?: string }, today: string, report: Report) {
  const { status, source, checkedOn } = fact;
  if (!status || !['confirmed', 'reported', 'none', 'unverified', 'conflict'].includes(status)) {
    return report('error', at, `知らない状態：${status}`);
  }
  if (status === 'unverified' || status === 'conflict') return;
  if (!source) report('error', at, '出典が無い');
  else if (!isUrl(source)) report('error', at, `アドレスではない：${source}`);
  else if (status !== 'reported' && !isPublicBody(hostOf(source))) {
    report('error', at, `公的機関のページではないのに「${status}」：${source}（reported にするか、lib/source-kind.ts を確かめる）`);
  }
  if (!checkedOn || !parseDay(checkedOn)) report('error', at, `確認日が無い、または日付ではない：${checkedOn}`);
  else if (checkedOn > today) report('error', at, `確認日が未来：${checkedOn}`);
}

function checkRule(rule: Rule, today: string, report: Report) {
  const at = `rules.${rule.id}`;
  if (!Object.hasOwn(RULE_TOPICS, rule.topic)) return report('error', at, `知らない項目：${rule.topic}`);
  if (!rule.short || !rule.text) report('error', at, 'short か text が無い');
  checkEvidence(at, rule, today, report);

  const passports = rule.for?.passports;
  if (passports === undefined || (Array.isArray(passports) && passports.length === 0)) {
    report('error', at, 'どの国籍の人の決まりかが書かれていない（for.passports）');
  } else if (passports !== 'any') {
    const unknown = passports.filter((p) => !PASSPORTS.includes(p));
    if (unknown.length > 0) report('error', at, `知らない国籍：${unknown.join('・')}`);
  } else if (rule.topic === 'visa') {
    report('error', at, 'ビザの条件が「全員」になっている。国籍で分かれないことは無い');
  }
  for (const day of [rule.from, rule.until, rule.pageUpdatedOn]) {
    if (day !== undefined && !parseDay(day)) report('error', at, `日付ではない：${day}`);
  }
  if (rule.from && rule.until && rule.until < rule.from) report('error', at, `終わりが始まりより前：${rule.from}〜${rule.until}`);
  if (rule.apply) {
    // A look-alike site that charges for a free form is the usual way to lose money here.
    if (!isUrl(rule.apply) || !isPublicBody(hostOf(rule.apply))) {
      if (!OFFICIAL_APPLY.has(isUrl(rule.apply) ? hostOf(rule.apply) : '')) report('error', at, `公式と確かめていない申請先：${rule.apply}`);
    }
  }
}

/** Official sites on names anyone could register, each confirmed on a ministry's page. */
const OFFICIAL_APPLY = new Set(['bhutan.travel']);

const overlaps = (a: Rule, b: Rule) =>
  (a.from ?? '') <= (b.until ?? '9999') && (b.from ?? '') <= (a.until ?? '9999');

/** Two answers to "do I need a visa" for the same traveller at the same time. */
function checkContradictions(rules: Rule[], report: Report) {
  const visas = rules.filter((r) => r.topic === 'visa' && (r.for.trip ?? 'visit') === 'visit');
  for (const passport of PASSPORTS) {
    const mine = visas.filter((r) => appliesTo(r.for, { passport }));
    for (const [i, a] of mine.entries()) {
      for (const b of mine.slice(i + 1)) {
        if (overlaps(a, b) && !a.for.condition && !b.for.condition) {
          report('error', `rules.${a.id}`, `${passport}の旅券に、ビザの決まりが2つ当てはまる（${a.id} と ${b.id}）`);
        }
      }
    }
  }
}

function checkAdvisory({ advisory, country }: Destination, races: HostRace[], today: string, report: Report) {
  if (!advisory) return;
  const at = 'advisory';
  checkEvidence(at, { status: 'confirmed', ...advisory }, today, report);
  if (advisory.issuedOn && advisory.issuedOn > advisory.checkedOn) report('error', at, '発表日が確認日より後');
  const levels = advisory.areas.map((a) => a.level);
  if (levels.some((level, i) => i > 0 && level > levels[i - 1])) report('error', at, 'レベルが高い順に並んでいない');
  for (const [id, { level, basis }] of Object.entries(advisory.races ?? {})) {
    const race = races.find((r) => r.slug === id);
    if (!race) report('error', `${at}.races.${id}`, '無い大会');
    else if (race.country !== country) report('error', `${at}.races.${id}`, `開催国が違う：${race.country}`);
    if (level > 0 && !levels.includes(level as 1)) report('error', `${at}.races.${id}`, `国の中に無いレベル：${level}`);
    if (basis === 'unclear') report('warning', `${at}.races.${id}`, '開催地がどの地域に当たるかを、地図で確かめる');
  }
  const uniform = advisory.areas.length === 0 || (advisory.areas.length === 1 && advisory.areas[0].whole);
  if (uniform) return;
  for (const race of races) {
    if (race.country === country && !race.ended && !advisory.races?.[race.slug]) {
      report('warning', at, `レベルが地域で違うのに、開催地の地域が書かれていない：${race.slug}`);
    }
  }
}

export function checkTravel({ places, areas, security }: TravelData, races: HostRace[], today: string): Problem[] {
  const problems: Problem[] = [];
  const reporter = (place: string): Report => (level, at, message) => problems.push({ level, place, at, message });
  const iso = ISO as Record<string, string>;
  const byId = new Map(places.map((p) => [p.id, p]));

  for (const place of places) {
    const report = reporter(place.country);
    if (iso[place.country]?.toLowerCase() !== place.id) report('error', 'id', `国コードが違う：${place.id}（data/country-iso.json は ${iso[place.country]}）`);
    try {
      new Intl.DateTimeFormat('en', { timeZone: place.timeZone });
    } catch {
      report('error', 'timeZone', `知らない時間帯：${place.timeZone}`);
    }
    const parent = place.partOf === undefined ? undefined : byId.get(place.partOf);
    if (place.partOf && !parent) report('error', 'partOf', `無い国：${place.partOf}`);
    const shared = (place.areas ?? []).filter((id) => parent?.areas?.includes(id));
    if (shared.length > 0) report('warning', 'areas', `本国と同じ圏にしている：${shared.join('・')}。領土にも当てはまるかを公式で確かめる`);
    for (const id of place.areas ?? []) if (!Object.hasOwn(areas, id)) report('error', 'areas', `無い圏：${id}`);

    for (const [key, fact] of Object.entries({ ...place.basics, ...place.practical }) as [string, Fact<unknown>][]) {
      checkEvidence(key, fact, today, report);
    }
    const all = [...place.rules, ...(place.areas ?? []).flatMap((id) => areas[id]?.rules ?? [])];
    const ids = all.map((r) => r.id);
    for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) report('error', `rules.${id}`, '同じIDの決まりがある');
    for (const rule of place.rules) checkRule(rule, today, report);
    checkContradictions(all.filter((r) => r.for?.passports), report);
    checkAdvisory(place, races, today, report);
  }
  for (const [id, { rules }] of [...Object.entries(areas), ...Object.entries(security)]) {
    for (const rule of rules) checkRule(rule, today, reporter(id));
  }
  for (const [id, { rules }] of Object.entries(security)) {
    if (!byId.has(id)) reporter(id)('error', 'security', '無い国');
    for (const rule of rules) {
      if (RULE_TOPICS[rule.topic]?.group !== 'security') reporter(id)('error', `rules.${rule.id}`, '保安検査の決まりではない');
    }
  }
  for (const place of places) {
    for (const rule of place.rules) {
      if (RULE_TOPICS[rule.topic]?.group === 'security') {
        reporter(place.country)('error', `rules.${rule.id}`, '保安検査の決まりは data/travel-security.json に書く（出発する国の決まりのため）');
      }
    }
  }
  for (const country of new Set(races.filter((r) => !r.ended).map((r) => r.country))) {
    if (!places.some((p) => p.country === country)) reporter(country)('warning', '', '大会があるのに、渡航情報のファイルが無い');
  }
  return problems;
}

export const daysUntil = (today: string, day: string) => daysBetween(parseDay(today)!, parseDay(day)!);
