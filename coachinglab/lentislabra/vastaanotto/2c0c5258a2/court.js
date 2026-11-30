// Direction B court renderer: one SVG in metres (engine coordinates), net at the top.
// Draws only; every legal/illegal decision comes from the engine's check() and judge().
import { centreOf, PLAYER_SIZE } from './lib/engine/index.js';
import { copy } from './i18n.js';
import { CORNER, tabCorner, cornerAway } from './directions/disc-corners.js';
import { clientToSvg, svgToClient } from './directions/svg-point.js';


const NS = 'http://www.w3.org/2000/svg';
export const VB = { x: -0.8, y: -1.05, w: 10.6, h: 10.65 };
/** A player is a disc exactly the engine's player across (D6): the picture is the rule. */
export const R = PLAYER_SIZE / 2;
const BADGE_AT = R * 0.82;
const at = (c, corner) => ({ x: c.x + CORNER[corner][0] * BADGE_AT, y: c.y + CORNER[corner][1] * BADGE_AT });

/** One of the two deciding players of a fault: a cross badge on the disc's outer corner,
 * drawn above every disc so a neighbour never hides it (colour is never the only signal). */
function faultBadge(g, c, corner) {
  const q = at(c, corner);
  const b = el('g', { class: 'fault-badge', transform: `translate(${q.x} ${q.y})` }, g);
  el('circle', { r: 0.17, class: 'fault-badge-bg' }, b);
  el('path', { d: 'M -0.065 -0.065 L 0.065 0.065 M 0.065 -0.065 L -0.065 0.065', class: 'fault-badge-x' }, b);
}

let uid = 0;
export function el(name, attrs = {}, parent) {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
}

function drawField(g) {
  el('rect', { x: VB.x, y: VB.y, width: VB.w, height: VB.h, class: 'c-free' }, g);
  el('rect', { x: 0, y: 0, width: 9, height: 9, class: 'c-floor' }, g);
  // Back-row numbers sit deep in the zone, clear of the receivers (about 6 m). Zone numbers, as on A's board (owner, 2026-11-04: "the one thing good in A"): big and faint, under everything.
  const zg = el('g', { class: 'c-zones', 'aria-hidden': 'true' }, g);
  for (const [z, x, y] of [[4, 1.5, 1.5], [3, 4.5, 1.5], [2, 7.5, 1.5], [5, 1.5, 7.6], [6, 4.5, 7.6], [1, 7.5, 7.6]]) {
    const t = el('text', { x, y: y + 0.38, 'text-anchor': 'middle' }, zg); t.textContent = String(z);
  }
  const L = 0.05; // lines are 5 cm wide and part of the court (inside edge on 0 and 9)
  const line = (x, y, w, h) => el('rect', { x, y, width: w, height: h, class: 'c-line' }, g);
  line(0, 0, L, 9); line(9 - L, 0, L, 9); line(0, 9 - L, 9, L); line(0, 3 - L / 2, 9, L);
  // the net over the centre line: a band with posts, drawn on the free zone
  el('rect', { x: -0.55, y: -0.16, width: 10.1, height: 0.16, class: 'c-net' }, g);
  el('rect', { x: -0.55, y: -0.06, width: 10.1, height: 0.06, class: 'c-line' }, g);
  for (const x of [-0.62, 9.5]) el('rect', { x, y: -0.26, width: 0.12, height: 0.36, rx: 0.03, class: 'c-post' }, g);
}

/** A player's role disc, centred on where the player stands (D5: feet are not drawn), exactly
 * PLAYER_SIZE across: the role colour, the role letter, the place number as a small badge on the
 * top right (an answer's verdict takes that badge, at `opts.corner`). */
function plate(g, p, c, cls, opts = {}) {
  const pg = el('g', { class: `plate ${p ? `role-${p.role}` : ''} ${cls}`, transform: `translate(${c.x} ${c.y})` }, g);
  // the badge goes in the layer above every disc (opts.top), so an overlapping neighbour never hides it
  const tg = opts.top ? el('g', { class: `plate plate-badges ${p ? `role-${p.role}` : ''} ${cls}`, transform: `translate(${c.x} ${c.y})` }, opts.top) : pg;
  el('circle', { r: R, class: 'plate-bg' }, pg);
  if (!p) return pg; // an outline only (the 2018 example spot)
  // a two-letter role (English OH, MB, OP) is set smaller so it fits the disc
  const letter = copy.roleLetter[p.role];
  const t = el('text', { x: -0.01, y: letter.length > 1 ? 0.11 : 0.14, class: `plate-role${letter.length > 1 ? ' plate-role-2' : ''}`, 'text-anchor': 'middle' }, pg);
  t.textContent = letter;
  if (opts.verdict) { // an answer: the verdict's shape in a badge in place of the place number
    const q = at({ x: 0, y: 0 }, opts.corner || 'tr');
    const b = el('g', { class: `plate-verdict pv-${opts.verdict}`, transform: `translate(${q.x} ${q.y})` }, tg);
    el('circle', { r: 0.17, class: 'plate-verdict-bg' }, b);
    el('path', { d: opts.verdict === 'legal' ? 'M -0.075 0.0 L -0.02 0.06 L 0.08 -0.065' : 'M -0.065 -0.065 L 0.065 0.065 M 0.065 -0.065 L -0.065 0.065', class: 'plate-mark' }, b);
    return pg;
  }
  if (opts.tag) rowTag(tg, opts.tag, opts.tagFont || 0.22);
  if (opts.places === false) return pg; // kokoa before the verdict: the place is the answer
  const q = at({ x: 0, y: 0 }, opts.tab || 'tr');
  el('circle', { cx: q.x, cy: q.y, r: 0.14, class: 'plate-tab' }, tg);
  const n = el('text', { x: q.x - 0.005, y: q.y + 0.07, class: 'plate-place', 'text-anchor': 'middle' }, tg);
  n.textContent = String(p.place);
  return pg;
}

/** The row word under a disc ("etu" / "taka"), for the two yleispelaajat of the kokoa mode: a light
 * pill overlapping the disc's lower edge, `font` metres high (render keeps it at least 10 px). */
function rowTag(g, word, font) {
  const w = word.length * font * 0.62 + font * 0.9, hgt = font * 1.38, top = R * 0.62;
  const tg = el('g', { class: 'plate-tagged' }, g);
  el('rect', { x: -w / 2, y: top, width: w, height: hgt, rx: hgt / 2, class: 'plate-tag-bg' }, tg);
  const t = el('text', { x: 0, y: top + hgt * 0.72, class: 'plate-tag', 'text-anchor': 'middle', style: `font-size:${font}px` }, tg);
  t.textContent = word;
  return top + hgt;
}

/**
 * A court instance. `render(state)` redraws everything from plain data:
 * players, hiddenId, selectedId, dragId, youId, verdict, decisive (violations or level comparisons), example ({x, y}),
 * ghosts ([{ role, place, c: {x, y} }]), links.
 */
export function createCourt(host, { label, nameOf } = {}) {
  const id = `court${++uid}`;
  const svg = el('svg', {
    viewBox: `${VB.x} ${VB.y} ${VB.w} ${VB.h}`, class: 'court', id, role: 'img',
    'aria-label': label || 'Kenttä',
  });
  host.appendChild(svg);
  const field = el('g', { class: 'c-field' }, svg); drawField(field);
  const guides = el('g', { class: 'c-guides' }, svg);
  const plates = el('g', { class: 'c-plates' }, svg);
  const tabs = el('g', { class: 'c-tabs' }, svg);
  const marks = el('g', { class: 'c-marks' }, svg);

  function toCourt(clientX, clientY) {
    return clientToSvg(svg, clientX, clientY);
  }
  function toClient(x, y) {
    const q = svgToClient(svg, x, y);
    const r = host.getBoundingClientRect();
    return { x: q.x - r.left, y: q.y - r.top };
  }

  // the role name of the disc under the mouse, or of the selected disc while the court has keyboard
  // focus: a small label above the disc (names come from the screen: `nameOf`)
  const tip = document.createElement('div');
  tip.className = 'disc-tip'; tip.hidden = true; tip.setAttribute('aria-hidden', 'true');
  host.appendChild(tip);
  let last = null, hoverId = null;
  function showTip(id) {
    const p = id && last && !last.dragId && last.players.find((q) => q.id === id && q.id !== last.hiddenId);
    if (!p || !nameOf) { tip.hidden = true; return; }
    const c = centreOf(p), q = toClient(c.x, c.y - R);
    tip.textContent = nameOf(p);
    tip.style.left = `${q.x}px`; tip.style.top = `${q.y}px`;
    tip.hidden = false;
  }
  const keyTip = () => showTip(document.activeElement === svg && last ? last.selectedId : hoverId);
  svg.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.buttons) { hoverId = null; return keyTip(); }
    const pt = toCourt(e.clientX, e.clientY);
    let best = null;
    for (const p of last ? last.players : []) {
      const c = centreOf(p), d = Math.hypot(pt.x - c.x, pt.y - c.y);
      if (d <= R + 0.06 && p.id !== last.hiddenId && (!best || d < best.d)) best = { id: p.id, d };
    }
    hoverId = best && best.id; keyTip();
  });
  svg.addEventListener('pointerleave', () => { hoverId = null; keyTip(); });
  svg.addEventListener('pointerdown', () => { hoverId = null; tip.hidden = true; });
  svg.addEventListener('focus', () => keyTip());
  svg.addEventListener('blur', () => { tip.hidden = true; });

  function render(s) {
    last = s;
    for (const g of [guides, plates, tabs, marks]) g.replaceChildren();
    // the row tags stay readable however small the court is drawn: at least 10 px high
    const k = svg.getBoundingClientRect().width / VB.w;
    const tagFont = k ? Math.max(0.22, 10 / k) : 0.3;
    const shown = s.players.filter((p) => p.id !== s.hiddenId);
    const hot = new Map(); // player id -> 'is-fault' | 'is-level': both players of each deciding comparison
    for (const d of s.decisive || []) {
      for (const id of d.players) if (hot.get(id) !== 'is-fault') hot.set(id, d.kind === 'level' ? 'is-level' : 'is-fault');
    }
    const byId = Object.fromEntries(s.players.map((p) => [p.id, p]));
    // the other players of each player's faults, so its cross goes on the side away from them
    const partners = new Map();
    for (const d of s.decisive || []) {
      if (d.kind === 'level') continue;
      const [x, y] = d.players;
      for (const [me, other] of [[x, y], [y, x]]) partners.set(me, [...(partners.get(me) || []), centreOf(byId[other])]);
    }

    // links from the selected player to everyone the rule compares him with
    for (const l of s.links || []) {
      const a = centreOf(l.a), b = centreOf(l.b);
      el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: `link ${l.pair ? 'link-pair' : 'link-row'}` }, guides);
    }
    // the pair or row that decided: a line between the two players
    for (const d of s.decisive || []) {
      const [a, b] = d.players.map((id) => centreOf(byId[id]));
      el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: `link ${d.kind === 'level' ? 'link-level' : 'link-fault'}` }, guides);
    }
    // the 2018 playbook spot, shown after an answer as one example (D4): a quiet dashed ghost, no label
    if (s.example) plate(guides, null, s.example, 'example-plate');
    // a whole reference formation (kokoa): the same dashed ghosts, each with its role letter and place
    for (const g of s.ghosts || []) {
      const pg = plate(guides, null, g.c, 'example-plate ghost-plate');
      const t = el('text', { x: -0.01, y: 0.1, class: `ghost-label${copy.roleLetter[g.role].length > 1 ? ' ghost-label-2' : ''}`, 'text-anchor': 'middle' }, pg);
      t.textContent = copy.roleLetter[g.role];
      el('tspan', { class: 'ghost-place' }, t).textContent = String(g.place);
    }
    // the disc in hand is drawn last, above every place badge
    // each place badge on a corner no neighbouring disc covers
    const centres = new Map(shown.map((p) => [p.id, centreOf(p)]));
    const tabOf = new Map(shown.map((p) => [p.id, tabCorner(centres.get(p.id), shown.filter((o) => o.id !== p.id).map((o) => centres.get(o.id)), { off: BADGE_AT, r: 0.14 })]));
    const order = [...shown].sort((a, b) => (a.id === s.dragId) - (b.id === s.dragId));
    for (const p of order) {
      const cls = [
        p.receiver ? 'is-receiver' : 'is-other',
        p.id === s.selectedId ? 'is-selected' : '',
        hot.get(p.id) || '',
        p.id === s.youId ? `is-you v-${s.verdict}` : '',
        p.id === s.dragId ? 'is-drag' : '',
      ].join(' ');
      const c = centreOf(p);
      // A verdict never repaints the plate (the fill is the role colour): a ring round it in the
      // verdict colour, and a cross or tick on the plate itself. A fault ring replaces the selection ring.
      const faultRing = hot.get(p.id) === 'is-fault' || (p.id === s.youId && s.verdict === 'illegal');
      // rings are concentric with the disc
      if (!faultRing && (p.id === s.selectedId || p.id === s.dragId)) el('circle', { cx: c.x, cy: c.y, r: R + 0.16, class: 'sel-ring' }, guides);
      if (faultRing) el('circle', { cx: c.x, cy: c.y, r: R + 0.16, class: 'fault-ring' }, guides);
      else if (p.id === s.youId && s.verdict === 'legal') el('circle', { cx: c.x, cy: c.y, r: R + 0.16, class: 'legal-ring' }, guides);
      const away = partners.get(p.id) || [];
      plate(p.id === s.dragId ? tabs : plates, p, c, cls, { top: tabs, tab: tabOf.get(p.id), verdict: p.id === s.youId ? s.verdict : null, corner: away.length ? cornerAway(c, away) : 'tr',
        places: s.places, tag: s.tags && s.tags[p.id], tagFont });
      if (hot.get(p.id) === 'is-fault' && p.id !== s.youId) faultBadge(marks, c, cornerAway(c, away, [tabOf.get(p.id)]));
    }
    requestAnimationFrame(keyTip);
  }
  return { svg, id, render, toCourt, toClient, host };
}

/** One player's disc on its own, drawn as on the court (role letter, receiver frame; the place badge
 * and a row tag as `opts` say), for the kokoa mode's bench, the disc in hand and the Sanasto sheet. */
export function discSvg(p, opts = {}) {
  const pad = R + 0.12;
  const svg = el('svg', { viewBox: `${-pad} ${-pad} ${2 * pad} ${2 * pad}`, class: 'disc', 'aria-hidden': 'true' });
  if (opts.tag) svg.style.overflow = 'visible'; // the tag hangs below the disc's square, as on the court
  plate(svg, p, { x: 0, y: 0 }, p.receiver ? 'is-receiver' : 'is-other', { places: opts.places, tag: opts.tag, tagFont: opts.tagFont });
  return svg;
}
