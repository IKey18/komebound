import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import type { RaceRecord } from '../lib/race-data/schema';
import { buildIndex, buildPhotos } from './build-index';
import { raceFileText } from './shape';

/** Reading and writing data/. `root` is another folder only in tests. */

export const raceFile = (id: string, root = '.') => path.join(root, 'data', 'races', `${id}.json`);

/** File name without extension → content, unchecked. A file that is no JSON gives its error. */
export function readRaceFiles(root = '.'): Map<string, unknown> {
  const folder = path.join(root, 'data', 'races');
  return new Map(
    readdirSync(folder)
      .filter((name) => name.endsWith('.json'))
      .sort()
      .map((name) => {
        const text = readFileSync(path.join(folder, name), 'utf8');
        try {
          return [name.slice(0, -5), JSON.parse(text) as unknown];
        } catch (error) {
          return [name.slice(0, -5), error];
        }
      }),
  );
}

export function writeRace(record: RaceRecord, root = '.') {
  mkdirSync(path.dirname(raceFile(record.id, root)), { recursive: true });
  writeFileSync(raceFile(record.id, root), raceFileText(record));
}

/** The two files the app reads instead of hundreds of small ones. */
export function writeIndex(records: RaceRecord[], root = '.') {
  const lines = (entries: string[], [open, close]: [string, string]) => `${open}\n${entries.join(',\n')}\n${close}\n`;
  writeFileSync(
    path.join(root, 'data', 'race-index.json'),
    lines(buildIndex(records).map((race) => JSON.stringify(race)), ['[', ']']),
  );
  writeFileSync(
    path.join(root, 'data', 'race-photos.json'),
    lines(
      Object.entries(buildPhotos(records)).map(([id, photo]) => `${JSON.stringify(id)}: ${JSON.stringify(photo)}`),
      ['{', '}'],
    ),
  );
}
