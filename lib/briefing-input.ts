import { countryInfo } from './countries';
import { earliestToday, parseDay } from './day';
import { findRaceByName } from './travel';
import { BriefingInput, isSport, UNKNOWN_COUNTRY } from './types';

const MAX_FIELD_LENGTH = 120;

/**
 * User text is interpolated into the prompt, so strip characters that could open or close
 * the prompt's delimiters and cap the length.
 */
export function sanitizeField(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[<>`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_FIELD_LENGTH);
}

export const COUNTRY_NEEDED = '大会一覧に無い大会です。開催国を選んでください。';

export type ParseResult = { ok: true; input: BriefingInput } | { ok: false; error: string };

export function parseBriefingInput(body: unknown, now: Date = new Date()): ParseResult {
  if (typeof body !== 'object' || body === null) {
    return { ok: false, error: 'リクエスト形式が不正です' };
  }
  const raw = body as Record<string, unknown>;

  const input = {
    raceName: sanitizeField(raw.raceName),
    departureCountry: sanitizeField(raw.departureCountry),
    departureCity: sanitizeField(raw.departureCity),
    passportCountry: sanitizeField(raw.passportCountry),
  };
  if (Object.values(input).some((v) => !v)) {
    return { ok: false, error: '必須項目が不足しています' };
  }
  if (!isSport(raw.sport)) {
    return { ok: false, error: '無効な競技種目です' };
  }

  // Asked only where the directory cannot tell; whatever is sent along with a listed race is dropped.
  const listed = findRaceByName(input.raceName) !== undefined;
  const raceCountry = listed ? undefined : sanitizeField(raw.raceCountry);
  if (raceCountry !== undefined && raceCountry !== UNKNOWN_COUNTRY && !countryInfo(raceCountry)) {
    return { ok: false, error: COUNTRY_NEEDED };
  }

  const travelDate = sanitizeField(raw.travelDate);
  if (travelDate && !parseDay(travelDate)) {
    return { ok: false, error: '出発予定日が正しい日付ではありません。カレンダーから選び直してください。' };
  }
  if (travelDate && travelDate < earliestToday(now)) {
    return { ok: false, error: '出発予定日が過ぎています。今日以降の日付を選んでください。' };
  }

  return {
    ok: true,
    input: { ...input, sport: raw.sport, ...(raceCountry && { raceCountry }), travelDate: travelDate || undefined },
  };
}
