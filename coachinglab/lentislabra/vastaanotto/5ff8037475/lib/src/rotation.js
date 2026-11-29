// Rotation (M3): everyone moves one place on, together, keeping the order.

/**
 * The place a player reaches after `steps` rotations forward (the sideout
 * rotation, FIVB 7.6.2: 2→1, 1→6, 6→5, 5→4, 4→3, 3→2). Negative steps rotate back.
 */
export function rotatePlace(place, steps = 1) {
  if (!Number.isInteger(place) || place < 1 || place > 6) throw new RangeError(`place must be 1–6, got ${place}`);
  if (!Number.isInteger(steps)) throw new RangeError(`steps must be an integer, got ${steps}`);
  return ((((place - 1 - steps) % 6) + 6) % 6) + 1;
}

/**
 * Rotate a whole line-up. Returns new player objects with only `place`
 * changed; feet are not moved (the next rotation's receive formation is its
 * own data, see data/5-1.js), and the input is not mutated.
 */
export const rotate = (players, steps = 1) => players.map((p) => ({ ...p, place: rotatePlace(p.place, steps) }));
