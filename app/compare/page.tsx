import type { Metadata } from 'next';
import Link from 'next/link';
import ComparePicker from '@/components/ComparePicker';
import Flag from '@/components/Flag';
import RaceComparison from '@/components/RaceComparison';
import Icon from '@/components/ui/Icon';
import { cardLink } from '@/components/ui/styles';
import { todayInJapan } from '@/lib/day';
import { compareHref, compareRaces, loadSide, Resolved, resolveSide, similarRaces } from '@/lib/race-compare';
import { placeLabel } from '@/lib/race-places';
import { Race, RACES } from '@/lib/races';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const EXAMPLES: [string, string][] = [
  ['ironman-texas', 'ironman-cozumel'],
  ['berlin-marathon', 'chicago-marathon'],
];

async function asked(searchParams: Props['searchParams']): Promise<(Resolved | undefined)[]> {
  const params = await searchParams;
  return ['a', 'b'].map((key) => {
    const value = params[key];
    return resolveSide(Array.isArray(value) ? value[0] : value);
  });
}

const raceOf = (side: Resolved | undefined): Race | undefined => (side && 'race' in side ? side.race : undefined);

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const [a, b] = (await asked(searchParams)).map(raceOf);
  return {
    title: a && b ? `${a.name} と ${b.name} を比べる — KomeBound` : '2つの大会を比べる — KomeBound',
    description: '海外レース2大会の開催日・時差・移動時間・入国条件・コース・参加条件を、確認日と出典つきで並べて比べられます。',
    alternates: { canonical: '/compare' },
    // Any two of the races make a page: only the empty form is for search engines.
    ...((a || b) && { robots: { index: false, follow: true } }),
  };
}

export default async function ComparePage({ searchParams }: Props) {
  const sides = await asked(searchParams);
  const [first, second] = sides.map(raceOf);
  const same = first !== undefined && first === second;
  const [a, b] = same ? [first, undefined] : [first, second];
  const problems = [
    ...sides.flatMap((side) => (side && 'problem' in side ? [side.problem] : [])),
    ...(same ? ['同じ大会が選ばれています。もう1つは別の大会を選んでください。'] : []),
  ];
  const only = a && b ? undefined : (a ?? b);
  const today = todayInJapan(new Date());
  const loaded = a && b ? await Promise.all([loadSide(a, today), loadSide(b, today)]) : undefined;

  return (
    <div>
      <section className="mb-8">
        <h1 className="mb-2 text-3xl font-bold leading-tight text-ink sm:text-4xl">2つの大会を比べる</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          開催日、移動、入国、コース、参加条件を並べて表示します。
        </p>
      </section>

      {/* Starts again with the names of the page that was opened. */}
      <ComparePicker key={`${a?.slug}|${b?.slug}`} a={a?.name} b={b?.name} />

      {problems.length > 0 && (
        <div role="alert" className="mt-4 space-y-1 text-sm font-bold text-caution">
          {problems.map((problem) => (
            <p key={problem} className="flex items-start gap-2">
              <Icon name="alert" className="mt-0.5" />
              <span className="min-w-0 break-words">{problem}</span>
            </p>
          ))}
        </div>
      )}

      {loaded && <RaceComparison sides={loaded} groups={compareRaces(loaded, today)} />}

      {only && (
        <section aria-labelledby="similar-heading" className="mt-12">
          <h2 id="similar-heading" className="mb-4 text-xl font-bold text-ink">
            {only.name}と条件の近い大会
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {similarRaces(only, 6).map((race) => (
              <li key={race.slug}>
                <Link href={compareHref(only.slug, race.slug)} className={`${cardLink} flex h-full items-start gap-3 p-4`}>
                  <Flag country={race.country} size={18} className="mt-0.5" />
                  <span className="min-w-0">
                    <span className="block font-display text-lg font-bold leading-tight text-ink">{race.name}</span>
                    <span className="mt-1 block text-xs text-muted">
                      {placeLabel(race)} / {race.month}月{race.distance && ` / ${race.distance}`}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!only && !loaded && (
        <section aria-labelledby="examples-heading" className="mt-12">
          <h2 id="examples-heading" className="mb-4 text-xl font-bold text-ink">
            比べる例
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {EXAMPLES.map((pair) => (
              <li key={pair.join()}>
                <Link href={compareHref(...pair)} className={`${cardLink} block p-4 font-display text-lg font-bold text-ink`}>
                  {pair.map((slug) => RACES.find((r) => r.slug === slug)!.name).join(' と ')}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
