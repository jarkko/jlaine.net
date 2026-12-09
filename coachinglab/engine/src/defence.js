// Defence judging (model.md M13–M18): place by role, then inside the area.
//
// Two layers (D7). Which defensive place a player takes is decided by role and
// row and is judged right or wrong (M13). The exact spot is judged only against
// the area of that place in the version the team is playing (M15, D10); there is
// never a verdict by distance (M12) and no overlap verdict (M5). A blocker stands
// at the net and has no area (M14).
//
// Pure functions over the data in data/defence-draft.js: a role table is
// { backRow: {role: place}, frontRow: {role: place} }; a version is
// { places: {1–6: { place, x, y, blocker, area }} }; an area is a rect or polygon.

import { PLAYER_SIZE } from './geometry.js';

const FRONT = new Set([4, 3, 2]);
const BACK = new Set([5, 6, 1]);

/** 'front' for places 4, 3, 2; 'back' for 5, 6, 1. */
export function rowOf(place) {
  if (FRONT.has(place)) return 'front';
  if (BACK.has(place)) return 'back';
  throw new RangeError(`place must be 1–6, got ${place}`);
}

// D9: the libero (or the back-row middle, slide 17 "libero/keskipelaaja") at 6
// and the outside hitter at 5 is also right in place by role (M13).
const SWAP_5_6 = new Set(['libero', 'keskipelaaja', 'yleispelaaja']);

/**
 * The defensive place for a role in a row: `expected` from the table, and
 * `accepted`, which adds the D9 variation (5 ↔ 6 in the back row).
 */
export function placesByRole(table, role, row) {
  if (row !== 'front' && row !== 'back') throw new RangeError(`row must be 'front' or 'back', not "${row}"`);
  const expected = (row === 'front' ? table.frontRow : table.backRow)[role];
  if (expected === undefined) throw new RangeError(`no ${row}-row defence place for role "${role}"`);
  const accepted = [expected];
  if (row === 'back' && SWAP_5_6.has(role) && (expected === 5 || expected === 6)) accepted.push(expected === 5 ? 6 : 5);
  return { expected, accepted };
}

/**
 * A rotation's players (role and rotation place, data/5-1.js) with their row and
 * defensive place (`defPlace`) by the role table (M13, M2, M3).
 */
export const defenceLineup = (players, table) => players.map((p) => {
  const row = rowOf(p.place);
  return { ...p, row, defPlace: placesByRole(table, p.role, row).expected };
});

/** Ray casting; points on an edge count as inside. */
function inPolygon({ x, y }, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    const cross = (x - xi) * (yj - yi) - (y - yi) * (xj - xi);
    if (Math.abs(cross) < 1e-9 && x >= Math.min(xi, xj) && x <= Math.max(xi, xj)
      && y >= Math.min(yi, yj) && y <= Math.max(yi, yj)) return true;
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Whether a point {x, y} is inside an area (edges included). */
export function inArea(pt, area) {
  if (area.shape === 'rect') return pt.x >= area.x0 && pt.x <= area.x1 && pt.y >= area.y0 && pt.y <= area.y1;
  if (area.shape === 'polygon') return inPolygon(pt, area.points);
  throw new RangeError(`unknown area shape "${area.shape}"`);
}

const nearest = (list, pt) => list.reduce((best, p) => {
  const d = Math.hypot(pt.x - p.x, pt.y - p.y);
  return best === null || d < best.d ? { place: p.place, d } : best;
}, null).place;

/**
 * The place a tap stands for (M18, M15). A tap inside the area of one of `own`
 * (the asked player's accepted places, in order) is that place: the area, not the
 * drawn spot, is where the player defends. Otherwise a tap inside other players'
 * areas is the nearest of those places, and only a tap outside every area goes
 * to the nearest spot of all six. When the asked player has no area (a blocker,
 * or slides 18–20), the nearest spot decides, so a blocker tapped off the net in
 * a defender's tip box is still the blocker's place, judged at the net or not (M14).
 */
export function tappedPlace(places, pt, own = []) {
  for (const pl of own) {
    const p = places[pl];
    if (p && p.area && inArea(pt, p.area)) return pl;
  }
  const all = Object.values(places);
  // a blocker (and every player on slides 18–20) has no area: the spot decides
  if (own.length && own.every((pl) => !places[pl] || !places[pl].area)) return nearest(all, pt);
  const inAreas = all.filter((p) => p.area && inArea(pt, p.area));
  return nearest(inAreas.length ? inAreas : all, pt);
}

/**
 * One tap, two verdicts (M18), judged only against `version` (D10).
 *   who  = { role, row } of the asked player
 *   tap  = { x, y } on the court (metres)
 *   opts = { blockerMaxY, table?, strict? } (table defaults to version.table)
 *          strict: only the version's own place counts, no D9 swap; for the player view, where
 *          the other five stand in the version and the swap place is visibly taken (D10)
 * Returns:
 *   tapped, expected, accepted  places (M13)
 *   variation  the tapped place is accepted but not the expected one (D9)
 *   blocker    the place judged is a blocker in this version (M14)
 *   atNet      for a blocker, whether the tap is at the net (within blockerMaxY, or on the
 *              blocker's disc as drawn); else null
 *   first      'right' | 'wrong'; why: 'place' | 'net' | null
 *   area       'inside' | 'outside' | 'none' (no area drawn, slides 18–20) | null (not judged)
 *   example    the version's place shown afterwards: the tapped one when right, else the expected one
 */
export function judgeDefence(version, who, tap, opts) {
  const table = opts.table || version.table;
  const byRole = placesByRole(table, who.role, who.row);
  const expected = byRole.expected;
  const accepted = opts.strict ? [expected] : byRole.accepted;
  const tapped = tappedPlace(version.places, tap, accepted);
  const placeRight = accepted.includes(tapped);
  const judged = version.places[placeRight ? tapped : expected];
  const blocker = judged.blocker === true;
  // at the net: within the band, or anywhere on the blocker's disc as drawn (M1 player circle)
  const atNet = blocker ? tap.y <= Math.max(opts.blockerMaxY, judged.y + PLAYER_SIZE / 2) : null;
  const first = placeRight && atNet !== false ? 'right' : 'wrong';
  let area = null;
  if (first === 'right' && !blocker) area = judged.area ? (inArea(tap, judged.area) ? 'inside' : 'outside') : 'none';
  return {
    tapped, expected, accepted,
    variation: placeRight && tapped !== expected,
    blocker, atNet, first,
    why: first === 'right' ? null : placeRight ? 'net' : 'place',
    area,
    example: judged,
  };
}
