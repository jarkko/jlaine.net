// Shared builders for the tests. Not a test file itself (node --test runs it
// and finds no tests, which is harmless).
import { stance } from '../src/index.js';

/** A foot from heel (hx, hy) to toe (tx, ty), optional half-width r. */
export const foot = (hx, hy, tx, ty, r) =>
  r === undefined
    ? { heel: { x: hx, y: hy }, toe: { x: tx, y: ty } }
    : { heel: { x: hx, y: hy }, toe: { x: tx, y: ty }, r };

const ROLE_BY_PLACE = {
  1: 'passari', 2: 'yleispelaaja', 3: 'keskipelaaja',
  4: 'hakkuri', 5: 'yleispelaaja', 6: 'libero',
};

/** Real shoes, for the rule tests (M4): the rule reads feet; the app's default stance spans the marker (D6). */
export const SHOES = { width: 0.3, length: 0.26 };

/** A player standing in shoes centred on (x, y). */
export const standing = (place, x, y) => ({
  id: `p${place}`,
  role: ROLE_BY_PLACE[place],
  place,
  feet: stance(x, y, SHOES),
});

/**
 * A comfortably legal baseline: front row on y = 1.5, back row on y = 6,
 * lanes x = 1.5 / 4.5 / 7.5. Tests move one or two players from here.
 */
export const baseline = () => ({
  players: [
    standing(4, 1.5, 1.5), standing(3, 4.5, 1.5), standing(2, 7.5, 1.5),
    standing(5, 1.5, 6), standing(6, 4.5, 6), standing(1, 7.5, 6),
  ],
});

/** Replace the feet of the player in `place`. Returns a new formation. */
export const withFeet = (formation, place, feet) => ({
  ...formation,
  players: formation.players.map((p) => (p.place === place ? { ...p, feet } : p)),
});

/** Move the player in `place` to stand centred on (x, y). */
export const moveTo = (formation, place, x, y) => withFeet(formation, place, stance(x, y, SHOES));
