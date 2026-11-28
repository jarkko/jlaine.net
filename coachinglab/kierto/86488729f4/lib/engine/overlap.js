// The receiving team's overlap check, FIVB 7.4.3 (M4, M5).
import { playerExtreme } from './geometry.js';

/** Numerical noise only. The rule itself has no tolerance (RGI 2024, Rule 24 §4). */
export const EPSILON = 1e-9;

/** The single moment the check judges (Sarjamääräykset 2026–27 §16.5.3, M5). */
export const CHECK_MOMENT = 'before-service-action';

/** Corresponding front/back pairs, 7.4.2.1: [front place, back place]. */
export const PAIRS = [[4, 5], [3, 6], [2, 1]];

/** Rows left to right, 7.4.1. */
export const ROWS = { front: [4, 3, 2], back: [5, 6, 1] };

/** Within a row every player is compared with both others (7.4.3.2): [left, right]. */
const rowPairs = ([l, c, r]) => [[l, c], [c, r], [l, r]];

/** The five roles (M2). */
export const ROLES = ['passari', 'hakkuri', 'keskipelaaja', 'yleispelaaja', 'libero'];

const finite = (pt) => pt !== null && typeof pt === 'object' && Number.isFinite(pt.x) && Number.isFinite(pt.y);

function byPlace(formation) {
  const players = formation?.players;
  if (!Array.isArray(players) || players.length !== 6) {
    throw new TypeError('a formation needs six players');
  }
  const map = {};
  for (const p of players) {
    if (!Number.isInteger(p.place) || p.place < 1 || p.place > 6 || map[p.place]) {
      throw new RangeError(`player ${p.id}: place must be 1–6 and used once, got ${p.place}`);
    }
    if (!Array.isArray(p.feet) || p.feet.length !== 2) {
      throw new TypeError(`player ${p.id}: needs two feet`);
    }
    for (const f of p.feet) {
      if (!finite(f.heel) || !finite(f.toe)) throw new TypeError(`player ${p.id}: foot needs heel and toe coordinates`);
      if (f.r !== undefined && !(Number.isFinite(f.r) && f.r >= 0)) {
        throw new RangeError(`player ${p.id}: foot half-width r must be ≥ 0`);
      }
    }
    map[p.place] = p;
  }
  return map;
}

const feature = (player, extreme, edge) => ({ playerId: player.id, foot: extreme.foot, edge, point: extreme.point });
const cm = (m) => `${(Math.abs(m) * 100).toFixed(1)} cm`;
const who = (p) => `${p.id} (place ${p.place})`;

/**
 * 7.4.3.1. Diagram 4 example A: the line is drawn through the point of the
 * front-row player's front foot nearest the centre line; the back-row player
 * is correct when some part of one foot is on or behind that line.
 */
function frontBack(F, B) {
  const a = playerExtreme(F, 'front');
  const b = playerExtreme(B, 'back');
  const margin = b.point.y - a.point.y;
  const legal = margin >= -EPSILON;
  const level = Math.abs(margin) <= EPSILON;
  let text;
  if (!legal) {
    text = `7.4.3.1: back-row player ${who(B)} has no part of a foot level with or further from the centre line than the front foot of the corresponding front-row player ${who(F)} (${cm(margin)} in front of it).`;
  } else if (level) {
    text = `7.4.3.1: back-row player ${who(B)} is level with the front foot of ${who(F)}. Level is legal.`;
  } else {
    text = `7.4.3.1: back-row player ${who(B)} has part of a foot further from the centre line than the front foot of ${who(F)} (${cm(margin)}).`;
  }
  return {
    rule: '7.4.3.1', players: [F.id, B.id], legal, level, margin,
    deciding: { featureA: feature(F, a, 'front'), featureB: feature(B, b, 'back') }, text,
  };
}

/**
 * 7.4.3.2, read the same way as 7.4.3.1: the right player is in order when
 * some part of one foot is level with or closer to the right side line than
 * the left player's foot further from it; mirrored for the left player. Both
 * directions reduce to the same pair test.
 */
function leftRight(L, R) {
  const a = playerExtreme(L, 'left');
  const b = playerExtreme(R, 'right');
  const margin = b.point.x - a.point.x;
  const legal = margin >= -EPSILON;
  const level = Math.abs(margin) <= EPSILON;
  let text;
  if (!legal) {
    text = `7.4.3.2: ${who(R)} must be to the right of ${who(L)}, but no part of a foot of ${R.id} is level with or closer to the right side line than the foot of ${L.id} further from it (${cm(margin)} short).`;
  } else if (level) {
    text = `7.4.3.2: ${who(L)} and ${who(R)} are level side to side. Level is legal.`;
  } else {
    text = `7.4.3.2: ${who(L)} and ${who(R)} are in left-to-right order (${cm(margin)} of overlap or gap to spare).`;
  }
  return {
    rule: '7.4.3.2', players: [L.id, R.id], legal, level, margin,
    deciding: { featureA: feature(L, a, 'left'), featureB: feature(R, b, 'right') }, text,
  };
}

/**
 * Check a receiving team's formation at the moment just before the server
 * starts the service action. Returns every comparison made (nine: three
 * front/back pairs, three pairs per row) and the failing ones as violations.
 */
export function check(formation) {
  const at = byPlace(formation);
  const comparisons = [
    ...PAIRS.map(([f, b]) => frontBack(at[f], at[b])),
    ...rowPairs(ROWS.front).map(([l, r]) => leftRight(at[l], at[r])),
    ...rowPairs(ROWS.back).map(([l, r]) => leftRight(at[l], at[r])),
  ];
  const violations = comparisons
    .filter((c) => !c.legal)
    .map(({ rule, players, deciding, text }) => ({ rule, players, deciding, text }));
  return { legal: violations.length === 0, moment: CHECK_MOMENT, violations, comparisons };
}
