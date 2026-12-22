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
    if (error.code === 'refusal') {
      return { status: 422, message: '入力内容では遠征プランを作成できませんでした。レース名を見直してください。' };
    }
    if (error.code === 'timeout') {
      return { status: 504, message: '時間がかかりすぎたため、作成を中止しました。時間をおいてもう一度お試しください。' };
    }
    return { status: 502, message: '遠征プランの生成に失敗しました。もう一度お試しください。' };
  }
  if (error instanceof Anthropic.APIError) {
    if (isOutOfFunds(error)) return { status: 503, message: outOfFundsMessage(error.message) };
    if (error.status === 429 || error.type === 'rate_limit_error') {
      return { status: 429, message: 'リクエストが集中しています。しばらく待ってからお試しください。' };
    }
    if (error.status === 529 || error.status === 503 || error.type === 'overloaded_error') {
      return { status: 503, message: '生成サーバーが混雑しています。1〜2分待ってからお試しください。' };
    }
  }
  return { status: 500, message: '生成中にエラーが発生しました。時間をおいて再度お試しください。' };
}

/**
 * The account's spending limit is reached or its credit is used up. It arrives as a plain 400
 * ("You have reached your specified API usage limits. You will regain access on 2027-01-01 at
 * 00:00 UTC."), so only the words tell it from a bad request. Trying again soon does not help.
 */
function isOutOfFunds(error: InstanceType<typeof Anthropic.APIError>): boolean {
  return error.type === 'billing_error' || /API usage limits|credit balance is too low/i.test(error.message);
}

function outOfFundsMessage(details: string): string {
  const [, day, time] = details.match(/regain access on (\d{4}-\d{2}-\d{2}) at (\d{2}:\d{2}) UTC/) ?? [];
  const date = day ? new Date(`${day}T${time}:00Z`) : undefined;
  const again =
    date && !Number.isNaN(date.getTime())
      ? `${date.toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo', month: 'long', day: 'numeric', hour: 'numeric' })}（日本時間）ごろから、また作成できる見込みです。`
      : '再開の時期は決まっていません。';
  return `ただいま新しいプランを作成できません。サービス全体の利用上限に達したためです。${again}サンプルと、お使いのブラウザに残っている最近のプランは今も見られます。`;
}

/** Refused by the provider before any work was done (overloaded, bad key): nothing to pay. */
export function wasRefusedUnpaid(error: unknown): boolean {
  return error instanceof Anthropic.APIError && typeof error.status === 'number' && error.status >= 400;
}

/** Why no new plan is made right now, in words for the person waiting. */
export const LIMIT_MESSAGES = {
  day: '本日のプラン作成は上限に達しました。明日0時（日本時間）から、また作成できます。サンプルと、お使いのブラウザに残っている最近のプランは今も見られます。',
  month: '今月のプラン作成は上限に達しました。来月1日（日本時間）から、また作成できます。サンプルと、お使いのブラウザに残っている最近のプランは今も見られます。',
  busy: 'ただいまプランの作成が混み合っています。1〜2分待ってからお試しください。',
  unavailable: 'ただいまプランを作成できません。プランの保存先に接続できないためです。しばらくしてからお試しください。',
  address: (minutes: number) => `生成回数の上限に達しました。約${minutes}分後にお試しください。`,
  interrupted: '同じ条件のプランを作成していましたが、完成しませんでした。もう一度お試しください。',
} as const;
