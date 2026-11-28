// "Mihin kaikki sijoittuvat?" (kokoa): the user places all six players of one rotation.
// Pure functions, no DOM, so the screen (app.js) and the Node test (scripts/test-puzzle.mjs)
// run the same code. The verdict comes only from the engine's check(); never re-implement the rule.
import { check, stance, centreOf } from './lib/engine/index.js';

/** The formation's players with their feet under the centres the user placed (`pos`: id -> {x, y}). */
export function placedPlayers(formation, pos) {
  return formation.players.map((p) => ({ ...p, feet: stance(pos[p.id].x, pos[p.id].y) }));
}

/**
 * The engine's verdict on a full placement: 'legal' or 'illegal', the violations, and the deciding
 * comparisons in the shape court.render() marks (kind 'fault' with the comparison's margin), as in
 * the coach and player modes.
 */
export function puzzleVerdict(formation, pos) {
  const players = placedPlayers(formation, pos);
  const res = check({ players });
  const decisive = res.violations.map((v) => ({
    ...v, kind: 'fault',
    margin: res.comparisons.find((c) => c.rule === v.rule && c.players.join() === v.players.join()).margin,
  }));
  return { verdict: res.legal ? 'legal' : 'illegal', violations: res.violations, decisive, players };
}

/** The reference formation's spots (pelikirja 2018), as centres, for the ghosts and the test. */
export const referencePos = (formation) => Object.fromEntries(formation.players.map((p) => [p.id, centreOf(p)]));

/** A centre kept inside the court lines (0–9 m both ways; the centre decides, D6). */
export const clampCourt = (c) => ({ x: Math.min(9, Math.max(0, c.x)), y: Math.min(9, Math.max(0, c.y)) });

// ----- a round: the six rotations once each, in random order; the score lives in memory only -----

/** Players placed right in one check: those in no violation (both players of a violating pair are wrong). */
export function playersCorrect(violations, n = 6) {
  return n - new Set(violations.flatMap((v) => v.players)).size;
}

/** The six rotations once each in random order; `first` (a deep link) goes first. `rnd` is for tests. */
export function roundOrder(all, first = null, rnd = Math.random) {
  const rest = all.filter((r) => r !== first);
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  return first && all.includes(first) ? [first, ...rest] : rest;
}

/** A new round: the order, where we are, and the first check of each rotation. */
export const newRound = (all, first, rnd) => ({ order: roundOrder(all, first, rnd), i: 0, results: {} });

/** The first check of a rotation is its score; checking again after moving players changes nothing. */
export function recordCheck(round, rid, verdict) {
  if (round.results[rid]) return round.results[rid];
  round.results[rid] = { rid, legal: verdict.verdict === 'legal', ok: playersCorrect(verdict.violations, verdict.players.length) };
  return round.results[rid];
}

/** Totals over the rotations played, in the order played. */
export function roundTotals(round) {
  const rows = round.order.map((rid) => round.results[rid]).filter(Boolean);
  return { rows, ok: rows.reduce((a, r) => a + r.ok, 0), players: rows.length * 6, legal: rows.filter((r) => r.legal).length, done: rows.length === round.order.length };
}
