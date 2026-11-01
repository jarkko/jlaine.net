// Judging a "where do I stand?" answer (M9, D3).
import { stance, centreOf } from './geometry.js';
import { check, EPSILON } from './overlap.js';

/**
 * Judge a tap for the hidden player against the other five.
 *
 * The tap is read as the player standing in the default `stance` centred on
 * the tap (feet side by side, 30 cm apart, facing the net). Step 1: legality
 * (M4) against the other five's stored feet. Step 2: distance from the tap to
 * the centre of the planned feet, within `tolerance` metres.
 *
 * Returns { verdict: 'illegal' | 'legal-not-planned' | 'correct',
 *           violations, planned: {x, y}, distance }.
 */
export function judge(formation, hiddenPlayerId, tap, tolerance) {
  const hidden = formation.players.find((p) => p.id === hiddenPlayerId);
  if (!hidden) throw new RangeError(`no player "${hiddenPlayerId}" in the formation`);
  if (!tap || !Number.isFinite(tap.x) || !Number.isFinite(tap.y)) throw new TypeError('tap needs finite x and y');
  if (!Number.isFinite(tolerance) || tolerance < 0) throw new RangeError('tolerance must be a non-negative number of metres');

  const answered = {
    ...formation,
    players: formation.players.map((p) => (p === hidden ? { ...p, feet: stance(tap.x, tap.y) } : p)),
  };
  const { violations } = check(answered);
  const planned = centreOf(hidden);
  const distance = Math.hypot(tap.x - planned.x, tap.y - planned.y);
  let verdict = 'legal-not-planned';
  if (violations.length > 0) verdict = 'illegal';
  else if (distance <= tolerance + EPSILON) verdict = 'correct';
  return { verdict, violations, planned, distance };
}
