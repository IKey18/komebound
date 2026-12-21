import { sourceKind } from '../lib/race-data/facts';
import { Check, Evidence, Fact, FormatId, FORMATS, RaceRecord, TOPICS, TopicId } from '../lib/race-data/schema';
import type { RacePatch } from './merge';

/**
 * A table to import. One row is one page read on one day: everything in the row is taken to
 * come from `source`, read on `checkedOn`. The same race can have several rows. What a table
 * cannot say (limits to some participants, several distances at once) is done in JSON.
 */

const LISTS = ['aliases', 'formerNames', 'series', 'officialHosts', 'heldWith'];
const PLAIN = ['name', 'nameJa', 'discipline', 'organizer', 'website', 'description'];
const PLACE = ['country', 'city', 'cityJa', 'timeZone'];
const REGISTRATION = ['registration', 'methods', 'opensOn', 'closesOn'];
const PAGES = { racePage: 'race', entryPage: 'entry', guidePage: 'guide' };
export const COLUMNS = [
  'id', ...PLAIN.slice(0, 3), ...LISTS, ...PLAIN.slice(3), ...PLACE, 'lon', 'lat', 'month',
  'event', 'eventName', 'format', 'distanceKm', 'climbM', 'distanceText', 'divisions',
  'year', 'editionName', 'start', 'end', 'venue', ...REGISTRATION, 'fee', 'currency', ...Object.keys(PAGES),
  ...Object.keys(TOPICS),
  'source', 'checkedOn', 'note',
];

/** RFC 4180: quoted fields, doubled quotes, line breaks inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const input = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const endRow = () => {
    row.push(field);
    if (row.some((f) => f.trim())) rows.push(row);
    [row, field] = [[], ''];
  };
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (input[i + 1] === '"') field += input[++i];
      else quoted = false;
    } else if (c === '"' && field === '') quoted = true;
    else if (c === ',') [row, field] = [[...row, field], ''];
    else if (c === '\n') endRow();
    else field += c;
  }
  if (quoted) throw new Error('引用符（"）が閉じていない');
  endRow();
  return rows;
}

/** Cells that say "confirmed: there is none" and "confirmed: not announced". */
const NONE = new Set(['なし', '未発表']);

/**
 * `known` gives the race on file, whose official sites decide whether a row counts as
 * confirmed. Nothing is guessed: a cell that cannot be read is an error.
 */
export function patchesFromCsv(
  text: string,
  known: (id: string) => RaceRecord | undefined,
): { patches: { line: number; patch: RacePatch }[]; errors: { line: number; message: string }[] } {
  const [header = [], ...rows] = parseCsv(text).map((row) => row.map((cell) => cell.trim()));
  const unknown = header.filter((name) => !COLUMNS.includes(name));
  if (unknown.length > 0) return { patches: [], errors: [{ line: 1, message: `知らない列：${unknown.join(', ')}` }] };
  if (!header.includes('id')) return { patches: [], errors: [{ line: 1, message: 'id の列が無い' }] };

  const patches: { line: number; patch: RacePatch }[] = [];
  const errors: { line: number; message: string }[] = [];
  rows.forEach((cells, i) => {
    // Counted in rows, as a spreadsheet shows them.
    const line = i + 2;
    const fail = (message: string) => errors.push({ line, message });
    if (cells.length > header.length) return fail(`列が多い（${cells.length}列。見出しは${header.length}列）`);
    const row = Object.fromEntries(header.map((name, n) => [name, cells[n] || undefined]));
    const patch = fromRow(row, known, fail);
    if (patch) patches.push({ line, patch });
  });
  return { patches, errors };
}

type Row = Record<string, string | undefined>;

function fromRow(row: Row, known: (id: string) => RaceRecord | undefined, fail: (message: string) => void): RacePatch | undefined {
  if (!row.id) return void fail('id が無い');
  const num = (name: string) => {
    if (row[name] === undefined) return undefined;
    const value = Number(row[name]);
    if (Number.isNaN(value)) fail(`${name} が数字ではない：${row[name]}`);
    return value;
  };
  const list = (name: string) => row[name]?.split('|').map((s) => s.trim()).filter(Boolean);
  const pick = (names: string[]) => prune(Object.fromEntries(names.map((name) => [name, row[name]])));
  if (Boolean(row.source) !== Boolean(row.checkedOn)) fail('source と checkedOn は両方そろえる');
  if (row.source && !URL.canParse(row.source)) return void fail(`source がURLではない：${row.source}`);

  const onFile = known(row.id);
  const website = row.website ?? onFile?.website;
  let evidence: ({ status: 'confirmed' | 'reported' } & Evidence) | undefined;
  if (row.source && row.checkedOn && website && URL.canParse(website)) {
    const race = { website, officialHosts: [...(list('officialHosts') ?? []), ...(onFile?.officialHosts ?? [])], series: (list('series') ?? onFile?.series) as RaceRecord['series'] };
    evidence = {
      status: sourceKind(row.source, race) === 'third-party' ? 'reported' : 'confirmed',
      source: row.source,
      checkedOn: row.checkedOn,
      note: row.note,
    };
  }
  const fact = <T>(value: T, cell?: string): Fact<T> => {
    if (cell && NONE.has(cell)) {
      if (evidence?.status !== 'confirmed') fail(`「${cell}」には公式の source が要る`);
      else return { ...evidence, status: 'none' };
    }
    return evidence ? { ...evidence, value } : { status: 'unverified', value, note: row.note };
  };

  const [lon, lat, month, distanceKm, climbM, year, fee] = ['lon', 'lat', 'month', 'distanceKm', 'climbM', 'year', 'fee'].map(num);
  if ((lon === undefined) !== (lat === undefined)) fail('lon と lat は両方そろえる');
  const place = prune({ ...pick(PLACE), coords: lon !== undefined && lat !== undefined ? [lon, lat] : undefined });

  const format = row.format as FormatId | undefined;
  const event = row.event ?? onFile?.events.find((e) => e.format === format)?.id ?? format;
  const eventFields = prune({ name: row.eventName, format, distanceKm, climbM, distanceText: row.distanceText, divisions: list('divisions') });
  if (eventFields && !event) fail('種目の列には event か format が要る');
  // A new event needs a name; the format's own is right for a race with one distance.
  if (eventFields && !row.eventName && format && Object.hasOwn(FORMATS, format) && !onFile?.events.some((e) => e.id === event)) {
    eventFields.name = FORMATS[format].label;
  }

  const topics = (scope: 'race' | 'edition') =>
    prune(
      Object.fromEntries(
        (Object.keys(TOPICS) as TopicId[])
          .filter((id) => TOPICS[id].scope === scope && row[id])
          .map((id) => [id, fact(list(id)!.map((text) => ({ text })), row[id])]),
      ),
    );
  const edition = prune({
    name: row.editionName,
    dates: row.start && fact(prune({ start: row.start, end: row.end }), row.start),
    place: row.venue && fact({ venue: row.venue }),
    registration: REGISTRATION.some((name) => row[name]) ? fact(prune({ state: row.registration, methods: list('methods'), opensOn: row.opensOn, closesOn: row.closesOn })) : undefined,
    fee: fee !== undefined ? fact([{ amount: fee, currency: row.currency, ...(row.event && { event: row.event }) }]) : undefined,
    pages: prune(Object.fromEntries(Object.entries(PAGES).map(([column, key]) => [key, row[column]]))),
    facts: topics('edition'),
  });
  if (edition && year === undefined) fail('開催年ごとの情報には year が要る');

  const identity = prune({ ...pick(PLAIN), ...Object.fromEntries(LISTS.map((name) => [name, list(name)])), place, month });
  // The page is evidence for the race's basics only if the row says what they are.
  const basics: Check | undefined = row.name && place ? (evidence ?? { status: 'unverified', note: row.note }) : undefined;
  return prune({
    id: row.id,
    ...identity,
    basics: basics && prune(basics),
    events: eventFields && event ? [{ id: event, ...eventFields, ...(evidence && { check: prune(evidence) }) }] : undefined,
    facts: topics('race'),
    editions: year !== undefined ? [{ year, ...edition }] : undefined,
  }) as unknown as RacePatch;
}

/** Without the fields that were left empty; undefined when nothing is left. */
function prune(object: object): Record<string, unknown> | undefined {
  const entries = Object.entries(object)
    .map(([key, v]) => [key, typeof v === 'object' && v !== null && !Array.isArray(v) ? prune(v) : v])
    .filter(([, v]) => v !== undefined && v !== '');
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}
