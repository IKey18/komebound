import type { RaceRecord } from '../lib/race-data/schema';
import { urlsOf } from './rules';

/**
 * Looks whether the addresses in the data still answer. It reads no content, asks a host at
 * most once a second, keeps to robots.txt, says who it is, and changes no data: a site that
 * refuses automated visits says nothing about the race.
 */

export const USER_AGENT = 'KomeBoundLinkCheck/1.0 (+https://komebound.vercel.app)';
const PAUSE = 1000;
const TIMEOUT = 15_000;
const MAX_REDIRECTS = 5;

export const LINK_STATES = {
  dead: 'ページが無い。移転先を探す',
  moved: '別のアドレスへ転送される。開いて確かめ、アドレスを直す',
  failed: 'つながらない。日を改めて確かめる',
  refused: '自動アクセスを断られた。大会が終わったとは限らない。ブラウザで開く',
  disallowed: 'robots.txt が自動アクセスを断っている。ブラウザで開く',
  ok: '開ける',
} as const;
export type LinkState = keyof typeof LINK_STATES;

export interface LinkResult {
  url: string;
  state: LinkState;
  detail: string;
  races: string[];
}

/** Every address in the data once, with the races that use it. */
export function linksOf(races: RaceRecord[]): Map<string, string[]> {
  const links = new Map<string, string[]>();
  for (const race of races) {
    for (const url of new Set(urlsOf(race).map(([, u]) => u))) links.set(url, [...(links.get(url) ?? []), race.id]);
  }
  return links;
}

/* ---------- robots.txt ---------- */

/** Whether robots.txt lets `agent` open `path`: the longest matching rule of its group wins. */
export function isAllowed(robots: string, path: string, agent = USER_AGENT): boolean {
  const groups: { agents: string[]; rules: { allow: boolean; path: string }[] }[] = [];
  let open = false;
  for (const line of robots.split(/\r?\n/)) {
    const [, key, value] = /^\s*([\w-]+)\s*:\s*(.*?)\s*(?:#.*)?$/.exec(line) ?? [];
    switch (key?.toLowerCase()) {
      case 'user-agent':
        if (!open) groups.push({ agents: [], rules: [] });
        groups.at(-1)!.agents.push(value.toLowerCase());
        open = true;
        break;
      case 'allow':
      case 'disallow':
        open = false;
        if (value) groups.at(-1)?.rules.push({ allow: key.toLowerCase() === 'allow', path: value });
    }
  }
  const name = agent.toLowerCase();
  const named = groups.filter((g) => g.agents.some((a) => a !== '*' && a !== '' && name.startsWith(a)));
  const rules = (named.length > 0 ? named : groups.filter((g) => g.agents.includes('*'))).flatMap((g) => g.rules);
  const matching = rules
    .filter((rule) => new RegExp(`^${rule.path.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\$$/, '\u0000')}`.replace('\u0000', '$')).test(path))
    .sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow));
  return matching[0]?.allow ?? true;
}

/* ---------- Visiting ---------- */

type Fetch = (url: string, init: RequestInit) => Promise<Response>;
interface Visit {
  fetch: Fetch;
  wait: (ms: number) => Promise<void>;
}
const REAL: Visit = { fetch: (url, init) => fetch(url, init), wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)) };

const REFUSED = new Set([401, 403, 405, 406, 429, 451, 503]);
const bare = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

async function visit(url: string, robots: string, { fetch, wait }: Visit): Promise<Omit<LinkResult, 'races'>> {
  const origin = new URL(url).origin;
  let current = url;
  let permanent = false;
  for (let hops = 0; hops <= MAX_REDIRECTS; hops++) {
    const { pathname, search, origin: here } = new URL(current);
    if (here === origin && !isAllowed(robots, pathname + search)) return { url, state: 'disallowed', detail: current };
    if (hops > 0) await wait(PAUSE);
    const ask = (method: string) =>
      fetch(current, { method, redirect: 'manual', headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(TIMEOUT) });
    let response = await ask('HEAD');
    // Some servers answer HEAD wrongly; only then is the page itself asked for.
    if ([404, 405, 501].includes(response.status)) {
      await wait(PAUSE);
      response = await ask('GET');
      await response.body?.cancel();
    }
    const { status } = response;
    const target = response.headers.get('location');
    if (status >= 300 && status < 400 && target) {
      permanent ||= status === 301 || status === 308;
      current = new URL(target, current).href;
      continue;
    }
    if (status === 404 || status === 410) return { url, state: 'dead', detail: `${status} ${current === url ? '' : current}`.trim() };
    if (REFUSED.has(status)) return { url, state: 'refused', detail: String(status) };
    if (status >= 400) return { url, state: 'failed', detail: String(status) };
    // A language or session redirect is how the site works, not a move.
    if (permanent && bare(current) !== bare(url)) return { url, state: 'moved', detail: current };
    return { url, state: 'ok', detail: String(status) };
  }
  return { url, state: 'failed', detail: '転送が多すぎる' };
}

async function robotsOf(origin: string, { fetch }: Visit): Promise<string> {
  try {
    const response = await fetch(`${origin}/robots.txt`, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(TIMEOUT) });
    return response.ok ? await response.text() : '';
  } catch {
    return '';
  }
}

/** Hosts side by side, the pages of one host one after the other. */
export async function checkLinks(
  links: Map<string, string[]>,
  onResult: (result: LinkResult) => void = () => {},
  how: Visit = REAL,
): Promise<LinkResult[]> {
  const byOrigin = new Map<string, string[]>();
  for (const url of links.keys()) {
    const { origin } = new URL(url);
    byOrigin.set(origin, [...(byOrigin.get(origin) ?? []), url]);
  }
  const queue = [...byOrigin];
  const results: LinkResult[] = [];
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [origin, urls] = next;
      const robots = await robotsOf(origin, how);
      for (const url of urls) {
        await how.wait(PAUSE);
        const found = await visit(url, robots, how).catch((error: Error) => ({
          url,
          // A host name that no longer exists is the one failure that will not pass.
          state: (error.cause as { code?: string })?.code === 'ENOTFOUND' ? ('dead' as const) : ('failed' as const),
          detail: (error.cause as { code?: string })?.code ?? error.name,
        }));
        const result = { ...found, races: links.get(url)! };
        results.push(result);
        onResult(result);
      }
    }
  };
  await Promise.all(Array.from({ length: 5 }, worker));
  return results;
}
