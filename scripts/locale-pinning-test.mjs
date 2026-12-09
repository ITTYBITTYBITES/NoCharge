/**
 * Phase 0 localization hygiene guard (docs/MULTI_LANGUAGE_PLAN.md §7).
 *
 * Every build-time and content-facing string case-fold and collation in V2 must
 * be pinned to English so prerendered HTML, slugs, directory order, and feeds do
 * not depend on the build machine's or the visitor's default locale. This test
 * fails if a new unpinned `toLocaleLowerCase()` / `toLocaleUpperCase()` /
 * `localeCompare()` call appears outside the sanctioned homes below:
 *
 * - `src/lib/localePinning.ts` — the single place the pin lives.
 * - `src/integrations/consent.ts` — consent region policy, not content
 *   normalization; it calls `toUpperCase(d)` (locale-independent) on a region
 *   subtag and is deliberately left untouched.
 * - `src/modules/arcade/phase4c-engines.ts` — ASCII game markers (`r`/`b`,
 *   `R`/`B`); the engine compiles to a client-only chunk and is never part of
 *   prerendered output or content normalization.
 */

import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scanRoots = ['src', 'scripts'];
const skipDirs = new Set(['node_modules', 'dist']);
const sourceExtensions = new Set(['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs']);

const allowed = new Map([
  ['src/lib/localePinning.ts', 'the shared pinned helpers themselves'],
  ['src/integrations/consent.ts', 'consent region policy: locale-independent toUpperCase on region subtags'],
  ['src/modules/arcade/phase4c-engines.ts', 'ASCII game markers in a client-only engine module'],
]);

const patterns = [
  { name: 'toLocaleLowerCase()', test: /\.toLocaleLowerCase\(\s*\)/u },
  { name: 'toLocaleUpperCase()', test: /\.toLocaleUpperCase\(\s*\)/u },
  { name: 'localeCompare()', test: /\.localeCompare\((?![^)]*,\s*['"`]en['"`])/u },
];

async function* walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || skipDirs.has(entry.name)) continue;
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (sourceExtensions.has(path.extname(entry.name))) yield full;
  }
}

const violations = [];
for (const scanRoot of scanRoots) {
  for await (const file of walk(path.join(root, scanRoot))) {
    const relative = path.relative(root, file).split(path.sep).join('/');
    if (allowed.has(relative)) continue;
    const source = await readFile(file, 'utf8');
    source.split('\n').forEach((line, index) => {
      for (const pattern of patterns) {
        if (pattern.test.test(line)) violations.push(`${relative}:${index + 1} unpinned ${pattern.name}`);
      }
    });
  }
}

assert.deepEqual(
  violations,
  [],
  `Locale-sensitive string operations must be pinned to 'en' (or use toLowerCase()/toUpperCase() for ASCII keys).\n`
  + `Wrap them in src/lib/localePinning.ts helpers, or add the file to the allowlist with a written reason.\n`
  + violations.join('\n'),
);

// The pinned helpers must actually pin: a bare toLowerCase()/localeCompare() here
// would defeat the whole point of the module.
const pinningSource = await readFile(path.join(root, 'src/lib/localePinning.ts'), 'utf8');
assert.ok(pinningSource.includes("export const CONTENT_LOCALE = 'en' as const;"), "CONTENT_LOCALE is pinned to 'en'");
assert.ok(/left\.localeCompare\(right, CONTENT_LOCALE, CONTENT_COLLATION\)/u.test(pinningSource), 'compareForDisplay passes the pinned locale');
assert.ok(/value\.toLowerCase\(\)/u.test(pinningSource), 'foldAsciiCase uses the locale-independent toLowerCase()');

console.log('Locale pinning guard passed (no unpinned toLocaleLowerCase/toLocaleUpperCase/localeCompare outside src/lib/localePinning.ts and the reviewed allowlist).');
