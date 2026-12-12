// The defence court: one SVG in metres (engine coordinates), net at the top, a strip of the
// opponent's half above it for the setter or the attacker. Draws only; every verdict comes from
// lib/src/defence.js. Mirrors the receive tool's court (role discs, colours, zone numbers).
import { PLAYER_SIZE } from './lib/src/geometry.js';
import { copy } from './copy.js';
import { clientToSvg } from './svg-point.js';

const NS = 'http://www.w3.org/2000/svg';
/** The opponent strip is 1.9 m deep; deeper opponents are drawn at its top edge. */
export const VB = { x: -0.8, y: -2.25, w: 10.6, h: 11.85 };
const OPP_MIN_Y = -1.75;
export const R = PLAYER_SIZE / 2;

let uid = 0;
export function el(name, attrs = {}, parent) {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null && v !== false) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
}

function drawField(g) {
  el('rect', { x: VB.x, y: VB.y, width: VB.w, height: VB.h, class: 'c-free' }, g);
  el('rect', { x: 0, y: VB.y, width: 9, height: -VB.y, class: 'c-opp' }, g);
  el('rect', { x: 0, y: 0, width: 9, height: 9, class: 'c-floor' }, g);
  const zg = el('g', { class: 'c-zones', 'aria-hidden': 'true' }, g);
  for (const [z, x, y] of [[4, 1.5, 1.6], [3, 4.5, 1.6], [2, 7.5, 1.6], [5, 1.5, 7.6], [6, 4.5, 7.6], [1, 7.5, 7.6]]) {
    el('text', { x, y: y + 0.38, 'text-anchor': 'middle' }, zg).textContent = String(z);
  }
  const L = 0.05;
  const line = (x, y, w, h) => el('rect', { x, y, width: w, height: h, class: 'c-line' }, g);
  line(0, 0, L, 9); line(9 - L, 0, L, 9); line(0, 9 - L, 9, L); line(0, 3 - L / 2, 9, L);
  line(0, VB.y, L, -VB.y); line(9 - L, VB.y, L, -VB.y); // their side lines
  el('rect', { x: -0.55, y: -0.16, width: 10.1, height: 0.16, class: 'c-net' }, g);
  el('rect', { x: -0.55, y: -0.06, width: 10.1, height: 0.06, class: 'c-line' }, g);
  for (const x of [-0.62, 9.5]) el('rect', { x, y: -0.26, width: 0.12, height: 0.36, rx: 0.03, class: 'c-post' }, g);
}

function areaShape(area, cls, g) {
  if (area.shape === 'rect') return el('rect', { x: area.x0, y: area.y0, width: area.x1 - area.x0, height: area.y1 - area.y0, rx: 0.12, class: cls }, g);
  return el('polygon', { points: area.points.map(([x, y]) => `${x},${y}`).join(' '), class: cls }, g);
}

/** A role disc at c: role colour and letter, the place number as a badge (or a verdict badge). */
function disc(g, p, c, cls, opts = {}) {
  const pg = el('g', { class: `plate role-${p.role} ${cls}`, transform: `translate(${c.x} ${c.y})`, 'data-id': p.id, 'data-place': p.defPlace }, g);
  el('circle', { r: R, class: 'plate-bg' }, pg);
  el('text', { x: -0.01, y: 0.14, class: 'plate-role', 'text-anchor': 'middle' }, pg).textContent = copy.roleLetter[p.role];
  const q = { x: R * 0.82 * 0.7071, y: -R * 0.82 * 0.7071 };
  if (opts.verdict) {
    const b = el('g', { class: `plate-verdict pv-${opts.verdict}`, transform: `translate(${q.x} ${q.y})` }, pg);
    el('circle', { r: 0.17, class: 'plate-verdict-bg' }, b);
    el('path', { d: opts.verdict === 'legal' ? 'M -0.075 0.0 L -0.02 0.06 L 0.08 -0.065' : 'M -0.065 -0.065 L 0.065 0.065 M 0.065 -0.065 L -0.065 0.065', class: 'plate-mark' }, b);
  } else if (opts.place !== false) {
    el('circle', { cx: q.x, cy: q.y, r: 0.14, class: 'plate-tab' }, pg);
    el('text', { x: q.x - 0.005, y: q.y + 0.07, class: 'plate-place', 'text-anchor': 'middle' }, pg).textContent = String(p.defPlace);
  }
  return pg;
}

/**
 * render(s): s = {
 *   players: [{ id, role, defPlace, x, y, blocker, area }]   (where each stands in the version)
 *   hiddenId, selectedId,
 *   areas: 'all' | 'selected' | 'none',
 *   opponents: [{ x, y, setter?, attacker? }],
 *   you: { x, y, role, verdict }        (the player's answer)
 *   example: { x, y, area }             (the version's spot and area, after an answer)
 *   ghosts: [{ x, y, place }]           (faint outlines of where moved players were, D11 D12)
 *   predictions: [{ x, y }]             (the coach's predicted spots, D12)
 * }
 * A player with `moved` is drawn as moved (D11); `isYou` marks the asked player at the base spot (D12).
 */
export function createCourt(host, { label } = {}) {
  const svg = el('svg', { viewBox: `${VB.x} ${VB.y} ${VB.w} ${VB.h}`, class: 'court', id: `dcourt${++uid}`, role: 'img', 'aria-label': label || 'Kenttä' });
  host.appendChild(svg);
  drawField(el('g', { class: 'c-field' }, svg));
  const areas = el('g', { class: 'c-areas' }, svg);
  const guides = el('g', { class: 'c-guides' }, svg);
  const plates = el('g', { class: 'c-plates' }, svg);
  const marks = el('g', { class: 'c-marks' }, svg);
  // D18: the ball (a Mikasa V200W), in a layer of its own that render() leaves alone, so the set
  // can fly while the players stay drawn. A shadow on the floor, the ball lifted by its height.
  const BALL_D = 0.5;
  const ballG = el('g', { class: 'c-ball', 'aria-hidden': 'true', visibility: 'hidden' }, svg);
  const shadow = el('ellipse', { rx: 0.2, ry: 0.1, class: 'ball-shadow' }, ballG);
  const ballImg = el('image', { href: new URL('./img/mikasa-v200w-96.webp', import.meta.url).href, width: BALL_D, height: BALL_D, class: 'ball-img' }, ballG);
  /** Draw the ball over the floor point (x, y), `h` metres up (0 = at the hands / the contact point). */
  function ball({ x, y, h = 0 }, data = {}) {
    ballG.removeAttribute('visibility');
    ballG.setAttribute('transform', `translate(${x} ${y})`);
    // the strip above the net is 2 m deep: height shows mostly as size, the lift stays inside it
    const k = 1 + h * 0.2, d = BALL_D * k;
    ballImg.setAttribute('width', d); ballImg.setAttribute('height', d);
    ballImg.setAttribute('x', -d / 2); ballImg.setAttribute('y', -d / 2 - h * 0.18);
    shadow.setAttribute('opacity', h > 0 ? Math.max(0.15, 0.45 - h * 0.08) : 0);
    for (const [key, v] of Object.entries(data)) ballG.dataset[key] = v;
  }

  function render(s) {
    for (const g of [areas, guides, plates, marks]) g.replaceChildren();
    for (const o of s.opponents || []) {
      const og = el('g', { class: `opp${o.attacker ? ' opp-attacker' : ''}${o.setter ? ' opp-setter' : ''}`, transform: `translate(${o.x} ${Math.max(OPP_MIN_Y, o.y)})` }, guides);
      el('circle', { r: R * 0.8, class: 'opp-bg' }, og);
    }
    const shown = s.players.filter((p) => p.id !== s.hiddenId);
    for (const p of shown) {
      if (!p.area || s.areas === 'none' || (s.areas === 'selected' && p.id !== s.selectedId)) continue;
      areaShape(p.area, `area${p.id === s.selectedId ? ' is-selected' : ''}`, areas).setAttribute('data-area', p.defPlace);
    }
    if (s.example) {
      if (s.example.area) areaShape(s.example.area, 'area area-example', areas).setAttribute('data-area', 'example');
      el('circle', { cx: s.example.x, cy: s.example.y, r: R, class: 'example-spot' }, guides);
    }
    for (const g of s.ghosts || []) el('circle', { cx: g.x, cy: g.y, r: R, class: 'ghost-spot', 'data-ghost': g.place }, guides);
    for (const pr of s.predictions || []) {
      const pg = el('g', { class: 'prediction', 'data-prediction': '', transform: `translate(${pr.x} ${pr.y})` }, marks);
      el('circle', { r: 0.2, class: 'prediction-dot' }, pg);
      el('path', { d: 'M -0.32 0 H 0.32 M 0 -0.32 V 0.32', class: 'prediction-cross' }, pg);
    }
    for (const p of shown) {
      if (p.id === s.selectedId) el('circle', { cx: p.x, cy: p.y, r: R + 0.16, class: 'sel-ring' }, guides);
      disc(plates, p, p, [p.id === s.selectedId ? 'is-selected' : '', p.moved ? 'is-moved' : '', p.isYou ? 'is-you-base' : ''].filter(Boolean).join(' '));
    }
    if (s.you) {
      el('circle', { cx: s.you.x, cy: s.you.y, r: R + 0.16, class: s.you.verdict === 'legal' ? 'legal-ring' : 'fault-ring' }, marks);
      disc(marks, { id: 'you', role: s.you.role, defPlace: '' }, s.you, `is-you v-${s.you.verdict}`, { verdict: s.you.verdict });
    }
  }
  /** The player disc under a client point, if any (for taps in the coach view). */
  function hit(clientX, clientY, players) {
    const pt = clientToSvg(svg, clientX, clientY);
    let best = null;
    for (const p of players) {
      const d = Math.hypot(pt.x - p.x, pt.y - p.y);
      if (d <= R + 0.25 && (!best || d < best.d)) best = { p, d };
    }
    return best && best.p;
  }
  return { svg, host, render, hit, ball, toCourt: (x, y) => clientToSvg(svg, x, y) };
}
