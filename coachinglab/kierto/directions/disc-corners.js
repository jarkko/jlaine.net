// Where the small badges of a player disc go (place number, fault cross, answer tick or cross).
// Shared by the three directions; drawing only, no rule. A disc is the engine's player,
// PLAYER_SIZE across (D6), so two discs often overlap or touch: a badge must never land on a
// neighbour's disc, and the two crosses of a fault go on the sides away from each other.
import { PLAYER_SIZE } from '../vendor/engine/index.js';

const R = PLAYER_SIZE / 2;
/** The four badge corners of a disc, as signs on (x, y); y grows away from the net. */
export const CORNER = { tr: [1, -1], tl: [-1, -1], br: [1, 1], bl: [-1, 1] };
const PREFER = ['tr', 'tl', 'br', 'bl'];

/**
 * The corner for the place badge of the disc at `c`: the top right unless a neighbour's disc
 * (centres in `others`) would cover or touch it there; then the first clear corner in the order
 * top left, bottom right, bottom left; when none is clear, the one with the most room.
 * `off`: the badge centre's offset from the disc centre along each axis, metres; `r`: its radius.
 */
export function tabCorner(c, others, { off = R * 0.8, r = 0.16 } = {}) {
  let best = 'tr', room = -Infinity;
  for (const k of PREFER) {
    const t = { x: c.x + CORNER[k][0] * off, y: c.y + CORNER[k][1] * off };
    let free = Infinity;
    for (const o of others) free = Math.min(free, Math.hypot(t.x - o.x, t.y - o.y) - R - r);
    if (free >= 0) return k;
    if (free > room) { room = free; best = k; }
  }
  return best;
}

/**
 * The corner of the disc at `c` facing away from `away` (the other players of its faults), never
 * one in `taken` (its place badge's). Ties go to the lower corner on the outer side.
 */
export function cornerAway(c, away, taken = []) {
  let vx = 0, vy = 0;
  for (const o of away) {
    const dx = c.x - o.x, dy = c.y - o.y, d = Math.hypot(dx, dy);
    if (d > 1e-6) { vx += dx / d; vy += dy / d; }
  }
  const free = PREFER.filter((k) => !taken.includes(k));
  if (!vx && !vy) return free.includes('tl') ? 'tl' : free[0];
  let best = free[0], dot = -Infinity;
  for (const k of free) {
    const d = CORNER[k][0] * vx + CORNER[k][1] * vy - (k[0] === 't' ? 1e-3 : 0);
    if (d > dot) { dot = d; best = k; }
  }
  return best;
}
