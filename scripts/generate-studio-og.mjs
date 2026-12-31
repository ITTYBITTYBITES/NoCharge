// Generates a 1200x630 social card per Color Studio sheet (public/studio/art/<slug>/og.png).
// Each card shows the sheet's outline on white with its title, so link previews for the
// prerendered artwork pages show the sheet itself. Requires ImageMagick `convert` only when
// regenerating (set STUDIO_OG_FONT to a TTF path if the default DejaVu Sans path differs);
// `--check` verifies the committed PNGs are present and the right size without it.
// The /studio/ hub card (public/og/color-studio.png) is checked the same way. It is NOT
// generated here: it needs a real 1200x630 asset, never a placeholder binary.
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
// The /studio/ social card referenced by the prerendered og:image/twitter:image
// tags (src/site.ts). TODO: not committed yet — drop a real 1200x630 PNG here.
const HUB_CARD = {
  relPath: path.join('public', 'og', 'color-studio.png'),
  target: path.join(root, 'public', 'og', 'color-studio.png'),
};

/** PNG dimensions from the IHDR chunk; null when the file is not a PNG. */
function pngSize(file) {
  const buf = readFileSync(file);
  return buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47 && buf.readUInt32BE(4) === 0x0d0a1a0a
    && buf.readUInt32BE(8) === 0x0000000d && buf.toString('ascii', 12, 16) === 'IHDR'
    ? { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
    : null;
}

function checkHubCard() {
  if (!existsSync(HUB_CARD.target)) {
    console.error(`TODO: ${HUB_CARD.relPath} is referenced as the /studio/ social card (og:image/twitter:image) but is not committed yet. Provide a real ${WIDTH}x${HEIGHT} PNG — never a placeholder binary — then re-run this check.`);
    return false;
  }
  const size = pngSize(HUB_CARD.target);
  if (!size) {
    console.error(`${HUB_CARD.relPath} is not a valid PNG.`);
    return false;
  }
  if (size.width !== WIDTH || size.height !== HEIGHT) {
    console.error(`${HUB_CARD.relPath} must be ${WIDTH}x${HEIGHT} (found ${size.width}x${size.height}).`);
    return false;
  }
  console.log(`hub card present and ${WIDTH}x${HEIGHT}: ${HUB_CARD.relPath}`);
  return true;
}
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
  if (!checkHubCard()) failures += 1;
  const dirs = readdirSync(path.join(root, 'public/studio/art'));
  if (dirs.length !== artworks.length) { console.error(`expected ${artworks.length} artwork folders, found ${dirs.length}`); failures += 1; }
  if (failures) process.exit(1);
  console.log(`studio og cards present for ${artworks.length} sheets`);
} else if (!existsSync(HUB_CARD.target)) {
  // The hub card has no generated source to compose from; it must arrive as a
  // real asset, never as a placeholder (docs/studio/architecture.md §2.6).
  console.log(`TODO: ${HUB_CARD.relPath} still needs a real ${WIDTH}x${HEIGHT} PNG for the /studio/ social card — this script does not generate a placeholder for it.`);
}
