#!/usr/bin/env node
// Build the pages for the federation's three principle documents (source/coachinglab/periaatteet/)
// from the knowledge base in periaatteet/: harjoittelu.json, pelaaminen.json, valmennus.json,
// yhteydet.json (cross-links) and lahteet.json (the shared source register).
// The federation's text is in its own fields; the base is a corrected version, and a corrected item
// carries `changed` (the original fields, the date and why). A claim cites the register by id,
// [@wulf2013] or [@a; @b]; each page renders "(Wulf 2013)" inline and a source list of only the
// sources it cites, each linked to its DOI. Our own text lives only under `derived`, and every derived
// item names its source item's id. The pages are an unlinked draft for colleagues' comments:
// noindex, sitemap: false, and nothing on the site links to them.
// Checks: every item has a unique id under its document's prefix; every cross-link end, derived
// source and open question names a known id; a derived item's source is a "miten näkyy" line
// (training) or a point of a coaching principle; every correction keeps its original; every cited id
// is in the register, every register source is cited and has a DOI or URL; no free-text citation is
// left in the text; the pages on disk match what this script would write. Run from coachinglab/:
//   node tools/periaatteet-pages.mjs            write the pages
//   node tools/periaatteet-pages.mjs --check    validate the base and fail on stale pages
//   node tools/periaatteet-pages.mjs --own-text print our own Finnish strings (for fi-lint)
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const KB = join(HERE, '../periaatteet');
const OUT = join(HERE, '../../source/coachinglab/periaatteet');
const BASE = '/coachinglab/periaatteet/';
const json = (f) => JSON.parse(readFileSync(join(KB, f), 'utf8'));
const DOCS = { harjoittelu: json('harjoittelu.json'), pelaaminen: json('pelaaminen.json'), valmennus: json('valmennus.json') };
const LINKS = json('yhteydet.json').links;
const SOURCES = json('lahteet.json').sources;
const PREFIX = { harjoittelu: 'har', pelaaminen: 'pel', valmennus: 'val' };
const TEXT_FIELDS = ['text', 'lead', 'title', 'subtitle', 'motto', 'heading', 'name'];

// Our UI copy (Finnish; checked with the suomen-kieli skill and tools/fi-lint.mjs).
const UI = {
  hubTitle: 'Lentopalloliiton periaatteet',
  hubLede: 'Luonnos kollegoille kommentoitavaksi: Lentopalloliiton kolme periaatedokumenttia ja niiden pohjalta tehty itsearviointi.',
  hubMeta: {
    pelaaminen: 'Yhdeksän pelin osa-aluetta: konsepti, tärkein asia ja näin harjoitellaan',
    harjoittelu: 'Neljä periaatetta: miksi ja miten ne näkyvät harjoittelussa',
    valmennus: 'Ihmiskäsitys, viisi periaatetta ja lähteet',
  },
  saMeta: 'Arvioi, kuinka usein periaatteet näkyvät harjoituksissasi, ja lue, mitä ne sanovat.',
  open: 'Aloita',
  crumb: '‹ Periaatteet',
  contents: 'Sisältö',
  seeAlso: 'Katso myös',
  sources: 'Lähteet',
  footer: 'Luonnos kollegoille kommentoitavaksi. Periaatteet: Suomen Lentopalloliitto.',
  sa: {
    title: 'Itsearviointi',
    lede: 'Arvioi, kuinka usein nämä asiat näkyvät omissa harjoituksissasi. Jokaisen periaatteen jälkeen näet, mitä periaate sanoo ja miksi.',
    privacy: 'Vastauksia ei tallenneta eikä lähetetä minnekään. Ne pysyvät vain tällä sivulla ja häviävät, kun suljet sen.',
    start: 'Aloita',
    stepOf: 'Periaate {i}/{n}',
    question: 'Kuinka usein tämä pitää paikkansa harjoituksissasi?',
    scale: ['Harvoin', 'Joskus', 'Usein', 'Lähes aina'],
    band: ['harvoin', 'joskus', 'usein', 'lähes aina'],
    na: 'Ei koske minua',
    waitHint: 'Vastaa kaikkiin, niin näet, mitä periaate sanoo.',
    revealTitle: 'Mitä periaate sanoo ja miksi',
    source: 'Lähde:',
    readMore: 'Lue koko periaate',
    newTab: '(avautuu uuteen välilehteen)',
    next: 'Seuraava periaate',
    finish: 'Näytä profiili',
    back: 'Edellinen',
    resultTitle: 'Profiilisi',
    resultLede: 'Pylväs näyttää, kuinka usein periaatteen asiat näkyvät harjoituksissasi keskimäärin.',
    lowSummary: 'Nämä periaatteet näkyvät harjoituksissasi keskimäärin harvoin tai joskus:',
    noLow: 'Jokainen periaate näkyy harjoituksissasi keskimäärin vähintään usein.',
    average: 'Keskimäärin {band}',
    lowTag: 'Kehityskohde',
    lowItems: 'Harvoin tai joskus:',
    notRated: 'Ei arvioitu',
    print: 'Tulosta',
    restart: 'Aloita alusta',
    cleared: 'Vastaukset poistettiin.',
    undo: 'Palauta vastaukset',
    sources: 'Lähteet',
    noscript: 'Itsearviointi tarvitsee JavaScriptin.',
  },
};

const errors = [];
// ---- index every item with an id ------------------------------------------------------------
const byId = new Map(); // id -> { doc, item }
const walk = (doc, node, path) => {
  if (Array.isArray(node)) return node.forEach((n, i) => walk(doc, n, `${path}[${i}]`));
  if (!node || typeof node !== 'object') return;
  const hasText = ['text', 'title', 'heading', 'name'].some((k) => typeof node[k] === 'string');
  if (hasText && path !== '' && !node.id) errors.push(`${doc} ${path}: id puuttuu`);
  if (node.id) {
    if (byId.has(node.id)) errors.push(`${doc}: id ${node.id} kahdesti`);
    else byId.set(node.id, { doc, item: node });
    if (!node.id.startsWith(`${PREFIX[doc]}.`) && !node.id.startsWith('ia.') && !node.id.startsWith('q.')) errors.push(`${doc}: id ${node.id} ei ala ${PREFIX[doc]}.`);
  }
  if (node.changed) {
    const { from, date, why } = node.changed;
    if (!from || typeof from !== 'object' || !Object.keys(from).length || !date || !why) errors.push(`${node.id}: changed tarvitsee from-kentät, date ja why`);
    else for (const k of Object.keys(from)) if (!(k in node)) errors.push(`${node.id}: changed.from.${k} ei ole kohdan kenttä`);
  }
  for (const [k, v] of Object.entries(node)) if (k !== 'changed' && k !== 'derived' && v && typeof v === 'object') walk(doc, v, path ? `${path}.${k}` : k);
};
for (const [doc, d] of Object.entries(DOCS)) walk(doc, d, '');

// ---- source register and citations ----------------------------------------------------------
const SRC = new Map();
for (const s of SOURCES) {
  if (SRC.has(s.id) || byId.has(s.id)) errors.push(`lähde ${s.id} kahdesti`);
  SRC.set(s.id, s);
  if (!s.inText || !s.apa) errors.push(`lähde ${s.id}: inText tai apa puuttuu`);
  if (!s.doi && !s.url) errors.push(`lähde ${s.id}: DOI tai URL puuttuu`);
  if (s.changed) {
    const { from, date, why } = s.changed;
    if (!from || typeof from !== 'object' || !Object.keys(from).length || !date || !why) errors.push(`lähde ${s.id}: changed tarvitsee from-kentät, date ja why`);
    else for (const k of Object.keys(from)) if (!(k in s)) errors.push(`lähde ${s.id}: changed.from.${k} ei ole lähteen kenttä`);
  }
}
const CITE_RE = /\[(@[\w-]+(?:;\s*@[\w-]+)*)\]/g;
const citesIn = (t) => [...t.matchAll(CITE_RE)].flatMap((m) => m[1].split(';').map((x) => x.trim().slice(1)));
const citedAnywhere = new Set();
for (const { item } of byId.values()) {
  for (const f of TEXT_FIELDS) {
    if (typeof item[f] !== 'string') continue;
    for (const id of citesIn(item[f])) { citedAnywhere.add(id); if (!SRC.has(id)) errors.push(`${item.id}: viitattua lähdettä ${id} ei ole rekisterissä`); }
    if (/\((?:[^()]*\p{Lu}\p{L}+[^()]*\b(?:19|20)\d{2}[a-z]?)\)/u.test(item[f].replace(CITE_RE, ''))) errors.push(`${item.id}: vapaamuotoinen viite tekstissä (käytä [@id])`);
  }
}
for (const id of SRC.keys()) if (!citedAnywhere.has(id)) errors.push(`lähde ${id}: mikään kohta ei viittaa siihen`);

const unitOf = (id) => id.split('.').slice(0, 2).join('.');
const docOf = (id) => byId.get(id)?.doc;
// ---- cross-links, derived items, open questions ----------------------------------------------
const linkIds = new Set();
for (const l of LINKS) {
  if (linkIds.has(l.id)) errors.push(`linkki ${l.id} kahdesti`);
  linkIds.add(l.id);
  for (const end of [l.a, l.b]) if (!byId.has(end)) errors.push(`linkki ${l.id}: tuntematon id ${end}`);
  if (byId.has(l.a) && byId.has(l.b) && unitOf(l.a) === unitOf(l.b)) errors.push(`linkki ${l.id}: molemmat päät samassa kohdassa`);
}
const SA_SOURCE = /^(har\.p\d\.how\.\d+|val\.p\d\.(k\d+|huom))$/;
const derivedIds = new Set();
for (const [doc, d] of Object.entries(DOCS)) {
  for (const it of d.derived?.selfAssessment ?? []) {
    if (!it.id || !it.text) { errors.push(`${doc}: johdettu kohta ilman id:tä tai tekstiä`); continue; }
    if (derivedIds.has(it.id) || byId.has(it.id)) errors.push(`${it.id}: id kahdesti`);
    derivedIds.add(it.id);
    if (!byId.has(it.source)) errors.push(`${it.id}: lähdekohtaa ${it.source} ei ole`);
    else if (!SA_SOURCE.test(it.source)) errors.push(`${it.id}: lähdekohta ${it.source} ei ole miten näkyy -rivi eikä valmennusperiaatteen kohta`);
    if (!it.id.startsWith(`ia.${unitOf(it.source)}.`)) errors.push(`${it.id}: id ei vastaa lähdekohtaa ${it.source}`);
  }
  for (const q of d.openQuestions ?? []) for (const a of q.about) if (!byId.has(a) && !SRC.has(a)) errors.push(`${q.id}: tuntematon id ${a}`);
}

const fail = () => { if (errors.length) { console.error(errors.join('\n')); process.exit(1); } };
fail(); // the pages are built only from a valid base

// ---- helpers --------------------------------------------------------------------------------
const esc =(s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let pageCites = new Set(); // the sources the page being built cites
/** Escaped text with [@id] rendered as "(Wulf 2013)", each name linking to the page's source list. */
const rich = (t) => esc(t).replace(CITE_RE, (_, ids) => `(${ids.split(';').map((x) => x.trim().slice(1)).map((id) => {
  pageCites.add(id);
  return `<a class="cite" href="#${id}">${esc(SRC.get(id)?.inText ?? id)}</a>`;
}).join('; ')})`);
const sourceItems = (ids) => {
  const link = (s) => (s.doi ? `https://doi.org/${s.doi}` : s.url);
  return SOURCES.filter((s) => ids.has(s.id)).map((s) => `<li id="${s.id}">${esc(s.apa).replace(/\*([^*]+)\*/g, '<i>$1</i>')} <a href="${esc(link(s))}">${esc(link(s))}</a></li>`).join('');
};
const sourceList = (heading) => (pageCites.size ? `  <section class="prose sources" id="lahteet"><h2>${esc(heading)}</h2><ul>${sourceItems(pageCites)}</ul></section>` : '');
const sentence = (s) => s.charAt(0) + s.slice(1).toLocaleLowerCase('fi');
const hash = (f) => createHash('sha1').update(readFileSync(join(OUT, f))).digest('hex').slice(0, 10);
const CSS = `${BASE}periaatteet.css?v=${hash('periaatteet.css')}`;
const APP = `${BASE}itsearviointi/app.js?v=${hash('itsearviointi/app.js')}`;

const href = (unit) => {
  const { doc, item } = byId.get(unit);
  const anchor = doc === 'pelaaminen' ? item.slug : unit.split('.')[1];
  return `${BASE}${doc}/#${anchor}`;
};
const unitLabel = (unit) => {
  const { item } = byId.get(unit);
  if (item.number !== undefined && item.name) return `${item.number} ${sentence(item.name)}`;
  if (item.number !== undefined) return `${item.number}. ${item.title}`;
  return item.heading;
};
const order = [...byId.keys()];
const seeAlso = (unit) => {
  const others = [...new Set(LINKS.flatMap((l) => (unitOf(l.a) === unit ? [unitOf(l.b)] : unitOf(l.b) === unit ? [unitOf(l.a)] : [])))];
  if (!others.length) return '';
  others.sort((x, y) => order.indexOf(x) - order.indexOf(y));
  return `<aside class="see"><h3 class="label">${esc(UI.seeAlso)}</h3><ul>${others.map((o) => `<li><a href="${href(o)}"><span class="see-doc">${esc(DOCS[docOf(o)].shortTitle)}</span> ${esc(unitLabel(o))}</a></li>`).join('')}</ul></aside>`;
};
const list = (items) => {
  if (!items.length) return '';
  const dashed = items.every((i) => /^\s*-/.test(i.text));
  return `<ul${dashed ? ' class="plain"' : ''}>${items.map((i) => `<li>${rich(i.text)}${i.children ? list(i.children) : ''}</li>`).join('')}</ul>`;
};
const page = ({ title, body, extraHead = '', cls = '' }) => `---
layout: null
sitemap: false
---
<!doctype html>
<html lang="fi">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f0f2f7" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0e1424" media="(prefers-color-scheme: dark)">
<title>${esc(title)}</title>
<link rel="icon" href="data:,">
<link rel="preload" href="/coachinglab/assets/Archivo.woff" as="font" type="font/woff" crossorigin>
<link rel="stylesheet" href="/coachinglab/assets/lab.css">
<link rel="stylesheet" href="${CSS}">
<script defer data-cfasync="false" src="https://umami.monitoring.koivupiilo.fi/script.js" data-website-id="93d749fa-bc76-4365-8093-b1f7c01fbfe9" data-domains="jlaine.net"></script>
${extraHead}</head>
<body class="pp${cls ? ` ${cls}` : ''}">
<main>
${body}
</main>
<footer><p>${esc(UI.footer)}</p></footer>
</body>
</html>
`;
const header = (d, caps = false) => `  <a class="crumb" href="${BASE}">${esc(UI.crumb)}</a>
  <h1 class="doc-title${caps ? ' caps' : ''}">${rich(d.title)}</h1>
  <p class="lede">${rich(d.subtitle)}</p>`;
const toc = (entries) => `  <nav class="toc" aria-label="${esc(UI.contents)}"><h2 class="label">${esc(UI.contents)}</h2><ol>${entries.map(([h, n, t, caps]) => `<li><a href="${h}"><span class="num">${esc(n)}</span><span${caps ? ' class="caps"' : ''}>${esc(t)}</span></a></li>`).join('')}</ol></nav>`;

// ---- pages ----------------------------------------------------------------------------------
const pages = {};
const build = (file, fn) => { pageCites = new Set(); pages[file] = fn(); };
const P = DOCS.pelaaminen, H = DOCS.harjoittelu, V = DOCS.valmennus;

build('index.html', () => page({
  title: UI.hubTitle,
  cls: 'hub',
  body: `  <a class="crumb" href="/coachinglab/">‹ Coaching Lab</a>
  <h1>${esc(UI.hubTitle)}</h1>
  <p class="lede">${esc(UI.hubLede)}</p>
  <ul class="docs">
${['pelaaminen', 'harjoittelu', 'valmennus'].map((k) => `    <li><a class="doc-card" href="${BASE}${k}/"><span class="doc-card-title">${esc(sentence(DOCS[k].title))}</span><span class="doc-card-meta">${esc(UI.hubMeta[k])}</span></a></li>`).join('\n')}
  </ul>
  <a class="doc-card sa-card" href="${BASE}itsearviointi/"><span class="doc-card-title">${esc(UI.sa.title)}</span><span class="doc-card-meta">${esc(UI.saMeta)}</span><span class="cta">${esc(UI.open)}</span></a>`,
}));

build('pelaaminen/index.html', () => {
  const body = `${header(P, true)}
${toc(P.areas.map((a) => [`#${a.slug}`, a.number, a.name, true]))}
${P.areas.map((a) => `  <article class="unit" id="${a.slug}">
    <header class="unit-head"><span class="num">${esc(a.number)}</span><h2 class="caps">${rich(a.name)}</h2></header>
    <div class="concept"><h3 class="label">${esc(P.columns.concept)}</h3>${a.concept.map((c, i) => (i === 0 && !c.children ? `<p class="slogan">${rich(c.text)}</p>` : `<p class="concept-more">${rich(c.text)}</p>${c.children ? list(c.children) : ''}`)).join('')}</div>
    <section><h3 class="label">${esc(P.columns.key)}</h3>${a.key.map((k) => `<p class="key">${rich(k.text)}</p>${k.children ? list(k.children) : ''}`).join('')}</section>
    <section><h3 class="label">${esc(P.columns.support)}</h3>${list(a.support)}</section>
    <section><h3 class="label">${esc(P.columns.drills)}</h3>${list(a.drills)}</section>
    ${seeAlso(a.id)}
  </article>`).join('\n')}`;
  return page({ title: sentence(P.title), body: `${body}\n${sourceList(UI.sources)}` });
});

const leadList = (items) => `${items.filter((i) => i.lead).map((i) => `<p class="key">${rich(i.text)}</p>`).join('')}${list(items.filter((i) => !i.lead))}`;
build('harjoittelu/index.html', () => {
  const body = `${header(H)}
${toc(H.principles.map((p) => [`#p${p.number}`, `${p.number}.`, p.title]))}
${H.principles.map((p) => `  <article class="unit" id="p${p.number}">
    <header class="unit-head"><span class="num">${p.number}</span><h2>${rich(p.title)}</h2></header>
    <section><h3 class="label">${esc(H.columns.why)}</h3>${leadList(p.why)}</section>
    <section><h3 class="label">${esc(H.columns.how)}</h3>${leadList(p.how)}</section>
    ${seeAlso(p.id)}
  </article>`).join('\n')}`;
  return page({ title: H.title, body: `${body}\n${sourceList(UI.sources)}` });
});

const point = (k) => `<strong>${rich(k.lead)}</strong> ${rich(k.text)}`;
const points = (ps) => `${ps.filter((k) => k.bulleted === false).map((k) => `<p>${point(k)}</p>`).join('')}<ul>${ps.filter((k) => k.bulleted !== false).map((k) => `<li>${point(k)}</li>`).join('')}</ul>`;
const srcHeading = V.sourcesHeading.replace(/:$/, '');
build('valmennus/index.html', () => {
  const body = `${header(V)}
${toc([['#tarkoitus', '', V.purpose.heading], ['#ihmiskasitys', '', V.view.heading], ...V.principles.map((p) => [`#p${p.number}`, `${p.number}.`, p.title]), ['#lahteet', '', srcHeading]])}
  <section class="prose" id="tarkoitus"><h2>${rich(V.purpose.heading)}</h2>${V.purpose.paragraphs.map((p) => `<p>${rich(p.text)}</p>`).join('')}</section>
  <article class="unit" id="ihmiskasitys">
    <header class="unit-head"><h2>${rich(V.view.heading)}</h2></header>
    ${V.view.paragraphs.map((p) => `<p class="intro">${rich(p.text)}</p>`).join('')}
    ${points(V.view.points)}
    ${seeAlso(V.view.id)}
  </article>
${V.principles.map((p) => `  <article class="unit" id="p${p.number}">
    <header class="unit-head"><span class="num">${p.number}</span><h2>${rich(p.title)}</h2></header>
    <p class="slogan motto">${rich(p.motto)}</p>
    ${p.intro.map((i) => `<p class="intro">${rich(i.text)}</p>`).join('')}
    ${points(p.points)}
    ${p.note ? `<aside class="note"><p><strong>${rich(p.note.lead)}</strong> ${rich(p.note.text)}</p></aside>` : ''}
    ${seeAlso(p.id)}
  </article>`).join('\n')}`;
  return page({ title: V.title, body: `${body}\n${sourceList(srcHeading)}` });
});

// self-assessment: the app gets its data and copy as JSON (text pre-rendered to HTML here, with the
// page's citations); app.js holds no Finnish
const htmlOf = (id) => { const it = byId.get(id).item; return typeof it.lead === 'string' ? `${rich(it.lead)} ${rich(it.text)}` : rich(it.text); };
const groups = [];
build('itsearviointi/index.html', () => {
  for (const [doc, d] of [['harjoittelu', H], ['valmennus', V]]) {
    for (const p of d.principles) {
      pageCites = new Set(); // each step lists only the sources its own text cites
      const items = d.derived.selfAssessment.filter((it) => unitOf(it.source) === p.id).map((it) => ({ id: it.id, text: it.text, sourceHtml: htmlOf(it.source) }));
      if (!items.length) { errors.push(`${p.id}: periaatteella ei ole itsearviointiväittämiä`); continue; }
      const why = doc === 'harjoittelu' ? p.why.map((w) => ({ html: rich(w.text), lead: !!w.lead })) : p.intro.map((i) => ({ html: rich(i.text), lead: false }));
      groups.push({ unit: p.id, doc: d.title, docShort: d.shortTitle, label: `${p.number}. ${p.title}`, motto: p.motto ?? null, whyLabel: doc === 'harjoittelu' ? H.columns.why : null, why, href: href(p.id), items, sourcesHtml: sourceItems(pageCites) });
    }
  }
  const nItems = groups.reduce((n, g) => n + g.items.length, 0);
  return page({
    title: UI.sa.title,
    cls: 'sa',
    extraHead: `<script type="module" src="${APP}"></script>\n`,
    body: `  <a class="crumb" href="${BASE}">${esc(UI.crumb)}</a>
  <div id="app">
    <h1>${esc(UI.sa.title)}</h1>
    <p class="lede">${esc(UI.sa.lede)}</p>
    <noscript><p class="lede">${esc(UI.sa.noscript)}</p></noscript>
  </div>
  <script type="application/json" id="sa-data">${JSON.stringify({ ui: UI.sa, groups, count: { items: nItems, groups: groups.length } }).replace(/</g, '\\u003c')}</script>`,
  });
});

for (const [f, html] of Object.entries(pages)) if (/\{\{|\{%/.test(html.replace(/^---[\s\S]*?---\n/, ''))) errors.push(`${f}: Liquid-merkintä tekstissä`);

// ---- output ---------------------------------------------------------------------------------
fail();
if (process.argv.includes('--own-text')) {
  const own = [];
  const flat = (v) => (typeof v === 'string' ? own.push(v) : Array.isArray(v) ? v.forEach(flat) : v && typeof v === 'object' ? Object.values(v).forEach(flat) : null);
  flat(UI);
  for (const d of Object.values(DOCS)) {
    own.push(d.about, d.shortTitle);
    for (const it of d.derived?.selfAssessment ?? []) own.push(it.text);
    if (d.derived?.note) own.push(d.derived.note);
    for (const q of d.openQuestions ?? []) own.push(q.question);
  }
  for (const { item } of byId.values()) if (item.changed) own.push(item.changed.why);
  own.push(json('lahteet.json').about, json('yhteydet.json').about, ...SOURCES.map((s) => s.checked).filter(Boolean), ...SOURCES.map((s) => s.changed?.why).filter(Boolean));
  process.stdout.write(`${own.join('\n')}\n`);
  process.exit(0);
}
const nItems = groups.reduce((n, g) => n + g.items.length, 0);
if (process.argv.includes('--check')) {
  const stale = Object.entries(pages).filter(([f, html]) => !existsSync(join(OUT, f)) || readFileSync(join(OUT, f), 'utf8') !== html).map(([f]) => f);
  if (stale.length) { console.error(`vanhentuneet sivut (aja ilman --check): ${stale.join(', ')}`); process.exit(1); }
  const changed = [...byId.values()].filter((x) => x.item.changed).length;
  const questions = Object.values(DOCS).reduce((n, d) => n + (d.openQuestions?.length ?? 0), 0);
  console.error(`ok. Kohdat: ${byId.size}. Lähteet: ${SRC.size}. Ristiviittaukset: ${LINKS.length}. Väittämät: ${nItems}, periaatteet: ${groups.length}. Korjaukset: ${changed}. Avoimet kysymykset: ${questions}.`);
  process.exit(0);
}
for (const [f, html] of Object.entries(pages)) {
  mkdirSync(dirname(join(OUT, f)), { recursive: true });
  writeFileSync(join(OUT, f), html);
}
console.log(`${Object.keys(pages).length} sivua: ${Object.keys(pages).join(', ')}`);
