import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'fs';
import path from 'path';
import type { Day, RaceRecord } from '../lib/race-data/schema';
import { patchesFromCsv } from './csv';
import { raceFile, readRaceFiles, writeIndex, writeRace } from './files';
import { Change, mergeRace, RacePatch } from './merge';
import { checkRaces, findTwin, Problem } from './rules';
import { checkPatchShape, raceFileText } from './shape';

/** An import from the file to the changed records. Nothing is written before `apply`. */

export interface ImportOptions {
  /** Fields where the import wins over what is on file. */
  replace?: ReadonlySet<string>;
  /** New ids a person has confirmed to be races of their own, although they look like a copy. */
  distinct?: ReadonlySet<string>;
}

export interface ImportPlan {
  /** Reasons why nothing can be written. */
  errors: string[];
  /** New warnings, caused by this import. */
  warnings: Problem[];
  changes: Change[];
  /** Records that differ from the files, as they would be saved. */
  records: RaceRecord[];
  /** All races after the import. */
  all: RaceRecord[];
}

/** `name` decides the format: .csv, or JSON with one entry or a list of them. */
export function planImport(
  name: string,
  text: string,
  files: Map<string, unknown>,
  today: Day,
  { replace = new Set(), distinct = new Set() }: ImportOptions = {},
): ImportPlan {
  const before = checkRaces(files, today);
  const failed = (errors: string[]): ImportPlan => ({ errors, warnings: [], changes: [], records: [], all: before.races });
  if (before.problems.some((p) => p.level === 'error')) return failed(['いまのデータに誤りがある。先に npm run races check で直す']);

  const known = new Map(before.races.map((r) => [r.id, r]));
  const errors: string[] = [];
  let entries: { where: string; patch: RacePatch }[] = [];
  if (/\.csv$/i.test(name)) {
    const csv = patchesFromCsv(text, (id) => known.get(id));
    errors.push(...csv.errors.map((e) => `${e.line}行目：${e.message}`));
    entries = csv.patches.map(({ line, patch }) => ({ where: `${line}行目 ${patch.id}`, patch }));
  } else {
    let data: unknown;
    try {
      data = JSON.parse(text.replace(/^\uFEFF/, ''));
    } catch (error) {
      return failed([`JSONとして読めない：${(error as Error).message}`]);
    }
    entries = [data].flat().map((patch, i) => ({ where: `${i + 1}件目 ${(patch as RacePatch)?.id ?? ''}`, patch: patch as RacePatch }));
  }
  if (entries.length === 0 && errors.length === 0) errors.push('取り込むものが無い');
  for (const { where, patch } of entries) checkPatchShape(patch, (at, message) => errors.push(`${where}：${at} ${message}`));
  if (errors.length > 0) return failed(errors);

  const merged = new Map(known);
  const changes: Change[] = [];
  for (const { patch } of entries) {
    const result = mergeRace(merged.get(patch.id), patch, replace);
    merged.set(patch.id, result.race);
    changes.push(...result.changes);
  }

  const records = [...merged.values()].filter((r) => !known.has(r.id) || raceFileText(r) !== raceFileText(known.get(r.id)!));
  const after = checkRaces(new Map([...merged].map(([id, race]) => [id, race as unknown])), today);
  const seen = new Set(before.problems.map((p) => JSON.stringify(p)));
  const fresh = after.problems.filter((p) => !seen.has(JSON.stringify(p)));
  errors.push(...fresh.filter((p) => p.level === 'error').map((p) => `${p.race}：${p.at} ${p.message}`));

  // Looking like a race on file is only a warning in the data, but stops an import.
  // `after.races` leaves out the ones whose structure is wrong; those are errors already.
  for (const race of after.races.filter((r) => !known.has(r.id) && !distinct.has(r.id))) {
    for (const other of after.races) {
      const twin = other.id !== race.id && findTwin(race, other);
      if (twin && !twin.certain) errors.push(`${race.id}：${other.id} と同じ大会かもしれない（${twin.reason}）。別の大会なら distinct=${race.id}`);
    }
  }
  return {
    errors,
    warnings: fresh.filter((p) => p.level === 'warning'),
    changes,
    records,
    all: after.races,
  };
}

/* ---------- Writing and taking back ---------- */

/** What an import replaced, kept on this computer. The long history is git. */
const LOG = path.join('.cache', 'race-imports');

interface ImportLog {
  file: string;
  at: string;
  /** id → text before (null: new) and after. */
  races: Record<string, { before: string | null; after: string }>;
}

const read = (file: string) => (existsSync(file) ? readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null);

export function applyImport(plan: ImportPlan, file: string, now: Date, root = '.'): string {
  if (plan.errors.length > 0) throw new Error('誤りのある取込は書き込めない');
  const log: ImportLog = {
    file: path.basename(file),
    at: now.toISOString(),
    races: Object.fromEntries(plan.records.map((r) => [r.id, { before: read(raceFile(r.id, root)), after: raceFileText(r) }])),
  };
  const name = now.toISOString().replace(/[:.]/g, '-');
  // The log first: a half-written import can then still be taken back.
  mkdirSync(path.join(root, LOG), { recursive: true });
  writeFileSync(path.join(root, LOG, `${name}.json`), JSON.stringify(log, null, 1));
  for (const record of plan.records) writeRace(record, root);
  writeIndex(plan.all, root);
  return name;
}

/** Puts back what the last import replaced, unless somebody has edited those files since. */
export function undoImport(root = '.'): { log: ImportLog; edited: string[] } | undefined {
  const folder = path.join(root, LOG);
  const name = existsSync(folder) && readdirSync(folder).filter((f) => f.endsWith('.json')).sort().at(-1);
  if (!name) return undefined;
  const log = JSON.parse(readFileSync(path.join(folder, name), 'utf8')) as ImportLog;
  const edited = Object.entries(log.races)
    .filter(([id, { before, after }]) => ![before, after].includes(read(raceFile(id, root))))
    .map(([id]) => id);
  if (edited.length > 0) return { log, edited };
  for (const [id, { before }] of Object.entries(log.races)) {
    if (before === null) rmSync(raceFile(id, root), { force: true });
    else writeFileSync(raceFile(id, root), before);
  }
  writeIndex([...readRaceFiles(root).values()] as RaceRecord[], root);
  renameSync(path.join(folder, name), path.join(folder, `${name}.undone`));
  return { log, edited };
}
