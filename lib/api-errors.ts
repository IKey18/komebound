import Anthropic from '@anthropic-ai/sdk';
import { GenerationError } from './claude';

export interface PublicError {
  status: number;
  message: string;
}

/**
 * Maps anything generateBriefing can throw to a status and a message that is safe to show
 * users (no provider names, no internals).
 *
 * Errors raised before streaming starts carry an HTTP status. An error event in the middle
 * of a stream does not — the SDK raises an APIError with only `type` set — so both are
 * checked.
 */
export function describeGenerationError(error: unknown): PublicError {
  if (error instanceof GenerationError) {
    return error.code === 'refusal'
      ? { status: 422, message: '入力内容では遠征プランを作成できませんでした。レース名を見直してください。' }
      : { status: 502, message: '遠征プランの生成に失敗しました。もう一度お試しください。' };
  }
  if (error instanceof Anthropic.APIError) {
    if (error.status === 429 || error.type === 'rate_limit_error') {
      return { status: 429, message: 'リクエストが集中しています。しばらく待ってからお試しください。' };
    }
    if (error.status === 529 || error.status === 503 || error.type === 'overloaded_error') {
      return { status: 503, message: '生成サーバーが混雑しています。1〜2分待ってからお試しください。' };
    }
  }
  return { status: 500, message: '生成中にエラーが発生しました。時間をおいて再度お試しください。' };
}
