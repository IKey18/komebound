import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';
import { BRIEFING, BRIEFING_ID } from './helpers';

/** Puts the example plan where the server under test keeps its plans (lib/cache.ts). */
export default function globalSetup() {
  const dir = path.join(__dirname, '..', '.cache', 'briefings');
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, `${BRIEFING_ID}.json`), JSON.stringify(BRIEFING));
}
