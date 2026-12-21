import { describe, expect, it } from 'vitest';
import { checkLinks, isAllowed, linksOf, USER_AGENT } from './links';
import { syntheticRace } from './synthetic';

type Answer = number | [number, string] | Error;

/** A made-up web: address → status, or where it leads. Nothing here touches the network. */
async function check(web: Record<string, Answer>, urls: string[], robots = '') {
  const asked: string[] = [];
  const results = await checkLinks(new Map(urls.map((url) => [url, ['race']])), undefined, {
    wait: async () => {},
    fetch: async (url, init) => {
      expect(new Headers(init.headers).get('User-Agent')).toBe(USER_AGENT);
      if (url.endsWith('/robots.txt')) return new Response(robots);
      asked.push(`${init.method} ${url}`);
      const answer = web[url] ?? 404;
      if (answer instanceof Error) throw answer;
      const [status, location] = Array.isArray(answer) ? answer : [answer];
      return new Response(null, { status, headers: location ? { location } : {} });
    },
  });
  return { states: Object.fromEntries(results.map((r) => [r.url, r.state])), results, asked };
}

const A = 'https://a.example/race';

describe('link check', () => {
  it('tells a page that is gone from a site that does not want robots', async () => {
    const answers: Record<string, [Answer, string]> = {
      'https://ok.example/': [200, 'ok'],
      'https://gone.example/': [404, 'dead'],
      'https://closed.example/': [410, 'dead'],
      'https://no.example/': [403, 'refused'],
      'https://busy.example/': [429, 'refused'],
      'https://down.example/': [500, 'failed'],
      'https://lost.example/': [Object.assign(new TypeError('fetch failed'), { cause: { code: 'ENOTFOUND' } }), 'dead'],
      'https://slow.example/': [Object.assign(new Error('late'), { name: 'TimeoutError' }), 'failed'],
    };
    const web = Object.fromEntries(Object.entries(answers).map(([url, [answer]]) => [url, answer]));
    const expected = Object.fromEntries(Object.entries(answers).map(([url, [, state]]) => [url, state]));
    expect((await check(web, Object.keys(web))).states).toEqual(expected);
  });

  it('reports a permanent move, not a language redirect or a change of www', async () => {
    const to = (status: number, target: string) => check({ [A]: [status, target], [target]: 200 }, [A]);
    expect((await to(301, 'https://b.example/race')).results[0]).toMatchObject({
      state: 'moved',
      detail: 'https://b.example/race',
    });
    expect((await to(302, 'https://a.example/en/race')).states[A]).toBe('ok');
    expect((await to(301, 'https://www.a.example/race/')).states[A]).toBe('ok');
    expect((await check({ [A]: [301, 'https://b.example/gone'] }, [A])).states[A]).toBe('dead');
    expect((await check({ [A]: [302, A] }, [A])).states[A]).toBe('failed');
  });

  it('asks with GET only where HEAD fails', async () => {
    expect((await check({ [A]: 200 }, [A])).asked).toEqual([`HEAD ${A}`]);
    expect((await check({ [A]: 404 }, [A])).asked).toEqual([`HEAD ${A}`, `GET ${A}`]);
  });

  it('stays away where robots.txt says so', async () => {
    const { states, asked } = await check({ [A]: 200 }, [A], 'User-agent: *\nDisallow: /');
    expect(states[A]).toBe('disallowed');
    expect(asked).toEqual([]);
  });

  it('reads robots.txt', () => {
    const robots = `User-agent: GPTBot
User-agent: ClaudeBot
Disallow: /

User-agent: *
Disallow: /search # no
Disallow: /*.pdf$
Allow: /search/help
Disallow:`;
    expect(isAllowed(robots, '/race')).toBe(true);
    expect(isAllowed(robots, '/search?q=1')).toBe(false);
    expect(isAllowed(robots, '/search/help')).toBe(true);
    expect(isAllowed(robots, '/a/b.pdf')).toBe(false);
    expect(isAllowed(robots, '/a/b.pdf?x')).toBe(true);
    expect(isAllowed(robots, '/race', 'ClaudeBot/1.0')).toBe(false);
    expect(isAllowed('', '/race')).toBe(true);
    expect(isAllowed('<html>not found</html>', '/race')).toBe(true);
  });

  it('visits every address once and knows whose it is', () => {
    const shared = { status: 'confirmed', source: 'https://series.example/', checkedOn: '2026-12-18' } as const;
    const links = linksOf([syntheticRace(1, { basics: shared }), syntheticRace(2, { basics: shared })]);
    expect(links.get('https://series.example/')).toEqual(['synthetic-0001', 'synthetic-0002']);
    expect(links.size).toBe(5);
  });
});
