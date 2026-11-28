// Judging a "where do I stand?" answer (M9, D4).
import { stance, centreOf } from './geometry.js';
import { check } from './overlap.js';

/**
 * Judge a tap for the hidden player against the other five.
 *
 * The tap is read as the player standing in the default `stance` centred on
 * the tap (feet side by side, 30 cm apart, facing the net) and checked against
 * the other five's stored feet (M4). Every legal answer is accepted (D4). The
 * 2018 playbook spot comes back as `example`, with the distance to it, for the
 * UI to show afterwards; it never changes the verdict.
 *
 * Returns { verdict: 'illegal' | 'legal', violations, example: {x, y}, distance }.
 */
export function judge(formation, hiddenPlayerId, tap) {
  const hidden = formation.players.find((p) => p.id === hiddenPlayerId);
  if (!hidden) throw new RangeError(`no player "${hiddenPlayerId}" in the formation`);
  if (!tap || !Number.isFinite(tap.x) || !Number.isFinite(tap.y)) throw new TypeError('tap needs finite x and y');

  const answered = {
    ...formation,
    players: formation.players.map((p) => (p === hidden ? { ...p, feet: stance(tap.x, tap.y) } : p)),
  };
  const { violations } = check(answered);
  const example = centreOf(hidden);
  const distance = Math.hypot(tap.x - example.x, tap.y - example.y);
  return { verdict: violations.length > 0 ? 'illegal' : 'legal', violations, example, distance };
}
