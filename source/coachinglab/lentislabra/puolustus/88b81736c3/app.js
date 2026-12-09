// The defence tool: Start, Why here (coach), Where do I defend (player). Mirrors the receive tool's
// shell. Every verdict comes from lib/src/defence.js (place by role, inside the version's area);
// every reason is verbatim slide text from lib/data/defence-reasons.js (M16).
import { defenceLineup, judgeDefence } from './lib/src/defence.js';
import { formations, ROTATION_ORDER } from './lib/data/5-1.js';
import { situations, versionsOf, BLOCKER_MAX_Y, DEFENCE_PLACE_BY_ROLE } from './lib/data/defence-draft.js';
import { ROLE_LINES, SITUATION_LINES } from './lib/data/defence-reasons.js';
import { copy, shy } from './copy.js';
import { createCourt, el as svgEl } from './court.js';
import { versionTabs, versionLabel } from './versions.js';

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
const lineupIn = (version, rid) => defenceLineup(formations[rid].players, version.table)
  .map((p) => { const s = version.places[p.defPlace]; return { ...p, x: s.x, y: s.y, blocker: s.blocker, area: s.area }; });
/** The opponents drawn: the setter in a reading-block situation, else the attacker. */
const opponentsOf = (v) => (v.opponents || []).filter((o) => o.attacker || o.setter);
const hasAreas = (v) => Object.values(v.places).some((p) => p.area);

/** The slide lines for a player in a version (M16): slide 17's role line, then the place's lines. */
function reasonsFor(v, p) {
  const out = [];
  const swapped = v.table !== DEFENCE_PLACE_BY_ROLE && p.row === 'back' && p.defPlace !== DEFENCE_PLACE_BY_ROLE.backRow[p.role];
  if (p.row === 'front') out.push({ text: copy.why.frontRole(p.role, p.defPlace) });
  else if (swapped) out.push({ text: copy.why.swapped(p.role, p.defPlace) });
  else for (const t of ROLE_LINES.back[p.role] || []) out.push({ text: t, slide: ROLE_LINES.slide });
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
  else nav(link(parent), true);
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
      h('h1', { class: 'start-title display', 'data-placeholder': 'name' }, copy.appName),
      h('p', { class: 'start-lede' }, copy.start.lede)),
    h('div', { class: 'doors doors-2' },
      door('coach', link('miksi'), copy.start.coachDoor, copy.start.coachDoorSub, copy.start.coachDoorCta),
      door('player', link('missa'), copy.start.playerDoor, copy.start.playerDoorSub, copy.start.playerDoorCta))));
}

// ---------- Why here (coach) ----------
function whyHere(sitId) {
  let sit = SITUATION_IDS.indexOf(sitId), rot = 0, ver = 0, selectedId = null;
  const sid = () => SITUATION_IDS[sit];
  const vers = () => versionsOf(situations[sid()]);
  const version = () => vers()[ver];
  const players = () => lineupIn(version(), ROTATION_ORDER[rot]);

  const stage = h('div', { class: 'stage' });
  const court = createCourt(stage, { label: copy.why.title });
  court.svg.setAttribute('tabindex', '0');
  const select = h('select', { class: 'sit-select', 'aria-label': copy.why.situation, onchange: () => setSituation(select.selectedIndex) },
    SITUATION_IDS.map((id) => h('option', { value: id }, `${copy.situations[id]} (dia ${situations[id].source.slide})`)));
  const sitLabel = h('span', { class: 'sit-label' });
  const sitSlide = h('span', { class: 'sit-slide' });
  const sitBar = h('div', { class: 'sit-bar' },
    h('button', { class: 'icon-btn icon-btn-lg', 'aria-label': copy.why.prevSituation, onclick: () => setSituation(sit - 1) }, icon('prev')),
    h('label', { class: 'sit-pick' }, h('span', { class: 'sit-caption' }, copy.why.situation), h('span', { class: 'sit-face' }, sitLabel, icon('chevron')), sitSlide, select),
    h('button', { class: 'icon-btn icon-btn-lg', 'aria-label': copy.why.nextSituation, onclick: () => setSituation(sit + 1) }, icon('next')));
  const rotLabel = h('div', { class: 'rot-label' });
  const rotBar = h('div', { class: 'rot-bar' },
    h('button', { class: 'icon-btn icon-btn-lg', 'aria-label': copy.why.prevRotation, onclick: () => setRotation(rot - 1) }, icon('prev')),
    rotLabel,
    h('button', { class: 'icon-btn icon-btn-lg', 'aria-label': copy.why.nextRotation, onclick: () => setRotation(rot + 1) }, icon('next')));
  const verBox = h('div', { class: 'ver-box' });
  let tabs = null;
  const panel = h('section', { class: 'panel', 'aria-live': 'polite' });
  const note = h('div', { class: 'note-box' });
  app.append(h('div', { class: 'place place-why' },
    header({ title: copy.why.title }),
    h('div', { class: 'play' },
      h('div', { class: 'field-col' }, stage, note),
      h('div', { class: 'side' }, sitBar, rotBar, verBox, panel))));

  // a new situation keeps the rotation and the selected player (same role, same row)
  function setSituation(i) {
    sit = (i + SITUATION_IDS.length) % SITUATION_IDS.length; ver = 0;
    history.replaceState(history.state, '', link(`miksi/${sid()}`));
    keepSelection(); draw();
  }
  function setRotation(i) { rot = (i + 6) % 6; keepSelection(); draw(); }
  function setVersion(i) { ver = i; keepSelection(); draw(); }
  // the tapped player stays selected across rotations and versions while the same role is in the same row
  let selectedKey = null;
  function keepSelection() {
    if (!selectedKey) return;
    const p = players().find((q) => `${q.role}/${q.row}` === selectedKey);
    selectedId = p ? p.id : null;
  }
  function select_(p) { selectedId = p && p.id !== selectedId ? p.id : null; selectedKey = selectedId ? `${p.role}/${p.row}` : null; draw(); }

  function draw() {
    const v = version(), s = situations[sid()], rid = ROTATION_ORDER[rot], ps = players();
    document.title = `${copy.why.title} · ${copy.situations[sid()]}`;
    select.selectedIndex = sit;
    sitLabel.textContent = copy.situations[sid()];
    sitSlide.textContent = `dia ${s.source.slide}`;
    rotLabel.replaceChildren(h('div', { class: 'rot-name' }, h('span', { class: 'rot-big display' }, rid), h('span', { class: 'rot-sub' }, copy.rotationName(rid.slice(1)))), minimap(rid));
    if (vers().length > 1) {
      if (!tabs || tabs.sid !== sid()) { tabs = versionTabs(vers(), setVersion); tabs.sid = sid(); verBox.replaceChildren(tabs.node); }
      tabs.set(ver);
    } else { tabs = null; verBox.replaceChildren(); }
    stage.dataset.situation = sid(); stage.dataset.version = v.id; stage.dataset.rotation = rid;
    court.render({ players: ps, selectedId, areas: 'all', opponents: opponentsOf(v) });
    note.replaceChildren(h('p', { class: 'slide-title' }, v.name && v.kind !== 'playbook' && v.kind !== 'C' ? `${s.name}: ${v.name}` : s.name), exampleNote(v));
    const p = ps.find((q) => q.id === selectedId);
    if (!p) {
      const lines = SITUATION_LINES[v.kind === 'C' ? v.alternativeTo : v.id];
      panel.replaceChildren(h('p', { class: 'hint' }, copy.why.hint), ...(lines ? quoteNodes(lines.all.map((t) => ({ text: t, slide: lines.slide }))) : []));
      return;
    }
    const who = copy.rowRole(p.role, p.row);
    panel.replaceChildren(
      h('div', { class: 'who' },
        h('span', { class: `who-plate role-${p.role}` }, copy.roleLetter[p.role], h('small', {}, String(p.defPlace))),
        h('div', {},
          h('div', { class: 'who-role' }, shy(cap(who))),
          h('div', { class: 'who-meta' }, `${copy.why.place(p.defPlace)} · ${p.blocker ? copy.why.blocker : copy.why.defender}`))),
      ...quoteNodes(reasonsFor(v, p)));
  }
  function minimap(rid) {
    const at = Object.fromEntries(formations[rid].players.map((p) => [p.place, p]));
    return h('div', { class: 'minimap', 'aria-hidden': 'true' }, [4, 3, 2, 5, 6, 1].map((pl) => h('span', { class: `mm role-${at[pl].role}` }, h('b', {}, copy.roleLetter[at[pl].role]), h('i', {}, String(pl)))));
  }
  court.svg.addEventListener('pointerdown', (e) => {
    const p = court.hit(e.clientX, e.clientY, players());
    if (p) { e.preventDefault(); select_(p); }
  });
  court.svg.addEventListener('keydown', (e) => {
    const ps = players().sort((a, b) => a.defPlace - b.defPlace);
    const i = ps.findIndex((q) => q.id === selectedId);
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (d) { e.preventDefault(); select_(ps[(i + d + ps.length) % ps.length]); }
    if (e.key === 'Escape' && selectedId) { e.preventDefault(); select_(null); }
  });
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
      h('div', { class: 'roles' }, ROLES.map((r) => h('a', { class: 'role-tile', href: link(`missa/${r}`) },
        h('span', { class: `role-plate role-${r}` }, copy.roleLetter[r]), h('span', { class: 'role-name' }, shy(copy.roles[r])), icon('next')))))));
}

/** Six questions for a role: random situation, version (D10) and rotation, no two the same. */
function questions(role) {
  const out = [], seen = new Set();
  for (let guard = 0; out.length < RUN_LENGTH && guard < 500; guard++) {
    const s = situations[pick(SITUATION_IDS)];
    // D9 A and B are derived, not from the playbook: out of the run until the owner confirms them
    const v = pick(versionsOf(s).filter((x) => !x.derived));
    const rid = pick(ROTATION_ORDER);
    const lineup = lineupIn(v, rid);
    const cands = lineup.filter((p) => p.role === role);
    if (!cands.length) continue;
    const you = pick(cands);
    const key = `${s.id}/${v.id}/${rid}/${you.row}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ s, v, rid, lineup, you });
  }
  return out;
}

function standRun(role) {
  document.title = `${copy.stand.title} · ${copy.roles[role]}`;
  const queue = questions(role);
  const results = [];
  let i = 0, q = null, answered = false;
  const CROSSHAIR = { x: 4.5, y: 5 };
  let crosshair = { ...CROSSHAIR };

  const pips = h('ol', { class: 'pips', 'aria-label': copy.stand.question(1, RUN_LENGTH) });
  const stage = h('div', { class: 'stage stage-tap' });
  const court = createCourt(stage, { label: copy.stand.prompt });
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
  // keyboard answering: arrows move a crosshair, Enter answers there; drawn while the court has
  // keyboard focus, back in the middle for every question
  const drawCrosshair = () => {
    court.render(base());
    svgEl('circle', { cx: crosshair.x, cy: crosshair.y, r: 0.3, class: 'crosshair', 'data-crosshair': '' }, court.svg.querySelector('.c-marks'));
  };
  const keyboardOn = () => court.svg.matches(':focus-visible');
  function ask(focus) {
    q = queue[i]; answered = false; crosshair = { ...CROSSHAIR };
    delete stage.dataset.answered;
    Object.assign(stage.dataset, { situation: q.s.id, version: q.v.id, rotation: q.rid, role, row: q.you.row });
    court.render(base());
    note.replaceChildren(h('p', { class: 'slide-title' }, q.s.name), exampleNote(q.v));
    prompt.replaceChildren(
      h('div', { class: 'ask' },
        h('div', { class: 'ask-rot' }, h('span', { class: 'ask-sit' }, shy(copy.situations[q.s.id])), h('span', { class: 'rot-sub' }, `${q.rid} · ${copy.rotationName(q.rid.slice(1))}`))),
      h('p', { class: 'ask-version' }, h('span', { class: 'muted' }, `${copy.stand.playing}: `), h('b', { 'data-version-name': '' }, versionLabel(q.v))),
      h('h2', { class: 'ask-q display' }, copy.stand.prompt),
      h('p', { class: 'ask-you' }, h('span', { class: `you-plate role-${role}` }, copy.roleLetter[role]), copy.stand.you(shy(copy.rowRole(role, q.you.row)))),
      h('p', { class: 'ask-hint' }, copy.stand.tapHint));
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
    court.render({ ...base(), example: { x: r.example.x, y: r.example.y, area: r.example.area }, you: { x: tap.x, y: tap.y, role, verdict: ok ? 'legal' : 'illegal' } });
    if (ok) buzz(10); else { shake(stage); buzz([25, 40, 25]); }
    // verdict 1: the place by role (for a blocker, at the net); verdict 2: the area (M18)
    const placeV = r.first === 'right' ? 'legal' : 'illegal';
    const placeHead = r.first === 'right' ? copy.stand.place.right : r.why === 'net' ? copy.stand.place.net : copy.stand.place.wrong;
    const placeLine = r.first === 'wrong' ? (r.why === 'net' ? copy.stand.offNet : copy.stand.rightPlaceIs(r.expected))
      : r.blocker ? copy.stand.atNet : copy.stand.rightPlaceIs(r.tapped);
    let areaV, areaHead, areaLine = '';
    if (r.why === 'place') { areaV = 'none'; areaHead = copy.stand.area.none; areaLine = copy.stand.area.skipped; }
    else if (r.blocker) { areaV = 'none'; areaHead = copy.stand.area.none; areaLine = copy.stand.area.blocker; }
    else if (r.area === 'none') { areaV = 'none'; areaHead = copy.stand.area.none; areaLine = copy.stand.area.noneLine; }
    else { areaV = r.area === 'inside' ? 'legal' : 'illegal'; areaHead = copy.stand.area[r.area]; }
    const row = (k, v, head, line) => h('div', { class: `verdict-row v-${v}`, 'data-verdict': k, 'data-result': v },
      h('span', { class: 'verdict-ic' }, v === 'none' ? h('span', { class: 'verdict-dash' }) : icon(v)),
      h('div', { class: 'verdict-lines' }, h('h3', { class: 'verdict-head' }, head), line ? h('p', { class: 'verdict-line' }, line) : ''));
    const last = i === RUN_LENGTH - 1;
    const nextBtn = h('button', { class: 'btn btn-signal next-btn', onclick: () => { i += 1; if (i >= RUN_LENGTH) done(); else ask(true); } },
      last ? copy.stand.finish : copy.stand.next, icon('next'));
    const verdicts = h('div', { class: 'verdicts' }, row('place', placeV, placeHead, placeLine), row('area', areaV, areaHead, areaLine));
    prompt.replaceChildren(
      verdicts,
      h('p', { class: 'verdict-example' }, h('span', { class: 'ex-key', 'aria-hidden': 'true' }), copy.stand.exampleLine(q.v.source.slide)),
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
  court.svg.addEventListener('blur', () => { if (!answered) court.render(base()); });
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
