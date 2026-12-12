#!/usr/bin/env node
// Builds the defence tool's static pages (source/coachinglab/lentislabra/puolustus/).
// The assets live in one folder named by a hash of their content, because the CDN caches
// JS and CSS for days: a change gets a new folder name and so new URLs. This script
//   1. finds the asset folder (the one subfolder that has app.js),
//   2. renames it to the first 10 hex digits of the SHA-1 of its files,
//   3. writes one index.html per route, each pointing at that folder.
// Run from the repo root or anywhere: node coachinglab/tools/puolustus-pages.mjs
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, renameSync, writeFileSync, mkdirSync, existsSync, statSync, rmSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../source/coachinglab/lentislabra/puolustus');
const BASE = '/coachinglab/lentislabra/puolustus/';
const situations = ['lukeva-perus', 'lukeva-etupassari', 'lukeva-takapassari', 'hyokkays-4', 'hyokkays-2', 'hyokkays-3', 'rikkonainen-4', 'rikkonainen-2', 'takakentta-1', 'takakentta-6', 'satanen', 'nopea-4', 'takakentta-1-ehja', 'takakentta-6-ehja'];
const roles = ['passari', 'hakkuri', 'keskipelaaja', 'yleispelaaja', 'libero'];
const ROUTES = ['', 'miksi', ...situations.map((s) => `miksi/${s}`), 'missa', ...roles.map((r) => `missa/${r}`)];

const files = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });
const assetDir = readdirSync(ROOT).find((d) => existsSync(join(ROOT, d, 'app.js')));
if (!assetDir) throw new Error(`no asset folder with app.js under ${ROOT}`);
const sha = createHash('sha1');
for (const f of files(join(ROOT, assetDir)).sort()) { sha.update(relative(join(ROOT, assetDir), f)); sha.update(readFileSync(f)); }
const hash = sha.digest('hex').slice(0, 10);
if (hash !== assetDir) renameSync(join(ROOT, assetDir), join(ROOT, hash));

const A = `${BASE}${hash}/`;
// The title is the tool's name (copy.js APP_NAME).
const page = `<!doctype html>
<html lang="fi">
<head>
<meta charset="utf-8">
<meta name="app-base" content="${BASE}">
<meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f0f2f7" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0e1424" media="(prefers-color-scheme: dark)">
<title>Puolustus</title>
<link rel="icon" href="data:,">
<link rel="preload" href="${A}fonts/b/Archivo.woff" as="font" type="font/woff" crossorigin>
<link rel="stylesheet" href="${A}directions/b/tokens.css">
<link rel="stylesheet" href="${A}app.css">
<script defer data-cfasync="false" src="https://umami.monitoring.koivupiilo.fi/script.js" data-website-id="93d749fa-bc76-4365-8093-b1f7c01fbfe9" data-domains="jlaine.net"></script>
</head>
<body>
<div id="app"></div>
<noscript>Tämä harjoitus tarvitsee JavaScriptin.</noscript>
<script type="module" src="${A}app.js"></script>
</body>
</html>
`;
// stale route pages from an earlier build go first (every index.html outside the asset folder)
for (const f of files(ROOT)) if (f.endsWith('index.html') && !f.includes(`/${hash}/`)) rmSync(f);
for (const r of ROUTES) {
  const dir = join(ROOT, r);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), page);
}
console.log(`${hash}: ${ROUTES.length} pages`);
