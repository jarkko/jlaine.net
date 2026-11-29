// Direction B "Pelikenttä" prototype: Start, Why here (coach), Where do I stand (player),
// Where does everyone go (kokoa: the user places a whole rotation).
// Rule decisions come only from the real engine; this file never re-implements the overlap rule.
import { check, judge, rotate, ROLES, stance, centreOf, PLAYER_SIZE } from './lib/engine/index.js';
import { formations, ROTATION_ORDER } from './lib/engine-data/5-1.js';
import { copy, shy, RULE, lang, setLang, fromFi, playbookQuote, LANGS, PACKS, DEFAULT_LANG } from './i18n.js';
import { splitLang, withLang } from './route-path.js';
import { reasonsFor, SOURCE } from './directions/pelikirja-s4.js';
import { RULE_ORDER } from './directions/rule-quotes.js';
import { placeRule } from './directions/place-rule.js';
import { bubbleLines } from './directions/bubbles.js';
import { keepAimed } from './directions/bubble-tail.js';
import { createCourt, discSvg, el as svgEl } from './court.js';
import { puzzleVerdict, clampCourt, newRound, recordCheck, roundTotals } from './puzzle.js';

const LEVEL_SNAP = 0.05; // metres; a drag this close to level snaps to exactly level so "level is legal" can be seen.
const RUN_LENGTH = 6;
const EXAMPLE_GAP = PLAYER_SIZE; // metres, one disc's width: a closer 2018 example is not drawn
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const app = document.getElementById('app');

// ---------- helpers ----------
/** A verbatim rule quote and its citation (./directions/rule-quotes.js). */
const ruleQuote = (k) => [h('blockquote', { class: 'rule-q' }, RULE[k].text), h('p', { class: 'rule-cite muted' }, RULE[k].cite)];
const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'html') n.innerHTML = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) n.append(c instanceof Node ? c : document.createTextNode(c));
  return n;
};
const ICON = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  prev: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  reset: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  legal: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  illegal: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  rule: '<path d="M6 4h9l3 3v13H6z"/><path d="M9 11h6M9 15h6"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.3 3.5 5.1 3.5 8.5s-1.2 6.2-3.5 8.5c-2.3-2.3-3.5-5.1-3.5-8.5s1.2-6.2 3.5-8.5z"/>',
  vocab: '<path d="M4 5.5c2.6-1 5.3-1 8 .8v13c-2.7-1.8-5.4-1.8-8-.8z"/><path d="M20 5.5c-2.6-1-5.3-1-8 .8v13c2.7-1.8 5.4-1.8 8-.8z"/>',
};
const icon = (name, cls = '') => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', `ic ${cls}`); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = ICON[name]; return s;
};
const clone = (players) => players.map((p) => ({ ...p, feet: p.feet.map((f) => ({ heel: { ...f.heel }, toe: { ...f.toe } })) }));
// D5: a player is one marker; the engine's stance under the marker centre is what check() reads.
const at = (c) => stance(c.x, c.y);
const shift = (feet, dx, dy) => { const c = centreOf({ feet }); return at({ x: c.x + dx, y: c.y + dy }); };
const lerpFeet = (a, b, t) => { const p = centreOf({ feet: a }), q = centreOf({ feet: b }); return at({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }); };
const easeOut = (t) => 1 - Math.pow(1 - t, 4);
function tween(ms, step, done) {
  if (reduce.matches) ms = Math.min(ms, 1);
  const t0 = performance.now();
  const tick = (now) => { const t = Math.min(1, (now - t0) / ms); step(easeOut(t)); if (t < 1) requestAnimationFrame(tick); else done && done(); };
  requestAnimationFrame(tick);
}
const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch { /* not supported */ } };
function shake(node) {
  node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake');
}
const placeOf = (players, id) => players.find((p) => p.id === id).place;
// Off the court is judged by the disc's centre (D6): a disc may hang over a line, and a player near
// the side line (the passari in 1 at x ≈ 8.7) is inside.
const inCourt = (feet) => { const c = centreOf({ feet }); return c.x >= 0 && c.x <= 9 && c.y >= 0 && c.y <= 9; };
const roleName = (r) => copy.roles[r];
/** A player by role, never by place: etu-/taka- only for the two yleispelaajat (owner), e.g. "etuyleispelaaja", "hakkuri". */
const roleWho = (p) => (p.role === 'yleispelaaja' ? copy.stand.rowRole(p.role, p.place) : copy.roleWord[p.role]);
const roleLabel = (p) => { const w = roleWho(p); return w[0].toUpperCase() + w.slice(1); };

/** Sanasto: what the role letters mean, as mini discs with the full names (copy.roles). */
function vocabSheet() {
  const d = h('dialog', { class: 'sheet', 'aria-labelledby': 'vocab-t' });
  d.append(h('div', { class: 'sheet-in' },
    h('h2', { id: 'vocab-t', class: 'sheet-title' }, copy.vocab.title),
    h('ul', { class: 'vocab' }, ['passari', 'hakkuri', 'keskipelaaja', 'yleispelaaja', 'libero'].map((role) => h('li', {},
      h('span', { class: 'vocab-disc' }, discSvg({ role, place: 0, receiver: false }, { places: false })),
      h('span', { class: 'vocab-name' }, copy.roles[role])))),
    h('p', { class: 'vocab-rows' }, copy.vocab.rows),
    h('button', { class: 'btn btn-ghost', onclick: () => d.close() }, copy.about.close)));
  // a tap on the backdrop closes it, as Escape does
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  return d;
}
const vocabButton = (sheet) => h('button', { class: 'btn btn-ghost btn-sm vocab-btn', 'aria-haspopup': 'dialog', 'aria-label': copy.vocab.button, onclick: () => sheet.showModal() }, icon('vocab'), h('span', {}, copy.vocab.button));

/** Finnish line for one engine violation, from its structured fields (place numbers); "you" when youId is in it. */
function faultLine(players, v, youId) {
  const [a, b] = v.players.map((id) => placeOf(players, id));
  const [ida, idb] = v.players;
  if (v.rule === '7.4.3.1') {
    if (youId === idb) return copy.fault.youFrontBack(a);
    if (youId === ida) return copy.fault.youBackFront(b);
    return copy.fault.frontBack(b, a);
  }
  if (youId === idb) return copy.fault.youLeftOf(a);
  if (youId === ida) return copy.fault.youRightOf(b);
  return copy.fault.leftRight(a, b);
}

/** The rotation order as a 2 × 3 minimap: 4 3 2 over 5 6 1, role letters, one cell highlighted. */
function minimap(players, highlightId) {
  const at = Object.fromEntries(players.map((p) => [p.place, p]));
  const grid = h('div', { class: 'minimap', 'aria-hidden': 'true' });
  for (const pl of [4, 3, 2, 5, 6, 1]) {
    const p = at[pl];
    grid.append(h('span', { class: `mm role-${p.role} ${p.id === highlightId ? 'is-hi' : ''} ${p.receiver ? 'is-rec' : ''} ${copy.roleLetter[p.role].length > 1 ? 'is-2' : ''}` },
      h('b', {}, copy.roleLetter[p.role]), h('i', {}, String(pl))));
  }
  return grid;
}

/** Verbatim pelikirja §4 quotes with their source; nothing when §4 has none. In English and
 * Swedish the quote is translated, and its source line says so. */
function reasonNodes(rid, id, cls = 'reason') {
  const qs = reasonsFor(rid, id);
  if (!qs.length) return [];
  return [...qs.map((t) => h('p', { class: cls }, shy(playbookQuote(t)))), h('p', { class: 'reason-source' }, copy.fromFi ? copy.fromFi.playbookSource : SOURCE)];
}

function header({ title, right, onBack }) {
  const sheet = vocabSheet();
  return h('header', { class: 'bar' },
    h('button', { class: 'icon-btn', 'aria-label': onBack ? copy.why.backUp : copy.back, onclick: onBack || (() => up('')) }, icon('back')),
    h('h1', { class: 'bar-title' }, title),
    h('div', { class: 'bar-right' }, right || '', vocabButton(sheet)),
    sheet);
}

// ---------- router ----------
// Published (jlaine.net): clean paths below the base the page declares (<meta name="app-base">), e.g.
// <base>miksi/P1; every route has a static copy of the page. Sandbox: #/miksi/P1.
// The language is the route's first part, none for Finnish (route-path.js): <base>en/miksi/P1, #/en/miksi/P1.
const BASE = document.querySelector('meta[name="app-base"]')?.content || null;
// The hub one level up (…/lentislabra/ for …/lentislabra/vastaanotto/), shown on the start screen.
const HUB = BASE ? BASE.replace(/[^/]+\/$/, '') : null;
const linkIn = (l, r) => { const p = withLang(l, r); return BASE ? BASE + p + (p ? '/' : '') : `#/${p}`; };
const link = (r) => linkIn(lang, r);
const routeNow = () => (BASE ? decodeURI(location.pathname).slice(BASE.length).replace(/\.html$/, '') : location.hash.replace(/^#\/?/, ''));
if (BASE && location.hash.startsWith('#/')) { // old hash links, in the language of the hash or else of the path
  const hashed = splitLang(location.hash.slice(2));
  const l = hashed.lang !== DEFAULT_LANG ? hashed.lang : splitLang(routeNow()).lang;
  history.replaceState(null, '', linkIn(l, hashed.parts.join('/')) + location.search);
}
function nav(url, replace) {
  // replacing keeps our history.state (its depth) in both modes; location.replace would drop it
  if (!BASE) { if (replace) { history.replaceState({ depth }, '', url); route(); } else if (location.hash === url) route(); else location.hash = url; return; }
  if (replace) history.replaceState({ depth }, '', url); else history.pushState({ depth: depth + 1 }, '', url);
  route();
}
function go(r) { nav(link(r)); }
// Each history entry of ours carries its depth, so the in-app back does what the browser's does:
// step back when the entry before is ours (always the parent screen), else replace with the parent.
let depth = -1;
function up(parent) {
  if (history.state && history.state.depth > 0) history.back();
  else nav(link(parent), true); // the replaced entry keeps its depth (a deep link's parent is our first entry)
}
function route() {
  if (history.state && Number.isInteger(history.state.depth)) depth = history.state.depth;
  else { depth += 1; history.replaceState({ depth }, '', location.href); }
  const { lang: l, parts } = splitLang(routeNow());
  setLang(l);
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  app.replaceChildren();
  if (parts[0] === 'miksi') return whyHere(ROTATION_ORDER.includes(parts[1]) ? parts[1] : 'P1', parts[2] || null);
  if (parts[0] === 'missa') return ROLES.includes(parts[1]) ? standRun(parts[1]) : standPick();
  if (parts[0] === 'kokoa') {
    // the result needs a round in memory; without one (opened directly, reloaded) a new round starts
    if (parts[1] === 'tulos') return round && roundTotals(round).done ? puzzleDone() : startRound(null);
    const rid = ROTATION_ORDER.includes(parts[1]) ? parts[1] : null;
    // the round goes on at its current rotation; any other rotation starts a new round there
    if (rid && round && !roundTotals(round).done && round.order[round.i] === rid) return puzzle(rid);
    return startRound(rid);
  }
  return start();
}
addEventListener(BASE ? 'popstate' : 'hashchange', route);
// in-app links move without a reload
if (BASE) document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || !a.getAttribute('href').startsWith(BASE)) return;
  e.preventDefault(); nav(a.getAttribute('href'));
});

// ---------- Start ----------
function start() {
  document.title = copy.appName;
  const doorCourt = (kind) => {
    const host = h('div', { class: 'door-court', 'aria-hidden': 'true' });
    const c = createCourt(host);
    const f = formations[kind === 'player' ? 'P4' : 'P1'];
    if (kind === 'puzzle') {
      // five players placed, the sixth on the way in from below the end line
      const id = 'Y1', to = { x: 6.5, y: 8.1 };
      const players = f.players.map((p) => ({ ...p, receiver: false, ...(p.id === id ? { feet: at(to) } : {}) }));
      svgEl('path', { d: `M ${to.x + 0.9} 9.6 Q ${to.x + 0.8} ${to.y + 0.5} ${to.x + 0.42} ${to.y + 0.18}`, class: 'door-trail' }, c.svg.querySelector('.c-field'));
      c.render({ players, dragId: id, places: false, tags: rowTags(players) }); // as in the mode: no place numbers
    } else if (kind === 'player') {
      const hid = 'Y2';
      c.render({ players: f.players, hiddenId: hid });
      const p = centreOf(f.players.find((q) => q.id === hid));
      svgEl('circle', { cx: p.x, cy: p.y, r: 0.55, class: 'door-ping' }, c.svg);
      svgEl('circle', { cx: p.x, cy: p.y, r: 0.16, class: 'door-dot' }, c.svg);
    } else {
      const sel = f.players.find((q) => q.id === 'P');
      const links = f.players.filter((q) => [2, 6].includes(q.place)).map((b) => ({ a: sel, b, pair: b.place === 2 }));
      c.render({ players: f.players, selectedId: 'P', links });
    }
    return host;
  };
  const door = (kind, href, t, sub, cta) => h('a', { class: `door door-${kind}`, href },
    doorCourt(kind),
    h('div', { class: 'door-text' },
      h('h2', { class: 'door-title' }, t),
      h('p', { class: 'door-sub' }, sub),
      h('span', { class: `btn ${kind === 'player' ? 'btn-signal' : kind === 'puzzle' ? 'btn-ghost' : 'btn-solid'} door-cta` }, cta, icon('next'))));
  const vocab = vocabSheet();
  // Language: one tap on a segmented control, each language named in itself; the screen redraws in
  // place (no reload) and the sheet stays open in the new language. Nothing is stored.
  const from = switchedFrom; switchedFrom = null;
  const langSeg = h('div', { class: 'seg lang-seg', style: `--n: ${LANGS.length}; --i: ${LANGS.indexOf(from || lang)}` },
    h('span', { class: 'seg-thumb', 'aria-hidden': 'true' }),
    ...LANGS.map((l) => h('a', { href: linkIn(l, ''), hreflang: l, lang: l, 'aria-current': l === lang ? 'true' : null, onclick: (e) => switchLang(e, l) }, PACKS[l].copy.langName)));
  const about = h('dialog', { class: 'sheet', 'aria-labelledby': 'about-t' },
    h('div', { class: 'sheet-in' },
      h('h2', { id: 'about-t', class: 'sheet-title' }, copy.about.title),
      h('nav', { class: 'lang', 'aria-labelledby': 'lang-t' },
        h('h3', { id: 'lang-t', class: 'lang-title' }, icon('globe'), copy.about.language), langSeg),
      h('p', {}, copy.about.lead),
      ...RULE_ORDER.flatMap(ruleQuote),
      ...copy.about.body.map((p) => h('p', {}, p)),
      h('button', { class: 'btn btn-ghost', onclick: () => about.close() }, copy.about.close)));
  app.append(h('main', { class: 'start' },
    h('div', { class: 'start-head' },
      HUB && h('a', { class: 'start-crumb', href: HUB }, icon('back'), copy.hub),
      h('h1', { class: 'start-title display' }, copy.start.title),
      h('p', { class: 'start-lede' }, copy.start.lede)),
    h('div', { class: 'doors' },
      door('player', link('missa'), copy.start.playerDoor, copy.start.playerDoorSub, copy.start.playerDoorCta),
      door('coach', link('miksi/P1'), copy.start.coachDoor, copy.start.coachDoorSub, copy.start.coachDoorCta),
      door('puzzle', link('kokoa'), copy.start.puzzleDoor, copy.start.puzzleDoorSub, copy.start.puzzleDoorCta)),
    h('footer', { class: 'start-foot' },
      h('button', { class: 'link-btn', 'aria-haspopup': 'dialog', onclick: () => about.showModal() }, icon('globe', 'link-ic'), copy.start.about),
      h('button', { class: 'link-btn', onclick: () => vocab.showModal() }, copy.vocab.button)),
    about, vocab));
  if (from) { // just switched: the sheet again, in the new language, the thumb sliding over
    about.showModal();
    langSeg.querySelector('[aria-current]').focus();
    requestAnimationFrame(() => requestAnimationFrame(() => langSeg.style.setProperty('--i', LANGS.indexOf(lang))));
  }
}
let switchedFrom = null;
function switchLang(e, l) {
  if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab or window: the link as it is
  e.preventDefault();
  if (l === lang) return;
  switchedFrom = lang;
  nav(linkIn(l, ''), true); // a setting, not a step: the history entry is replaced
}

// ---------- Why here (coach) ----------
/** The rotation's formations: the base, then its alternatives (the 2018 slide's "Vaihtoehto", owner's lines). */
const modesOf = (rid) => [formations[rid], ...(formations[rid].alternatives || [])];
const altKey = (f) => f.id.slice(f.id.indexOf('-') + 1); // 'vaihtoehto', 'kakkonen'
const altIndex = (rid, key) => Math.max(0, modesOf(rid).findIndex((f, i) => i > 0 && altKey(f) === key));
const formationOf = (rid, alt) => modesOf(rid)[alt] || formations[rid];
const slideOf = (f) => (f.source.match(/dia (\d+)/) || [])[1] ?? '';

function whyHere(rotId, altWanted = false) {
  document.title = `${copy.why.title} · ${copy.rotId(rotId)}`;
  let rot = ROTATION_ORDER.indexOf(rotId);
  let alt = altWanted ? altIndex(rotId, altWanted) : 0; // 0 = base
  let base = formationOf(ROTATION_ORDER[rot], alt);
  let work = clone(base.players);
  let selectedId = null, dragId = null, decisive = [], result = null, busy = false;

  const resetBtn = h('button', { class: 'btn btn-ghost btn-sm', 'aria-label': copy.why.reset, onclick: () => reset(true), disabled: true }, icon('reset'), h('span', {}, copy.why.reset));
  const stage = h('div', { class: 'stage' });
  const court = createCourt(stage, { label: `${copy.why.title} ${copy.rotId(rotId)}`, nameOf: roleLabel });
  court.svg.setAttribute('tabindex', '0');
  const rotLabel = h('div', { class: 'rot-label' });
  const rotBar = h('div', { class: 'rot-bar' },
    h('button', { class: 'icon-btn icon-btn-lg', 'aria-label': copy.why.prev, onclick: () => turn(-1) }, icon('prev')),
    rotLabel,
    h('button', { class: 'icon-btn icon-btn-lg', 'aria-label': copy.why.next, onclick: () => turn(1) }, icon('next')));
  const panel = h('section', { class: 'panel', 'aria-live': 'polite' });
  // Formation switch (pelikirja §4 table headings), only where the slide has an alternative.
  const seg = h('div', { class: 'seg', role: 'radiogroup' });
  const modeLabel = (f, i) => shy(i === 0 ? copy.why.modeBase : f.label ? fromFi(f.label) : copy.why.modeAlt);
  function buildSeg() {
    const modes = modesOf(rid());
    seg.style.setProperty('--n', modes.length);
    seg.replaceChildren(h('span', { class: 'seg-thumb', 'aria-hidden': 'true' }),
      ...modes.map((f, i) => h('button', { type: 'button', role: 'radio', 'data-alt': String(i), onclick: () => setMode(i) }, modeLabel(f, i))));
  }
  seg.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    const n = modesOf(rid()).length;
    setMode((alt + (['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : n - 1)) % n);
    seg.querySelector(`[data-alt="${alt}"]`).focus();
  });
  const altQuote = h('figure', { class: 'alt-quote' }, h('blockquote', {}), h('figcaption', {}));
  const modeBox = h('div', { class: 'mode' }, seg, altQuote);
  app.append(h('div', { class: 'place place-why' },
    header({ title: copy.why.title, right: resetBtn }),
    h('div', { class: 'play' }, h('div', { class: 'field-col' }, stage), h('div', { class: 'side' }, rotBar, modeBox, panel))));
  const rid = () => ROTATION_ORDER[rot];
  const hashNow = () => link(`miksi/${rid()}${alt ? `/${altKey(formationOf(rid(), alt))}` : ''}`);
  function drawMode() {
    const modes = modesOf(rid());
    modeBox.hidden = modes.length < 2;
    if (modes.length < 2) return;
    if (seg.querySelectorAll('[data-alt]').length !== modes.length || seg.dataset.rid !== rid()) { buildSeg(); seg.dataset.rid = rid(); }
    seg.style.setProperty('--i', alt);
    for (const b of seg.querySelectorAll('[data-alt]')) {
      const on = Number(b.dataset.alt) === alt;
      b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1;
    }
    const a = modes[alt];
    altQuote.hidden = !alt;
    if (alt) {
      const fromSlide = altKey(a) === 'vaihtoehto';
      // a slide's sentence is a verbatim quote (translated in English and Swedish, and the caption
      // says so); the owner's line is plain text with its rule source
      altQuote.querySelector('blockquote').textContent = fromSlide ? copy.quote(playbookQuote(a.name)) : fromFi(a.name);
      altQuote.querySelector('figcaption').textContent = fromSlide ? copy.why.altSource(slideOf(a)) : copy.why.ownerAltSource;
    }
  }
  /** Base formation ↔ the slide's alternative: the players glide to their spots; any drag is undone. */
  function setMode(next) {
    if (busy || modesOf(rid()).length < 2 || next === alt) return;
    alt = next; drag = null; dragId = null;
    const target = formationOf(rid(), alt);
    const from = clone(work);
    work = from.map((p) => ({ ...target.players.find((q) => q.id === p.id), feet: p.feet }));
    const toById = Object.fromEntries(target.players.map((p) => [p.id, p.feet]));
    const fromById = Object.fromEntries(from.map((p) => [p.id, p.feet]));
    base = target; result = null; decisive = []; resetBtn.disabled = true;
    history.replaceState(history.state, '', hashNow());
    drawMode(); drawRotLabel(); drawPanel();
    busy = true;
    tween(360, (t) => { work.forEach((p) => { p.feet = lerpFeet(fromById[p.id], toById[p.id], t); }); draw(); },
      () => { work = clone(target.players); busy = false; draw(); drawRotLabel(); });
  }

  // Links to the players this place is compared with (placeRule: pair and row neighbours).
  const linksFor = (id) => {
    const me = work.find((p) => p.id === id);
    const { pair, row } = placeRule(me.place);
    const at = (pl) => work.find((p) => p.place === pl);
    return [{ a: me, b: at(pair), pair: true }, ...row.map((pl) => ({ a: me, b: at(pl), pair: false }))];
  };
  function draw() {
    court.render({ players: work, selectedId, dragId, decisive, links: selectedId && !dragId && !decisive.length ? linksFor(selectedId) : [] });
  }
  function drawRotLabel() {
    rotLabel.replaceChildren(
      h('div', { class: 'rot-name' }, h('span', { class: 'rot-big display' }, copy.rotId(ROTATION_ORDER[rot])), h('span', { class: 'rot-sub' }, copy.rotationName(ROTATION_ORDER[rot].slice(1)))),
      minimap(work, selectedId));
  }
  function drawPanel() {
    panel.replaceChildren();
    if (result) return panel.append(verdictCard(result));
    if (!selectedId) {
      panel.append(h('p', { class: 'hint' }, copy.why.hint),
        h('div', { class: 'legend' },
          h('span', { class: 'lg lg-rec' }, h('i'), copy.why.receivers),
          h('span', { class: 'lg lg-other' }, h('i'), copy.why.notReceiver)));
      return;
    }
    const p = work.find((q) => q.id === selectedId);
    const say = h('div', { class: 'say' }, ...bubbleLines(base.id, p.id).map((l) => h('p', l.choice ? { class: 'choice' } : {}, shy(fromFi(l.text)))));
    panel.append(
      h('div', { class: 'who' },
        h('span', { class: `who-plate role-${p.role}` }, copy.roleLetter[p.role], h('small', {}, p.place)),
        h('div', {}, h('h2', { class: 'who-role' }, shy(roleName(p.role))),
          h('p', { class: 'who-meta' }, `${copy.place(p.place)} · ${p.receiver ? copy.why.receiverInline : copy.why.notReceiverInline}`))),
      say,
      h('details', { class: 'rule rule-src' }, h('summary', {}, icon('rule'), copy.why.ruleSource),
        ...['feet', '7.4.3.1', '7.4.3.2', 'moment'].flatMap(ruleQuote)),
      ...reasonNodes(ROTATION_ORDER[rot], p.id));
    keepAimed(say, () => stage.querySelector('.sel-ring'));
  }
  function verdictCard(r) {
    const kind = r.type;
    const head = { illegal: copy.why.illegal, legal: copy.why.legalMoved, level: copy.why.level, off: copy.why.offCourt }[kind];
    const card = h('div', { class: `verdict v-${kind}` });
    const iconName = kind === 'illegal' || kind === 'off' ? 'illegal' : 'legal';
    const top = h('div', { class: 'verdict-top' }, h('span', { class: 'verdict-ic' }, icon(iconName)), h('h2', { class: 'verdict-head' }, shy(head)));
    card.append(top);
    let line = '';
    if (kind === 'illegal') line = r.violations.map((v) => faultLine(work, v)).join(' ');
        if (kind === 'level') line = copy.why.levelLine(...r.level.players.map((id) => placeOf(work, id)));
    if (kind === 'off') line = copy.why.offCourt && copy.why.offCourtLine;
    const body = h('div', { class: 'verdict-body' });
    if (line) body.append(h('p', { class: 'verdict-line' }, line));
    card.append(body);
    if (kind === 'off') card.append(h('div', { class: 'rule-off' }, ...ruleQuote('inCourt')));
    if (kind === 'illegal' || kind === 'level') {
      const rules = [...new Set((r.violations?.length ? r.violations : [r.level]).map((v) => v.rule))];
      card.append(h('details', { class: 'rule' }, h('summary', {}, icon('rule'), `${rules.length > 1 ? copy.why.rules : copy.why.rule} ${rules.join(', ')}`),
        ...['feet', ...rules, 'moment'].flatMap(ruleQuote)));
    }
    return card;
  }
  function reset(animate) {
    const from = clone(work);
    result = null; decisive = []; resetBtn.disabled = true;
    const to = base.players;
    if (!animate) { work = clone(to); draw(); drawPanel(); return; }
    busy = true;
    tween(260, (t) => { work.forEach((p, i) => { p.feet = lerpFeet(from[i].feet, to[i].feet, t); }); draw(); },
      () => { work = clone(to); busy = false; draw(); drawPanel(); });
  }
  function turn(step) {
    if (busy) return;
    const next = (rot + step + 6) % 6;
    // The chosen formation carries over where the next slide has an alternative; else the base.
    alt = alt ? altIndex(ROTATION_ORDER[next], altKey(formationOf(rid(), alt))) : 0;
    const target = formationOf(ROTATION_ORDER[next], alt);
    // M3: everyone moves one place on together; the engine's rotate() gives the new places.
    const rotated = rotate(base.players, step);
    const placeById = Object.fromEntries(rotated.map((p) => [p.id, p.place]));
    for (const p of target.players) console.assert(placeById[p.id] === p.place, `rotate() and data disagree for ${p.id}`);
    const from = clone(work);
    work = from.map((p) => ({ ...target.players.find((q) => q.id === p.id), feet: p.feet }));
    const toById = Object.fromEntries(target.players.map((p) => [p.id, p.feet]));
    const fromById = Object.fromEntries(from.map((p) => [p.id, p.feet]));
    rot = next; base = target; result = null; decisive = []; resetBtn.disabled = true;
    history.replaceState(history.state, '', hashNow());
    document.title = `${copy.why.title} · ${copy.rotId(ROTATION_ORDER[rot])}`;
    drawRotLabel(); drawMode(); drawPanel();
    rotLabel.classList.remove('flip'); void rotLabel.offsetWidth; rotLabel.classList.add('flip');
    busy = true;
    tween(420, (t) => { work.forEach((p) => { p.feet = lerpFeet(fromById[p.id], toById[p.id], t); }); draw(); },
      () => { work = clone(target.players); busy = false; draw(); });
  }

  // drag (pointer) and keyboard move share one pipeline: place -> snap to level -> check()
  function placeDragged(id, feet) {
    const p = work.find((q) => q.id === id);
    p.feet = feet;
    let res = check({ players: work });
    const near = res.comparisons.filter((c) => c.players.includes(id) && c.legal !== undefined && Math.abs(c.margin) > 1e-12 && Math.abs(c.margin) < LEVEL_SNAP);
    let dx = 0, dy = 0;
    for (const c of near.sort((a, b) => Math.abs(a.margin) - Math.abs(b.margin))) {
      const second = c.players[1] === id;
      const adj = second ? -c.margin : c.margin;
      if (c.rule === '7.4.3.1' && dy === 0) dy = adj;
      if (c.rule === '7.4.3.2' && dx === 0) dx = adj;
    }
    if (dx || dy) { p.feet = shift(feet, dx, dy); res = check({ players: work }); }
    const mine = res.violations.filter((v) => v.players.includes(id));
    const levels = res.comparisons.filter((c) => c.level && c.players.includes(id));
    return { res, mine, levels, snapped: !!(dx || dy) };
  }
  let lastFault = false;
  function liveMark(r) {
    decisive = r.mine.length ? r.mine.map((v) => ({ ...v, kind: 'fault', margin: r.res.comparisons.find((c) => c.rule === v.rule && c.players.join() === v.players.join()).margin }))
      : r.levels.map((c) => ({ ...c, kind: 'level' }));
    const fault = r.mine.length > 0;
    if (fault && !lastFault) { buzz(12); stage.classList.remove('cross'); void stage.offsetWidth; stage.classList.add('cross'); }
    lastFault = fault;
  }
  function settle(id) {
    const p = work.find((q) => q.id === id);
    const orig = base.players.find((q) => q.id === id);
    if (!inCourt(p.feet)) {
      const from = p.feet;
      result = { type: 'off' }; decisive = [];
      tween(260, (t) => { p.feet = lerpFeet(from, orig.feet, t); draw(); }, () => { p.feet = clone([orig])[0].feet; draw(); });
      drawPanel(); shake(stage); buzz([20, 40, 20]); return;
    }
    const r = placeDragged(id, p.feet);
    liveMark(r);
    const moved = Math.hypot(centreOf(p).x - centreOf(orig).x, centreOf(p).y - centreOf(orig).y) > 0.02;
    if (r.res.violations.length) {
      result = { type: 'illegal', violations: r.res.violations, decisive };
      shake(stage); buzz([25, 40, 25]);
    } else if (r.levels.length) {
      result = { type: 'level', level: r.levels[0], decisive };
      buzz(10);
    } else if (moved) {
      result = { type: 'legal', role: p.role, decisive: [] };
      buzz(8);
    } else result = null;
    resetBtn.disabled = !moved;
    draw(); drawPanel();
  }

  // Hit target: the disc is true size (about 27 px at 390), the target at least 48 px across.
  const reach = () => Math.max(PLAYER_SIZE / 2 + 0.1, 24 / (court.svg.getBoundingClientRect().width / court.svg.viewBox.baseVal.width || 1));
  const nearest = (pt) => {
    let best = null;
    const r = reach();
    for (const p of work) {
      const c = centreOf(p);
      const d = Math.hypot(pt.x - c.x, pt.y - c.y);
      if (d < r && (!best || d < best.d)) best = { p, d };
    }
    return best && best.p;
  };
  let drag = null;
  court.svg.addEventListener('pointerdown', (e) => {
    if (busy) return;
    const pt = court.toCourt(e.clientX, e.clientY);
    const p = nearest(pt);
    if (!p) { selectedId = null; result = null; decisive = []; draw(); drawPanel(); drawRotLabel(); return; }
    court.svg.setPointerCapture(e.pointerId);
    drag = { id: p.id, start: pt, centre: centreOf(p), moved: false, pointer: e.pointerId };
    selectedId = p.id; result = null;
    draw(); drawPanel(); drawRotLabel();
  });
  court.svg.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pointer) return;
    const pt = court.toCourt(e.clientX, e.clientY);
    const dx = pt.x - drag.start.x, dy = pt.y - drag.start.y;
    if (!drag.moved && Math.hypot(dx, dy) < 0.12) return;
    drag.moved = true; dragId = drag.id;
    liveMark(placeDragged(drag.id, at({ x: drag.centre.x + dx, y: drag.centre.y + dy })));
    draw();
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.pointer) return;
    const d = drag; drag = null; dragId = null;
    if (d.moved) settle(d.id); else draw();
  };
  court.svg.addEventListener('pointerup', end);
  court.svg.addEventListener('pointercancel', end);
  court.svg.addEventListener('keydown', (e) => {
    const order = [...work].sort((a, b) => a.place - b.place);
    if (e.key === 'Tab') return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const i = selectedId ? order.findIndex((p) => p.id === selectedId) : -1;
      selectedId = order[(i + 1) % 6].id; result = null; decisive = []; draw(); drawPanel(); drawRotLabel(); return;
    }
    const mv = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
    if (mv && selectedId) {
      e.preventDefault();
      const p = work.find((q) => q.id === selectedId);
      p.feet = shift(p.feet, ...mv);
      settle(selectedId);
    }
  });
  addEventListener('keydown', function keys(e) {
    if (!document.body.contains(court.svg)) return removeEventListener('keydown', keys);
    if (document.activeElement === court.svg || document.activeElement?.closest?.('.seg')) return;
    if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1);
  });
  draw(); drawRotLabel(); drawMode(); drawPanel();
  // screenshot hooks: ?demo=select | illegal | level | legal (simulates a drag through the same pipeline)
  const demo = new URLSearchParams(location.search).get('demo');
  const sim = (id, dx, dy) => { selectedId = id; const p = work.find((q) => q.id === id); p.feet = shift(p.feet, dx, dy); settle(id); drawRotLabel(); };
  if (demo === 'select') { selectedId = 'P'; draw(); drawPanel(); drawRotLabel(); }
  if (demo === 'illegal') setTimeout(() => sim('H', 0.4, 3.3), 30);
  if (demo === 'level') setTimeout(() => sim('Y2', 0, -2.53), 30);
  if (demo === 'legal') setTimeout(() => sim('K2', 0.6, 0.5), 30);
}

// ---------- Where do I stand (player) ----------
function standPick() {
  document.title = copy.stand.title;
  const order = ['passari', 'hakkuri', 'keskipelaaja', 'yleispelaaja', 'libero'];
  app.append(h('div', { class: 'place place-pick' },
    header({ title: copy.stand.title }),
    h('main', { class: 'pick' },
      h('h2', { class: 'pick-title display' }, copy.stand.pickRole),
      h('p', { class: 'pick-sub' }, copy.stand.pickRoleSub),
      h('div', { class: 'roles' }, order.map((r) => h('a', { class: 'role-tile', href: link(`missa/${r}`) },
        h('span', { class: `role-plate role-${r}` }, copy.roleLetter[r]), h('span', { class: 'role-name' }, shy(copy.roles[r])), icon('next')))))));
}

function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function standRun(role) {
  document.title = `${copy.stand.title} · ${copy.roles[role]}`;
  const queue = shuffle(ROTATION_ORDER).slice(0, RUN_LENGTH);
  // The question never gives the asked player's place away (owner): role with its row prefix only.
  const results = [];
  let i = 0, answered = null, q = null;

  const pips = h('ol', { class: 'pips', 'aria-label': copy.stand.question(1, RUN_LENGTH) });
  const stage = h('div', { class: 'stage stage-tap' });
  const court = createCourt(stage, { label: copy.stand.prompt, nameOf: roleLabel });
  const crosshair = { x: 4.5, y: 5 };
  court.svg.setAttribute('tabindex', '0');
  const prompt = h('section', { class: 'panel panel-stand', 'aria-live': 'polite' });
  app.append(h('div', { class: 'place place-stand' },
    header({ title: copy.roles[role], right: pips, onBack: () => up('missa') }),
    h('div', { class: 'play' }, h('div', { class: 'field-col' }, stage), h('div', { class: 'side' }, prompt))));

  function hiddenFor(f) {
    const c = f.players.filter((p) => p.role === role);
    return c[Math.floor(Math.random() * c.length)];
  }
  function drawPips() {
    pips.replaceChildren(...Array.from({ length: RUN_LENGTH }, (_, k) => h('li', {
      class: `pip ${results[k] ? `v-${results[k].verdict}` : ''} ${k === i && !answered ? 'is-now' : ''}`,
    }, results[k] ? icon(results[k].verdict) : '')));
    pips.setAttribute('aria-label', copy.stand.question(Math.min(i + 1, RUN_LENGTH), RUN_LENGTH));
  }
  function ask() {
    const rid = queue[i];
    // Base or the slide's alternative, at random where there is one; judge and example share it.
    const f = formations[rid] /* base formations only: the slide's alternative is a "tarvittaessa" option and lives behind the switch in Miksi tässä? (owner, 2026-11-04) */;
    const hidden = hiddenFor(f);
    q = { rid, f, hidden };
    answered = null;
    court.render({ players: f.players, hiddenId: hidden.id });
    prompt.replaceChildren(...[
      // the rotation is shown for every role, the passari included (owner, 2026-11-02)
      h('div', { class: 'ask' },
        h('div', { class: 'ask-rot' }, h('span', { class: 'rot-big display' }, copy.rotId(rid)), h('span', { class: 'rot-sub' }, copy.rotationName(rid.slice(1)))),
      ),
      h('h2', { class: 'ask-q display' }, copy.stand.prompt),
      h('p', { class: 'ask-you' }, h('span', { class: `you-plate role-${role}` }, copy.roleLetter[role]), copy.stand.you(shy(copy.stand.rowRole(role, hidden.place)))),
      h('p', { class: 'ask-hint' }, copy.stand.tapHint)].filter(Boolean));
    drawPips();
    stage.classList.add('is-asking');
  }
  function answer(tap) {
    if (answered) return;
    const res = judge(q.f, q.hidden.id, tap); // M9, D4: every legal answer is legal; the 2018 spot is an example
    answered = res; results.push({ rid: q.rid, verdict: res.verdict });
    stage.classList.remove('is-asking');
    const tapFeet = stance(tap.x, tap.y);
    const answeredPlayers = q.f.players.map((p) => (p.id === q.hidden.id ? { ...p, feet: tapFeet } : p));
    const comps = check({ players: answeredPlayers }).comparisons;
    const decisive = res.violations.map((v) => ({ ...v, kind: 'fault', margin: comps.find((c) => c.rule === v.rule && c.players.join() === v.players.join()).margin }));
    const youId = q.hidden.id;
    const base = { players: q.f.players.map((p) => (p.id === youId ? { ...p, feet: tapFeet } : p)), youId, decisive, verdict: res.verdict };
    // one marker at the tap carries the verdict; the 2018 spot is a quiet ghost beside it (D4),
    // left out when it is about a marker's width from the tap or closer
    const showExample = res.distance >= EXAMPLE_GAP;
    court.render({ ...base, example: showExample ? res.example : null });
    if (res.verdict === 'illegal') { shake(stage); buzz([25, 40, 25]); } else {
      buzz(10);
    }
    // panel: the verdict and its one line, next to the next action
    const last = i === RUN_LENGTH - 1;
    const head = res.verdict === 'illegal' ? copy.stand.illegal : copy.stand.legal;
    const line = res.verdict === 'illegal' ? res.violations.map((v) => faultLine(answeredPlayers, v, q.hidden.id)).join(' ') : '';
    const slide = (q.f.source.match(/dia (\d+)/) || [])[1];
    const nextBtn = h('button', { class: 'btn btn-signal next-btn', onclick: () => { i += 1; if (i >= RUN_LENGTH) done(); else ask(); } },
      last ? copy.stand.finish : copy.stand.next, icon('next'));
    const card = h('div', { class: `verdict answer-bar v-${res.verdict}` },
      h('span', { class: 'verdict-ic' }, icon(res.verdict)),
      h('div', { class: 'verdict-lines' }, h('h2', { class: 'verdict-head' }, shy(head)), line ? h('p', { class: 'verdict-line' }, line) : ''),
      nextBtn);
    const legend = showExample ? h('p', { class: 'verdict-example' }, h('span', { class: 'ex-key', 'aria-hidden': 'true' }), copy.stand.exampleLine(slide)) : null;
    prompt.replaceChildren(card, legend || '');
    drawPips();
    requestAnimationFrame(() => nextBtn.focus({ preventScroll: true }));
  }
  court.svg.addEventListener('pointerdown', (e) => {
    if (answered) return;
    const pt = court.toCourt(e.clientX, e.clientY);
    if (pt.x < 0 || pt.x > 9 || pt.y < 0 || pt.y > 9) { shake(stage); return; }
    e.preventDefault();
    answer(pt);
  });
  court.svg.addEventListener('keydown', (e) => {
    if (answered) return;
    const mv = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, -0.25], ArrowDown: [0, 0.25] }[e.key];
    if (mv) {
      e.preventDefault();
      crosshair.x = Math.min(9, Math.max(0, crosshair.x + mv[0])); crosshair.y = Math.min(9, Math.max(0, crosshair.y + mv[1]));
      court.render({ players: q.f.players, hiddenId: q.hidden.id });
      svgEl('circle', { cx: crosshair.x, cy: crosshair.y, r: 0.3, class: 'crosshair' }, court.svg.querySelector('.c-marks'));
    }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); answer({ ...crosshair }); }
  });
  function done() {
    const n = (v) => results.filter((r) => r.verdict === v).length;
    stage.classList.remove('is-asking');
    app.replaceChildren(h('div', { class: 'place place-done' },
      header({ title: copy.roles[role], onBack: () => up('missa') }),
      h('main', { class: 'done' },
        h('h2', { class: 'done-title' }, copy.stand.done),
        h('p', { class: 'done-score display' }, h('span', {}, String(n('legal'))), h('small', {}, `/${RUN_LENGTH}`)),
        h('ol', { class: 'done-list' }, results.map((r) => h('li', { class: `v-${r.verdict}` },
          h('span', { class: 'done-rot' }, copy.rotId(r.rid)),
          h('span', { class: 'done-ic' }, icon(r.verdict)),
          h('span', {}, copy.stand.tally[r.verdict])))),
        h('div', { class: 'done-actions' },
          h('button', { class: 'btn btn-signal btn-block', onclick: () => route() }, copy.stand.again),
          h('button', { class: 'btn btn-ghost btn-block', onclick: () => up('missa') }, copy.stand.changeRole)))));
    app.querySelector('.btn-signal').focus({ preventScroll: true });
  }
  ask();
  // test hook for screenshots: ?demo=legal | near | illegal answers the first question with a judged tap
  // (legal about 2.2 m from the example, near 0.5 m, illegal 1.2 m)
  const demo = new URLSearchParams(location.search).get('demo');
  if (demo) setTimeout(() => demoAnswer(demo), 50);
  function demoAnswer(kind) {
    let best = null;
    for (let y = 0.3; y < 8.8; y += 0.1) for (let x = 0.3; x < 8.8; x += 0.1) {
      const r = judge(q.f, q.hidden.id, { x, y });
      if (r.verdict !== (kind === 'near' ? 'legal' : kind)) continue;
      const score = Math.abs(r.distance - ({ illegal: 1.2, legal: 2.2, near: 0.5 }[kind]));
      if (!best || score < best.score) best = { score, x, y };
    }
    if (best) answer({ x: best.x, y: best.y });
  }
  window.__done = () => { while (results.length < RUN_LENGTH) results.push({ rid: queue[results.length], verdict: ['legal', 'illegal'][results.length % 2] }); done(); };
}

// ---------- Where does everyone go (kokoa) ----------
// A round: the six rotations once each, in random order (a deep link's rotation first). In each the
// user places the six players from the bench; the verdict is the engine's only (puzzle.js -> check()),
// and any arrangement legal under the overlap rule passes. The first check of each rotation is its
// score; after it the playbook's formation shows as dashed ghosts. Before the verdict no place number
// shows anywhere (that is the answer): each disc carries its role letter, the yleispelaajat "etu" or
// "taka". Nothing is stored: the round lives in this page's memory, a reload starts over.
let round = null;
const BENCH_ORDER = ['passari', 'hakkuri', 'keskipelaaja', 'yleispelaaja', 'libero'];
const front = (p) => [2, 3, 4].includes(p.place);
const rowTags = (players) => Object.fromEntries(players.filter((p) => p.role === 'yleispelaaja').map((p) => [p.id, front(p) ? copy.puzzle.tag.front : copy.puzzle.tag.back]));
/** The bench in one order for every rotation (role, then etu before taka), so it gives no order away. */
const benchOrder = (players) => [...players].sort((a, b) => BENCH_ORDER.indexOf(a.role) - BENCH_ORDER.indexOf(b.role) || front(b) - front(a));

function startRound(first) {
  round = newRound(ROTATION_ORDER, first);
  history.replaceState(history.state, '', link(`kokoa/${round.order[0]}`) + location.search);
  return puzzle(round.order[0]);
}

/** The round's progress in the header: a pip per rotation, a tick or a cross once it is checked. */
function roundPips() {
  const pips = h('ol', { class: 'pips' });
  const draw = () => {
    pips.replaceChildren(...round.order.map((rid, k) => {
      const r = round.results[rid];
      return h('li', { class: `pip ${r ? `v-${r.legal ? 'legal' : 'illegal'}` : ''} ${k === round.i && !r ? 'is-now' : ''}` }, r ? icon(r.legal ? 'legal' : 'illegal') : '');
    }));
    pips.setAttribute('aria-label', copy.puzzle.progress(round.i + 1, round.order.length));
  };
  draw();
  return { pips, draw };
}

function puzzle(rid) {
  const f = formations[rid];
  document.title = `${copy.puzzle.title} · ${copy.rotId(rid)}`;
  // The user's discs carry no receiver frame: any legal arrangement passes, so the playbook's
  // receivers would be a hint that doesn't apply. The ghosts carry the playbook after the verdict.
  const own = f.players.map((p) => ({ ...p, receiver: false }));
  const bench = benchOrder(own);
  const tags = rowTags(own);
  const player = (id) => own.find((p) => p.id === id);
  const ghosts = f.players.map((p) => ({ role: p.role, place: p.place, c: centreOf(p) }));
  const pos = {}; // id -> centre on the court (metres); absent = on the bench
  const flying = new Set(); // ids whose disc is flying back to the bench
  let selectedId = null; // picked on the bench, or selected on the court
  let dragId = null; // drawn on the court under the pointer
  let result = null; // puzzleVerdict() after Tarkista
  let keys = false; // the last move came from the keyboard (the hint names the keys)
  const last = round.i === round.order.length - 1;

  const progress = roundPips();
  const stage = h('div', { class: 'stage' });
  const court = createCourt(stage, { label: `${copy.puzzle.title} ${copy.rotId(rid)}`, nameOf: roleLabel });
  court.svg.setAttribute('tabindex', '0');
  const hint = h('p', { class: 'pz-hint' });
  const toBenchBtn = h('button', { class: 'btn btn-ghost btn-sm pz-tobench', onclick: () => { toBench(selectedId); court.svg.focus({ preventScroll: true }); } }, copy.puzzle.toBench);
  const slots = bench.map((p) => h('button', { type: 'button', class: 'slot', 'data-id': p.id },
    h('span', { class: 'slot-disc' }, discSvg(p, { places: false, tag: tags[p.id], tagFont: 0.24 }))));
  const clearBtn = h('button', { class: 'btn btn-ghost pz-clear', 'aria-label': copy.puzzle.clear, title: copy.puzzle.clear, onclick: () => clearAll(), disabled: true }, icon('reset'));
  const checkBtn = h('button', { class: 'btn btn-signal pz-check', disabled: true, onclick: () => verdict() }, copy.puzzle.check);
  const edit = h('div', { class: 'pz-edit' },
    h('div', { class: 'pz-status' }, hint, toBenchBtn),
    h('div', { class: 'bench', role: 'group', 'aria-label': copy.puzzle.bench }, slots),
    h('div', { class: 'pz-go' }, clearBtn, checkBtn));
  const panel = h('section', { class: 'panel panel-puzzle', 'aria-live': 'polite' }, edit);
  const title = h('span', { class: 'pz-title' }, h('span', { class: 'pz-rot display' }, copy.rotId(rid)), h('span', { class: 'pz-sub' }, copy.rotationName(rid.slice(1))));
  app.append(h('div', { class: 'place place-puzzle' },
    header({ title, right: progress.pips }),
    h('div', { class: 'play' }, h('div', { class: 'field-col' }, stage), h('div', { class: 'side' }, panel))));

  const onCourt = () => own.filter((p) => pos[p.id]).map((p) => ({ ...p, feet: at(pos[p.id]) }));
  function draw() {
    court.render({
      players: onCourt(), selectedId: pos[selectedId] ? selectedId : null, dragId,
      decisive: result ? result.decisive : [], ghosts: result ? ghosts : null,
      places: !!result, tags, // the place numbers are the answer: they show with the verdict
    });
  }
  function drawPanel() {
    const n = Object.keys(pos).length;
    clearBtn.disabled = n === 0;
    for (const b of slots) {
      const id = b.dataset.id, out = !!pos[id] || flying.has(id) || (drag && drag.moved && drag.id === id);
      b.classList.toggle('is-out', out);
      b.classList.toggle('is-picked', selectedId === id && !out);
      b.setAttribute('aria-pressed', String(selectedId === id));
      b.setAttribute('aria-label', pos[id] ? `${copy.puzzle.toBench}: ${roleLabel(player(id))}` : roleLabel(player(id)));
    }
    const sel = selectedId && player(selectedId);
    hint.textContent = sel ? (keys && pos[sel.id] ? copy.puzzle.hintKeys : copy.puzzle.hintPicked(shy(roleWho(sel))))
      : n < 6 ? copy.puzzle.hint : copy.puzzle.hintReady;
    toBenchBtn.hidden = !(selectedId && pos[selectedId]);
    checkBtn.disabled = n < 6;
  }
  const place = (id, c) => { pos[id] = clampCourt(c); };
  function toBench(id) {
    if (!id) return;
    delete pos[id];
    if (selectedId === id) selectedId = null;
    draw(); drawPanel();
  }
  function clearAll() {
    unverdict();
    for (const id of Object.keys(pos)) delete pos[id];
    selectedId = null; draw(); drawPanel();
  }

  // ----- verdict -----
  function verdict() {
    if (Object.keys(pos).length < 6) return;
    result = puzzleVerdict(f, pos);
    recordCheck(round, rid, result); // the first check is the score; a retry changes nothing
    progress.draw();
    selectedId = null;
    draw();
    const legal = result.verdict === 'legal';
    // every fault is marked on the court; the card says the first two and how many more there are
    const shown = result.violations.slice(0, 2), more = result.violations.length - shown.length;
    const line = legal ? '' : [...shown.map((v) => faultLine(result.players, v)), more ? copy.puzzle.moreFaults(more) : ''].join(' ').trim();
    const again = h('button', { class: `btn ${legal ? 'btn-ghost' : 'btn-signal'}`, onclick: () => { unverdict(); checkBtn.focus({ preventScroll: true }); } }, copy.puzzle.again);
    const next = h('button', { class: `btn ${legal ? 'btn-signal' : 'btn-ghost'}`, onclick: () => {
      if (last) { nav(link('kokoa/tulos'), true); return; }
      round.i += 1; nav(link(`kokoa/${round.order[round.i]}`), true);
      app.querySelector('.slot')?.focus({ preventScroll: true });
    } }, last ? copy.stand.finish : copy.why.next, icon('next'));
    panel.replaceChildren(h('div', { class: 'pz-result' },
      h('div', { class: `verdict answer-bar v-${result.verdict}` },
        h('span', { class: 'verdict-ic' }, icon(result.verdict)),
        h('div', { class: 'verdict-lines' },
          h('h2', { class: 'verdict-head' }, shy(legal ? copy.stand.legal : copy.stand.illegal)),
          line ? h('p', { class: 'verdict-line' }, line) : '')),
      h('p', { class: 'verdict-example' }, h('span', { class: 'ex-key', 'aria-hidden': 'true' }), copy.puzzle.ghostLine(slideOf(f))),
      h('div', { class: 'pz-actions' }, again, next)));
    fitCourt();
    if (legal) buzz(10); else { shake(stage); buzz([25, 40, 25]); }
    requestAnimationFrame(() => (legal ? next : again).focus({ preventScroll: true }));
  }
  /** Phone: when the verdict needs more room than the bench did (long fault lines, small screen),
   * the court gives up exactly that much, in the same frame, never animated. */
  function fitCourt() {
    stage.style.removeProperty('--pz-rest');
    if (!result || matchMedia('(min-width: 960px), (orientation: landscape) and (max-height: 520px)').matches) return; // the panel is beside the court
    // everything on the page but the court; the panel is full width, so this does not depend on the court's size
    const page = document.documentElement.scrollHeight;
    if (page <= innerHeight) return; // already fits
    const rest = page - stage.getBoundingClientRect().height;
    if (rest > 300) stage.style.setProperty('--pz-rest', `${Math.ceil(rest) + 1}px`);
  }
  addEventListener('resize', function refit() {
    if (!document.body.contains(stage)) return removeEventListener('resize', refit);
    fitCourt(); draw();
  });
  /** Back to placing: the placements stay, the verdict and the ghosts go. */
  function unverdict() {
    if (!result) return;
    result = null;
    panel.replaceChildren(edit);
    fitCourt(); draw(); drawPanel();
  }
  // ----- pointer: drag from the bench or on the court; tap to pick, tap the court to place -----
  // Hit target as in the coach mode: the true-size disc, at least 48 px across.
  const reach = () => Math.max(PLAYER_SIZE / 2 + 0.1, 24 / (court.svg.getBoundingClientRect().width / court.svg.viewBox.baseVal.width || 1));
  const nearest = (pt) => {
    let best = null;
    for (const p of onCourt()) {
      const c = centreOf(p), d = Math.hypot(pt.x - c.x, pt.y - c.y);
      if (d < reach() && (!best || d < best.d)) best = { p, d };
    }
    return best && best.p;
  };
  const overCourt = (x, y) => { const r = court.svg.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
  // Off the court the disc in hand is an HTML "lift" under the pointer; over it, the court draws it.
  let drag = null, lift = null;
  const liftTo = (l, x, y) => { l.dataset.x = x; l.dataset.y = y; l.style.transform = `translate(${x}px, ${y}px)`; };
  function startDrag(e, id, from) {
    if (drag) return; // a second finger is ignored while one drag is under way
    drag = { id, from, pointer: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, offset: { x: 0, y: 0 }, home: pos[id] ? { ...pos[id] } : null,
      seat: from === 'bench' && !!pos[id], // the empty seat of a player on the court: tap only
      picked: from === 'court' && selectedId && !pos[selectedId] ? selectedId : null };
    if (from === 'court') { const pt = court.toCourt(e.clientX, e.clientY); drag.offset = { x: pos[id].x - pt.x, y: pos[id].y - pt.y }; }
    addEventListener('pointermove', onMove); addEventListener('pointerup', onEnd); addEventListener('pointercancel', onEnd);
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.pointer || drag.seat) return;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return;
      drag.moved = true; selectedId = null; unverdict();
      lift = h('div', { class: 'lift', 'aria-hidden': 'true' }, discSvg(player(drag.id), { places: false, tag: tags[drag.id], tagFont: 0.24 }));
      app.append(lift);
    }
    e.preventDefault();
    if (overCourt(e.clientX, e.clientY)) {
      const pt = court.toCourt(e.clientX, e.clientY);
      place(drag.id, { x: pt.x + drag.offset.x, y: pt.y + drag.offset.y });
      dragId = drag.id; lift.hidden = true;
    } else {
      delete pos[drag.id]; dragId = null; lift.hidden = false; liftTo(lift, e.clientX, e.clientY);
    }
    draw(); drawPanel();
  }
  function onEnd(e) {
    if (!drag || e.pointerId !== drag.pointer) return;
    removeEventListener('pointermove', onMove); removeEventListener('pointerup', onEnd); removeEventListener('pointercancel', onEnd);
    const d = drag; drag = null; dragId = null;
    if (!d.moved) { if (e.type === 'pointerup') tap(d, e); return; }
    const l = lift; lift = null;
    if (e.type === 'pointercancel') { if (d.home) pos[d.id] = d.home; else delete pos[d.id]; }
    if (pos[d.id]) { l.remove(); buzz(6); } else flyHome(d.id, l);
    draw(); drawPanel();
  }
  /** A disc let go off the court flies back to its seat on the bench. */
  function flyHome(id, l) {
    const r = slots[bench.findIndex((p) => p.id === id)].querySelector('.slot-disc').getBoundingClientRect();
    const x0 = +l.dataset.x, y0 = +l.dataset.y, x1 = r.left + r.width / 2, y1 = r.top + r.height / 2;
    flying.add(id); l.hidden = false;
    tween(240, (t) => liftTo(l, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t), () => { l.remove(); flying.delete(id); drawPanel(); });
  }
  function tap(d, e) {
    if (d.from === 'bench') {
      if (pos[d.id]) toBench(d.id); // a seat whose player is on the court: back to the bench
      else { selectedId = selectedId === d.id ? null : d.id; draw(); drawPanel(); }
      return;
    }
    if (result) return;
    if (d.picked) { place(d.picked, court.toCourt(e.clientX, e.clientY)); selectedId = null; buzz(6); } // picked on the bench: placed here, even beside someone
    else selectedId = selectedId === d.id ? null : d.id;
    draw(); drawPanel();
  }
  court.svg.addEventListener('pointerdown', (e) => {
    if (e.button || drag) return;
    keys = false;
    const pt = court.toCourt(e.clientX, e.clientY);
    const p = nearest(pt);
    if (p) { startDrag(e, p.id, 'court'); return; }
    if (result || !selectedId) return;
    // empty floor: the picked or selected player goes here
    if (pt.x < 0 || pt.x > 9 || pt.y < 0 || pt.y > 9) { shake(stage); return; }
    place(selectedId, pt); selectedId = null; buzz(6); draw(); drawPanel();
  });
  for (const b of slots) {
    b.addEventListener('pointerdown', (e) => { if (!e.button && !drag) { keys = false; startDrag(e, b.dataset.id, 'bench'); } });
    // keyboard (Enter or Space on a seat): the player goes on the court, selected, and arrows move him
    b.addEventListener('click', (e) => {
      if (e.detail !== 0) return; // pointer taps are handled above
      const id = b.dataset.id;
      if (pos[id]) { toBench(id); return; }
      unverdict();
      keys = true; place(id, freeSpot()); selectedId = id; draw(); drawPanel();
      court.svg.focus({ preventScroll: true });
    });
  }
  const freeSpot = () => {
    for (const [x, y] of [[4.5, 4.5], [3.5, 4.5], [5.5, 4.5], [4.5, 3.5], [4.5, 5.5], [3.5, 5.5], [5.5, 5.5]]) {
      if (Object.values(pos).every((c) => Math.hypot(c.x - x, c.y - y) > PLAYER_SIZE)) return { x, y };
    }
    return { x: 4.5, y: 4.5 };
  };
  // keyboard on the court, as in the coach mode: Enter/Space selects the next player, arrows move
  // him 10 cm (Shift: 50 cm), Delete sends him back to the bench, Escape lets go
  court.svg.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') return;
    keys = true;
    const order = bench.filter((p) => pos[p.id]); // the bench's order: never the places
    if ((e.key === 'Enter' || e.key === ' ') && order.length) {
      e.preventDefault();
      const i = order.findIndex((p) => p.id === selectedId);
      selectedId = order[(i + 1) % order.length].id; draw(); drawPanel(); return;
    }
    if (!selectedId || !pos[selectedId]) return;
    if (e.key === 'Escape') { selectedId = null; draw(); drawPanel(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); unverdict(); toBench(selectedId); return; }
    const k = e.shiftKey ? 0.5 : 0.1;
    const mv = { ArrowLeft: [-k, 0], ArrowRight: [k, 0], ArrowUp: [0, -k], ArrowDown: [0, k] }[e.key];
    if (mv) {
      e.preventDefault(); unverdict();
      place(selectedId, { x: pos[selectedId].x + mv[0], y: pos[selectedId].y + mv[1] });
      draw(); drawPanel();
    }
  });

  draw(); drawPanel();
  // screenshot hooks: ?demo=half | picked | filled | legal | illegal | mid | tulos. A legal arrangement
  // off the playbook's spots (everyone 45 cm left and 55 cm back), so the ghosts show beside the plates;
  // illegal swaps the players in 4 and 5. Placed and checked through the same functions as a drop.
  // mid: the round's first three rotations checked (legal, illegal, legal), then the fourth;
  // tulos: all six checked, then the result.
  const demo = new URLSearchParams(location.search).get('demo');
  const demoSpots = (fm, swap) => {
    const spot = Object.fromEntries(fm.players.map((p) => { const c = centreOf(p); return [p.id, { x: c.x - 0.45, y: c.y + 0.55 }]; }));
    if (swap) { const [a, b] = [4, 5].map((pl) => fm.players.find((p) => p.place === pl).id); [spot[a], spot[b]] = [spot[b], spot[a]]; }
    return spot;
  };
  if ((demo === 'mid' || demo === 'tulos') && round.i === 0) {
    const n = demo === 'mid' ? 3 : 6;
    round.order.slice(0, n).forEach((r, k) => recordCheck(round, r, puzzleVerdict(formations[r], demoSpots(formations[r], k % 2 === 1))));
    if (demo === 'tulos') { nav(link('kokoa/tulos'), true); return; }
    round.i = n; nav(link(`kokoa/${round.order[n]}`), true); return;
  }
  if (demo && !['mid', 'tulos'].includes(demo)) {
    const spot = demoSpots(f, demo === 'illegal');
    const ids = demo === 'half' || demo === 'picked' ? bench.slice(0, 3).map((p) => p.id) : Object.keys(spot);
    for (const id of ids) place(id, spot[id]);
    if (demo === 'picked') selectedId = bench[3].id;
    draw(); drawPanel();
    if (demo === 'legal' || demo === 'illegal') verdict();
  }
}

/** The round's result: players placed right out of 36, legal rotations out of 6, and the six
 * rotations in the order played, each a link to try it again (a new round starting there). */
function puzzleDone() {
  const t = roundTotals(round);
  document.title = `${copy.puzzle.title} · ${copy.stand.done}`;
  app.append(h('div', { class: 'place place-done' },
    header({ title: copy.puzzle.title }),
    h('main', { class: 'done' },
      h('h2', { class: 'done-title' }, copy.stand.done),
      h('p', { class: 'pz-score display' }, copy.puzzle.score(t.ok, t.players)),
      h('p', { class: 'pz-legal' }, copy.puzzle.legalCount(t.legal, t.rows.length)),
      h('ol', { class: 'pz-list' }, t.rows.map((r) => h('li', { class: `v-${r.legal ? 'legal' : 'illegal'}` },
        h('a', { href: link(`kokoa/${r.rid}`) },
          h('span', { class: 'done-rot' }, copy.rotId(r.rid)),
          h('span', { class: 'pz-row-text' }, h('span', { class: 'pz-row-name' }, copy.rotationName(r.rid.slice(1))), h('span', { class: 'pz-row-score' }, copy.puzzle.score(r.ok, 6))),
          h('span', { class: 'done-ic', 'aria-label': r.legal ? copy.stand.legal : copy.stand.illegal, role: 'img' }, icon(r.legal ? 'legal' : 'illegal')),
          icon('next', 'pz-row-go'))))),
      h('div', { class: 'done-actions' },
        h('button', { class: 'btn btn-signal btn-block', onclick: () => { round = null; nav(link('kokoa'), true); } }, copy.stand.again)))));
  app.querySelector('.btn-signal').focus({ preventScroll: true });
}

route();
