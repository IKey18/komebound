import { describe, it, expect } from 'vitest';
import Anthropic from '@anthropic-ai/sdk';
import { describeGenerationError } from './api-errors';
import { GenerationError } from './claude';

describe('describeGenerationError', () => {
  it('maps generation failures', () => {
    expect(describeGenerationError(new GenerationError('x', 'refusal')).status).toBe(422);
    expect(describeGenerationError(new GenerationError('x', 'invalid_output')).status).toBe(502);
    expect(describeGenerationError(new GenerationError('x', 'truncated')).status).toBe(502);
  });

  it('maps HTTP errors raised before the stream starts', () => {
    const headers = new Headers();
    expect(describeGenerationError(new Anthropic.RateLimitError(429, {}, 'rl', headers)).status).toBe(429);
    expect(
      describeGenerationError(new Anthropic.InternalServerError(529, {}, 'overloaded', headers)).status,
    ).toBe(503);
  });

  it('maps an overloaded error that arrives mid-stream without a status', () => {
    const midStream = new Anthropic.APIError(
      undefined,
      { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } },
      undefined,
      undefined,
      'overloaded_error',
    );
    expect(describeGenerationError(midStream)).toMatchObject({ status: 503 });
  });

  it('never leaks internal details', () => {
    const { status, message } = describeGenerationError(new Error('ANTHROPIC_API_KEY missing'));
    expect(status).toBe(500);
    expect(message).not.toMatch(/anthropic|api key|claude/i);
  });
});
