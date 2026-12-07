import { BriefingInput, isSport } from './types';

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

export type ParseResult = { ok: true; input: BriefingInput } | { ok: false; error: string };

export function parseBriefingInput(body: unknown): ParseResult {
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

  const travelDate = sanitizeField(raw.travelDate);
  if (travelDate && !/^\d{4}-\d{2}-\d{2}$/.test(travelDate)) {
    return { ok: false, error: '出発予定日の形式が不正です' };
  }

  return {
    ok: true,
    input: { ...input, sport: raw.sport, travelDate: travelDate || undefined },
  };
}
