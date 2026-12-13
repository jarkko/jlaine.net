// The defence tool: Start, Why here (coach), Where do I defend (player). Mirrors the receive tool's
// shell. Every verdict comes from lib/src/defence.js (place by role, inside the version's area);
// every reason is verbatim slide text from lib/data/defence-reasons.js (M16).
import { defenceLineup, judgeDefence } from './lib/src/defence.js';
import { formations } from './lib/data/5-1.js';
import { situations, versionsOf, BLOCKER_MAX_Y, DEFENCE_PLACE_BY_ROLE, DEFENCE_PLACE_BY_ROLE_LIBERO_6, SETTER_ROWS } from './lib/data/defence-draft.js';
import { ROLE_LINES, SITUATION_LINES } from './lib/data/defence-reasons.js';
import { copy, shy } from './copy.js';
import { createCourt, el as svgEl } from './court.js';
import { versionTabs, versionLabel, tabVersions } from './versions.js';

const RUN_LENGTH = 6;
const ROLES = ['passari', 'hakkuri', 'keskipelaaja', 'yleispelaaja', 'libero'];
const SITUATION_IDS = Object.keys(situations);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const app = document.getElementById('app');

// ---------- helpers ----------
const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false && c !== '') n.append(c instanceof Node ? c : document.createTextNode(c));
  return n;
};
const ICON = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  prev: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  legal: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  illegal: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  chevron: '<path d="M7 10l5 5 5-5"/>',
};
const icon = (name, cls = '') => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', `ic ${cls}`); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = ICON[name]; return s;
};
const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch { /* not supported */ } };
function shake(node) { if (reduce.matches) return; node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake'); }
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/** Where each player of a rotation stands in a version: role, row, defensive place, spot, area. */
// D20: the tool shows our setter's row, not six rotations; each row draws its first rotation
const SETTER_ROW_IDS = ['front', 'back'];
const rotationOf = (row) => SETTER_ROWS[row][0];
/** The same player across the setter rows: the setter and the opposite by role, the others by role and row. */
const roleKey = (p) => (['passari', 'hakkuri', 'libero'].includes(p.role) ? p.role : `${p.role}/${p.row}`);
const lineupIn = (version, rid) => defenceLineup(formations[rid].players, version.table)
  .map((p) => { const s = version.places[p.defPlace]; return { ...p, x: s.x, y: s.y, blocker: s.blocker, area: s.area }; });
/** The opponents drawn: the setter in a reading-block situation, else the attacker. */
const opponentsOf = (v) => (v.opponents || []).filter((o) => o.attacker || o.setter);
const hasAreas = (v) => Object.values(v.places).some((p) => p.area);

// ---------- the team's choices (D11): the libero setting and one version per situation ----------
// They live in the link (?libero=6&versiot=a,b): the coach's link restores them, the players' link
// runs the questions against them. No link: the playbook, the libero at 5.
const teamFrom = (search) => {
  const q = new URLSearchParams(search);
  return { libero6: q.get('libero') === '6', picks: new Set((q.get('versiot') || '').split(',').filter(Boolean)) };
};
const teamQuery = (t) => {
  const parts = [];
  if (t.libero6) parts.push('libero=6');
  if (t.picks.size) parts.push(`versiot=${[...t.picks].join(',')}`);
  return parts.length ? `?${parts.join('&')}` : '';
};
const withTeam = (v, t) => (t.libero6 ? { ...v, table: DEFENCE_PLACE_BY_ROLE_LIBERO_6 } : v);
/** The version the team plays in a situation: its pick, else the playbook's. */
const teamVersion = (s, t) => tabVersions(versionsOf(s)).find((v) => t.picks.has(v.id)) || versionsOf(s)[0];
/** D11: when a team picks a version (≤ 12 words, sourced); the block call shares one line. */
const whenFor = (v) => copy.when[v.id] || (/^hyokkays-[24](-raja-|$)/.test(v.id) ? copy.when.raja : null);

// ---------- the game (D12): base before the set, then where the set goes ----------
const BASE_ID = 'lukeva-perus';
const GAME = {
  'lukeva-perus': { set: null, sub: 'basic' }, 'lukeva-etupassari': { set: null, sub: 'front' }, 'lukeva-takapassari': { set: null, sub: 'backRow' },
  'hyokkays-4': { set: 4, sub: 'whole', pass: 'high' }, 'rikkonainen-4': { set: 4, sub: 'broken', pass: 'high' }, 'nopea-4': { set: 4, pass: 'fast' },
  'hyokkays-2': { set: 2, sub: 'whole', pass: 'high' }, 'rikkonainen-2': { set: 2, sub: 'broken', pass: 'high' }, satanen: { set: 2, pass: 'slide' },
  'hyokkays-3': { set: 3 },
  // D15: a back-row attack is blocked when the block is whole; slide 24 is the broken block
  'takakentta-1-ehja': { set: 1, sub: 'whole' }, 'takakentta-1': { set: 1, sub: 'broken' },
  'takakentta-6-ehja': { set: 6, sub: 'whole' }, 'takakentta-6': { set: 6, sub: 'broken' },
};
const SETS = [null, 4, 3, 2, 1, 6];
const followsSet = (id) => GAME[id].set !== null;
// D13: after a set to 4 or 2, how the set comes (high, or fast: satanen / the fast set to 4)
const gameSituation = (set, sub, pass = 'high') => SITUATION_IDS.find((id) => GAME[id].set === set && (GAME[id].pass || 'high') === pass && (GAME[id].sub === undefined || GAME[id].sub === sub))
  || SITUATION_IDS.find((id) => GAME[id].set === set);
/** The set as the question says it (D12). */
const moveQuestion = (s) => (s.id === 'satanen' ? copy.stand.moveSlide : s.id === 'nopea-4' ? copy.stand.moveFast
  : s.attack.backRow ? copy.stand.moveBack(s.attack.from) : copy.stand.moveTo(s.attack.from, s.attack.from === 4));
const setLine = (s) => (s.id === 'satanen' ? copy.stand.slideLine : s.id === 'nopea-4' ? copy.stand.fastTo : `${s.attack.backRow ? copy.stand.backAttack(s.attack.from) : copy.stand.setTo(s.attack.from)}${GAME[s.id].sub === 'broken' ? ` ${s.attack.backRow && s.attack.from === 6 ? copy.stand.brokenBack : copy.stand.broken}` : ''}`);
const ease = (k) => 1 - (1 - k) ** 3;

// ---------- D18: the set is the cue; the set and the defence are one motion ----------
// The attack point lives in the data (v.attackPoint, derived): where their attacker hits the
// ball, the point the block lines up on (D17). Before the move is shown the ball waits in their
// setter's hands; showing it plays the set and the defenders' moves as one motion: the same
// first frame, the same duration (the set's flight time) and the same last frame, so the block
// closes in front of the attack point as the ball arrives. A fast set (the fast set to 4,
// satanen) is flatter and quicker than a high one.
// slide 18 (the base) draws no opponents: their setter is where slides 19–20 draw them, at x 3.3
const SETTER = situations['lukeva-takapassari'].opponents.find((o) => o.setter);
const attackPoint = (v) => (v.attackPoint ? { x: v.attackPoint.x, y: v.attackPoint.y } : null);
// the set starts about 1.5 m off the net, the setter's target (Lajilinjaukset 2025; defence-tool-audit.md row 51)
const SET_START_Y = -1.5;
const handsOf = (o) => ({ x: Math.round((o.x + 0.21) * 100) / 100, y: SET_START_Y });
const isFast = (id) => ['fast', 'slide'].includes(GAME[id].pass);
/** The set's flight: its time and how high it goes. */
const flightOf = (id) => (isFast(id) ? { kind: 'fast', ms: 520, peak: 0.9 } : { kind: 'high', ms: 1150, peak: 3.2 });
/** The ball at rest: at the attack point once the set is played (`out`), else in their setter's hands. */
function placeBall(court, v, out) {
  const to = attackPoint(v);
  if (to && out) court.ball(to, { at: 'attack', x: to.x, y: to.y });
  else { const at = handsOf((v.opponents || []).find((o) => o.setter) || SETTER); court.ball(at, { at: 'setter', x: at.x, y: at.y }); }
}
// the players' part: they read the set and start as it leaves the hands, and settle as it arrives
const easeInOut = (k) => (1 - Math.cos(Math.PI * k)) / 2;
/**
 * One rally moment: the set flies from their setter to the attack point while `frame(k)` moves
 * the players (k 0 → 1, eased), on one timeline. With reduced motion both jump to the end at once.
 * Marks the stage (data-moving, data-flight) while it runs. Returns a cancel that stops it without `done`.
 */
function setMoment(court, stage, v, id, frame, done) {
  const to = attackPoint(v), f = flightOf(id);
  const data = to ? { at: 'attack', x: to.x, y: to.y, ms: f.ms } : null;
  const end = () => { frame(1); if (to) court.ball(to, data); };
  if (reduce.matches) { end(); done(); return () => {}; }
  const from = handsOf(SETTER);
  Object.assign(stage.dataset, { moving: '', flight: f.kind });
  const clear = () => { delete stage.dataset.moving; delete stage.dataset.flight; };
  let live = true;
  const t0 = performance.now();
  const at = (k) => {
    frame(easeInOut(k));
    if (to) court.ball({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, h: 4 * f.peak * k * (1 - k) }, data);
  };
  const step = (now) => {
    if (!live) return;
    const k = Math.min(1, (now - t0) / f.ms);
    if (k < 1) { at(k); requestAnimationFrame(step); return; }
    live = false; clear(); end(); done();
  };
  at(0);
  requestAnimationFrame(step);
  return () => { if (live) { live = false; clear(); } };
}
/** A short tween (D11, D12); with reduced motion it jumps. Returns a cancel that stops it without `done`. */
function tween(ms, frame, done) {
  if (reduce.matches) { frame(1); done(); return () => {}; }
  let live = true;
  const t0 = performance.now();
  frame(0);
  const step = (now) => { if (!live) return; const k = Math.min(1, (now - t0) / ms); frame(ease(k)); if (k < 1) requestAnimationFrame(step); else { live = false; done(); } };
  requestAnimationFrame(step);
  return () => { live = false; };
}
/** A row of pressed/unpressed buttons with a visible caption (a group named by it). */
function seg(label, items, onPick, cls = '') {
  const btns = items.map((it) => h('button', { type: 'button', class: 'seg-btn', 'aria-pressed': 'false', 'aria-label': it.aria, onclick: () => onPick(it.key) }, it.text, it.small ? h('small', {}, it.small) : ''));
  const node = h('div', { class: `seg ${cls}` }, h('span', { class: 'seg-caption', 'aria-hidden': 'true' }, label),
    h('div', { class: 'seg-row', role: 'group', 'aria-label': label }, btns));
  return { node, set(key) { items.forEach((it, i) => btns[i].setAttribute('aria-pressed', String(it.key === key))); } };
}

/** The slide lines for a player in a version (M16): slide 17's role line, then the place's lines. */
function reasonsFor(v, p) {
  const out = [];
  const swapped = v.table !== DEFENCE_PLACE_BY_ROLE && p.row === 'back' && p.defPlace !== DEFENCE_PLACE_BY_ROLE.backRow[p.role];
  if (p.row === 'front') out.push({ text: copy.why.frontRole(p.role, p.defPlace, p.blocker) });
  else if (swapped) out.push({ text: copy.why.swapped(p.role, p.defPlace) });
  else {
    // slide 17's own caveat goes beside every "aina" line (defence-tool-audit.md row 5)
    for (const t of ROLE_LINES.back[p.role] || []) out.push({ text: t, slide: ROLE_LINES.slide });
    if ((ROLE_LINES.back[p.role] || []).some((t) => /\baina\b/.test(t))) out.push({ text: ROLE_LINES.variation, slide: ROLE_LINES.slide });
  }
  // the lines of the place: the version's own slide; version C keeps the playbook's spots (and lines);
  // A and B are derived (D9) and have no slide text of their own
  const lines = SITUATION_LINES[v.kind === 'C' ? v.alternativeTo : v.id];
  if (lines) for (const t of lines.places[p.defPlace] || []) out.push({ text: t, slide: lines.slide });
  return out;
}
function quoteNodes(items) {
  const nodes = [];
  let slide = null;
  for (const it of items) {
    if (it.slide && slide && it.slide !== slide) nodes.push(h('p', { class: 'reason-source' }, copy.source(slide)));
    nodes.push(h(it.slide ? 'blockquote' : 'p', { class: it.slide ? 'reason reason-q' : 'reason reason-rule' }, shy(it.slide ? `”${it.text}”` : it.text)));
    if (it.slide) slide = it.slide;
  }
  if (slide) nodes.push(h('p', { class: 'reason-source' }, copy.source(slide)));
  return nodes;
}
/**
 * M15: the one-club line and the slide, on every situation screen. A derived version (D9 A, B)
 * is never cited as a playbook slide: it says what it is derived from and its research source.
 */
const exampleNote = (v) => {
  const d = v.derived && copy.derived[v.id];
  if (d) return h('p', { class: 'example-note' }, copy.example(hasAreas(v)), ' ', d.how, ' ', h('span', { class: 'muted' }, copy.derivedSource(d)));
  return h('p', { class: 'example-note' }, copy.example(hasAreas(v)), ' ', h('span', { class: 'muted' }, copy.source(v.source.slide)));
};

function header({ title, right, onBack }) {
  return h('header', { class: 'bar' },
    h('button', { class: 'icon-btn', 'aria-label': onBack ? copy.backUp : copy.back, onclick: onBack || (() => up('')) }, icon('back')),
    h('h1', { class: 'bar-title' }, title),
    h('div', { class: 'bar-right' }, right || ''));
}

// ---------- router (as the receive tool's) ----------
const BASE = document.querySelector('meta[name="app-base"]')?.content || null;
const HUB = BASE ? BASE.replace(/[^/]+\/$/, '') : null;
const link = (r) => (BASE ? BASE + r + (r ? '/' : '') : `#/${r}`);
const routeNow = () => (BASE ? decodeURI(location.pathname).slice(BASE.length).replace(/\.html$/, '') : location.hash.replace(/^#\/?/, ''));
let depth = -1;
function nav(url, replace) {
  if (!BASE) { if (replace) { history.replaceState({ depth }, '', url); route(); } else if (location.hash === url) route(); else location.hash = url; return; }
  if (replace) history.replaceState({ depth }, '', url); else history.pushState({ depth: depth + 1 }, '', url);
  route();
}
function up(parent) {
  if (history.state && history.state.depth > 0) history.back();
  else nav(link(parent) + location.search, true);
}
function route() {
  if (history.state && Number.isInteger(history.state.depth)) depth = history.state.depth;
  else { depth += 1; history.replaceState({ depth }, '', location.href); }
  const parts = routeNow().split('/').filter(Boolean);
  app.replaceChildren();
  window.scrollTo(0, 0);
  if (parts[0] === 'miksi') return whyHere(SITUATION_IDS.includes(parts[1]) ? parts[1] : SITUATION_IDS[0]);
  if (parts[0] === 'missa') return ROLES.includes(parts[1]) ? standRun(parts[1]) : standPick();
  return start();
}
addEventListener(BASE ? 'popstate' : 'hashchange', route);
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
    const v = versionsOf(situations['hyokkays-4'])[0];
    const players = lineupIn(v, 'P1');
    if (kind === 'player') {
      const hid = players.find((p) => p.role === 'libero');
      c.render({ players, hiddenId: hid.id, areas: 'none', opponents: opponentsOf(v) });
      svgEl('circle', { cx: hid.x, cy: hid.y, r: 0.55, class: 'door-ping' }, c.svg);
      svgEl('circle', { cx: hid.x, cy: hid.y, r: 0.16, class: 'door-dot' }, c.svg);
    } else {
      c.render({ players, selectedId: players.find((p) => p.defPlace === 5).id, areas: 'selected', opponents: opponentsOf(v) });
    }
    return host;
  };
  const door = (kind, href, t, sub, cta) => h('a', { class: `door door-${kind}`, href },
    doorCourt(kind),
    h('div', { class: 'door-text' },
      h('h2', { class: 'door-title' }, t),
      h('p', { class: 'door-sub' }, sub),
      h('span', { class: `btn ${kind === 'player' ? 'btn-signal' : 'btn-solid'} door-cta` }, cta, icon('next'))));
  app.append(h('main', { class: 'start' },
    h('div', { class: 'start-head' },
      HUB && h('a', { class: 'start-crumb', href: HUB }, icon('back'), copy.hub),
      h('h1', { class: 'start-title display' }, copy.appName),
      h('p', { class: 'start-lede' }, copy.start.lede)),
    h('div', { class: 'doors doors-2' },
      door('coach', link('miksi'), copy.start.coachDoor, copy.start.coachDoorSub, copy.start.coachDoorCta),
      door('player', link('missa'), copy.start.playerDoor, copy.start.playerDoorSub, copy.start.playerDoorCta))));
}

// ---------- Why here (coach) ----------
// Organised by the game (D12): where the opponent sets, then what the block does; before the set,
// where their setter is. After a set the players start from the base spots and the coach predicts
// first (pedagogy-rotation-teaching.md R22: prequestions), then the move is shown. Switching a
// version tab is a compare moment (D11): the changed players move and are marked, their old spots
// stay as faint outlines, then one sourced line says when a team picks it (Alfieri et al. 2013).
function whyHere(sitId) {
  let sid = sitId, setterRow = 'back', selectedId = null, selectedKey = null;
  const team = teamFrom(location.search);
  let phase = 'shown', revealed = new Set(), predictions = new Map(), ghosts = [], movedIds = new Set(), compared = false, anim = null;
  const vers = () => tabVersions(versionsOf(situations[sid]));
  const version = () => withTeam(teamVersion(situations[sid], team), team);
  const rid = () => rotationOf(setterRow);
  const players = () => lineupIn(version(), rid());
  const baseOf = () => Object.fromEntries(lineupIn(withTeam(versionsOf(situations[BASE_ID])[0], team), rid()).map((p) => [p.id, p]));

  const stage = h('div', { class: 'stage' });
  const court = createCourt(stage, { label: copy.why.title });
  court.svg.setAttribute('tabindex', '0');
  const setSeg = seg(copy.set.caption, SETS.map((n) => (n === null ? { key: 'none', text: copy.set.none, aria: copy.set.none }
    : { key: String(n), text: String(n), aria: copy.set.to[n] })),
  // the back-row block follows the set's tempo, as on 4 (defence-tool-audit.md row 44): a high set to
  // their 1 meets the whole block, the fast pipe from their 6 one blocker (Yoshida et al. 2017)
  (k) => setSituation(gameSituation(k === 'none' ? null : Number(k), k === 'none' ? 'basic' : k === '6' ? 'broken' : 'whole')), 'seg-set');
  const blockSeg = seg(copy.set.block, [{ key: 'whole', text: copy.set.whole }, { key: 'broken', text: copy.set.broken }],
    (k) => setSituation(gameSituation(GAME[sid].set, k)));
  const passSegs = {
    4: seg(copy.set.pass, [{ key: 'high', text: copy.set.high }, { key: 'fast', text: copy.set.fast }], (k) => setSituation(gameSituation(4, 'whole', k))),
    2: seg(copy.set.pass, [{ key: 'high', text: copy.set.high }, { key: 'slide', text: copy.set.slide }], (k) => setSituation(gameSituation(2, 'whole', k))),
  };
  const setterSeg = seg(copy.set.setter, [{ key: 'basic', text: copy.set.basic }, { key: 'front', text: copy.set.front }, { key: 'backRow', text: copy.set.backRow }],
    (k) => setSituation(gameSituation(null, k)));
  const subBox = h('div', { class: 'sub-box' });
  // D20: our setter's row, one two-way choice (owner, 13 Dec), with what it changes underneath
  const oursSeg = seg(copy.ours.caption, SETTER_ROW_IDS.map((k) => ({ key: k, text: copy.ours[k], aria: copy.ours.line[k] })), (k) => setSetterRow(k), 'seg-ours');
  const oursSub = h('p', { class: 'seg-sub' });
  const oursBox = h('div', { class: 'ours-box' }, oursSeg.node, oursSub);
  const verBox = h('div', { class: 'ver-box' });
  let tabs = null;
  const liberoSw = h('button', { type: 'button', role: 'switch', class: 'switch', 'aria-checked': 'false', onclick: () => setLibero(!team.libero6) },
    h('span', { class: 'switch-track', 'aria-hidden': 'true' }, h('span', { class: 'switch-knob' })),
    h('span', { class: 'switch-text' }, copy.libero.label));
  const teamBox = h('div', { class: 'team-box' },
    liberoSw,
    h('p', { class: 'switch-sub' }, copy.libero.sub, ' ', copy.libero.when, ' ', h('span', { class: 'muted' }, `(${copy.libero.src})`)));
  const playersLink = h('a', { class: 'players-link' }, h('span', {}, h('b', {}, copy.playersLink), h('small', {}, copy.playersLinkSub)), icon('next'));
  const panel = h('section', { class: 'panel', 'aria-live': 'polite' });
  const note = h('div', { class: 'note-box' });
  app.append(h('div', { class: 'place place-why' },
    header({ title: copy.why.title }),
    h('div', { class: 'play' },
      h('div', { class: 'field-col' }, stage, note),
      h('div', { class: 'side' }, setSeg.node, subBox, oursBox, verBox, panel, teamBox, playersLink))));

  function remember() { history.replaceState(history.state, '', link(`miksi/${sid}`) + teamQuery(team)); }
  // one owner for the move: a new move, situation or setter row stops the running one
  let cancelAnim = () => {};
  function stopAnim() { cancelAnim(); cancelAnim = () => {}; anim = null; delete stage.dataset.moving; delete stage.dataset.flight; }
  // D18: the set is played once the move is shown (all of it, or a player's); before, the ball waits in their setter's hands
  const setPlayed = () => followsSet(sid) && (phase === 'shown' || revealed.size > 0);
  function resetMoves() {
    stopAnim(); ghosts = []; movedIds = new Set(); compared = false; predictions = new Map();
    phase = followsSet(sid) ? 'predict' : 'shown'; revealed = new Set();
  }
  // a new situation keeps the setter row and the selected player (same role, same row)
  function setSituation(id) {
    if (!id || id === sid) return;
    sid = id; resetMoves(); remember(); keepSelection(); draw();
  }
  // a new setter row keeps the phase: a move already shown is not asked again. The setter and the
  // opposite change rows, so they swap 1 and 2; everyone else stays (D20)
  function setSetterRow(k) {
    if (k === setterRow) return;
    predictions = new Map();
    if (phase === 'predict') revealed = new Set();
    compareMove(() => { setterRow = k; }, false, roleKey);
  }
  /** Move from the spots drawn now to the new ones: the compare moment (D11). */
  // Before the move is shown only what is drawn is compared: players still at their base spots
  // stay there, so a switch never gives the destinations away.
  // `keyOf` names the same player before and after: the id, or across setter rows the role (D20)
  function compareMove(change, isVersion, keyOf = (p) => p.id) {
    stopAnim();
    const old = Object.fromEntries(drawn().map((p) => [keyOf(p), p]));
    change();
    const now = drawn();
    const changed = now.filter((p) => old[keyOf(p)] && (old[keyOf(p)].x !== p.x || old[keyOf(p)].y !== p.y));
    ghosts = changed.map((p) => ({ x: old[keyOf(p)].x, y: old[keyOf(p)].y, place: p.defPlace }));
    movedIds = new Set(changed.map((p) => p.id));
    compared = isVersion && phase === 'shown';
    remember(); keepSelection();
    // D18: after the set, a switch replays the set with the changed players' moves
    play(new Map(changed.map((p) => [p.id, old[keyOf(p)]])), setPlayed() && changed.length > 0);
  }
  function setVersion(i) {
    const all = vers();
    if (all[i].id === teamVersion(situations[sid], team).id) return;
    compareMove(() => { for (const v of all) team.picks.delete(v.id); if (i > 0) team.picks.add(all[i].id); }, true);
  }
  function setLibero(on) { compareMove(() => { team.libero6 = on; }, false); }
  function keepSelection() {
    if (!selectedKey) return;
    const p = players().find((q) => roleKey(q) === selectedKey);
    selectedId = p ? p.id : null;
  }
  function select_(p) { selectedId = p && p.id !== selectedId ? p.id : null; selectedKey = selectedId ? roleKey(p) : null; draw(); }
  /** Animate the players in `from` (id → spot) to where they stand now; with `withSet`, as one motion with the set (D18). */
  function play(from, withSet) {
    // a move already running ends where it was heading
    stopAnim();
    if (!from.size && !withSet) { draw(); return; }
    const a = { from, k: 0 };
    anim = a;
    const finish = () => { cancelAnim = () => {}; anim = null; draw(); };
    if (withSet) { cancelAnim = setMoment(court, stage, version(), sid, (k) => { a.k = k; draw(); }, finish); return; }
    stage.dataset.moving = '';
    cancelAnim = tween(650, (k) => { a.k = k; draw(); }, () => { delete stage.dataset.moving; finish(); });
  }
  // the move is watched on the court: on a phone the button is below it, so bring the court into view
  function showCourt() {
    const r = stage.getBoundingClientRect(), top = app.querySelector('.bar').getBoundingClientRect().bottom;
    if (r.top < top || r.bottom > innerHeight) stage.scrollIntoView({ block: 'start', behavior: reduce.matches ? 'auto' : 'smooth' });
  }
  /**
   * D12, D18: show the move of these players from their base spots. It is one rally moment: the
   * set flies and every player shown so far moves from the base with it, so nobody is at their
   * spot before the ball leaves the setter's hands.
   */
  function revealMove(ids) {
    if (anim) return;
    for (const id of ids) revealed.add(id);
    if (revealed.size >= 6) phase = 'shown';
    const base = baseOf(), from = new Map();
    // one set of outlines: the base spots of the move (a switch's outlines go)
    ghosts = [];
    for (const d of players()) {
      const b = base[d.id];
      if (!revealed.has(d.id) || !b || (b.x === d.x && b.y === d.y)) continue;
      from.set(d.id, b); ghosts.push({ x: b.x, y: b.y, place: d.defPlace, base: true });
    }
    play(from, followsSet(sid));
  }
  /** Where each player is drawn: the base spot until revealed, mid-move while animating. */
  function drawn() {
    const base = baseOf();
    return players().map((p) => {
      let { x, y } = p;
      if (phase === 'predict' && !revealed.has(p.id) && base[p.id]) ({ x, y } = base[p.id]);
      if (anim && anim.from.has(p.id) && anim.k < 1) { const f = anim.from.get(p.id); x = f.x + (x - f.x) * anim.k; y = f.y + (y - f.y) * anim.k; }
      return { ...p, x, y, moved: movedIds.has(p.id) };
    });
  }

  function draw() {
    const v = version(), s = situations[sid], ps = drawn();
    document.title = `${copy.why.title} · ${copy.situations[sid]}`;
    const g = GAME[sid];
    setSeg.set(g.set === null ? 'none' : String(g.set));
    const subs = [];
    if (passSegs[g.set]) { passSegs[g.set].set(g.pass); subs.push(passSegs[g.set].node); }
    if (g.set === null) { setterSeg.set(g.sub); subs.push(setterSeg.node); } else if (g.sub) { blockSeg.set(g.sub); subs.push(blockSeg.node); }
    if (subs.length !== subBox.children.length || subs.some((n, i) => subBox.children[i] !== n)) subBox.replaceChildren(...subs);
    oursSeg.set(setterRow);
    oursSub.textContent = copy.ours.sub[setterRow];
    const all = vers();
    if (all.length > 1) {
      if (!tabs || tabs.sid !== sid) { tabs = versionTabs(all, setVersion); tabs.sid = sid; verBox.replaceChildren(tabs.node); }
      tabs.set(all.findIndex((x) => x.id === v.id));
    } else { tabs = null; verBox.replaceChildren(); }
    liberoSw.setAttribute('aria-checked', String(team.libero6));
    playersLink.setAttribute('href', link('missa') + teamQuery(team));
    Object.assign(stage.dataset, { situation: sid, version: v.id, setter: setterRow, rotation: rid(), phase, libero: team.libero6 ? '6' : '5' });
    if (followsSet(sid)) stage.dataset.from = BASE_ID; else delete stage.dataset.from;
    court.render({ players: ps, selectedId, areas: phase === 'predict' ? 'none' : 'all', opponents: opponentsOf(v), ghosts, predictions: [...predictions.values()] });
    if (!anim) placeBall(court, v, setPlayed());
    const when = compared && whenFor(v);
    note.replaceChildren(h('p', { class: 'slide-title' }, s.name), exampleNote(v),
      when ? h('p', { class: 'when-line' }, when.text, ' ', h('span', { class: 'muted' }, `(${when.src})`)) : '');
    const p = ps.find((q) => q.id === selectedId);
    const revealBtn = phase === 'predict' ? h('button', { class: 'btn btn-solid reveal-btn', onclick: () => { showCourt(); revealMove(players().map((q) => q.id)); } }, copy.predict.reveal) : '';
    if (!p) {
      if (phase === 'predict') {
        panel.replaceChildren(h('p', { class: 'ask-set' }, setLine(s)), h('p', { class: 'hint' }, copy.predict.from), h('p', { class: 'hint hint-strong' }, copy.predict.hint), revealBtn);
        return;
      }
      const lines = SITUATION_LINES[v.id];
      panel.replaceChildren(h('p', { class: 'hint' }, copy.why.hint), ...(lines ? quoteNodes(lines.all.map((t) => ({ text: t, slide: lines.slide }))) : []));
      return;
    }
    const who = copy.rowRole(p.role, p.row);
    const whoNode = h('div', { class: 'who' },
      h('span', { class: `who-plate role-${p.role}` }, copy.roleLetter[p.role], h('small', {}, String(p.defPlace))),
      h('div', {},
        h('div', { class: 'who-role' }, shy(cap(who))),
        h('div', { class: 'who-meta' }, `${copy.why.place(p.defPlace)} · ${p.blocker ? copy.why.blocker : copy.why.defender}`)));
    if (phase === 'predict' && !revealed.has(p.id)) {
      panel.replaceChildren(whoNode, h('p', { class: 'hint hint-strong' }, copy.predict.pickSpot(who)), revealBtn);
      return;
    }
    panel.replaceChildren(whoNode, ...quoteNodes(reasonsFor(v, p)), revealBtn);
  }
  court.svg.addEventListener('pointerdown', (e) => {
    if (anim) return;
    const p = court.hit(e.clientX, e.clientY, drawn());
    if (p) { e.preventDefault(); select_(p); return; }
    // D12: the coach's prediction for the selected player, then that player's move
    if (phase === 'predict' && selectedId && !revealed.has(selectedId)) {
      const pt = court.toCourt(e.clientX, e.clientY);
      if (pt.x < 0 || pt.x > 9 || pt.y < 0 || pt.y > 9) return;
      e.preventDefault();
      predictions.set(selectedId, pt);
      revealMove([selectedId]);
    }
  });
  court.svg.addEventListener('keydown', (e) => {
    const ps = players().sort((a, b) => a.defPlace - b.defPlace);
    const i = ps.findIndex((q) => q.id === selectedId);
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (d) { e.preventDefault(); select_(ps[(i + d + ps.length) % ps.length]); }
    if (e.key === 'Escape' && selectedId) { e.preventDefault(); select_(null); }
    // keyboard: the selected player's move (a prediction needs a pointer; the move can still be shown)
    if ((e.key === 'Enter' || e.key === ' ') && phase === 'predict' && selectedId && !revealed.has(selectedId) && !anim) { e.preventDefault(); revealMove([selectedId]); }
  });
  resetMoves();
  draw();
}

// ---------- Where do I defend (player) ----------
function standPick() {
  document.title = copy.stand.title;
  app.append(h('div', { class: 'place place-pick' },
    header({ title: copy.stand.title }),
    h('main', { class: 'pick' },
      h('h2', { class: 'pick-title display' }, copy.stand.pickRole),
      h('p', { class: 'pick-sub' }, copy.stand.pickRoleSub),
      h('div', { class: 'roles' }, ROLES.map((r) => h('a', { class: 'role-tile', href: link(`missa/${r}`) + location.search },
        h('span', { class: `role-plate role-${r}` }, copy.roleLetter[r]), h('span', { class: 'role-name' }, shy(copy.roles[r])), icon('next')))))));
}

/**
 * Six questions for a role: random situation and setter row (D20), no two the same. The version is the
 * team's (D11: from the coach's link, else the playbook), judged against it alone (D10). After a
 * set, the question starts from the base spots (D12).
 */
function questions(role, team) {
  const out = [], seen = new Set();
  for (let guard = 0; out.length < RUN_LENGTH && guard < 500; guard++) {
    const s = situations[pick(SITUATION_IDS)];
    const v = withTeam(teamVersion(s, team), team);
    const setter = pick(SETTER_ROW_IDS), rid = rotationOf(setter);
    const lineup = lineupIn(v, rid);
    const cands = lineup.filter((p) => p.role === role);
    if (!cands.length) continue;
    const you = pick(cands);
    const key = `${s.id}/${setter}/${you.row}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const from = followsSet(s.id) ? lineupIn(withTeam(versionsOf(situations[BASE_ID])[0], team), rid) : null;
    out.push({ s, v, setter, rid, lineup, you, from });
  }
  return out;
}

function standRun(role) {
  document.title = `${copy.stand.title} · ${copy.roles[role]}`;
  const team = teamFrom(location.search);
  const queue = questions(role, team);
  const results = [];
  let i = 0, q = null, answered = false;
  const CROSSHAIR = { x: 4.5, y: 5 };
  let crosshair = { ...CROSSHAIR };

  const pips = h('ol', { class: 'pips', 'aria-label': copy.stand.question(1, RUN_LENGTH) });
  const stage = h('div', { class: 'stage stage-tap' });
  const court = createCourt(stage, { label: copy.stand.title });
  court.svg.setAttribute('tabindex', '0');
  const prompt = h('section', { class: 'panel panel-stand', 'aria-live': 'polite' });
  const note = h('div', { class: 'note-box' });
  app.append(h('div', { class: 'place place-stand' },
    header({ title: copy.roles[role], right: pips, onBack: () => up('missa') }),
    h('div', { class: 'play' }, h('div', { class: 'field-col' }, stage), h('div', { class: 'side' }, prompt, note))));

  function drawPips() {
    pips.replaceChildren(...Array.from({ length: RUN_LENGTH }, (_, k) => h('li', {
      class: `pip ${results[k] ? `v-${results[k].verdict}` : ''} ${k === i && !answered ? 'is-now' : ''}`,
    }, results[k] ? icon(results[k].verdict) : '')));
    pips.setAttribute('aria-label', copy.stand.question(Math.min(i + 1, RUN_LENGTH), RUN_LENGTH));
  }
  const base = () => ({ players: q.lineup, hiddenId: q.you.id, areas: 'none', opponents: opponentsOf(q.v) });
  // before the answer: after a set, all six at the base spots, you marked (D12)
  const asking = () => (q.from ? { players: q.from.map((p) => ({ ...p, isYou: p.id === q.you.id })), areas: 'none', opponents: opponentsOf(q.v) } : base());
  // the version's label, only when the team does not play the playbook's (D11)
  const label = () => [q.v.kind !== 'playbook' ? versionLabel(q.v) : '', team.libero6 ? copy.libero.label : ''].filter(Boolean).join(' · ');
  // keyboard answering: arrows move a crosshair, Enter answers there; drawn while the court has
  // keyboard focus, back in the middle for every question
  const drawCrosshair = () => {
    court.render(asking());
    svgEl('circle', { cx: crosshair.x, cy: crosshair.y, r: 0.3, class: 'crosshair', 'data-crosshair': '' }, court.svg.querySelector('.c-marks'));
  };
  const keyboardOn = () => court.svg.matches(':focus-visible');
  let cancelMove = () => {};
  function ask(focus) {
    cancelMove(); cancelMove = () => {};
    q = queue[i]; answered = false; crosshair = { ...CROSSHAIR };
    delete stage.dataset.answered;
    Object.assign(stage.dataset, { situation: q.s.id, version: q.v.id, setter: q.setter, rotation: q.rid, role, row: q.you.row, libero: team.libero6 ? '6' : '5' });
    if (q.from) stage.dataset.from = BASE_ID; else delete stage.dataset.from;
    court.render(asking());
    note.replaceChildren(h('p', { class: 'slide-title' }, q.s.name), exampleNote(q.v));
    // D18: the set is named and the ball waits in their setter's hands; the answer plays the set
    const askQ = h('h2', { class: 'ask-q display' }, q.from ? shy(moveQuestion(q.s)) : copy.stand.prompt);
    const askHint = h('p', { class: 'ask-hint' }, copy.stand.tapHint);
    placeBall(court, q.v, false);
    prompt.replaceChildren(
      h('div', { class: 'ask' },
        h('div', { class: 'ask-rot' }, h('span', { class: 'ask-sit' }, shy(copy.situations[q.s.id])), h('span', { class: 'rot-sub' }, copy.ours.line[q.setter]))),
      label() ? h('p', { class: 'ask-version' }, h('span', { class: 'muted' }, `${copy.stand.playing}: `), h('b', { 'data-version-name': '' }, label())) : '',
      // owner 12 Dec: the moment asked about is named before the tap, as the coach view names it
      h('p', { class: 'ask-set' }, q.from ? setLine(q.s) : copy.stand.beforeSet),
      askQ,
      h('p', { class: 'ask-you' }, h('span', { class: `you-plate role-${role}` }, copy.roleLetter[role]), copy.stand.you(shy(copy.rowRole(role, q.you.row)))),
      askHint);
    drawPips();
    stage.classList.add('is-asking');
    // after "Seuraava" the focused button is gone: focus moves to the new question's court
    if (focus) { court.svg.focus({ preventScroll: true }); stage.scrollIntoView({ block: 'nearest' }); if (keyboardOn()) drawCrosshair(); }
  }
  function answer(tap) {
    if (answered) return;
    answered = true;
    const r = judgeDefence(q.v, { role, row: q.you.row }, tap, { blockerMaxY: BLOCKER_MAX_Y, strict: true });
    const ok = r.first === 'right' && r.area !== 'outside';
    results.push({ sit: q.s.id, verdict: ok ? 'legal' : 'illegal' });
    stage.classList.remove('is-asking');
    stage.dataset.answered = '';
    const after = { ...base(), example: { x: r.example.x, y: r.example.y, area: r.example.area }, you: { x: tap.x, y: tap.y, role, verdict: ok ? 'legal' : 'illegal' } };
    if (q.from) {
      // D12: the others move from their base spots to the version's, base spots as faint outlines
      const from = Object.fromEntries(q.from.map((p) => [p.id, p]));
      const movers = q.lineup.filter((p) => p.id !== q.you.id && (from[p.id].x !== p.x || from[p.id].y !== p.y));
      after.ghosts = movers.map((p) => ({ x: from[p.id].x, y: from[p.id].y, place: p.defPlace }));
      // D18: one motion with the set, which flies as they move
      cancelMove = setMoment(court, stage, q.v, q.s.id,
        (k) => court.render(k < 1 ? { ...after, players: q.lineup.map((p) => ({ ...p, x: from[p.id].x + (p.x - from[p.id].x) * k, y: from[p.id].y + (p.y - from[p.id].y) * k })) } : after),
        () => { cancelMove = () => {}; });
    } else court.render(after);
    if (ok) buzz(10); else { shake(stage); buzz([25, 40, 25]); }
    // verdict 1: the place by role (for a blocker, at the net); verdict 2: the area (M18)
    const placeV = r.first === 'right' ? 'legal' : 'illegal';
    const placeHead = r.first === 'right' ? copy.stand.place.right : r.why === 'net' ? copy.stand.place.net : copy.stand.place.wrong;
    const placeLine = r.first === 'wrong' ? (r.why === 'net' ? copy.stand.offNet : copy.stand.rightPlaceIs(r.expected))
      : r.blocker ? copy.stand.atNet : copy.stand.rightPlaceIs(r.tapped);
    // owner 12 Dec: the base position (before the set) asks for the spot only; the area belongs to
    // the defence after the set, and only a defender on the right spot is judged on it
    const areaJudged = !!q.from && r.first === 'right' && !r.blocker && (r.area === 'inside' || r.area === 'outside');
    const row = (k, v, head, line) => h('div', { class: `verdict-row v-${v}`, 'data-verdict': k, 'data-result': v },
      h('span', { class: 'verdict-ic' }, icon(v)),
      h('div', { class: 'verdict-lines' }, h('h3', { class: 'verdict-head' }, head), line ? h('p', { class: 'verdict-line' }, line) : ''));
    const last = i === RUN_LENGTH - 1;
    const nextBtn = h('button', { class: 'btn btn-signal next-btn', onclick: () => { i += 1; if (i >= RUN_LENGTH) done(); else ask(true); } },
      last ? copy.stand.finish : copy.stand.next, icon('next'));
    const verdicts = h('div', { class: 'verdicts' }, row('place', placeV, placeHead, placeLine),
      areaJudged ? row('area', r.area === 'inside' ? 'legal' : 'illegal', copy.stand.area[r.area], '') : '');
    prompt.replaceChildren(
      verdicts,
      h('p', { class: 'verdict-example' }, h('span', { class: 'ex-key', 'aria-hidden': 'true' }), q.v.derived && copy.derived[q.v.id] ? copy.stand.exampleLineDerived(copy.derived[q.v.id]) : copy.stand.exampleLine(q.v.source.slide)),
      nextBtn);
    drawPips();
    // both verdicts in view (below the sticky header), then the next button focused
    requestAnimationFrame(() => {
      const r = verdicts.getBoundingClientRect(), top = app.querySelector('.bar').getBoundingClientRect().bottom;
      if (r.top < top || r.bottom > innerHeight) verdicts.scrollIntoView({ block: 'start', behavior: reduce.matches ? 'auto' : 'smooth' });
      nextBtn.focus({ preventScroll: true });
    });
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
      drawCrosshair();
    }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); answer({ ...crosshair }); }
  });
  court.svg.addEventListener('focus', () => { if (!answered && keyboardOn()) drawCrosshair(); });
  court.svg.addEventListener('blur', () => { if (!answered) court.render(asking()); });
  function done() {
    const n = results.filter((r) => r.verdict === 'legal').length;
    app.replaceChildren(h('div', { class: 'place place-done' },
      header({ title: copy.roles[role], onBack: () => up('missa') }),
      h('main', { class: 'done' },
        h('h2', { class: 'done-title' }, copy.stand.done),
        h('p', { class: 'done-score display' }, h('span', {}, String(n)), h('small', {}, `/${RUN_LENGTH}`)),
        h('p', { class: 'done-tally' }, copy.stand.scoreLine),
        h('ol', { class: 'done-list done-list-1' }, results.map((r) => h('li', { class: `v-${r.verdict}` },
          h('span', { class: 'done-sit' }, shy(copy.situations[r.sit])),
          h('span', { class: 'done-ic' }, icon(r.verdict))))),
        h('div', { class: 'done-actions' },
          h('button', { class: 'btn btn-signal btn-block', onclick: () => route() }, copy.stand.again),
          h('button', { class: 'btn btn-ghost btn-block', onclick: () => up('missa') }, copy.stand.changeRole)))));
    app.querySelector('.btn-signal').focus({ preventScroll: true });
  }
  ask();
}

route();
