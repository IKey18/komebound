import type Anthropic from '@anthropic-ai/sdk';

/**
 * What a generation costs, worked out from the token counts the API reports. Prices are from
 * https://platform.claude.com/docs/en/about-claude/pricing, read on 2026-12-18. The bill is the
 * Claude Console's; this is for limits, records and comparisons.
 */

interface Prices {
  input: number;
  cacheWrite: number;
  cacheRead: number;
  output: number;
}

/** USD per million tokens. A prompt over `longPrompt` tokens pays `long` for all of its tokens. */
const PRICES: Record<string, { longPrompt: number; standard: Prices; long: Prices }> = {
  'claude-haiku-5-5': {
    longPrompt: 100_000,
    standard: { input: 0.1, cacheWrite: 0.125, cacheRead: 0.01, output: 0.5 },
    long: { input: 0.5, cacheWrite: 0.625, cacheRead: 0.05, output: 2.5 },
  },
};

export const USD_PER_SEARCH = 0.01;

export interface GenerationUsage {
  /** Finished requests. More than one when a long search was paused and resumed. */
  turns: number;
  inputTokens: number;
  cacheWriteTokens: number;
  cacheReadTokens: number;
  outputTokens: number;
  searches: number;
  usd: number;
}

export const emptyUsage = (): GenerationUsage => ({
  turns: 0,
  inputTokens: 0,
  cacheWriteTokens: 0,
  cacheReadTokens: 0,
  outputTokens: 0,
  searches: 0,
  usd: 0,
});

export const hasPrice = (model: string): boolean => model in PRICES;

/** The part of `message.usage` that is billed. */
export type BilledUsage = Pick<Anthropic.Usage, 'input_tokens' | 'output_tokens'> &
  Partial<Pick<Anthropic.Usage, 'cache_creation_input_tokens' | 'cache_read_input_tokens' | 'server_tool_use'>>;

/** Adds one finished request. */
export function addTurn(total: GenerationUsage, model: string, usage: BilledUsage): GenerationUsage {
  const input = usage.input_tokens;
  const cacheWrite = usage.cache_creation_input_tokens ?? 0;
  const cacheRead = usage.cache_read_input_tokens ?? 0;
  const output = usage.output_tokens;
  const searches = usage.server_tool_use?.web_search_requests ?? 0;

  const table = PRICES[model];
  const price = table && (input + cacheWrite + cacheRead > table.longPrompt ? table.long : table.standard);
  const tokenUsd = price
    ? (input * price.input + cacheWrite * price.cacheWrite + cacheRead * price.cacheRead + output * price.output) / 1e6
    : 0;

  return {
    turns: total.turns + 1,
    inputTokens: total.inputTokens + input,
    cacheWriteTokens: total.cacheWriteTokens + cacheWrite,
    cacheReadTokens: total.cacheReadTokens + cacheRead,
    outputTokens: total.outputTokens + output,
    searches: total.searches + searches,
    usd: total.usd + tokenUsd + searches * USD_PER_SEARCH,
  };
}

/**
 * Adds the searches of a request that was cut off. Its token counts never arrive, so the total
 * is a lower bound; the searches are the larger part of the price.
 */
export function addUnfinishedTurn(total: GenerationUsage, searches: number): GenerationUsage {
  return { ...total, searches: total.searches + searches, usd: total.usd + searches * USD_PER_SEARCH };
}
