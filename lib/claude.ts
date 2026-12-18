import Anthropic from '@anthropic-ai/sdk';
import { Briefing, BriefingInput } from './types';
import { buildBriefingPrompt, SYSTEM_PROMPT } from './prompts';
import { extractBriefingJson, normalizeBriefing } from './briefing-parse';
import { GenerationProgress, SectionTracker } from './generate-events';

export const MODEL = 'claude-haiku-5-5';

// Thinking is adaptive by default on Haiku 5.5 and counts toward max_tokens, so leave
// room for it on top of nine sections of Japanese JSON.
const MAX_TOKENS = 16000;

// A long web-search turn can stop with `pause_turn`; it resumes when the paused content is
// sent back. Bounded so a misbehaving turn cannot loop forever.
const MAX_CONTINUATIONS = 3;

export type GenerationErrorCode = 'refusal' | 'truncated' | 'invalid_output';

export class GenerationError extends Error {
  constructor(
    message: string,
    readonly code: GenerationErrorCode,
  ) {
    super(message);
    this.name = 'GenerationError';
  }
}

type MessagesClient = Pick<Anthropic, 'messages'>;

let defaultClient: Anthropic | undefined;
function getClient(): MessagesClient {
  // Reads ANTHROPIC_API_KEY from the environment. The SDK already retries 429/5xx with
  // backoff; 529 (overloaded) is common at peak, so allow a few more attempts.
  defaultClient ??= new Anthropic({ maxRetries: 5 });
  return defaultClient;
}

interface GenerateOptions {
  client?: MessagesClient;
  now?: Date;
  /** Called as the model searches and writes; used to drive the live progress screen. */
  onProgress?: (progress: GenerationProgress) => void;
}

export async function generateBriefing(
  input: BriefingInput,
  { client = getClient(), now = new Date(), onProgress }: GenerateOptions = {},
): Promise<Briefing> {
  const messages: Anthropic.MessageParam[] = [
    { role: 'user', content: buildBriefingPrompt(input, now) },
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
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      // Default on Haiku 5.5 is already `medium`; stated so the cost/quality choice is explicit.
      output_config: { effort: 'medium' },
      system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
      // Dynamic-filtering web search (_20260209) is not offered on Haiku; the basic tool is.
      tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 5 }],
      messages,
    });
    stream.on('contentBlock', (block) => {
      if (block.type === 'server_tool_use' && block.name === 'web_search') {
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

    const response = await stream.finalMessage();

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
    };
  }

  throw new GenerationError('検索が長引いて生成を完了できませんでした', 'truncated');
}
