// Direction B "Pelikenttä" prototype: Start, Why here (coach), Where do I stand (player).
// Rule decisions come only from the real engine; this file never re-implements the overlap rule.
import { check, judge, rotate, ROLES, stance, centreOf, PLAYER_SIZE } from './lib/engine/index.js';
import { formations, ROTATION_ORDER } from './lib/engine-data/5-1.js';
import { copy, shy } from './copy.js';
import { reasonsFor, SOURCE } from './directions/pelikirja-s4.js';
import { RULE, RULE_ORDER } from './directions/rule-quotes.js';
import { placeRule } from './directions/place-rule.js';
import { bubbleLines } from './directions/bubbles.js';
import { keepAimed } from './directions/bubble-tail.js';
import { createCourt, el as svgEl } from './court.js';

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
    grid.append(h('span', { class: `mm role-${p.role} ${p.id === highlightId ? 'is-hi' : ''} ${p.receiver ? 'is-rec' : ''}` },
      h('b', {}, copy.roleLetter[p.role]), h('i', {}, String(pl))));
  }
  return grid;
}

/** Verbatim pelikirja §4 quotes with their source; nothing when §4 has none. */
function reasonNodes(rid, id, cls = 'reason') {
  const qs = reasonsFor(rid, id);
  if (!qs.length) return [];
  return [...qs.map((t) => h('p', { class: cls }, shy(t))), h('p', { class: 'reason-source' }, SOURCE)];
}

function header({ title, right, onBack }) {
  return h('header', { class: 'bar' },
    h('button', { class: 'icon-btn', 'aria-label': onBack ? copy.why.backUp : copy.back, onclick: onBack || (() => up('')) }, icon('back')),
    h('h1', { class: 'bar-title' }, title),
    h('div', { class: 'bar-right' }, right || ''));
}

// ---------- router ----------
// Published (jlaine.net): clean paths below the base the page declares (<meta name="app-base">), e.g.
// <base>miksi/P1; every route has a static copy of the page. Sandbox: #/miksi/P1.
const BASE = document.querySelector('meta[name="app-base"]')?.content || null;
const link = (r) => (BASE ? BASE + r + (r ? '/' : '') : `#/${r}`);
const routeNow = () => (BASE ? decodeURI(location.pathname).slice(BASE.length).replace(/\.html$/, '') : location.hash.replace(/^#\/?/, ''));
if (BASE && location.hash.startsWith('#/')) history.replaceState(null, '', link(location.hash.slice(2))); // old hash links
function nav(url, replace) {
  if (!BASE) { if (replace) location.replace(url); else if (location.hash === url) route(); else location.hash = url; return; }
  if (replace) history.replaceState({ depth }, '', url); else history.pushState({ depth: depth + 1 }, '', url);
  route();
}
function go(r) { nav(link(r)); }
// Each history entry of ours carries its depth, so the in-app back does what the browser's does:
// step back when the entry before is ours (always the parent screen), else replace with the parent.
let depth = -1;
function up(parent) {
  if (history.state && history.state.depth > 0) history.back();
  else { depth -= 1; nav(link(parent), true); } // the replaced entry keeps this depth
}
function route() {
  if (history.state && Number.isInteger(history.state.depth)) depth = history.state.depth;
  else { depth += 1; history.replaceState({ depth }, '', location.href); }
  const parts = routeNow().split('/').filter(Boolean);
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  app.replaceChildren();
  if (parts[0] === 'miksi') return whyHere(ROTATION_ORDER.includes(parts[1]) ? parts[1] : 'P1', parts[2] || null);
  if (parts[0] === 'missa') return ROLES.includes(parts[1]) ? standRun(parts[1]) : standPick();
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
    if (kind === 'player') {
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
      h('span', { class: `btn ${kind === 'player' ? 'btn-signal' : 'btn-solid'} door-cta` }, cta, icon('next'))));
  const about = h('dialog', { class: 'sheet', 'aria-labelledby': 'about-t' },
    h('div', { class: 'sheet-in' },
      h('h2', { id: 'about-t', class: 'sheet-title' }, copy.about.title),
      h('p', {}, copy.about.lead),
      ...RULE_ORDER.flatMap(ruleQuote),
      ...copy.about.body.map((p) => h('p', {}, p)),
      h('button', { class: 'btn btn-ghost', onclick: () => about.close() }, copy.about.close)));
  app.append(h('main', { class: 'start' },
    h('div', { class: 'start-head' },
      h('h1', { class: 'start-title display' }, copy.start.title),
      h('p', { class: 'start-lede' }, copy.start.lede)),
    h('div', { class: 'doors' },
      door('player', link('missa'), copy.start.playerDoor, copy.start.playerDoorSub, copy.start.playerDoorCta),
      door('coach', link('miksi/P1'), copy.start.coachDoor, copy.start.coachDoorSub, copy.start.coachDoorCta)),
    h('footer', { class: 'start-foot' },
      h('button', { class: 'link-btn', onclick: () => about.showModal() }, copy.start.about)),
    about));
}

// ---------- Why here (coach) ----------
/** The rotation's formations: the base, then its alternatives (the 2018 slide's "Vaihtoehto", owner's lines). */
const modesOf = (rid) => [formations[rid], ...(formations[rid].alternatives || [])];
const altKey = (f) => f.id.slice(f.id.indexOf('-') + 1); // 'vaihtoehto', 'kakkonen'
const altIndex = (rid, key) => Math.max(0, modesOf(rid).findIndex((f, i) => i > 0 && altKey(f) === key));
const formationOf = (rid, alt) => modesOf(rid)[alt] || formations[rid];
const slideOf = (f) => (f.source.match(/dia (\d+)/) || [])[1] ?? '';

function whyHere(rotId, altWanted = false) {
  document.title = `${copy.why.title} · ${rotId}`;
  let rot = ROTATION_ORDER.indexOf(rotId);
  let alt = altWanted ? altIndex(rotId, altWanted) : 0; // 0 = base
  let base = formationOf(ROTATION_ORDER[rot], alt);
  let work = clone(base.players);
  let selectedId = null, dragId = null, decisive = [], result = null, busy = false;

  const resetBtn = h('button', { class: 'btn btn-ghost btn-sm', 'aria-label': copy.why.reset, onclick: () => reset(true), disabled: true }, icon('reset'), h('span', {}, copy.why.reset));
  const stage = h('div', { class: 'stage' });
  const court = createCourt(stage, { label: `${copy.why.title} ${rotId}` });
  court.svg.setAttribute('tabindex', '0');
  const rotLabel = h('div', { class: 'rot-label' });
  const rotBar = h('div', { class: 'rot-bar' },
    h('button', { class: 'icon-btn icon-btn-lg', 'aria-label': copy.why.prev, onclick: () => turn(-1) }, icon('prev')),
    rotLabel,
    h('button', { class: 'icon-btn icon-btn-lg', 'aria-label': copy.why.next, onclick: () => turn(1) }, icon('next')));
  const panel = h('section', { class: 'panel', 'aria-live': 'polite' });
  // Formation switch (pelikirja §4 table headings), only where the slide has an alternative.
  const seg = h('div', { class: 'seg', role: 'radiogroup' });
  const modeLabel = (f, i) => shy(i === 0 ? copy.why.modeBase : f.label || copy.why.modeAlt);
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
      // a slide's sentence is a verbatim quote; the owner's line is plain text with its rule source
      altQuote.querySelector('blockquote').textContent = fromSlide ? `\u201d${a.name}\u201d` : a.name;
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
      h('div', { class: 'rot-name' }, h('span', { class: 'rot-big display' }, ROTATION_ORDER[rot]), h('span', { class: 'rot-sub' }, copy.rotationName(ROTATION_ORDER[rot].slice(1)))),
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
    const say = h('div', { class: 'say' }, ...bubbleLines(base.id, p.id).map((l) => h('p', l.choice ? { class: 'choice' } : {}, shy(l.text))));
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
    document.title = `${copy.why.title} · ${ROTATION_ORDER[rot]}`;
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
  const court = createCourt(stage, { label: copy.stand.prompt });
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
        h('div', { class: 'ask-rot' }, h('span', { class: 'rot-big display' }, rid), h('span', { class: 'rot-sub' }, copy.rotationName(rid.slice(1)))),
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
          h('span', { class: 'done-rot' }, r.rid),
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

route();
