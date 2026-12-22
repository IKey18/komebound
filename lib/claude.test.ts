import { describe, it, expect, vi } from 'vitest';
import type Anthropic from '@anthropic-ai/sdk';
import { generateBriefing, GenerationError, MODEL } from './claude';
import type { BriefingInput } from './types';

const lookup = vi.hoisted(() => ({ fails: false }));
vi.mock('./race-data/context', async (original) => {
  const real = await original<typeof import('./race-data/context')>();
  return {
    ...real,
    findRaceContext: async (...args: Parameters<typeof real.findRaceContext>) => {
      if (lookup.fails) throw new Error('a broken race file');
      return real.findRaceContext(...args);
    },
  };
});

const input: BriefingInput = {
  raceName: 'IRONMAN Texas',
  departureCountry: '日本',
  departureCity: '東京',
  sport: 'triathlon',
  passportCountry: '日本',
};

const briefingJson = JSON.stringify({
  raceMeta: { raceDate: '2027-04-24', registrationStatus: 'open' },
  sections: { visa: { title: '🛂 ビザ・入国', content: 'ESTA が必要', sources: ['https://esta.cbp.dhs.gov/'] } },
});

const USAGE = { input_tokens: 2000, output_tokens: 12000, server_tool_use: { web_search_requests: 5 } };

function reply(stop_reason: string, text?: string) {
  return {
    stop_reason,
    usage: USAGE,
    content: text ? [{ type: 'text', text }] : [{ type: 'server_tool_use', id: 'x', name: 'web_search', input: {} }],
  } as unknown as Anthropic.Message;
}

/**
 * Stands in for `client.messages.stream()`: when the caller awaits finalMessage(), it
 * replays each content block (and each text block as small deltas) to the registered
 * listeners, the way the SDK's MessageStream does, then resolves with the message.
 */
function fakeStream(message: Anthropic.Message) {
  const listeners: Record<string, ((...args: unknown[]) => void)[]> = {};
  const stream = {
    on(event: string, listener: (...args: unknown[]) => void) {
      (listeners[event] ??= []).push(listener);
      return stream;
    },
    async finalMessage() {
      for (const block of message.content) {
        if (block.type === 'text') {
          for (let i = 0; i < block.text.length; i += 7) {
            listeners.text?.forEach((l) => l(block.text.slice(i, i + 7)));
          }
        }
        listeners.contentBlock?.forEach((l) => l(block));
      }
      return message;
    },
  };
  return stream;
}

function fakeClient(...replies: Anthropic.Message[]) {
  const create = vi.fn();
  for (const r of replies) create.mockImplementationOnce(() => fakeStream(r));
  return { client: { messages: { stream: create } } as unknown as Pick<Anthropic, 'messages'>, create };
}

const now = new Date('2026-12-07T00:00:00Z');

describe('generateBriefing', () => {
  it('returns a normalized briefing on end_turn', async () => {
    const { client, create } = fakeClient(reply('end_turn', briefingJson));
    const briefing = await generateBriefing(input, { client, now });

    expect(briefing.sections.visa.content).toBe('ESTA が必要');
    expect(briefing.raceMeta?.registrationStatus).toBe('open');
    expect(briefing.generatedAt).toBe(now.toISOString());
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0][0]).toMatchObject({ model: MODEL, output_config: { effort: 'medium' } });
  });

  it("gives the model today's date", async () => {
    const { client, create } = fakeClient(reply('end_turn', briefingJson));
    await generateBriefing(input, { client, now });
    expect(create.mock.calls[0][0].messages[0].content).toContain('2026-12-07');
  });

  describe('the race directory', () => {
    const promptOf = async (raceName: string, options: Parameters<typeof generateBriefing>[1] = {}) => {
      const { client, create } = fakeClient(reply('end_turn', briefingJson));
      await generateBriefing({ ...input, raceName }, { client, now, ...options });
      return create.mock.calls[0][0].messages[0].content as string;
    };

    it('hands the model what the directory knows about a listed race', async () => {
      const prompt = await promptOf('IRONMAN Texas');
      expect(prompt).toContain('# KomeBoundの大会データベースの記録');
      expect(prompt).toContain('「IRONMAN Texas」について');
    });

    it('keeps what it handed over with the plan, for the page to show as it is', async () => {
      const { client } = fakeClient(reply('end_turn', briefingJson));
      const listed = await generateBriefing({ ...input, raceName: 'IRONMAN Texas' }, { client, now });
      expect(listed.raceRecord).toMatchObject({ id: 'ironman-texas', name: 'IRONMAN Texas' });
      expect(listed.raceRecord?.items.length).toBeGreaterThan(0);

      const other = fakeClient(reply('end_turn', briefingJson));
      const unlisted = await generateBriefing({ ...input, raceName: 'IRONMAN Kathmandu Nepal' }, { client: other.client, now });
      expect(unlisted).not.toHaveProperty('raceRecord');
    });

    it('writes without it for a race the directory does not list, or when told to', async () => {
      expect(await promptOf('IRONMAN Kathmandu Nepal')).not.toContain('大会データベース');
      expect(await promptOf('IRONMAN Texas', { race: null })).not.toContain('大会データベース');
    });

    it('still writes the plan when the directory cannot be read', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      lookup.fails = true;
      try {
        expect(await promptOf('IRONMAN Texas')).not.toContain('大会データベース');
        expect(console.error).toHaveBeenCalledWith('race record lookup failed:', expect.any(Error));
      } finally {
        lookup.fails = false;
        vi.restoreAllMocks();
      }
    });
  });

  it('resumes after pause_turn by sending the paused turn back', async () => {
    const paused = reply('pause_turn');
    const { client, create } = fakeClient(paused, reply('end_turn', briefingJson));

    const briefing = await generateBriefing(input, { client, now });

    expect(briefing.sections.visa.content).toBe('ESTA が必要');
    expect(create).toHaveBeenCalledTimes(2);
    const resumed = create.mock.calls[1][0].messages;
    expect(resumed).toHaveLength(2);
    expect(resumed[1]).toEqual({ role: 'assistant', content: paused.content });
  });

  it('gives up after repeated pause_turn', async () => {
    const { client, create } = fakeClient(...Array.from({ length: 4 }, () => reply('pause_turn')));
    await expect(generateBriefing(input, { client, now })).rejects.toMatchObject({ code: 'truncated' });
    expect(create).toHaveBeenCalledTimes(4);
  });

  it.each([
    ['refusal', 'refusal'],
    ['max_tokens', 'truncated'],
  ])('maps stop_reason %s to GenerationError(%s)', async (stopReason, code) => {
    const { client } = fakeClient(reply(stopReason, '{"sections": {"visa": {"content": "途'));
    const error = await generateBriefing(input, { client, now }).catch((e) => e);
    expect(error).toBeInstanceOf(GenerationError);
    expect(error.code).toBe(code);
  });

  it('reports searches, sources and sections as they stream', async () => {
    const twoSections = JSON.stringify({
      sections: {
        visa: { content: 'ESTA が必要', sources: [] },
        flight: { content: '直行便あり', sources: [] },
      },
    });
    const message = {
      stop_reason: 'end_turn',
      usage: USAGE,
      content: [
        { type: 'server_tool_use', id: 's1', name: 'web_search', input: { query: ' IRONMAN Texas 2027 date ' } },
        {
          type: 'web_search_tool_result',
          tool_use_id: 's1',
          content: [{ type: 'web_search_result', url: 'https://www.ironman.com/' }, { type: 'web_search_result', url: 'https://example.com/' }],
        },
        { type: 'text', text: twoSections },
      ],
    } as unknown as Anthropic.Message;
    const { client } = fakeClient(message);
    const onProgress = vi.fn();

    await generateBriefing(input, { client, now, onProgress });

    expect(onProgress.mock.calls.map(([p]) => p)).toEqual([
      { type: 'search', query: 'IRONMAN Texas 2027 date' },
      { type: 'sources', count: 2 },
      { type: 'section', key: 'visa' },
      { type: 'section', key: 'flight' },
    ]);
  });

  it('keeps generating when the progress listener throws', async () => {
    const { client } = fakeClient(reply('end_turn', briefingJson));
    const onProgress = vi.fn(() => {
      throw new Error('listener bug');
    });
    const briefing = await generateBriefing(input, { client, now, onProgress });
    expect(briefing.sections.visa.content).toBe('ESTA が必要');
    expect(onProgress).toHaveBeenCalled();
  });

  it('reports what was spent, resumed turns included', async () => {
    const { client } = fakeClient(reply('pause_turn'), reply('end_turn', briefingJson));
    const onUsage = vi.fn();
    await generateBriefing(input, { client, now, onUsage });
    expect(onUsage).toHaveBeenCalledTimes(1);
    expect(onUsage.mock.calls[0][0]).toMatchObject({ turns: 2, searches: 10, outputTokens: 24000 });
    expect(onUsage.mock.calls[0][0].usd).toBeCloseTo(0.1 + (4000 * 0.1 + 24000 * 0.5) / 1e6, 10);
  });

  it('reports what was spent on a plan that could not be used', async () => {
    const { client } = fakeClient(reply('end_turn', 'すみません'));
    const onUsage = vi.fn();
    await expect(generateBriefing(input, { client, now, onUsage })).rejects.toThrow();
    expect(onUsage.mock.calls[0][0]).toMatchObject({ turns: 1, searches: 5 });
  });

  it('is cut off after timeoutMs, and the searches made so far are still counted', async () => {
    const stream = vi.fn((_params: unknown, { signal }: { signal: AbortSignal }) => {
      let onBlock: (block: unknown) => void = () => {};
      return {
        on(event: string, listener: (block: unknown) => void) {
          if (event === 'contentBlock') onBlock = listener;
        },
        finalMessage: () =>
          new Promise((_, reject) => {
            onBlock({ type: 'server_tool_use', name: 'web_search', input: { query: 'a' } });
            signal.addEventListener('abort', () => reject(new Error('Request was aborted.')));
          }),
      };
    });
    const client = { messages: { stream } } as unknown as Pick<Anthropic, 'messages'>;
    const onUsage = vi.fn();
    await expect(generateBriefing(input, { client, now, onUsage, timeoutMs: 20 })).rejects.toMatchObject({
      code: 'timeout',
    });
    expect(onUsage.mock.calls[0][0]).toMatchObject({ turns: 0, searches: 1, usd: 0.01 });
  });

  it('reports invalid output when the text has no briefing JSON', async () => {
    const { client } = fakeClient(reply('end_turn', '申し訳ありませんが情報が見つかりませんでした。'));
    await expect(generateBriefing(input, { client, now })).rejects.toMatchObject({ code: 'invalid_output' });
  });
});
