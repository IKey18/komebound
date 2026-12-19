import { describe, expect, it } from 'vitest';
import { MODEL } from './claude';
import { addTurn, addUnfinishedTurn, emptyUsage, hasPrice } from './generation-cost';

describe('generation cost', () => {
  it('knows the price of the model in use', () => {
    // A new model without a price would be recorded as free.
    expect(hasPrice(MODEL)).toBe(true);
  });

  it('adds tokens and searches at the published prices', () => {
    // IRONMAN Vietnam from Tokyo, generated on 2026-12-18.
    const usage = addTurn(emptyUsage(), MODEL, {
      input_tokens: 2218,
      cache_creation_input_tokens: 48445,
      cache_read_input_tokens: 3280,
      output_tokens: 12042,
      server_tool_use: { web_search_requests: 5, web_fetch_requests: 0 },
    });
    expect(usage.usd).toBeCloseTo(0.05 + (2218 * 0.1 + 48445 * 0.125 + 3280 * 0.01 + 12042 * 0.5) / 1e6, 10);
    expect(usage.usd).toBeCloseTo(0.0623, 4);
    expect(usage).toMatchObject({ turns: 1, searches: 5, outputTokens: 12042 });
  });

  it('charges the higher price for every token of a prompt over 100,000', () => {
    const at = (input_tokens: number) => addTurn(emptyUsage(), MODEL, { input_tokens, output_tokens: 0 }).usd;
    expect(at(100_000)).toBeCloseTo(0.01, 10);
    expect(at(100_001)).toBeCloseTo(0.05, 4);
  });

  it('counts the searches of a request that was cut off', () => {
    expect(addUnfinishedTurn(emptyUsage(), 3)).toMatchObject({ turns: 0, searches: 3, usd: 0.03 });
  });
});
