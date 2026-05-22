import Anthropic from '@anthropic-ai/sdk';
import { BriefingInput, Briefing, BriefingSections, RaceMeta } from './types';
import { buildBriefingPrompt, SYSTEM_PROMPT } from './prompts';
import { cacheGet, cacheSet } from './cache';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  // Anthropic SDK auto-retries 408/429/500+ with exponential backoff.
  // 529 (overloaded) is common during peak hours — bump retries.
  maxRetries: 5,
});

function extractJsonFromText(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (fenced) return fenced[1];

  const start = text.indexOf('{');
  if (start === -1) throw new Error('JSONが見つかりませんでした');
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
    else if (c === '}') {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  throw new Error('JSONの終端が見つかりませんでした');
}

function sanitizeInput(value: string): string {
  return value
    .replace(/[<>`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

function cleanContent(text: string): string {
  return text
    .replace(/<cite[^>]*>|<\/cite>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function generateBriefing(input: BriefingInput): Promise<Briefing> {
  const sanitized: BriefingInput = {
    raceName: sanitizeInput(input.raceName),
    departureCountry: sanitizeInput(input.departureCountry),
    departureCity: sanitizeInput(input.departureCity),
    sport: input.sport,
    passportCountry: sanitizeInput(input.passportCountry),
    travelDate: input.travelDate ? sanitizeInput(input.travelDate) : undefined,
  };

  // 1. Cache lookup (race info doesn't change daily → save tokens)
  const cached = await cacheGet(sanitized);
  if (cached) {
    return { ...cached, generatedAt: cached.generatedAt };
  }

  // 2. Call Claude
  const userPrompt = buildBriefingPrompt(sanitized);

  const message = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 6000,
    system: [
      {
        type: 'text',
        text: SYSTEM_PROMPT,
        cache_control: { type: 'ephemeral' },
      },
    ],
    tools: [
      {
        type: 'web_search_20250305',
        name: 'web_search',
        max_uses: 5,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any,
    ],
    messages: [{ role: 'user', content: userPrompt }],
  });

  let responseText = '';
  for (const block of message.content) {
    if (block.type === 'text') responseText += block.text;
  }

  const jsonStr = extractJsonFromText(responseText);
  const parsed = JSON.parse(jsonStr);

  const sections = parsed.sections as BriefingSections;
  if (!sections || typeof sections !== 'object') {
    throw new Error('セクションデータが不正です');
  }

  // Strip <cite> tags inserted by web_search
  for (const key of Object.keys(sections) as (keyof BriefingSections)[]) {
    const sec = sections[key];
    if (sec?.content) sec.content = cleanContent(sec.content);
  }

  // raceMeta with defaults
  const rawMeta = (parsed.raceMeta || {}) as Partial<RaceMeta>;
  const raceMeta: RaceMeta = {
    raceDate: rawMeta.raceDate || undefined,
    raceDateDisplay: rawMeta.raceDateDisplay || undefined,
    registrationStatus: rawMeta.registrationStatus || 'unknown',
    registrationDeadline: rawMeta.registrationDeadline || undefined,
    raceWebsite: rawMeta.raceWebsite || undefined,
  };

  const briefing: Briefing = {
    raceName: sanitized.raceName,
    generatedAt: new Date().toISOString(),
    raceMeta,
    sections,
    input: sanitized,
  };

  // 3. Cache for next time
  await cacheSet(sanitized, briefing);

  return briefing;
}
