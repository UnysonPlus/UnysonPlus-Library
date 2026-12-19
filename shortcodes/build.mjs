#!/usr/bin/env node
/**
 * UnysonPlus Shortcodes Library — catalog builder.
 *
 * For every shortcode folder here that carries a `library.json`, this:
 *   1. builds a spec-valid `<slug>/<slug>.zip` payload with Windows bsdtar (forward-slash
 *      paths — NEVER PowerShell Compress-Archive), containing the runtime files with the
 *      slug folder at the zip root (so it extracts to .../shortcodes/shortcodes/<slug>/),
 *      excluding what a site does not need (thumb.*, AGENTS.md, static/js/src, the zip itself).
 *      library.json goes in: the site reads what the element requires from it;
 *   2. computes the payload sha256 + verifies 0 backslash entries;
 *   3. assembles `catalog-2.json` (every element: what the in-admin Shortcodes Library reads) and
 *      `catalog.json` (the same without the elements that need an extension: Shortcodes extension
 *      1.16.74 and older read this one, and cannot check that the extension is there).
 *
 * library.json: title, description, category, version, min_core, author, and
 *   "requires": { "extensions": { "animation-engine": "1.6.24" }, "shortcodes": [ "hanging-badge" ] }
 * and "sample": the full public address of a page that shows the element working (optional).
 * The element's group in the page builder is read from its config.php ('tab').
 *
 * Run:  node build.mjs [slug …]     rebuilds only those zips (bump their version first) and the catalogs
 *       node build.mjs --packs <animation-engine folder>   also writes moved-elements/<slug>.pack for the
 *                                                          elements that moved out of that extension
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync, statSync, renameSync, existsSync, rmSync, mkdirSync, mkdtempSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const DIR = dirname(fileURLToPath(import.meta.url));
const TAR = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');
const BASE_URL = 'https://raw.githubusercontent.com/UnysonPlus/UnysonPlus-Library/master/shortcodes/';

const isDir = (p) => { try { return statSync(p).isDirectory(); } catch { return false; } };
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

const slugs = readdirSync(DIR).filter((s) => isDir(join(DIR, s)) && existsSync(join(DIR, s, 'library.json')));
const args = process.argv.slice(2);
const packs = args.includes('--packs') ? args[args.indexOf('--packs') + 1] : '';
const only = args.filter((a, i) => a !== '--packs' && args[i - 1] !== '--packs');
if (!slugs.length) { console.error('No shortcode folders with library.json found.'); process.exit(1); }

const catalog = { version: 2, base_url: BASE_URL, generated: '', shortcodes: {} };

for (const slug of slugs) {
  const meta = JSON.parse(readFileSync(join(DIR, slug, 'library.json'), 'utf8'));
  const zipName = `${slug}.zip`;
  const tmpZip = join(DIR, `.${slug}.build.zip`);   // build outside the slug dir (no self-inclusion)
  const finalZip = join(DIR, slug, zipName);

  // An unchanged element keeps its zip: a new one would have a new checksum under the same version.
  const build = only.length ? only.includes(slug) : !existsSync(finalZip);
  if (build) {
  if (existsSync(tmpZip)) rmSync(tmpZip);
  // bsdtar: -a picks zip from the extension; slug folder at root, catalog-only files excluded.
  execFileSync(TAR, [
    '-a', '-c', '-f', tmpZip,
    '--exclude', `${slug}/thumb.*`,
    '--exclude', `${slug}/AGENTS.md`,
    '--exclude', `${slug}/static/js/src`,
    '--exclude', `${slug}/${zipName}`,
    slug,
  ], { cwd: DIR, stdio: 'pipe' });

  // Verify spec-valid: every entry uses forward slashes (0 backslashes).
  const entries = execFileSync(TAR, ['-tf', tmpZip], { cwd: DIR, encoding: 'utf8' });
  const backslashes = entries.split(/\r?\n/).filter((l) => l.includes('\\')).length;
  if (backslashes > 0) { console.error(`FAIL: ${zipName} has ${backslashes} backslash entries (not spec-valid)`); process.exit(1); }

  if (existsSync(finalZip)) rmSync(finalZip);
  renameSync(tmpZip, finalZip);
  }

  const bytes = readFileSync(finalZip);
  const listing = execFileSync(TAR, ['-tf', finalZip], { cwd: DIR, encoding: 'utf8' });
  const entryCount = listing.split(/\r?\n/).filter((l) => l.trim() && !l.endsWith('/')).length;

  catalog.shortcodes[slug] = {
    slug,
    title: meta.title || slug,
    description: meta.description || '',
    category: meta.category || 'Uncategorized',
    version: meta.version || '1.0.0',
    min_core: meta.min_core || '',
    requires: meta.requires || {},
    tab: (readFileSync(join(DIR, slug, 'config.php'), 'utf8').match(/'tab'\s*=>\s*__\(\s*'([^']+)'/) || [])[1] || '',
    author: meta.author || '',
    ...(meta.sample ? { sample: meta.sample } : {}),
    thumb: `${slug}/thumb.svg`,
    icon: existsSync(join(DIR, slug, 'static/img/page_builder.svg')) ? `${slug}/static/img/page_builder.svg` : '',
    // The drawing itself: GitHub sends .svg files as plain text, which a browser does not show as a picture.
    icon_svg: existsSync(join(DIR, slug, 'static/img/page_builder.svg')) ? readFileSync(join(DIR, slug, 'static/img/page_builder.svg'), 'utf8').trim() : '',
    payload: `${slug}/${zipName}`,
    sha256: sha256(bytes),
    bytes: bytes.length,
  };
  console.log(`  ✓ ${slug}: ${zipName} (${bytes.length} bytes, ${entryCount} files, sha256 ${catalog.shortcodes[slug].sha256.slice(0, 12)}…)`);
}

const write = (name, keep, version) => {
  const list = Object.fromEntries(Object.entries(catalog.shortcodes).filter(([, e]) => keep(e)));
  writeFileSync(join(DIR, name), JSON.stringify({ ...catalog, version, shortcodes: list }, null, 2) + '\n');
  console.log(`Wrote ${name}: ${Object.keys(list).length} shortcode(s).`);
};
write('catalog-2.json', () => true, 2);
write('catalog.json', (e) => !(e.requires.extensions && Object.keys(e.requires.extensions).length), 1);

// The elements an extension used to ship, packed for it to hand over to the sites that use them. The pack is
// the first Library version, stamped like an installed one; it is made once and then left alone.
const MOVED = ['burn-reveal', 'explore-scene', 'hanging-badge', 'hanging-passes', 'line-stop', 'loose-pieces', 'photo-prints',
  'product-builder', 'scroll-counter', 'shade-picker', 'strike-headline', 'travelling-picture'];
if (packs) {
  mkdirSync(join(packs, 'moved-elements'), { recursive: true });
  for (const slug of MOVED) {
    const tmp = mkdtempSync(join(tmpdir(), 'upw-pack-'));
    execFileSync(TAR, ['-xf', join(DIR, slug, `${slug}.zip`), '-C', tmp]);
    writeFileSync(join(tmp, slug, '.upw-version'), catalog.shortcodes[slug].version);
    const out = join(tmp, `${slug}.zip`);
    execFileSync(TAR, ['-a', '-c', '-f', out, slug], { cwd: tmp });
    copyFileSync(out, join(packs, 'moved-elements', `${slug}.pack`));
    rmSync(tmp, { recursive: true });
  }
  console.log(`Wrote ${MOVED.length} packs.`);
}
