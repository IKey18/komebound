import { readdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import type { Area, AreaId, Destination, SecurityAuthority } from '../lib/travel-data/schema';
import { buildIndex } from './build-index';

/** Reading and writing the travel data. `root` is another folder only in tests. */

export interface TravelData {
  places: Destination[];
  areas: Record<AreaId, Area>;
  security: Record<string, SecurityAuthority>;
}

const file = (root: string, ...parts: string[]) => path.join(root, 'data', ...parts);
const json = <T>(name: string): T => {
  try {
    return JSON.parse(readFileSync(name, 'utf8')) as T;
  } catch (error) {
    throw new Error(`読めないファイル：${name}（${(error as Error).message}）`);
  }
};

export function readTravel(root = '.'): TravelData {
  const folder = file(root, 'travel');
  const places = readdirSync(folder)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => {
      const place = json<Destination>(path.join(folder, name));
      if (`${place.id}.json` !== name) throw new Error(`ファイル名と id が違う：${name}（${place.id}）`);
      return place;
    });
  return { places, areas: json(file(root, 'travel-areas.json')), security: json(file(root, 'travel-security.json')) };
}

const write = (name: string, value: unknown) => writeFileSync(name, `${JSON.stringify(value, null, 2)}\n`);

export function writeTravel({ places, areas, security }: TravelData, root = '.') {
  for (const place of places) write(file(root, 'travel', `${place.id}.json`), place);
  write(file(root, 'travel-areas.json'), areas);
  write(file(root, 'travel-security.json'), security);
  writeFileSync(file(root, 'travel-index.json'), indexText({ places, areas, security }));
}

/** One destination per line, so that a diff shows which one changed. */
export function indexText(data: TravelData): string {
  const lines = Object.entries(buildIndex(data)).map(([country, info]) => `${JSON.stringify(country)}: ${JSON.stringify(info)}`);
  return `{\n${lines.join(',\n')}\n}\n`;
}
