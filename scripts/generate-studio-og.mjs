// Generates a 1200x630 social card per Color Studio sheet (public/studio/art/<slug>/og.png).
// Each card shows the sheet's outline on white with its title, so link previews for the
// prerendered artwork pages show the sheet itself. Requires ImageMagick `convert` only when
// regenerating (set STUDIO_OG_FONT to a TTF path if the default DejaVu Sans path differs); `--check` verifies the committed PNGs are present and the right size without it.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checkOnly = process.argv.includes('--check');
const index = readFileSync(path.join(root, 'src/studio/data/studioHubIndex.ts'), 'utf8');
const artworks = [...index.matchAll(/slug: '([^']+)',\s*title: '([^']+)'/gu)].map(([, slug, title]) => ({ slug, title }));
if (artworks.length === 0) throw new Error('no Studio artworks found in studioHubIndex.ts');

const FONT = process.env.STUDIO_OG_FONT ?? '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
const WIDTH = 1200;
const HEIGHT = 630;
let failures = 0;
for (const { slug, title } of artworks) {
  const outline = path.join(root, 'public/studio/art', slug, 'outline.webp');
  const target = path.join(root, 'public/studio/art', slug, 'og.png');
  if (!existsSync(outline)) throw new Error(`missing outline for ${slug}`);
  if (checkOnly) {
    if (!existsSync(target)) { console.error(`missing ${path.relative(root, target)}`); failures += 1; }
    continue;
  }
  execFileSync('convert', [
    '-size', `${WIDTH}x${HEIGHT}`, 'xc:white',
    '(', outline, '-resize', '500x500', ')',
    '-font', FONT,
    '-gravity', 'center', '-geometry', '+0-40', '-composite',
    '-gravity', 'south', '-fill', '#222222', '-pointsize', '34', '-annotate', '+0+52', title,
    '-gravity', 'south', '-fill', '#555555', '-pointsize', '22', '-annotate', '+0+18', 'NoCharge Color Studio',
    '-colorspace', 'sRGB', '-type', 'TrueColor',
    target,
  ]);
  console.log(`wrote ${path.relative(root, target)}`);
}
if (checkOnly) {
  const dirs = readdirSync(path.join(root, 'public/studio/art'));
  if (dirs.length !== artworks.length) { console.error(`expected ${artworks.length} artwork folders, found ${dirs.length}`); failures += 1; }
  if (failures) process.exit(1);
  console.log(`studio og cards present for ${artworks.length} sheets`);
}
