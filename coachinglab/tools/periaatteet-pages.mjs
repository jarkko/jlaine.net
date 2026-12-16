#!/usr/bin/env node
// Build the pages for the federation's three principle documents (source/coachinglab/periaatteet/)
// from the knowledge base in periaatteet/: harjoittelu.json, pelaaminen.json, valmennus.json,
// yhteydet.json (cross-links) and lahteet.json (the shared source register).
// The federation's text is in its own fields; the base is a corrected version, and a corrected item
// carries `changed` (the original fields, the date and why). A claim cites the register by id,
// [@wulf2013] or [@a; @b]; each page renders "(Wulf 2013)" inline and a source list of only the
// sources it cites, each linked to its DOI. A reference to another principle is [[val.p3]]; the pages render it
// as a link with the principle's number and full title (and the document's name if it is another one). Our own text lives only under `derived`, and every derived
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
// A second target builds a self-contained bundle for Launchpad's project pages (see SITES.launchpad):
//   node tools/periaatteet-pages.mjs --target launchpad [--out <dir>]   write the bundle (default out/launchpad/)
//   node tools/periaatteet-pages.mjs --target launchpad --check         build it in memory and check it
// The plain --check runs the bundle check too, so a change to the shared app.js or CSS that breaks
// the strict CSP or the bundle limits fails here.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const KB = join(HERE, '../periaatteet');
// The section's own files (the stylesheet, the self-assessment's script) live with the jlaine.net pages.
const SECTION = join(HERE, '../../source/coachinglab/periaatteet');
const LAB_ASSETS = join(HERE, '../../source/coachinglab/assets');
// Where the section is published. Every link inside the section is relative to the page, so the
// built folder can move to another site or path as is; only these point outside it.
const SITES = {
  jlaine: {
    out: SECTION, // pages for Jekyll (front matter, source/ → public/)
    labHome: '/coachinglab/', // the hub's back link to the lab; null drops it
    labAssets: '/coachinglab/assets/', // the lab's shared font and base stylesheet
    analytics: { src: 'https://umami.monitoring.koivupiilo.fi/script.js', websiteId: '93d749fa-bc76-4365-8093-b1f7c01fbfe9', domains: 'jlaine.net' }, // null drops the tag
    // the self-assessment's saving (a test questionnaire); null: nothing is ever sent
    // version: the questionnaire version the answers are validated against (sent in the body)
    submit: { endpoint: 'https://join.koivupiilo.fi/coachinglab-test/q/itsearviointi-testi', version: 5, privacy: 'https://join.koivupiilo.fi/coachinglab-test/privacy' },
    testTag: true, // the "testikysely" pill beside the save status
  },
  // Launchpad project pages: https://pages.koivupiilo.fi/coachinglab/ serves the bundle's root. Strict
  // CSP: default-src 'none'; script, style, img and font from 'self'; connect only to `connect`.
  // So: no inline script or style, no style attributes, nothing from another host, the font as woff2.
  launchpad: {
    out: join(HERE, '../out/launchpad'), // not in source/: uploaded with Launchpad's tools
    bundle: true,
    base: '/coachinglab/', // the bundle's path on its host (only 404.html, served at any depth, uses it)
    labHome: null, // nothing points back to jlaine.net
    labAssets: null, // the font and base stylesheet are copied into the bundle's assets/
    analytics: null, // off until there is an Umami website id for it
    submit: { endpoint: 'https://join.koivupiilo.fi/coachinglab/q/itsearviointi-2026-27', version: 2, privacy: 'https://join.koivupiilo.fi/coachinglab/privacy' },
    testTag: false,
    connect: 'https://join.koivupiilo.fi/coachinglab/q/',
  },
};
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const TARGET = arg('--target') ?? 'jlaine';
if (!SITES[TARGET]) { console.error(`tuntematon --target ${TARGET} (${Object.keys(SITES).join(', ')})`); process.exit(2); }
const SITE = SITES[TARGET];
const OUT = arg('--out') ? join(process.cwd(), arg('--out')) : SITE.out;
const json = (f) => JSON.parse(readFileSync(join(KB, f), 'utf8'));
const DOCS = { harjoittelu: json('harjoittelu.json'), pelaaminen: json('pelaaminen.json'), valmennus: json('valmennus.json') };
const LINKS = json('yhteydet.json').links;
const SOURCES = json('lahteet.json').sources;
const LINK = json('linkki.json'); // the self-assessment's result-link codes, one frozen list per version
const PREFIX = { harjoittelu: 'har', pelaaminen: 'pel', valmennus: 'val' };
const TEXT_FIELDS = ['text', 'lead', 'title', 'subtitle', 'motto', 'heading', 'name'];

// Our UI copy (Finnish; checked with the suomen-kieli skill and tools/fi-lint.mjs).
const UI = {
  hubTitle: 'Suomalaisen lentopallon periaatteet',
  hubLede: 'Luonnos kollegoille kommentoitavaksi: suomalaisen lentopallon kolme periaatedokumenttia ja niiden pohjalta tehty itsearviointi.',
  hubMeta: {
    pelaaminen: 'Yhdeksän pelin osa-aluetta: konsepti, tärkein asia ja näin harjoitellaan',
    harjoittelu: 'Neljä periaatetta: miksi ja miten ne näkyvät harjoittelussa',
    valmennus: 'Ihmiskäsitys, viisi periaatetta ja lähteet',
  },
  notFound: { title: 'Sivua ei löytynyt', lede: 'Tässä osoitteessa ei ole sivua. Periaatteet ja itsearvioinnin löydät alta.' },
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
    privacy: 'Vastauksia ei lähetetä minnekään eikä tallenneta palvelimelle. Ne ovat vain sivun osoitteessa omassa selaimessasi.',
    privacySave: 'Kun lopuksi avaat profiilisi, vastauksesi tallennetaan nimettöminä.',
    privacyLink: 'Tietosuoja',
    saveTag: 'testikysely',
    saving: 'Tallennetaan…',
    saved: 'Vastaukset tallennettu',
    saveError: 'Tallennus ei onnistunut.',
    saveRetry: 'Yritä uudelleen',
    start: 'Aloita',
    stepOf: 'Periaate {i}/{n}',
    stepOfSr: 'Periaate {i}, yhteensä {n}', // the counter for screen readers ("1/9" reads badly)
    question: 'Kuinka usein tämä pitää paikkansa harjoituksissasi?',
    scale: ['Harvoin', 'Joskus', 'Usein', 'Lähes aina'],
    band: ['harvoin', 'joskus', 'usein', 'lähes aina'],
    na: 'Ei koske minua',
    waitHint: 'Vastaa kaikkiin, niin näet, mitä periaate sanoo.',
    revealTitle: 'Mitä periaate sanoo ja miksi',
    revealed: 'Periaatteen selitys näkyy vastausten alla.', // announced when it opens (the text itself is not read out)
    source: 'Lähde:',
    readMore: 'Lue koko periaate',
    newTab: '(avautuu uuteen välilehteen)',
    next: 'Seuraava periaate',
    finish: 'Näytä profiili',
    bgNext: 'Jatka',
    bgStep: 'Lopuksi',
    bgTitle: 'Taustatiedot',
    bgLede: 'Toivomme, että vastaat kysymyksiin. Taustatietojen avulla kehitämme lajia ja valmennusmateriaaleja. Vastaaminen on vapaaehtoista.',
    bgMulti: 'Valitse kaikki sopivat.',
    bgSingle: 'Valitse yksi.',
    bgClear: 'Poista valinta',
    bgEdit: 'Muokkaa taustatietoja',
    bgAdd: 'Lisää taustatiedot',
    back: 'Edellinen',
    resultTitle: 'Profiilisi',
    resultLede: 'Pylväs näyttää, kuinka usein periaatteen asiat näkyvät harjoituksissasi keskimäärin.',
    lowSummary: 'Nämä periaatteet näkyvät harjoituksissasi keskimäärin harvoin tai joskus:',
    noLow: 'Jokainen periaate näkyy harjoituksissasi keskimäärin vähintään usein.',
    average: 'Keskimäärin {band}',
    lowTag: 'Kehityskohde',
    lowItems: 'Harvoin tai joskus:',
    notRated: 'Ei arvioitu',
    print: 'Tallenna tai tulosta',
    copyLink: 'Kopioi linkki tuloksiin',
    copied: 'Linkki kopioitu.',
    copiedButton: 'Linkki kopioitu',
    copyFallback: 'Kopioi linkki tästä:',
    linkNote: 'Linkki sisältää vastauksesi. Tallenna se, niin voit verrata tuloksia ensi vuonna.',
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
// ---- references to other principles -----------------------------------------------------------
const REF_RE = /\[\[([\w.-]+)\]\]/g;
const BARE_PRINCIPLE = /\bperiaat\p{L}*\s+\d|\d+\.?\s*periaat|\bosa-alue\p{L}*\s+\d/iu;
for (const { item } of byId.values()) {
  for (const f of TEXT_FIELDS) {
    if (typeof item[f] !== 'string') continue;
    for (const [, ref] of item[f].matchAll(REF_RE)) if (!byId.has(ref) || ref.split('.').length !== 2) errors.push(`${item.id}: viittaus [[${ref}]] ei osoita periaatteeseen`);
    if (BARE_PRINCIPLE.test(item[f].replace(REF_RE, ''))) errors.push(`${item.id}: periaatteen numero tekstissä ilman viittausta (käytä [[id]])`);
  }
}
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
    const src = byId.get(it.source)?.item;
    if (src) {
      const full = [src.lead, src.text].filter((x) => typeof x === 'string').join(' ');
      if (it.quote !== undefined) { if (!full.includes(it.quote)) errors.push(`${it.id}: quote ei ole sanatarkka ote lähdekohdasta ${it.source}`); }
      else if (typeof src.lead === 'string' || /[.!?]\s+\p{Lu}/u.test(src.text)) errors.push(`${it.id}: lähdekohdassa ${it.source} on useampi virke, joten väittämä tarvitsee quote-kentän`);
    }
  }
  for (const q of d.openQuestions ?? []) for (const a of q.about) if (!byId.has(a) && !SRC.has(a)) errors.push(`${q.id}: tuntematon id ${a}`);
}

// background questions (kysely.json): stable keys, since they map one to one onto a stored
// questionnaire later; every list has a source or an open question about it
const SURVEY = json('kysely.json');
const QKEY = /^[a-z][a-z0-9_]*$/;
const OKEY = /^[a-z0-9][a-z0-9_]*$/;
const surveyOpen = new Set((SURVEY.openQuestions ?? []).flatMap((q) => q.about ?? []));
{
  const seen = new Set();
  for (const q of SURVEY.questions ?? []) {
    if (!QKEY.test(q.key ?? '') || seen.has(q.key)) errors.push(`kysely.json: kysymyksen avain ”${q.key}” puuttuu, on väärän muotoinen tai toistuu`);
    seen.add(q.key);
    if (!['single', 'multi'].includes(q.type)) errors.push(`kysely.json ${q.key}: tyypin pitää olla single tai multi`);
    if (!q.label?.trim()) errors.push(`kysely.json ${q.key}: kysymys puuttuu`);
    if (!q.options?.length || q.options.length > 30) errors.push(`kysely.json ${q.key}: vaihtoehtoja pitää olla 1–30`);
    const oSeen = new Set();
    for (const o of q.options ?? []) {
      if (!OKEY.test(o.key ?? '') || oSeen.has(o.key)) errors.push(`kysely.json ${q.key}: vaihtoehdon avain ”${o.key}” puuttuu, on väärän muotoinen tai toistuu`);
      oSeen.add(o.key);
      if (!o.label?.trim()) errors.push(`kysely.json ${q.key}.${o.key}: vaihtoehdon teksti puuttuu`);
      if (o.exclusive && q.type !== 'multi') errors.push(`kysely.json ${q.key}.${o.key}: exclusive kuuluu vain monivalintaan`);
    }
    const sourced = (q.sources ?? []).length && q.sources.every((x) => (x.url || x.by) && x.note);
    if (!sourced && !surveyOpen.has(q.key)) errors.push(`kysely.json ${q.key}: lähde puuttuu eikä listasta ole avointa kysymystä`);
  }
  for (const q of SURVEY.openQuestions ?? []) for (const k of q.about ?? []) if (!seen.has(k)) errors.push(`kysely.json ${q.id}: tuntematon kysymys ${k}`);
  for (const v of [...(SURVEY.questions ?? []).flatMap((q) => [q.label, ...(q.options ?? []).map((o) => o.label)])]) if (/\{\{|\{%/.test(v ?? '')) errors.push(`kysely.json: Liquid-merkintä tekstissä ${v}`);
}

// result-link versions 1..n: version 1 is a list of statement ids, later ones { statements, background };
// the newest lists exactly today's statements and background questions
const normV = (v) => (Array.isArray(v) ? { s: v, b: [] } : { s: v?.statements ?? [], b: v?.background ?? [] });
const surveyShape = (SURVEY.questions ?? []).map((q) => ({ key: q.key, type: q.type, options: (q.options ?? []).map((o) => o.key) }));
const allStatements = new Set(Object.values(DOCS).flatMap((d) => (d.derived?.selfAssessment ?? []).map((it) => it.id)));
const versionKeys = Object.keys(LINK.versions ?? {});
if (!versionKeys.length || versionKeys.some((k, i) => k !== String(i + 1))) errors.push('linkki.json: versiot numeroidaan 1, 2, 3 …');
const typeOf = new Map(surveyShape.map((q) => [q.key, q.type]));
for (const [k, raw] of Object.entries(LINK.versions ?? {})) {
  const { s: list, b } = normV(raw);
  if (new Set(list).size !== list.length) errors.push(`linkki.json versio ${k}: sama väittämä kahdesti`);
  for (const id of list) if (!/^ia\.(har|val)\.p\d\.\d+$/.test(id)) errors.push(`linkki.json versio ${k}: ${id} ei ole väittämän id`);
  if (new Set(b.map((q) => q.key)).size !== b.length) errors.push(`linkki.json versio ${k}: sama taustakysymys kahdesti`);
  for (const q of b) {
    if (new Set(q.options).size !== q.options.length) errors.push(`linkki.json versio ${k} ${q.key}: sama vaihtoehto kahdesti`);
    if (typeOf.has(q.key) && typeOf.get(q.key) !== q.type) errors.push(`linkki.json versio ${k} ${q.key}: kysymyksen tyyppi on vaihtunut; anna sille uusi avain`);
    typeOf.set(q.key, q.type);
  }
}
const newest = normV(LINK.versions?.[String(versionKeys.length)]);
if (newest.s.length !== allStatements.size || newest.s.some((id) => !allStatements.has(id))) errors.push(`linkki.json: väittämät ovat muuttuneet; lisää uusi versio ${versionKeys.length + 1} (älä muuta vanhoja)`);
if (JSON.stringify(newest.b) !== JSON.stringify(surveyShape)) errors.push(`linkki.json: taustakysymykset ovat muuttuneet; lisää uusi versio ${versionKeys.length + 1} (älä muuta vanhoja)`);

if (SITE.submit && !['endpoint', 'privacy'].every((k) => /^https:\/\/[^\s"<>]+$/.test(SITE.submit[k] ?? ''))) errors.push('SITE.submit: endpoint ja privacy ovat https-osoitteita');
if (SITE.submit && !(Number.isInteger(SITE.submit.version) && SITE.submit.version >= 1)) errors.push('SITE.submit: version (kyselyn versio, kokonaisluku 1 tai suurempi) puuttuu');

const fail = () => { if (errors.length) { console.error(errors.join('\n')); process.exit(1); } };
fail(); // the pages are built only from a valid base

// ---- helpers --------------------------------------------------------------------------------
const esc =(s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let pageCites = new Set(); // the sources the page being built cites
let curDoc = null; // the document whose text is being rendered
let root = ''; // from the page being built to the section's folder: '' or '../'
let refTab = false; // references open in a new tab (the self-assessment keeps its answers)
const sentence = (s) => s.charAt(0) + s.slice(1).toLocaleLowerCase('fi');
// every item has a stable anchor on its document's page: a unit its own (#p3, #pelin-lukeminen),
// anything inside it its id with dashes (#val-p3-k2)
const anchorOf = (id) => {
  if (id.split('.').length > 2) return id.replace(/\./g, '-');
  const { doc, item } = byId.get(id);
  return doc === 'pelaaminen' ? item.slug : id.split('.')[1];
};
const href = (id) => `${root}${docOf(id)}/#${anchorOf(id)}`;
const hub = () => root || './';
const aid = (item) => ` id="${anchorOf(item.id)}"`;
const unitLabel = (unit) => {
  const { item } = byId.get(unit);
  if (item.number !== undefined && item.name) return `${item.number} ${sentence(item.name)}`;
  if (item.number !== undefined) return `${item.number}. ${item.title}`;
  return item.heading;
};
/** "Valmennuksen periaatteet › 3. Määrätietoinen harjoittelu ja palaute" for the unit holding id */
const crumb = (id) => `<span class="crumb-doc">${esc(DOCS[docOf(id)].shortTitle)} ›</span> ${esc(unitLabel(unitOf(id)))}`;
/** Escaped text with [@id] rendered as "(Wulf 2013)", each name linking to the page's source list,
 *  and [[val.p3]] as a link with the principle's number and title. */
const rich = (t) => esc(t).replace(CITE_RE, (_, ids) => `(${ids.split(';').map((x) => x.trim().slice(1)).map((id) => {
  pageCites.add(id);
  return `<a class="cite" href="#${id}">${esc(SRC.get(id)?.inText ?? id)}</a>`;
}).join('; ')})`).replace(REF_RE, (_, id) => `”<a class="ref" href="${href(id)}"${refTab ? ' target="_blank" rel="noopener"' : ''}>${docOf(id) === curDoc ? esc(unitLabel(id)) : crumb(id)}${refTab ? `<span class="vh"> ${esc(UI.sa.newTab)}</span>` : ''}</a>”`);
const sourceItems = (ids) => {
  const link = (s) => (s.doi ? `https://doi.org/${s.doi}` : s.url);
  return SOURCES.filter((s) => ids.has(s.id)).map((s) => `<li id="${s.id}">${esc(s.apa).replace(/\*([^*]+)\*/g, '<i>$1</i>')} <a href="${esc(link(s))}">${esc(link(s))}</a></li>`).join('');
};
const sourceList = (heading) => (pageCites.size ? `  <section class="prose sources" id="lahteet"><h2>${esc(heading)}</h2><ul>${sourceItems(pageCites)}</ul></section>` : '');
const sha = (buf) => createHash('sha1').update(buf).digest('hex').slice(0, 10);
const hash = (f) => sha(readFileSync(join(SECTION, f)));
const CSS = () => `${root}periaatteet.css?v=${hash('periaatteet.css')}`;
const APP = () => `${root}itsearviointi/app.js?v=${hash('itsearviointi/app.js')}`;

const order = [...byId.keys()];
const seeAlso = (unit) => {
  const others = [...new Set(LINKS.flatMap((l) => (unitOf(l.a) === unit ? [unitOf(l.b)] : unitOf(l.b) === unit ? [unitOf(l.a)] : [])))];
  if (!others.length) return '';
  others.sort((x, y) => order.indexOf(x) - order.indexOf(y));
  return `<aside class="see"><h3 class="label">${esc(UI.seeAlso)}</h3><ul>${others.map((o) => `<li><a href="${href(o)}">${crumb(o)}</a></li>`).join('')}</ul></aside>`;
};
const list = (items) => {
  if (!items.length) return '';
  const dashed = items.every((i) => /^\s*-/.test(i.text));
  return `<ul${dashed ? ' class="plain"' : ''}>${items.map((i) => `<li${aid(i)}>${rich(i.text)}${i.children ? list(i.children) : ''}</li>`).join('')}</ul>`;
};
// the lab's font and base stylesheet: the lab's own on jlaine.net, the bundle's copy on Launchpad
const labAssets = () => SITE.labAssets ?? `${root}assets/`;
const FONT = SITE.bundle ? { file: 'Archivo.woff2', type: 'font/woff2' } : { file: 'Archivo.woff', type: 'font/woff' };
const page = ({ title, body, extraHead = '', cls = '' }) => `${SITE.bundle ? '' : `---
layout: null
sitemap: false
---
`}<!doctype html>
<html lang="fi">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f0f2f7" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0e1424" media="(prefers-color-scheme: dark)">
<title>${esc(title)}</title>
${SITE.bundle ? '' : '<link rel="icon" href="data:,">\n'}<link rel="preload" href="${labAssets()}${FONT.file}" as="font" type="${FONT.type}" crossorigin>
<link rel="stylesheet" href="${labAssets()}lab.css">
<link rel="stylesheet" href="${CSS()}">
${SITE.analytics ? `<script defer data-cfasync="false" src="${SITE.analytics.src}" data-website-id="${SITE.analytics.websiteId}" data-domains="${SITE.analytics.domains}" data-exclude-hash="true"></script>\n` : ''}${extraHead}</head>
<body class="pp${cls ? ` ${cls}` : ''}">
<main>
${body}
</main>
<footer><p>${esc(UI.footer)}</p></footer>
</body>
</html>
`;
const header = (d, caps = false) => `  <a class="crumb" href="${hub()}">${esc(UI.crumb)}</a>
  <h1 class="doc-title${caps ? ' caps' : ''}">${rich(d.title)}</h1>
  <p class="lede">${rich(d.subtitle)}</p>`;
const toc = (entries) => `  <nav class="toc" aria-label="${esc(UI.contents)}"><h2 class="label">${esc(UI.contents)}</h2><ol>${entries.map(([h, n, t, caps]) => `<li><a href="${h}"><span class="num">${esc(n)}</span><span${caps ? ' class="caps"' : ''}>${esc(t)}</span></a></li>`).join('')}</ol></nav>`;

// ---- pages ----------------------------------------------------------------------------------
// the hub's documents and the self-assessment, as cards (the hub, and the bundle's 404 page)
const hubCards = () => `  <ul class="docs">
${['pelaaminen', 'harjoittelu', 'valmennus'].map((k) => `    <li><a class="doc-card" href="${root}${k}/"><span class="doc-card-title">${esc(sentence(DOCS[k].title))}</span><span class="doc-card-meta">${esc(UI.hubMeta[k])}</span></a></li>`).join('\n')}
  </ul>
  <a class="doc-card sa-card" href="${root}itsearviointi/"><span class="doc-card-title">${esc(UI.sa.title)}</span><span class="doc-card-meta">${esc(UI.saMeta)}</span><span class="cta">${esc(UI.open)}</span></a>`;
const pages = {};
const bundleFiles = {}; // the bundle's generated files besides the pages
const build = (file, fn) => { pageCites = new Set(); root = '../'.repeat(file.split('/').length - 1); curDoc = file.split('/').length > 1 ? file.split('/')[0] : null; pages[file] = fn(); };
const P = DOCS.pelaaminen, H = DOCS.harjoittelu, V = DOCS.valmennus;

build('index.html', () => page({
  title: UI.hubTitle,
  cls: 'hub',
  body: `${SITE.labHome ? `  <a class="crumb" href="${SITE.labHome}">‹ Coaching Lab</a>\n` : ''}  <h1>${esc(UI.hubTitle)}</h1>
  <p class="lede">${esc(UI.hubLede)}</p>
${hubCards()}`,
}));

build('pelaaminen/index.html', () => {
  const body = `${header(P, true)}
${toc(P.areas.map((a) => [`#${a.slug}`, a.number, a.name, true]))}
${P.areas.map((a) => `  <article class="unit" id="${a.slug}">
    <header class="unit-head"><span class="num">${esc(a.number)}</span><h2 class="caps">${rich(a.name)}</h2></header>
    <div class="concept"><h3 class="label">${esc(P.columns.concept)}</h3>${a.concept.map((c, i) => (i === 0 && !c.children ? `<p class="slogan"${aid(c)}>${rich(c.text)}</p>` : `<p class="concept-more"${aid(c)}>${rich(c.text)}</p>${c.children ? list(c.children) : ''}`)).join('')}</div>
    <section><h3 class="label">${esc(P.columns.key)}</h3>${a.key.map((k) => `<p class="key"${aid(k)}>${rich(k.text)}</p>${k.children ? list(k.children) : ''}`).join('')}</section>
    <section><h3 class="label">${esc(P.columns.support)}</h3>${list(a.support)}</section>
    <section><h3 class="label">${esc(P.columns.drills)}</h3>${list(a.drills)}</section>
    ${seeAlso(a.id)}
  </article>`).join('\n')}`;
  return page({ title: sentence(P.title), body: `${body}\n${sourceList(UI.sources)}` });
});

const leadList = (items) => `${items.filter((i) => i.lead).map((i) => `<p class="key"${aid(i)}>${rich(i.text)}</p>`).join('')}${list(items.filter((i) => !i.lead))}`;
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
const points = (ps) => `${ps.filter((k) => k.bulleted === false).map((k) => `<p${aid(k)}>${point(k)}</p>`).join('')}<ul>${ps.filter((k) => k.bulleted !== false).map((k) => `<li${aid(k)}>${point(k)}</li>`).join('')}</ul>`;
const srcHeading = V.sourcesHeading.replace(/:$/, '');
build('valmennus/index.html', () => {
  const body = `${header(V)}
${toc([['#tarkoitus', '', V.purpose.heading], ['#ihmiskasitys', '', V.view.heading], ...V.principles.map((p) => [`#p${p.number}`, `${p.number}.`, p.title]), ['#lahteet', '', srcHeading]])}
  <section class="prose" id="tarkoitus"><h2>${rich(V.purpose.heading)}</h2>${V.purpose.paragraphs.map((p) => `<p${aid(p)}>${rich(p.text)}</p>`).join('')}</section>
  <article class="unit" id="ihmiskasitys">
    <header class="unit-head"><h2>${rich(V.view.heading)}</h2></header>
    ${V.view.paragraphs.map((p) => `<p class="intro"${aid(p)}>${rich(p.text)}</p>`).join('')}
    ${points(V.view.points)}
    ${seeAlso(V.view.id)}
  </article>
${V.principles.map((p) => `  <article class="unit" id="p${p.number}">
    <header class="unit-head"><span class="num">${p.number}</span><h2>${rich(p.title)}</h2></header>
    <p class="slogan motto">${rich(p.motto)}</p>
    ${p.intro.map((i) => `<p class="intro"${aid(i)}>${rich(i.text)}</p>`).join('')}
    ${points(p.points)}
    ${p.note ? `<aside class="note"${aid(p.note)}><p><strong>${rich(p.note.lead)}</strong> ${rich(p.note.text)}</p></aside>` : ''}
    ${seeAlso(p.id)}
  </article>`).join('\n')}`;
  return page({ title: V.title, body: `${body}\n${sourceList(srcHeading)}` });
});

// self-assessment: the app gets its data and copy as JSON (text pre-rendered to HTML here, with the
// page's citations); app.js holds no Finnish
const groups = [];
build('itsearviointi/index.html', () => {
  for (const [doc, d] of [['harjoittelu', H], ['valmennus', V]]) {
    for (const p of d.principles) {
      pageCites = new Set(); // each step lists only the sources its own text cites
      curDoc = doc; refTab = true;
      // the "Lähde" line: the sentence the statement comes from, and a link to its exact place
      const items = d.derived.selfAssessment.filter((it) => unitOf(it.source) === p.id).map((it) => ({
        id: it.id, text: it.text, quoteHtml: rich(it.quote ?? byId.get(it.source).item.text), crumbHtml: crumb(it.source), crumbHref: href(it.source),
      }));
      if (!items.length) { errors.push(`${p.id}: periaatteella ei ole itsearviointiväittämiä`); continue; }
      const why = doc === 'harjoittelu' ? p.why.map((w) => ({ html: rich(w.text), lead: !!w.lead })) : p.intro.map((i) => ({ html: rich(i.text), lead: false }));
      groups.push({ unit: p.id, doc: d.title, docShort: d.shortTitle, label: `${p.number}. ${p.title}`, motto: p.motto ?? null, whyLabel: doc === 'harjoittelu' ? H.columns.why : null, why, href: href(p.id), items, sourcesHtml: sourceItems(pageCites) });
    }
  }
  const nItems = groups.reduce((n, g) => n + g.items.length, 0);
  const ui = SITE.testTag ? UI.sa : { ...UI.sa, saveTag: undefined };
  const data = JSON.stringify({ ui, groups, link: { version: String(versionKeys.length), versions: Object.fromEntries(Object.entries(LINK.versions).map(([k, v]) => [k, normV(v)])) }, submit: SITE.submit ?? null, survey: { questions: SURVEY.questions.map((q) => ({ key: q.key, type: q.type, label: q.label, options: q.options.map((o) => ({ key: o.key, label: o.label, ...(o.exclusive ? { exclusive: true } : {}) })) })) }, count: { items: nItems, groups: groups.length } }).replace(/</g, '\\u003c');
  // the bundle's CSP allows no inline script, not even a JSON block: the data comes as a module of
  // its own that runs before app.js (module scripts run in document order)
  if (SITE.bundle) bundleFiles['itsearviointi/data.js'] = `// Built by coachinglab/tools/periaatteet-pages.mjs; do not edit.\nself.saData = ${data};\n`;
  return page({
    title: UI.sa.title,
    cls: 'sa',
    extraHead: `${SITE.bundle ? `<script type="module" src="data.js?v=${sha(bundleFiles['itsearviointi/data.js'])}"></script>\n` : ''}<script type="module" src="${APP()}"></script>\n`,
    body: `  <a class="crumb" href="${hub()}">${esc(UI.crumb)}</a>
  <div id="app">
    <h1>${esc(UI.sa.title)}</h1>
    <p class="lede">${esc(UI.sa.lede)}</p>
    <noscript><p class="lede">${esc(UI.sa.noscript)}</p></noscript>
  </div>${SITE.bundle ? '' : `
  <script type="application/json" id="sa-data">${data}</script>`}`,
  });
});

refTab = false;
// every item has its anchor on its document's page (open questions are notes for us, not page text)
for (const [id, { doc }] of byId) if (!id.startsWith('q.') && !pages[`${doc}/index.html`].includes(` id="${anchorOf(id)}"`)) errors.push(`${id}: ankkuri #${anchorOf(id)} puuttuu sivulta ${doc}`);
// portable: inside the section every link is relative; only SITE's addresses point outside it
const outside = (url) => url === SITE.labHome || url === SITE.analytics?.src || (SITE.labAssets && url.startsWith(SITE.labAssets));
for (const [file, html] of Object.entries(pages)) {
  for (const [, url] of html.matchAll(/(?:href|src)="([^"]*)"/g)) {
    if (url.startsWith('/') && !outside(url)) errors.push(`${file}: osoite ${url} ei ole suhteellinen`);
  }
}
const app = readFileSync(join(SECTION, 'itsearviointi/app.js'), 'utf8');
if (/jlaine\.net|\/coachinglab\//.test(app.replace(/^\s*\/\/.*$/gm, ''))) errors.push('itsearviointi/app.js: kiinteä osoite');
for (const [f, html] of Object.entries(pages)) if (/\{\{|\{%/.test(html.replace(/^---[\s\S]*?---\n/, ''))) errors.push(`${f}: Liquid-merkintä tekstissä`);
// The pages stay a draft for colleagues to comment on, in both targets: every footer says so, and so
// does the hub's lede.
const DRAFT = 'Luonnos kollegoille kommentoitavaksi';
const missingDraft = (files) => Object.entries(files).flatMap(([f, html]) => [
  ...(/<footer>[\s\S]*?<\/footer>/.exec(html)?.[0].includes(DRAFT) ? [] : [`${f}: luonnosmerkintä puuttuu alatunnisteesta`]),
  ...(f === 'index.html' && !/<p class="lede">([^<]*)</.exec(html)?.[1].includes(DRAFT) ? [`${f}: luonnosmerkintä puuttuu ingressistä`] : []),
]);
errors.push(...missingDraft(pages));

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
  own.push(SURVEY.about, ...SURVEY.questions.flatMap((q) => [q.label, ...q.options.map((o) => o.label), ...(q.sources ?? []).map((x) => x.note)]), ...(SURVEY.openQuestions ?? []).map((q) => q.question));
  own.push(json('lahteet.json').about, json('yhteydet.json').about, LINK.about, ...SOURCES.map((s) => s.checked).filter(Boolean), ...SOURCES.map((s) => s.changed?.why).filter(Boolean));
  process.stdout.write(`${own.join('\n')}\n`);
  process.exit(0);
}
const nItems = groups.reduce((n, g) => n + g.items.length, 0);

// ---- the Launchpad bundle -------------------------------------------------------------------
// Its limits: at most 200 files, 2 MiB a file, 10 MiB in all; only these types; every path segment
// starts with a letter or a digit (no dotfiles, no _folders).
const LIMITS = { files: 200, file: 2 * 1024 * 1024, total: 10 * 1024 * 1024, types: ['html', 'css', 'js', 'json', 'svg', 'png', 'jpg', 'jpeg', 'webp', 'woff2', 'ico', 'txt'] };
const MiB = (n) => `${(n / 1024 / 1024).toFixed(2)} MiB`;
/** Everything that would fail on Launchpad: the limits, and the strict CSP (inline script or style,
 *  style or on* attributes, javascript: or data: URLs, anything loaded from another host, a
 *  connection outside SITE.connect). Same-bundle links and assets must name a file in the bundle. */
function checkBundle(files) {
  const bad = [];
  const names = Object.keys(files);
  const size = (f) => Buffer.byteLength(files[f]);
  if (names.length > LIMITS.files) bad.push(`liikaa tiedostoja: ${names.length} (enintään ${LIMITS.files})`);
  const total = names.reduce((n, f) => n + size(f), 0);
  if (total > LIMITS.total) bad.push(`koko ${MiB(total)} (enintään ${MiB(LIMITS.total)})`);
  // a local reference, resolved to a bundle file; null when it points elsewhere (another host)
  const local = (from, url) => {
    if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(url)) return null;
    let path = url.replace(/[?#].*$/, '');
    if (path.startsWith('/')) path = path.startsWith(SITE.base) ? path.slice(SITE.base.length) : `../${path}`;
    else path = posix.join(posix.dirname(from), path);
    path = posix.normalize(path).replace(/^\.\/?/, '');
    return path === '' || path.endsWith('/') ? `${path}index.html` : path;
  };
  const resolve = (from, url, what) => {
    if (url.startsWith('#') || url === '') return;
    const target = local(from, url);
    if (target === null) return what === 'link' ? undefined : bad.push(`${from}: ${what} – lähde toisella palvelimella tai data-osoite: ${url.slice(0, 60)}`);
    if (!(target in files)) bad.push(`${from}: ${url} ei ole paketissa`);
  };
  for (const f of names) {
    if (size(f) > LIMITS.file) bad.push(`${f}: ${MiB(size(f))} (enintään ${MiB(LIMITS.file)})`);
    if (!LIMITS.types.includes(f.split('.').pop().toLowerCase()) || !f.includes('.')) bad.push(`${f}: tiedostotyyppi ei ole sallittu`);
    if (f.split('/').some((seg) => !/^[A-Za-z0-9]/.test(seg))) bad.push(`${f}: polun osa ei ala kirjaimella tai numerolla`);
    const text = typeof files[f] === 'string' ? files[f] : '';
    if (f.endsWith('.html')) {
      if (/<script\b(?![^>]*\ssrc=)[^>]*>/i.test(text)) bad.push(`${f}: tekstin sisäinen <script>`);
      if (/<style\b/i.test(text)) bad.push(`${f}: <style>-elementti`);
      if (/<[^>]+\sstyle\s*=/i.test(text)) bad.push(`${f}: style-attribuutti`);
      if (/<[^>]+\son[a-z]+\s*=/i.test(text)) bad.push(`${f}: on*-tapahtumakäsittelijä`);
      if (/javascript:/i.test(text)) bad.push(`${f}: javascript:-osoite`);
      if (/^---\n/.test(text)) bad.push(`${f}: Jekyllin front matter`);
      for (const [, tag, attrs] of text.matchAll(/<([a-z]+)\b([^>]*)>/gi)) {
        for (const [, attr, url] of attrs.matchAll(/\s(href|src|srcset|poster|data)="([^"]*)"/gi)) {
          if (tag.toLowerCase() === 'a' && attr === 'href') resolve(f, url, 'link');
          else if (attr !== 'data' || tag.toLowerCase() === 'object') resolve(f, url, `<${tag} ${attr}>`);
        }
      }
    }
    if (f.endsWith('.css')) {
      for (const [, url] of text.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) resolve(f, url, 'url()');
      if (/@import/.test(text)) bad.push(`${f}: @import`);
    }
    if (f.endsWith('.js')) {
      const code = text.replace(/^\s*\/\/.*$/gm, '');
      if (/\sstyle\s*=\s*\\?["'`$]|setAttribute\(\s*['"]style|\.cssText/.test(code)) bad.push(`${f}: tyyli merkinnässä (CSP estää)`);
      if (/<style\b|<script\b/i.test(code)) bad.push(`${f}: <style> tai <script> merkinnässä`);
      if (/\beval\(|new Function\(|javascript:/.test(code)) bad.push(`${f}: eval, new Function tai javascript:`);
    }
  }
  if (SITE.submit && !(SITE.connect && SITE.submit.endpoint.startsWith(SITE.connect))) bad.push(`SITE.submit.endpoint ${SITE.submit.endpoint} ei ole sallitun yhteyden (${SITE.connect}) alla`);
  if (SITE.analytics) bad.push('SITE.analytics: analytiikan skripti toiselta palvelimelta ei käy (CSP)');
  return bad.map((x) => `launchpad: ${x}`);
}

if (SITE.bundle) {
  // the 404 page is served at any depth, so its links and assets go from the bundle's base path
  pageCites = new Set(); curDoc = null; root = SITE.base;
  const notFound = page({ title: UI.notFound.title, cls: 'hub', body: `  <a class="crumb" href="${hub()}">${esc(UI.crumb)}</a>
  <h1>${esc(UI.notFound.title)}</h1>
  <p class="lede">${esc(UI.notFound.lede)}</p>
${hubCards()}` });
  errors.push(...missingDraft({ '404.html': notFound }));
  root = '';
  const labCss = readFileSync(join(LAB_ASSETS, 'lab.css'), 'utf8');
  const FONT_RULE = "url('/coachinglab/assets/Archivo.woff') format('woff')";
  if (!labCss.includes(FONT_RULE)) errors.push(`lab.css: fonttisääntö on muuttunut; päivitä FONT_RULE (${FONT_RULE})`);
  const files = {
    ...pages,
    '404.html': notFound,
    'periaatteet.css': readFileSync(join(SECTION, 'periaatteet.css'), 'utf8'),
    'check.svg': readFileSync(join(SECTION, 'check.svg'), 'utf8'),
    'itsearviointi/app.js': app,
    ...bundleFiles,
    'assets/lab.css': labCss.replace(FONT_RULE, "url('Archivo.woff2') format('woff2')"),
    // converted once from the lab's Archivo.woff with fontTools (TTFont(woff); flavor = 'woff2'; save)
    'assets/Archivo.woff2': readFileSync(join(HERE, 'launchpad/Archivo.woff2')),
    'assets/OFL-archivo.txt': readFileSync(join(LAB_ASSETS, 'OFL-archivo.txt'), 'utf8'),
  };
  errors.push(...checkBundle(files));
  fail();
  const total = Object.values(files).reduce((n, x) => n + Buffer.byteLength(x), 0);
  const summary = `${Object.keys(files).length} tiedostoa, ${MiB(total)}. Kyselyn versio: ${SITE.submit?.version}.`;
  if (process.argv.includes('--check')) { console.error(`launchpad ok. ${summary}`); process.exit(0); }
  if (OUT.startsWith(join(HERE, '../../source'))) { console.error(`${OUT}: paketti ei kuulu source/-kansioon`); process.exit(1); }
  // the out folder is ours to replace: refuse one that holds something else
  if (existsSync(OUT) && readdirSync(OUT).length && !existsSync(join(OUT, 'itsearviointi/data.js'))) { console.error(`${OUT}: kansiossa on muuta kuin paketti; valitse toinen --out`); process.exit(1); }
  rmSync(OUT, { recursive: true, force: true });
  for (const [f, body] of Object.entries(files)) {
    mkdirSync(dirname(join(OUT, f)), { recursive: true });
    writeFileSync(join(OUT, f), body);
  }
  console.log(`${OUT}: ${summary}`);
  process.exit(0);
}

if (process.argv.includes('--check')) {
  const stale = Object.entries(pages).filter(([f, html]) => !existsSync(join(OUT, f)) || readFileSync(join(OUT, f), 'utf8') !== html).map(([f]) => f);
  if (stale.length) { console.error(`vanhentuneet sivut (aja ilman --check): ${stale.join(', ')}`); process.exit(1); }
  const changed = [...byId.values()].filter((x) => x.item.changed).length;
  const questions = Object.values(DOCS).reduce((n, d) => n + (d.openQuestions?.length ?? 0), 0);
  // the Launchpad bundle is built from the same files: check it as well
  const lp = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--target', 'launchpad', '--check'], { encoding: 'utf8' });
  if (lp.status !== 0) { console.error(lp.stderr.trim()); process.exit(1); }
  console.error(`ok. Kohdat: ${byId.size}. Lähteet: ${SRC.size}. Ristiviittaukset: ${LINKS.length}. Väittämät: ${nItems}, periaatteet: ${groups.length}. Korjaukset: ${changed}. Avoimet kysymykset: ${questions}. Taustakysymykset: ${SURVEY.questions.length}, avoimet: ${(SURVEY.openQuestions ?? []).length}. Linkin versio: ${versionKeys.length}.`);
  console.error(lp.stderr.trim());
  process.exit(0);
}
for (const [f, html] of Object.entries(pages)) {
  mkdirSync(dirname(join(OUT, f)), { recursive: true });
  writeFileSync(join(OUT, f), html);
}
console.log(`${Object.keys(pages).length} sivua: ${Object.keys(pages).join(', ')}`);
