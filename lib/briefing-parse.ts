import {
  AppItem,
  BriefingSection,
  BriefingSections,
  RaceMeta,
  REGISTRATION_STATUSES,
  RegistrationStatus,
  SECTION_KEYS,
  SECTION_TITLES,
} from './types';
import { safeHttpUrl } from './safe-url';

const MAX_SOURCES = 6;
const MAX_APPS = 12;
const MISSING_CONTENT = 'この項目の情報を取得できませんでした。公式サイト等でご確認ください。';

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function str(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLength) : undefined;
}

/** Balanced `{...}` spans in order of appearance, skipping braces inside JSON strings. */
function* braceSpans(text: string): Generator<string> {
  for (let start = text.indexOf('{'); start !== -1; start = text.indexOf('{', start + 1)) {
    let depth = 0;
    let inString = false;
    let escape = false;
    for (let i = start; i < text.length; i++) {
      const c = text[i];
      if (escape) { escape = false; continue; }
      if (c === '\\') { escape = true; continue; }
      if (c === '"') { inString = !inString; continue; }
      if (inString) continue;
      if (c === '{') depth++;
      else if (c === '}' && --depth === 0) {
        yield text.slice(start, i + 1);
        break;
      }
    }
  }
}

/**
 * Finds the briefing object in the model's text. With web search the model may write
 * preamble or interim notes, so we take the first parseable object that has `sections`
 * rather than the first `{`.
 */
export function extractBriefingJson(text: string): Json {
  const fenced = [...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map((m) => m[1]);
  for (const candidate of [...fenced, ...braceSpans(text)]) {
    try {
      const parsed: unknown = JSON.parse(candidate);
      if (isObject(parsed) && isObject(parsed.sections)) return parsed;
    } catch {
      // not JSON — keep scanning
    }
  }
  throw new Error('モデル出力に遠征プランの JSON が見つかりませんでした');
}

/** Web search inserts <cite> tags and occasional HTML; content is rendered as text. */
export function cleanContent(text: string): string {
  return text
    .replace(/<\/?cite[^>]*>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function normalizeSources(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const urls = value.map(safeHttpUrl).filter((u): u is string => Boolean(u));
  return [...new Set(urls)].slice(0, MAX_SOURCES);
}

function normalizeApps(value: unknown): AppItem[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value
    .filter(isObject)
    .map((item): AppItem | undefined => {
      const name = str(item.name, 40);
      if (!name) return undefined;
      return {
        name,
        purpose: str(item.purpose, 60) ?? '',
        ios: item.ios === true,
        android: item.android === true,
      };
    })
    .filter((item): item is AppItem => Boolean(item))
    .slice(0, MAX_APPS);
  return items.length > 0 ? items : undefined;
}

function normalizeSection(key: (typeof SECTION_KEYS)[number], value: unknown): BriefingSection {
  const raw = isObject(value) ? value : {};
  const content = typeof raw.content === 'string' ? cleanContent(raw.content) : '';
  const section: BriefingSection = {
    title: str(raw.title, 40) ?? SECTION_TITLES[key],
    content: content || MISSING_CONTENT,
    sources: normalizeSources(raw.sources),
  };
  if (key === 'apps') {
    const items = normalizeApps(raw.items);
    if (items) section.items = items;
  }
  return section;
}

function normalizeRaceMeta(value: unknown): RaceMeta {
  const raw = isObject(value) ? value : {};
  const raceDate =
    typeof raw.raceDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(raw.raceDate) &&
    !Number.isNaN(Date.parse(raw.raceDate))
      ? raw.raceDate
      : undefined;
  const status = (REGISTRATION_STATUSES as readonly unknown[]).includes(raw.registrationStatus)
    ? (raw.registrationStatus as RegistrationStatus)
    : 'unknown';
  return {
    raceDate,
    raceDateDisplay: str(raw.raceDateDisplay, 40),
    registrationStatus: status,
    registrationDeadline: str(raw.registrationDeadline, 40),
    raceWebsite: safeHttpUrl(raw.raceWebsite),
  };
}

/**
 * Validates and normalizes the model's JSON into the shape the UI renders. Anything the
 * model got wrong degrades to a safe default instead of crashing the page; a response with
 * no usable section content at all is rejected so it is never cached.
 */
export function normalizeBriefing(raw: Json): { raceMeta: RaceMeta; sections: BriefingSections } {
  const rawSections = isObject(raw.sections) ? raw.sections : {};
  const sections = {} as BriefingSections;
  for (const key of SECTION_KEYS) {
    sections[key] = normalizeSection(key, rawSections[key]);
  }

  if (SECTION_KEYS.every((key) => sections[key].content === MISSING_CONTENT)) {
    throw new Error('モデル出力に有効なセクションがありませんでした');
  }

  return { raceMeta: normalizeRaceMeta(raw.raceMeta), sections };
}
