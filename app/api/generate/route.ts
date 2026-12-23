import { NextRequest, NextResponse } from 'next/server';
import { generateBriefing, lookUpRace, lookUpTravel } from '@/lib/claude';
import { describeGenerationError, LIMIT_MESSAGES, wasRefusedUnpaid } from '@/lib/api-errors';
import { cacheLookupByConditions, cacheSave, conditionsKey, planDataVersion, withTravelDate } from '@/lib/cache';
import { countryDanger, dangerText, dangerTitle } from '@/lib/danger';
import { namedDanger } from '@/lib/danger-name';
import { parseBriefingInput } from '@/lib/briefing-input';
import { GenerationResult, isGenerating, recordReuse, reserveGeneration } from '@/lib/generation-budget';
import { emptyUsage } from '@/lib/generation-cost';
import { generationLimits } from '@/lib/generation-limits';
import { clientIdentifier, limitGeneration } from '@/lib/rate-limit';
import { GenerateEvent, NDJSON_CONTENT_TYPE } from '@/lib/generate-events';
import type { RaceContext } from '@/lib/race-data/context';
import type { TravelRecord } from '@/lib/travel-data/context';
import { BriefingInput } from '@/lib/types';

// A generation with web search takes 50–100 s; GENERATION_TIMEOUT_SECONDS ends a slow one first.
export const maxDuration = 300;

const HEARTBEAT_MS = 15_000;
const WAIT_POLL_MS = 3_000;

interface Connection {
  send(event: GenerateEvent): void;
  isOpen(): boolean;
}

/** The conditions as asked, and the records of race and country the plan is written from. */
interface PlanRequest {
  input: BriefingInput;
  race: RaceContext | undefined;
  travel: TravelRecord | undefined;
  raceData: string | undefined;
}

/**
 * Cache hits and refusals answer with plain JSON. A cache miss answers with an NDJSON stream:
 * progress events while the model searches and writes, then one `done` or `error`.
 *
 * Nothing is generated unless the limits could be checked: when the store is down there is no
 * way to count, to reuse or to save, so every request would be paid for and thrown away.
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return refuse(400, 'リクエスト形式が不正です');
  }

  const parsed = parseBriefingInput(body);
  if (!parsed.ok) return refuse(400, parsed.error);
  const { input } = parsed;
  // Before the cache: a plan made while the level was lower is not handed out either.
  const danger = namedDanger(input.raceName) ?? countryDanger(input.raceCountry);
  if (danger) return refuse(403, `${dangerTitle(danger)}。${dangerText(danger)}`);

  // Looked up once: the plan is written from these records and stored under their version.
  const now = new Date();
  const [race, travel] = await Promise.all([lookUpRace(input.raceName, now), lookUpTravel(input, now)]);
  const request: PlanRequest = { input, race, travel, raceData: planDataVersion(race, travel) };
  const conditions = conditionsKey(input, request.raceData);

  try {
    const cached = await cacheLookupByConditions(input, request.raceData);
    if (cached.status === 'unavailable') return refuse(503, LIMIT_MESSAGES.unavailable, 300);
    if (cached.status === 'found') {
      await recordReuse().catch((error) => console.error('usage record failed:', error));
      const { id, briefing } = cached;
      return NextResponse.json({ status: 'success', id, briefing: withTravelDate(briefing, input), fromCache: true });
    }

    if (await isGenerating(conditions)) return stream((to) => waitForPlan(request, conditions, to));

    // Only uncached generations spend API credits, so only they count against the limits.
    const limits = generationLimits();
    const address = await limitGeneration(clientIdentifier(req.headers), limits.perAddressPerHour);
    if (!address.allowed) {
      const { retryAfterSeconds } = address;
      return refuse(429, LIMIT_MESSAGES.address(Math.ceil(retryAfterSeconds / 60)), retryAfterSeconds);
    }

    const booking = await reserveGeneration(conditions, limits);
    if (booking.status === 'running') return stream((to) => waitForPlan(request, conditions, to));
    if (booking.status !== 'ok') return refuse(503, LIMIT_MESSAGES[booking.status], booking.retryAfterSeconds);
    return stream((to) => makePlan(request, limits.timeoutSeconds, booking.finish, to));
  } catch (error) {
    console.error('Generation limits could not be checked:', error);
    return refuse(503, LIMIT_MESSAGES.unavailable, 300);
  }
}

function refuse(status: number, error: string, retryAfterSeconds?: number) {
  return NextResponse.json(
    { status: 'error', error },
    { status, headers: retryAfterSeconds ? { 'Retry-After': String(retryAfterSeconds) } : undefined },
  );
}

async function makePlan(
  { input, race, travel, raceData }: PlanRequest,
  timeoutSeconds: number,
  finish: (result: GenerationResult) => Promise<void>,
  to: Connection,
) {
  const startedAt = Date.now();
  let usage = emptyUsage();
  let ok = false;
  let free = false;
  try {
    const briefing = await generateBriefing(input, {
      race: race ?? null,
      travel: travel ?? null,
      onProgress: to.send,
      onUsage: (total) => (usage = total),
      timeoutMs: timeoutSeconds * 1000,
    });
    // Saved before the booking ends, so that whoever waits for this plan finds it.
    const id = await cacheSave(input, briefing, raceData);
    ok = true;
    to.send({ type: 'done', id, briefing: withTravelDate(briefing, input) });
  } catch (error) {
    console.error('Generate API error:', error);
    free = usage.turns === 0 && wasRefusedUnpaid(error);
    const { status, message } = describeGenerationError(error);
    to.send({ type: 'error', status, error: message });
  } finally {
    const seconds = (Date.now() - startedAt) / 1000;
    // The only intended log line: what it cost, and nothing about who asked for what.
    console.info(JSON.stringify({ event: 'generation', ok, seconds: Math.round(seconds), ...usage }));
    await finish({ ok, seconds, usage, free }).catch((error) => console.error('usage record failed:', error));
  }
}

/** Somebody else is making this very plan: wait for theirs instead of paying for a second one. */
async function waitForPlan({ input, raceData }: PlanRequest, conditions: string, to: Connection) {
  while (to.isOpen()) {
    await new Promise((resolve) => setTimeout(resolve, WAIT_POLL_MS));
    // Asked in this order: a plan saved in between is then found, not missed.
    const stillRunning = await isGenerating(conditions).catch(() => false);
    const found = await cacheLookupByConditions(input, raceData);
    if (found.status === 'found') {
      return to.send({ type: 'done', id: found.id, briefing: withTravelDate(found.briefing, input) });
    }
    if (!stillRunning) return to.send({ type: 'error', status: 502, error: LIMIT_MESSAGES.interrupted });
  }
}

function stream(work: (to: Connection) => Promise<unknown>): Response {
  const encoder = new TextEncoder();
  let open = true;
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: GenerateEvent) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
        } catch {
          // The client went away. A generation still finishes and is cached, so a retry of the
          // same conditions is answered instantly.
          open = false;
        }
      };
      const heartbeat = setInterval(() => send({ type: 'ping' }), HEARTBEAT_MS);
      try {
        await work({ send, isOpen: () => open });
      } finally {
        clearInterval(heartbeat);
        if (open) controller.close();
      }
    },
    cancel() {
      open = false;
    },
  });

  return new Response(body, {
    headers: {
      'Content-Type': NDJSON_CONTENT_TYPE,
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}
