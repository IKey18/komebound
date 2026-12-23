import Anthropic from '@anthropic-ai/sdk';
import { Briefing, BriefingInput, UNKNOWN_COUNTRY } from './types';
import { buildBriefingPrompt, SYSTEM_PROMPT } from './prompts';
import { extractBriefingJson, normalizeBriefing } from './briefing-parse';
import { addTurn, addUnfinishedTurn, emptyUsage, GenerationUsage } from './generation-cost';
import { GenerationProgress, SectionTracker } from './generate-events';
import { findRaceContext, RaceContext } from './race-data/context';
import { todayInJapan } from './day';
import { findRaceByName } from './travel';
import { findTravelRecord, TravelRecord } from './travel-data/context';

export const MODEL = 'claude-haiku-5-5';

// Thinking is adaptive by default on Haiku 5.5 and counts toward max_tokens, so leave
// room for it on top of nine sections of Japanese JSON. Plans reached 16,000 in the 7B and 7E
// evaluations and one UTMB plan went past it (docs/PHASE_7E1_REPORT.md §9); output is billed
// only as used, so the higher ceiling costs at most about $0.004 more per plan.
const MAX_TOKENS = 24000;

// A long web-search turn can stop with `pause_turn`; it resumes when the paused content is
// sent back. Bounded so a misbehaving turn cannot loop forever.
const MAX_CONTINUATIONS = 3;

export const EFFORT = 'medium';
export const MAX_SEARCHES = 5;

export type GenerationErrorCode = 'refusal' | 'truncated' | 'invalid_output' | 'timeout';

export class GenerationError extends Error {
  constructor(
    message: string,
    readonly code: GenerationErrorCode,
  ) {
    super(message);
    this.name = 'GenerationError';
  }
}

export type MessagesClient = Pick<Anthropic, 'messages'>;

let defaultClient: Anthropic | undefined;
function getClient(): MessagesClient {
  // Reads ANTHROPIC_API_KEY from the environment. The SDK already retries 429/5xx with
  // backoff; 529 (overloaded) is common at peak, so allow a few more attempts. They are refused
  // before any work is done, so they cost nothing, and `timeoutMs` ends them with the rest.
  defaultClient ??= new Anthropic({ maxRetries: 5 });
  return defaultClient;
}

interface GenerateOptions {
  client?: MessagesClient;
  now?: Date;
  /** Called as the model searches and writes; used to drive the live progress screen. */
  onProgress?: (progress: GenerationProgress) => void;
  /** Called once at the end, whether the generation worked or not: money was spent either way. */
  onUsage?: (usage: GenerationUsage) => void;
  /** Cuts the whole generation off, retries and continuations included. */
  timeoutMs?: number;
  /**
   * What the race directory knows about this race. Left out, it is looked up here; null means
   * "write the plan without it". The API route passes the one its cache key was made from.
   */
  race?: RaceContext | null;
  /** The travel facts for this passport and departure; the same rules as for `race`. */
  travel?: TravelRecord | null;
}

/** The directory helps; a plan can still be written without it. */
export async function lookUpRace(raceName: string, now: Date): Promise<RaceContext | undefined> {
  try {
    return await findRaceContext(raceName, now);
  } catch (error) {
    console.error('race record lookup failed:', error);
    return undefined;
  }
}

/**
 * Entry rules and the like for the country of the race. They hold for another event in the same
 * town too, so the name only has to lead to the town.
 */
export async function lookUpTravel(input: BriefingInput, now: Date): Promise<TravelRecord | undefined> {
  const race = findRaceByName(input.raceName);
  if (race?.ended) return undefined;
  const country = race?.country ?? input.raceCountry;
  if (!country || country === UNKNOWN_COUNTRY) return undefined;
  try {
    return await findTravelRecord(
      { country, raceId: race?.slug },
      { passport: input.passportCountry, departureCountry: input.departureCountry },
      todayInJapan(now),
    );
  } catch (error) {
    console.error('travel record lookup failed:', error);
    return undefined;
  }
}

export async function generateBriefing(
  input: BriefingInput,
  { client = getClient(), now = new Date(), onProgress, onUsage, timeoutMs, race, travel }: GenerateOptions = {},
): Promise<Briefing> {
  const record = race === undefined ? await lookUpRace(input.raceName, now) : (race ?? undefined);
  const facts = travel === undefined ? await lookUpTravel(input, now) : (travel ?? undefined);
  let usage = emptyUsage();
  const abort = new AbortController();
  const timer = timeoutMs === undefined ? undefined : setTimeout(() => abort.abort(), timeoutMs);
  try {
    return await runGeneration(input, record, facts, client, now, abort.signal, onProgress, (update) => {
      usage = update(usage);
    });
  } catch (error) {
    if (abort.signal.aborted) throw new GenerationError('時間内に生成が終わりませんでした', 'timeout');
    throw error;
  } finally {
    clearTimeout(timer);
    onUsage?.(usage);
  }
}

async function runGeneration(
  input: BriefingInput,
  race: RaceContext | undefined,
  travel: TravelRecord | undefined,
  client: MessagesClient,
  now: Date,
  signal: AbortSignal,
  onProgress: GenerateOptions['onProgress'],
  updateUsage: (update: (usage: GenerationUsage) => GenerationUsage) => void,
): Promise<Briefing> {
  const messages: Anthropic.MessageParam[] = [
    { role: 'user', content: buildBriefingPrompt(input, now, race, travel) },
  ];
  const report = (progress: GenerationProgress) => {
    // Progress is cosmetic: a failing listener must never break generation.
    try {
      onProgress?.(progress);
    } catch {}
  };
  const sectionTracker = new SectionTracker();
  let sourceCount = 0;
  let text = '';

  for (let turn = 0; turn <= MAX_CONTINUATIONS; turn++) {
    // Streaming lets the caller show real progress, and keeps a ~60 s request from sitting
    // silent behind proxies. The final message is identical to a non-streamed one.
    const stream = client.messages.stream(
      {
        model: MODEL,
        max_tokens: MAX_TOKENS,
        // Default on Haiku 5.5 is already `medium`; stated so the cost/quality choice is explicit.
        output_config: { effort: EFFORT },
        system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
        // Dynamic-filtering web search (_20260209) is not offered on Haiku; the basic tool is.
        tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: MAX_SEARCHES }],
        messages,
      },
      { signal },
    );
    let searchesThisTurn = 0;
    stream.on('contentBlock', (block) => {
      if (block.type === 'server_tool_use' && block.name === 'web_search') {
        searchesThisTurn++;
        const query = (block.input as { query?: unknown } | null)?.query;
        if (typeof query === 'string' && query.trim()) {
          report({ type: 'search', query: query.trim().slice(0, 120) });
        }
      } else if (block.type === 'web_search_tool_result' && Array.isArray(block.content)) {
        sourceCount += block.content.length;
        report({ type: 'sources', count: sourceCount });
      }
    });
    stream.on('text', (delta) => {
      for (const key of sectionTracker.feed(delta)) report({ type: 'section', key });
    });

    let response: Anthropic.Message;
    try {
      response = await stream.finalMessage();
    } catch (error) {
      updateUsage((usage) => addUnfinishedTurn(usage, searchesThisTurn));
      throw error;
    }
    updateUsage((usage) => addTurn(usage, MODEL, response.usage));

    for (const block of response.content) {
      if (block.type === 'text') text += block.text;
    }

    if (response.stop_reason === 'pause_turn') {
      messages.push({ role: 'assistant', content: response.content });
      continue;
    }
    if (response.stop_reason === 'refusal') {
      throw new GenerationError('この内容では遠征プランを作成できませんでした', 'refusal');
    }
    if (response.stop_reason === 'max_tokens') {
      throw new GenerationError('出力が上限に達して途中で切れました', 'truncated');
    }

    let parsed;
    try {
      parsed = normalizeBriefing(extractBriefingJson(text), now);
    } catch (error) {
      throw new GenerationError((error as Error).message, 'invalid_output');
    }
    const { raceMeta, sections } = parsed;
    return {
      raceName: input.raceName,
      generatedAt: now.toISOString(),
      raceMeta,
      sections,
      input,
      ...(race && { raceRecord: race }),
      ...(travel && { travelRecord: travel }),
    };
  }

  throw new GenerationError('検索が長引いて生成を完了できませんでした', 'truncated');
}
