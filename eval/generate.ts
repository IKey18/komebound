import { generateBriefing, lookUpRace, MessagesClient } from '../lib/claude';
import { GenerationUsage } from '../lib/generation-cost';
import type { EvalCase } from './cases';
import type { RunRecord } from './record';

/**
 * Generates one case the way the site does, and keeps what the site throws away: which pages
 * the searches returned and what it cost. Spends money with a real client; the caller decides.
 */
export async function recordCase(
  client: MessagesClient,
  test: EvalCase,
  repeat: number,
  timeoutMs: number,
): Promise<RunRecord> {
  const results: NonNullable<RunRecord['results']> = [];
  const searches: string[] = [];
  let usage: GenerationUsage | null = null;

  const messages: Pick<MessagesClient['messages'], 'stream'> = {
    stream(...args) {
      const stream = client.messages.stream(...args);
      stream.on('contentBlock', (block) => {
        if (block.type !== 'web_search_tool_result' || !Array.isArray(block.content)) return;
        results.push(...block.content.map(({ url, title }) => ({ url, title })));
      });
      return stream;
    },
  };

  const start = new Date();
  const race = (await lookUpRace(test.input.raceName, start)) ?? null;
  const record = { caseId: test.id, repeat, input: test.input, startedAt: start.toISOString(), raceContext: race };
  const outcome = await generateBriefing(test.input, {
    client: { messages } as MessagesClient,
    now: start,
    race,
    timeoutMs,
    onUsage: (spent) => (usage = spent),
    onProgress: (progress) => {
      if (progress.type === 'search') searches.push(progress.query);
    },
  }).then(
    (briefing) => ({ briefing }),
    (error: Error) => ({ briefing: null, error: `${error.name}: ${error.message}`.slice(0, 300) }),
  );
  return { ...record, seconds: (Date.now() - start.getTime()) / 1000, usage, searches, results, ...outcome };
}
