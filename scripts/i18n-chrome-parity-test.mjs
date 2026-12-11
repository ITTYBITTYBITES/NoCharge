/**
 * Phase 1 chrome-dictionary parity guard (docs/MULTI_LANGUAGE_PLAN.md §7 step 1).
 *
 * `src/i18n/dictionaries/en.chrome.json` is the source dictionary. Every other
 * locale must carry exactly the same keys — no missing keys (which would silently
 * render English) and no extra keys (which would ship copy nobody reviews, since
 * `en` is the fallback) — and must use exactly the same `{placeholder}` tokens in
 * every value. A translator who renames `{count}` to `{num}` or drops `{name}`
 * from a sentence fails this check instead of shipping a truncated string.
 *
 * The same run also exercises the runtime resolution rules from `src/i18n/t.ts`
 * through Vite (so the shipped module is what is tested):
 *   exact locale (`es-MX`) → base language (`es`) → `en` → the key itself, with
 *   single-pass interpolation and no blank strings at any step.
 */

import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dictionaryDirectory = path.join(root, 'src/i18n/dictionaries');
const SOURCE_LOCALE = 'en';
// Two BCP-47 letters (or three, for ISO 639-3), then whole-file namespace.
const DICTIONARY_FILE = /^([a-z]{2,3}(?:-[a-zA-Z0-9]+)*)\.([a-z0-9-]+)\.json$/u;
const PLACEHOLDER = /\{([a-zA-Z0-9_.-]+)\}/gu;

function placeholders(value) {
  return [...value.matchAll(PLACEHOLDER)].map((match) => match[1]).sort();
}

function unique(values) {
  return [...new Set(values)].sort();
}

function missingFrom(actual, expected) {
  return expected.filter((value) => !actual.includes(value));
}

const files = (await readdir(dictionaryDirectory)).filter((file) => file.endsWith('.json')).sort();
assert.ok(files.includes(`${SOURCE_LOCALE}.chrome.json`), 'en.chrome.json exists as the source dictionary');

/** namespace → locale → { keys, values } */
const namespaces = new Map();
for (const file of files) {
  const match = file.match(DICTIONARY_FILE);
  assert.ok(match, `dictionary file follows <locale>.<namespace>.json: ${file}`);
  const [, locale, namespace] = match;
  const raw = JSON.parse(await readFile(path.join(dictionaryDirectory, file), 'utf8'));
  assert.equal(Array.isArray(raw), false, `${file} is a flat object, not an array`);
  assert.ok(typeof raw === 'object' && raw !== null && !Array.isArray(raw), `${file} contains a JSON object`);
  for (const [key, value] of Object.entries(raw)) {
    assert.match(key, /^[a-z0-9]+(?:\.[a-zA-Z0-9]+)*(?:_(?:one|other))?$/u, `${file} key "${key}" is a namespaced chrome key`);
    assert.equal(typeof value, 'string', `${file} "${key}" is a string value`);
    assert.ok(value.trim() !== '', `${file} "${key}" is not blank`);
    assert.ok(!value.includes('\\n'), `${file} "${key}" has no literal escape stub`);
  }
  if (!namespaces.has(namespace)) namespaces.set(namespace, new Map());
  namespaces.get(namespace).set(locale, raw);
}

assert.ok(namespaces.has('chrome'), 'src/i18n/dictionaries ships the shared chrome namespace');

const checkedLocales = [];
for (const [namespace, dictionaries] of namespaces) {
  const source = dictionaries.get(SOURCE_LOCALE);
  assert.ok(source, `${namespace} namespace ships an en source dictionary`);
  const sourceKeys = Object.keys(source);
  assert.ok(sourceKeys.length >= 20, `${SOURCE_LOCALE}.${namespace}.json covers a meaningful chrome surface`);

  for (const [locale, dictionary] of dictionaries) {
    if (locale === SOURCE_LOCALE) continue;
    checkedLocales.push(`${locale}.${namespace}`);
    const localeKeys = Object.keys(dictionary);
    const missing = missingFrom(localeKeys, sourceKeys);
    const extra = missingFrom(sourceKeys, localeKeys);
    assert.deepEqual(missing, [], `${locale}.${namespace}.json has no missing keys (absent from en.${namespace}.json)`);
    assert.deepEqual(extra, [], `${locale}.${namespace}.json has no extra keys (missing from en.${namespace}.json)`);
    assert.deepEqual(localeKeys.sort(), [...sourceKeys].sort(), `${locale}.${namespace}.json key order-independent parity`);

    for (const key of sourceKeys) {
      const expected = unique(placeholders(source[key]));
      const actual = unique(placeholders(dictionary[key]));
      assert.deepEqual(actual, expected, `${locale}.${namespace}.json "${key}" keeps the exact {placeholder} tokens`);
    }
  }
}
assert.ok(checkedLocales.length >= 1, 'at least one translated chrome dictionary is checked against English');

// Placeholder parity is the only structural rule; copy quality is handled by
// review. Guard a few high-traffic strings so a blank or accidental English
// passthrough in the Spanish pilot is caught here rather than in a browser run.
const spanish = namespaces.get('chrome').get('es');
const english = namespaces.get('chrome').get(SOURCE_LOCALE);
for (const key of ['nav.home', 'footer.languageLabel', 'arcade.fullscreen.short', 'consent.accept', 'filters.clear']) {
  assert.ok(spanish[key].trim() !== '', `es.chrome.json "${key}" is present`);
  assert.notEqual(spanish[key], english[key], `es.chrome.json "${key}" is translated, not an English copy`);
}

// Every routed page and shared chrome component must render through `useT`.
// A hard-coded English label added to one of these files would ship untranslated
// in every locale while still passing key parity, so the guard below requires a
// `useT()` import in each file. Adding a new component to this list is the
// deliberate act; removing one needs a written reason.
const CHROME_SOURCES = [
  'src/modules/experiences/ExperienceStage.tsx',
  'src/components/HomeDiscovery.tsx',
  'src/components/Brand.tsx',
  'src/components/ConsentBanner.tsx',
  'src/components/LanguageSelector.tsx',
  'src/components/Primitives.tsx',
  'src/components/SearchDialog.tsx',
  'src/components/SiteFooter.tsx',
  'src/components/SiteHeader.tsx',
  'src/modules/arcade/ArcadeGameStage.tsx',
  'src/modules/arcade/GameFullscreen.tsx',
  'src/modules/tools/StorageInspector.tsx',
  'src/pages/DiscoverPage.tsx',
  'src/pages/SearchPage.tsx',
  'src/templates/SectionLandingTemplate.tsx',
];
for (const sourcePath of CHROME_SOURCES) {
  const source = await readFile(path.join(root, sourcePath), 'utf8');
  assert.ok(
    /import \{[^}]*useT[^}]*\} from '(?:\.\.\/)+i18n\/useT'/u.test(source) && source.includes('useT()'),
    `${sourcePath} renders shared chrome through useT() so every locale sees the dictionary`,
  );
}

// The storage key, default language, and <html lang> bootstrap live in three
// places that must agree: the typed config, the inline head script, and the
// hook. Drift here is invisible until a visitor with a saved choice loads a page.
const indexHtml = await readFile(path.join(root, 'index.html'), 'utf8');
assert.ok(indexHtml.includes("localStorage.getItem('nocharge-locale')"), 'the inline head bootstrap reads the same storage key');
assert.ok(indexHtml.includes("const locales = { en: 'en', es: 'es', 'zh-hans': 'zh-Hans', zh: 'zh-Hans', ko: 'ko', 'pt-br': 'pt-BR', pt: 'pt-BR', hi: 'hi', ru: 'ru', it: 'it' };"), 'the inline head bootstrap knows the supported locales');
assert.ok(!/navigator\.languages?\b/iu.test(indexHtml), 'the head bootstrap never sniffs navigator.language(s)');
// The only `Accept-Language` occurrence allowed in the template is the comment
// that documents the no-sniffing rule; any call site would need real code.
const acceptLanguageUses = indexHtml.split('\n').filter((line) => /accept-language/iu.test(line) && !line.trim().startsWith('//'));
assert.deepEqual(acceptLanguageUses, [], 'the head bootstrap never reads Accept-Language');

// Runtime contract through Vite so the test exercises the module the app ships.
const vite = await createServer({
  configFile: path.join(root, 'vite.config.ts'),
  root,
  server: { middlewareMode: true },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  logLevel: 'error',
});
try {
  const config = await vite.ssrLoadModule('/src/i18n/config.ts');
  const translate = await vite.ssrLoadModule('/src/i18n/t.ts');
  const { t, tn, lookupTemplate, candidateTags } = translate;

  assert.equal(config.DEFAULT_LOCALE, 'en', 'the default locale stays en');
  assert.equal(config.FALLBACK_LOCALE, 'en', 'the fallback locale stays en');
  assert.equal(config.LOCALE_STORAGE_KEY, 'nocharge-locale', 'the new storage key is exactly nocharge-locale');
  assert.deepEqual([...config.SUPPORTED_LOCALES], ['en', 'es', 'zh-Hans', 'ko', 'pt-BR', 'hi', 'ru', 'it'], 'all eight interface locales are registered');
  assert.deepEqual(config.localeChain('es-MX'), ['es-mx', 'es', 'en'], 'exact → base → en chain');
  assert.deepEqual(config.localeChain('tr_TR.UTF-8'), ['tr-tr', 'tr', 'en'], 'POSIX build locales normalize to a tag chain');
  assert.deepEqual(config.localeChain(''), ['en'], 'unusable input resolves straight to en');
  assert.equal(config.resolveSupportedLocale('es-MX'), 'es', 'a regional Spanish tag resolves to the es dictionary');
  assert.equal(config.resolveSupportedLocale('pt'), 'pt-BR', 'base Portuguese uses Brazilian Portuguese');
  assert.equal(config.resolveSupportedLocale('pt-PT'), 'pt-BR', 'Portuguese regions fall back to the supported base');
  assert.equal(config.resolveSupportedLocale('hi-IN'), 'hi', 'Hindi regions resolve to Hindi');
  for (const [tag, locale] of [['ru-RU', 'ru'], ['ru-KZ', 'ru'], ['it-IT', 'it'], ['it-CH', 'it']]) {
    assert.equal(config.resolveSupportedLocale(tag), locale);
    assert.equal(config.localizePath('/tools/', locale), `/${locale}/tools/`);
  }
  assert.equal(t('ru', 'nav.home'), 'Главная');
  assert.equal(t('it', 'nav.tools'), 'Strumenti');
  assert.equal(t('ru', 'hud.state.ready', undefined, { namespace: 'tools' }), 'Готово');
  assert.equal(t('it', 'hud.state.ready', undefined, { namespace: 'tools' }), 'Pronto');
  assert.equal(config.localizePath('/tools/', 'pt-BR'), '/pt-BR/tools/');
  assert.deepEqual(config.stripLocalePrefix('/hi/tools/'), { locale: 'hi', basePath: '/tools/' });
  assert.equal(config.resolveSupportedLocale('de-DE'), null, 'an unsupported language has no dictionary');

  assert.equal(t('es', 'nav.home'), 'Inicio', 'es resolves through its own dictionary');
  assert.equal(t('es-MX', 'nav.home'), 'Inicio', 'es-MX falls back to base es first');
  assert.equal(t('pt-BR', 'nav.home'), 'Início', 'mixed-case locale ids use their registered dictionary');
  assert.equal(t('pt', 'nav.home'), 'Início', 'Portuguese base alias reaches the Brazilian dictionary');
  assert.equal(t('hi-IN', 'nav.home'), 'होम', 'Hindi regions use the Hindi dictionary');
  assert.equal(t('pt-BR', 'hud.state.ready', undefined, { namespace: 'tools' }), 'Pronto');
  assert.equal(t('hi', 'hud.state.ready', undefined, { namespace: 'tools' }), 'तैयार');
  assert.equal(t('de-DE', 'nav.home'), 'Home', 'an unsupported locale resolves to en');
  assert.equal(t('es', 'does.not.exist'), 'does.not.exist', 'a missing key resolves to the key, never a blank string');
  assert.equal(t('es', 'header.search.empty', { query: 'x' }).includes('x'), true, 'interpolation fills a single placeholder');
  assert.equal(t('en', 'arcade.stageLabel', { title: 'Sudoku' }), 'Sudoku stage', 'en interpolation keeps the English shape');
  assert.equal(tn('en', 'catalog.count.entries', 1), '1 published entry', 'en _one plural form');
  assert.equal(tn('en', 'catalog.count.entries', 3), '3 published entries', 'en _other plural form');
  assert.equal(tn('es', 'catalog.count.entries', 3), '3 entradas publicadas', 'es plural form resolves');
  assert.equal(t('en', 'footer.description', { description: '{nav.home}' }), lookupTemplate('en', 'footer.description'), 'single-pass interpolation never re-scans inserted values');
  assert.deepEqual(candidateTags('es-MX'), ['es-mx', 'es', 'en'], 'candidate dictionaries end at en');

  // A stored `nocharge-locale` value that is unsupported must not change the
  // interface; config resolves it to null rather than guessing a language.
  assert.equal(config.isSupportedLocale('es'), true, 'es is a supported locale id');
  assert.equal(config.isSupportedLocale('es-MX'), false, 'regional tags are resolved, not stored as locale ids');
  assert.equal(config.getLocaleDefinition('es').tag, 'es', 'es writes lang="es" to the document');
} finally {
  await vite.close();
}

console.log(`Chrome dictionary parity passed (${files.length} files; checked ${checkedLocales.join(', ')} against ${SOURCE_LOCALE}; ${CHROME_SOURCES.length} chrome sources use useT).`);
