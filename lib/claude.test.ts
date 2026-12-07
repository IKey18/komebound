import { describe, it, expect, vi } from 'vitest';
import type Anthropic from '@anthropic-ai/sdk';
import { generateBriefing, GenerationError, MODEL } from './claude';
import type { BriefingInput } from './types';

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

function reply(stop_reason: string, text?: string) {
  return {
    stop_reason,
    content: text ? [{ type: 'text', text }] : [{ type: 'server_tool_use', id: 'x', name: 'web_search', input: {} }],
  } as unknown as Anthropic.Message;
}

function fakeClient(...replies: Anthropic.Message[]) {
  const create = vi.fn();
  for (const r of replies) create.mockResolvedValueOnce(r);
  return { client: { messages: { create } } as unknown as Pick<Anthropic, 'messages'>, create };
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

  it('reports invalid output when the text has no briefing JSON', async () => {
    const { client } = fakeClient(reply('end_turn', '申し訳ありませんが情報が見つかりませんでした。'));
    await expect(generateBriefing(input, { client, now })).rejects.toMatchObject({ code: 'invalid_output' });
  });
});
