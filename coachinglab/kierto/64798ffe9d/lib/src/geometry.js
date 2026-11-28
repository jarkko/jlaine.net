// Court geometry and the foot model.
//
// Coordinates are metres on one 9 × 9 m court half, as the receiving team sees
// it facing the net: x runs from the left side line (0) to the right side line
// (9); y is the distance from the centre line (0 at the net, 9 at the end line).
//
// A foot is the footprint of its LAST floor contact (FIVB 7.4.3: "the last
// contact with the floor fixes the player's position"), modelled as a capsule:
// the set of floor points within `r` of the segment heel→toe. `heel` and `toe`
// are the centres of the rounded heel and toe ends, so the footprint is
// |toe − heel| + 2r long and 2r wide. `r` defaults to FOOT_HALF_WIDTH.

/** Half the width of a footprint, metres (a 10 cm wide shoe). */
export const FOOT_HALF_WIDTH = 0.05;
/**
 * Diameter of the drawn player marker, metres. Feet are not drawn (D5), so the
 * check reads the marker: `stance` spans exactly the marker's extent, and two
 * markers that overlap front-to-back (or side-to-side) are level or better (D6;
 * owner, 2026-11-02: "the circles are still clearly overlapping").
 */
export const PLAYER_SIZE = 0.68;
/** Footprint length heel end to toe end used by `stance`, metres: the marker's depth (D6). */
export const FOOT_LENGTH = PLAYER_SIZE;
/** Distance between the two feet's centre lines in `stance`, metres: outer edges span the marker's width (D6). */
export const STANCE_WIDTH = PLAYER_SIZE - 2 * FOOT_HALF_WIDTH;

const SIDES = {
  front: ['y', -1], // towards the centre line
  back: ['y', 1], // towards the end line
  left: ['x', -1], // towards the left side line
  right: ['x', 1], // towards the right side line
};

function sideOf(side) {
  const s = SIDES[side];
  if (!s) throw new RangeError(`unknown side "${side}" (front, back, left or right)`);
  return s;
}

/** The half-width of a foot, falling back to the default. */
export const halfWidthOf = (foot) => (foot.r === undefined ? FOOT_HALF_WIDTH : foot.r);

/**
 * The point of a footprint furthest towards `side` ('front' = nearest the
 * centre line, 'back', 'left', 'right'). Ties between heel and toe pick the heel.
 */
export function footExtreme(foot, side) {
  const [axis, sign] = sideOf(side);
  const end = sign * foot.heel[axis] >= sign * foot.toe[axis] ? foot.heel : foot.toe;
  const r = halfWidthOf(foot);
  return axis === 'y' ? { x: end.x, y: end.y + sign * r } : { x: end.x + sign * r, y: end.y };
}

/**
 * The point of a player's two footprints furthest towards `side`, and which
 * foot (0 or 1) it belongs to. Ties pick foot 0.
 */
export function playerExtreme(player, side) {
  const [axis, sign] = sideOf(side);
  let best = null;
  player.feet.forEach((f, i) => {
    const point = footExtreme(f, side);
    if (best === null || sign * point[axis] > sign * best.point[axis]) best = { foot: i, point };
  });
  return best;
}

/** The mean of both feet's heel and toe points: where the player "is" on a picture. */
export function centreOf(player) {
  const pts = player.feet.flatMap((f) => [f.heel, f.toe]);
  return {
    x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
    y: pts.reduce((s, p) => s + p.y, 0) / pts.length,
  };
}

/**
 * Two parallel feet facing the net, side by side, centred on (x, y): the
 * ready stance used for formation data and for a tapped answer.
 * Options: width (between foot centre lines), length (footprint), halfWidth.
 */
export function stance(x, y, { width = STANCE_WIDTH, length = FOOT_LENGTH, halfWidth = FOOT_HALF_WIDTH } = {}) {
  const spine = length - 2 * halfWidth;
  if (spine < 0) throw new RangeError('foot length must be at least twice the half-width');
  const make = (fx) => {
    const f = { heel: { x: fx, y: y + spine / 2 }, toe: { x: fx, y: y - spine / 2 } };
    if (halfWidth !== FOOT_HALF_WIDTH) f.r = halfWidth;
    return f;
  };
  return [make(x - width / 2), make(x + width / 2)];
}
