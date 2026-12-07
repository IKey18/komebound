// Copies the flag SVGs the race directory needs from country-flag-icons (MIT) into
// public/flags, so pages load a few small static files instead of the whole icon set.
// Run after adding a country to data/country-iso.json:  npm run flags
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const iso = JSON.parse(readFileSync(join(root, 'data', 'country-iso.json'), 'utf8'));
const source = join(root, 'node_modules', 'country-flag-icons', '3x2');
const target = join(root, 'public', 'flags');

mkdirSync(target, { recursive: true });
for (const code of new Set(Object.values(iso))) {
  copyFileSync(join(source, `${code}.svg`), join(target, `${code.toLowerCase()}.svg`));
}
console.log(`copied ${new Set(Object.values(iso)).size} flags to public/flags`);
