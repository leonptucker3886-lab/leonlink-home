#!/usr/bin/env node
/* Build offline ZIP downloads for every non-casino game card on /lobby/.
   Reads the cards from lobby/index.html, bundles each game (HTML + referenced
   local assets, or fetched external assets), rewrites URLs to relative paths,
   and writes downloads/games/<slug>.zip with index.html at the zip root.

   Usage: node scripts/build-game-downloads.mjs
   Needs: Node 18+, the `zip` and `unzip` binaries. No npm dependencies. */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOBBY = path.join(ROOT, 'lobby', 'index.html');
const OUT_DIR = path.join(ROOT, 'downloads', 'games');
const TMP_ROOT = path.join(os.tmpdir(), 'll-game-downloads-build');
const SITE_HOSTS = new Set(['www.leonlink.net', 'leonlink.net']);

/* Asset extensions we follow when bundling. HTML pages are NOT followed: links
   to other pages stay as normal links (the game itself is the entry HTML). */
const ASSET_EXTS = /\.(?:css|js|mjs|json|webmanifest|png|jpe?g|gif|webp|avif|svg|ico|bmp|mp3|ogg|wav|m4a|aac|flac|mp4|webm|mov|woff2?|ttf|otf|eot|wasm|glb|gltf|bin|xml|txt|csv|pdf|zip)$/i;
const TEXT_EXTS = new Set(['.html', '.htm', '.css', '.js', '.mjs', '.json', '.webmanifest', '.svg', '.txt', '.xml']);
const SKIP_EXTS = new Set(['.md']);

const SLUG_OVERRIDE = {
  'https://threadglow.vercel.app': 'threadglow',
  'https://sugar-fiends-holiday-2026.vercel.app': 'mushroom-pop',
  'https://loudspeaker-gold.vercel.app/source/neon-flush/pp.html': 'neon-flush',
  'https://ashfall.leonlink.net/': 'ashfall'
};

/* One pass over every URL-ish token in HTML, CSS, JSON and JS:
   1. url(...) in CSS/SVG/inline styles (quoted or bare)
   2. src=/href=/poster=/data-src= attributes (quoted or bare)
   3. double-quoted, single-quoted and template strings (JS/JSON values)
   Quoted alternatives allow spaces so closing quotes always pair with the
   right opening quote even in prose strings like JSON descriptions. */
const REF_RE = /url\(\s*(?:"([^"\n]*)"|'([^'\n]*)'|([^)'"\s]+))\s*\)|(?:src|href|poster|data-src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+))|"([^"\n]{0,400})"|'([^'\n]{0,400})'|`([^`\n]{0,400})`/g;

function isText(filePath) {
  return TEXT_EXTS.has(path.posix.extname(filePath).toLowerCase());
}

function splitSuffix(raw) {
  const m = raw.match(/^([^?#]*)([?#][\s\S]*)?$/);
  return { pathPart: m ? m[1] : raw, suffix: m && m[2] ? m[2] : '' };
}

function collectRefs(text) {
  const out = new Set();
  REF_RE.lastIndex = 0;
  let m;
  while ((m = REF_RE.exec(text))) {
    for (let i = 1; i <= 9; i++) {
      if (m[i] !== undefined) {
        if (m[i]) out.add(m[i]);
        break;
      }
    }
  }
  return out;
}

/* Replace each resolved URL once, keeping the exact delimiters/quotes. */
function rewriteText(text, resolve) {
  REF_RE.lastIndex = 0;
  return text.replace(REF_RE, (full, ...groups) => {
    const gi = groups.slice(0, 9).findIndex((g) => g !== undefined);
    if (gi < 0) return full;
    const url = groups[gi];
    if (!url) return full;
    let start, end;
    if (gi <= 2) {
      // url(...) — quoted (gi 0/1) or bare (gi 2)
      let pos = full.indexOf('(') + 1;
      while (pos < full.length && /\s/.test(full[pos])) pos++;
      if (gi === 0 || gi === 1) pos++;
      start = pos;
      end = pos + url.length;
    } else if (gi <= 5) {
      // src=/href=/poster=/data-src= attribute — quoted (gi 3/4) or bare (gi 5)
      let pos = full.indexOf('=') + 1;
      while (pos < full.length && /\s/.test(full[pos])) pos++;
      if (gi === 3 || gi === 4) pos++;
      start = pos;
      end = pos + url.length;
    } else {
      // quoted string or template literal (gi 6/7/8)
      start = 1;
      end = 1 + url.length;
    }
    if (start < 0 || end > full.length || full.slice(start, end) !== url) return full;
    const next = resolve(url);
    if (!next && next !== '') return full;
    return full.slice(0, start) + next + full.slice(end);
  });
}

function posixRel(fromZipPath, targetZipPath) {
  const rel = path.posix.relative(path.posix.dirname(fromZipPath), targetZipPath);
  if (!rel) return path.posix.basename(targetZipPath);
  return rel;
}

function slugFromHref(href) {
  if (SLUG_OVERRIDE[href]) return SLUG_OVERRIDE[href];
  let pathname;
  try {
    const u = new URL(href, 'https://www.leonlink.net');
    pathname = u.pathname;
  } catch {
    pathname = href;
  }
  const trimmed = pathname.replace(/\/+$/, '');
  const base = trimmed.split('/').pop() || 'game';
  return base.replace(/\.(?:html?|php)$/i, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase();
}

function parseCards() {
  const html = fs.readFileSync(LOBBY, 'utf8');
  const cards = [];
  const re = /<a\b[^>]*class="card[^"]*"[^>]*>[\s\S]*?<\/a>/g;
  let m;
  while ((m = re.exec(html))) {
    const block = m[0];
    const openTag = block.slice(0, block.indexOf('>') + 1);
    const cat = (openTag.match(/data-cat="([^"]*)"/) || [])[1] || '';
    const href = (openTag.match(/href="([^"]*)"/) || [])[1];
    const title = ((block.match(/<b>([\s\S]*?)<\/b>/) || [])[1] || '').replace(/<[^>]+>/g, '').trim();
    if (href) cards.push({ cat, href, title });
  }
  return cards;
}

function isSameSiteAbsolute(href) {
  if (!/^https?:\/\//i.test(href)) return false;
  try {
    return SITE_HOSTS.has(new URL(href).hostname);
  } catch {
    return false;
  }
}

function normalizeLocalPath(pathname) {
  let p = pathname;
  if (!p.startsWith('/')) p = '/' + p;
  return path.posix.normalize(p);
}

/* ---------------- local bundling ---------------- */

function bundleLocal(href) {
  let pathname;
  if (/^https?:\/\//i.test(href)) pathname = new URL(href).pathname;
  else pathname = href;
  let entrySite = normalizeLocalPath(pathname);
  const isFolder = entrySite.endsWith('/');
  if (isFolder) entrySite += 'index.html';

  const entryAbs = path.join(ROOT, entrySite);
  if (!fs.existsSync(entryAbs) || !fs.statSync(entryAbs).isFile()) {
    throw new Error(`Entry file missing for ${href}: ${entrySite}`);
  }

  const bundle = new Map(); // zipPath -> Buffer|string
  const queued = new Set();
  const queue = [];
  const missing = new Set();
  const dirCache = new Map();

  const targetZip = (sitePath) => sitePath.replace(/^\/+/, '');

  function addLocalFile(sitePath) {
    const clean = normalizeLocalPath(sitePath);
    if (!clean.startsWith('/')) return false;
    if (/^\/(?:\.git|node_modules|out|downloads|scripts|docs)(?:\/|$)/.test(clean)) return false;
    if (SKIP_EXTS.has(path.posix.extname(clean).toLowerCase())) return false;
    const abs = path.join(ROOT, clean);
    if (!abs.startsWith(ROOT + path.sep)) return false;
    let st;
    try { st = fs.statSync(abs); } catch { return false; }
    if (!st.isFile()) return false;
    const zpath = targetZip(clean);
    if (bundle.has(zpath) || queued.has(zpath)) return true;
    if (isText(clean)) {
      queued.add(zpath);
      queue.push({ srcSite: clean, zipPath: zpath });
    } else {
      bundle.set(zpath, fs.readFileSync(abs));
    }
    return true;
  }

  function walkFolder(dirAbs, relDir) {
    let entries;
    try { entries = fs.readdirSync(dirAbs, { withFileTypes: true }); } catch { return; }
    for (const ent of entries) {
      if (ent.name.startsWith('.')) continue;
      const childAbs = path.join(dirAbs, ent.name);
      const childRel = relDir ? relDir + '/' + ent.name : ent.name;
      if (ent.isDirectory()) {
        if (ent.name === 'node_modules') continue;
        walkFolder(childAbs, childRel);
      } else if (ent.isFile()) {
        if (SKIP_EXTS.has(path.posix.extname(ent.name).toLowerCase())) continue;
        addLocalFile('/' + childRel);
      }
    }
  }

  // Folder games: ship the whole game folder (assets, data files, art, etc.).
  if (isFolder) {
    const folderRel = entrySite.replace(/^\/+/, '').replace(/\/index\.html$/, '');
    walkFolder(path.join(ROOT, folderRel), folderRel);
  }

  // Rewrite the entry HTML to index.html at the zip root.
  queued.add('index.html');
  queue.push({ srcSite: entrySite, zipPath: 'index.html', entry: true });

  /* JS often builds asset URLs from a folder prefix: "/img/sun-n-fun/" + name.
     When a quoted string is a real asset directory (no index.html pages),
     include that folder and rewrite the prefix so the concatenation works. */
  function addLocalDir(siteDir) {
    if (dirCache.has(siteDir)) return dirCache.get(siteDir);
    const segs = siteDir.split('/').filter(Boolean);
    if (segs.length < 2) { dirCache.set(siteDir, false); return false; }
    if (/^\/(?:\.git|node_modules|out|downloads|scripts|docs)(?:\/|$)/.test(siteDir)) { dirCache.set(siteDir, false); return false; }
    const absDir = path.join(ROOT, siteDir);
    if (!absDir.startsWith(ROOT + path.sep)) { dirCache.set(siteDir, false); return false; }
    let st;
    try { st = fs.statSync(absDir); } catch { dirCache.set(siteDir, false); return false; }
    if (!st.isDirectory()) { dirCache.set(siteDir, false); return false; }
    if (fs.existsSync(path.join(absDir, 'index.html'))) { dirCache.set(siteDir, false); return false; }
    const collected = [];
    let hasHtml = false;
    const collect = (dirAbs, relDir) => {
      let entries;
      try { entries = fs.readdirSync(dirAbs, { withFileTypes: true }); } catch { return; }
      for (const ent of entries) {
        if (ent.name.startsWith('.')) continue;
        const childAbs = path.join(dirAbs, ent.name);
        const childRel = relDir ? relDir + '/' + ent.name : ent.name;
        if (ent.isDirectory()) collect(childAbs, childRel);
        else if (ent.isFile()) {
          if (/\.html?$/i.test(ent.name)) { hasHtml = true; continue; }
          if (SKIP_EXTS.has(path.posix.extname(ent.name).toLowerCase())) continue;
          collected.push('/' + childRel);
        }
      }
    };
    collect(absDir, siteDir.replace(/^\/+|\/+$/g, ''));
    if (hasHtml) { dirCache.set(siteDir, false); return false; }
    for (const sitePath of collected) addLocalFile(sitePath);
    dirCache.set(siteDir, true);
    return true;
  }

  function resolveLocal(raw, from) {
    if (!raw) return null;
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(raw)) return null;
    const { pathPart, suffix } = splitSuffix(raw);
    if (!pathPart) return null;
    let decoded;
    try { decoded = decodeURIComponent(pathPart); } catch { decoded = pathPart; }

    // Directory prefix (asset folder concatenated with a filename at runtime).
    if (decoded.endsWith('/')) {
      let dirSite;
      if (decoded.startsWith('/')) dirSite = path.posix.normalize(decoded);
      else dirSite = path.posix.normalize(path.posix.join(path.posix.dirname(from.srcSite), decoded));
      if (!dirSite.endsWith('/')) dirSite += '/';
      if (!dirSite.startsWith('/')) return null;
      if (!addLocalDir(dirSite)) return null;
      const relDir = path.posix.relative(path.posix.dirname(from.zipPath), dirSite.replace(/^\/+|\/+$/g, ''));
      return (relDir ? relDir + '/' : '') + suffix;
    }

    const baseName = decoded.split('/').pop() || '';
    if (baseName.startsWith('.') || !ASSET_EXTS.test(baseName)) return null;
    let site;
    if (decoded.startsWith('/')) {
      site = path.posix.normalize(decoded);
    } else {
      site = path.posix.normalize(path.posix.join(path.posix.dirname(from.srcSite), decoded));
    }
    if (!site.startsWith('/')) return null;
    if (!addLocalFile(site)) {
      // Only warn about clearly-local game asset paths; dynamic strings that
      // happen to end in an extension are common and harmless.
      if (raw.startsWith('/') && !raw.includes('${') && /^\/(?:games|arcadeline|img|css|js|assets|audio|sounds|fonts)\//.test(site)) missing.add(site);
      return null;
    }
    const rel = posixRel(from.zipPath, targetZip(site));
    return rel + suffix;
  }

  while (queue.length) {
    const item = queue.shift();
    const abs = path.join(ROOT, item.srcSite);
    const text = fs.readFileSync(abs, 'utf8');
    const out = rewriteText(text, (raw) => resolveLocal(raw, item));
    bundle.set(item.zipPath, out);
  }

  // Ensure the entry index.html was produced.
  if (!bundle.has('index.html')) throw new Error(`No index.html produced for ${href}`);

  return { bundle, missing: [...missing] };
}

/* ---------------- external bundling ---------------- */

async function fetchBuffer(url) {
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        redirect: 'follow',
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; LeonLinkGameDownloadBuilder/1.0)' },
        signal: AbortSignal.timeout(45000)
      });
      if (!res.ok) return { ok: false, status: res.status, url: res.url };
      const ab = await res.arrayBuffer();
      return { ok: true, buf: Buffer.from(ab), url: res.url };
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
    }
  }
  return { ok: false, error: lastErr, url };
}

async function bundleExternal(href) {
  const first = await fetchBuffer(href);
  if (!first.ok) throw new Error(`Could not fetch ${href}: ${first.error || first.status}`);
  const origin = new URL(first.url || href).origin;

  const bundle = new Map();
  const jobs = [{ url: first.url || href, zipPath: 'index.html', buf: first.buf }];
  const targetByKey = new Map(); // origin+pathname -> zipPath
  const failedKeys = new Set();
  const warnings = [];

  function extZipPath(u) {
    const p = decodeURIComponent(u.pathname).replace(/^\/+/, '');
    if (u.origin === origin) return p || 'index.html';
    return '_ext/' + u.hostname + '/' + (p || 'index.html');
  }
  function keyFor(u) {
    return u.origin + u.pathname;
  }

  async function rewriteExternal(text, baseUrl, fromZipPath) {
    const raws = collectRefs(text);
    if (!raws.size) return text;
    const map = new Map();

    for (const raw of raws) {
      if (map.has(raw)) continue;
      if (!raw || /^(?:data|blob|mailto|tel|javascript|about):/i.test(raw) || raw.startsWith('#')) {
        map.set(raw, null);
        continue;
      }
      let u;
      try { u = new URL(raw, baseUrl); } catch { map.set(raw, null); continue; }
      if (!/^https?:$/i.test(u.protocol)) { map.set(raw, null); continue; }
      const sameOrigin = u.origin === origin;
      const sharedHost = SITE_HOSTS.has(u.hostname);
      if (!sameOrigin && !sharedHost) { map.set(raw, null); continue; }
      const { pathPart, suffix } = splitSuffix(raw);
      const baseName = pathPart.split('/').pop() || '';
      if (baseName.startsWith('.') || !ASSET_EXTS.test(baseName)) { map.set(raw, null); continue; }

      const key = keyFor(u);
      let targetZip = targetByKey.get(key);
      if (!targetZip) {
        targetZip = extZipPath(u);
        targetByKey.set(key, targetZip);
        const res = await fetchBuffer(u.href);
        if (!res.ok) {
          failedKeys.add(key);
          warnings.push(`could not fetch ${u.href} (${res.error ? res.error.message || res.error : res.status})`);
        } else {
          jobs.push({ url: res.url || u.href, zipPath: targetZip, buf: res.buf });
        }
      }
      if (failedKeys.has(key)) { map.set(raw, null); continue; }
      map.set(raw, posixRel(fromZipPath, targetZip) + suffix);
    }

    return rewriteText(text, (raw) => (map.has(raw) ? map.get(raw) : null));
  }

  while (jobs.length) {
    const job = jobs.shift();
    let effectiveUrl = job.url;
    if (!/^https?:\/\//i.test(effectiveUrl)) effectiveUrl = new URL(effectiveUrl, origin).href;
    if (isText(job.zipPath) || isText(new URL(effectiveUrl).pathname)) {
      const text = job.buf.toString('utf8');
      const out = await rewriteExternal(text, effectiveUrl, job.zipPath);
      bundle.set(job.zipPath, out);
    } else {
      bundle.set(job.zipPath, job.buf);
    }
  }

  if (!bundle.has('index.html')) throw new Error(`No index.html produced for ${href}`);
  return { bundle, missing: [], warnings };
}

/* ---------------- zip + verification ---------------- */

function writeZip(slug, bundle) {
  const stage = path.join(TMP_ROOT, slug);
  fs.rmSync(stage, { recursive: true, force: true });
  fs.mkdirSync(stage, { recursive: true });
  for (const [zpath, data] of bundle) {
    const clean = path.posix.normalize(zpath).replace(/^(\.\.\/)+/, '');
    if (clean.startsWith('/') || clean.includes('..')) continue;
    const out = path.join(stage, clean);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, data);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const zipPath = path.join(OUT_DIR, slug + '.zip');
  fs.rmSync(zipPath, { force: true });
  execFileSync('zip', ['-q', '-r', '-X', '-9', zipPath, '.'], { cwd: stage });
  fs.rmSync(stage, { recursive: true, force: true });
  return zipPath;
}

function verifyZip(zipPath) {
  const names = execFileSync('unzip', ['-Z1', zipPath], { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean);
  return {
    hasIndex: names.includes('index.html'),
    count: names.length,
    names
  };
}

async function main() {
  fs.rmSync(TMP_ROOT, { recursive: true, force: true });
  const allCards = parseCards();
  const games = allCards.filter((c) => c.cat !== 'casino');
  const seenSlugs = new Map();
  const results = [];
  let totalBytes = 0;
  let failures = 0;

  console.log(`Found ${allCards.length} cards, ${games.length} non-casino games.`);

  for (const card of games) {
    let slug = slugFromHref(card.href);
    if (seenSlugs.has(slug)) {
      slug += '-' + (seenSlugs.get(slug) + 1);
    }
    seenSlugs.set(slugFromHref(card.href), (seenSlugs.get(slugFromHref(card.href)) || 0) + 1);

    const external = /^https?:\/\//i.test(card.href) && !isSameSiteAbsolute(card.href);
    try {
      const built = external ? await bundleExternal(card.href) : bundleLocal(card.href);
      const zipPath = writeZip(slug, built.bundle);
      const check = verifyZip(zipPath);
      if (!check.hasIndex) throw new Error('zip is missing index.html at root');
      const bytes = fs.statSync(zipPath).size;
      totalBytes += bytes;
      results.push({ title: card.title, href: card.href, slug, bytes, files: check.count, external, missing: built.missing, warnings: built.warnings });
      console.log(`OK  ${slug}.zip  ${(bytes / 1024).toFixed(0)} KB  ${check.count} files  <- ${card.href}`);
      if (built.missing && built.missing.length) {
        console.log(`    missing local refs: ${built.missing.slice(0, 8).join(', ')}${built.missing.length > 8 ? ' …' : ''}`);
      }
      if (built.warnings && built.warnings.length) {
        for (const w of built.warnings.slice(0, 6)) console.log(`    warn: ${w}`);
      }
    } catch (e) {
      failures++;
      console.error(`FAIL ${slug} <- ${card.href}: ${e.message || e}`);
    }
  }

  // Verify every non-casino card has a mapping entry in the lobby page.
  const lobbyHtml = fs.readFileSync(LOBBY, 'utf8');
  const missingMap = [];
  for (const r of results) {
    if (!lobbyHtml.includes(JSON.stringify(r.href)) || !lobbyHtml.includes('/downloads/games/' + r.slug + '.zip')) {
      missingMap.push(r.href);
    }
  }
  if (missingMap.length) console.error('Cards missing DL_MAP entry in lobby/index.html:\n  ' + missingMap.join('\n  '));

  console.log(`\nBuilt ${results.length} zips, total ${(totalBytes / 1024 / 1024).toFixed(1)} MB.`);
  if (failures) {
    console.error(`${failures} game(s) failed.`);
    process.exitCode = 1;
  }
  if (missingMap.length) process.exitCode = 1;

  // Emit the exact DL_MAP object for the lobby script.
  console.log('\nDL_MAP =');
  console.log('{');
  for (const r of results) {
    console.log(`  ${JSON.stringify(r.href)}: "/downloads/games/${r.slug}.zip",`);
  }
  console.log('}');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
