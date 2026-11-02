import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check, stance, CHECK_MOMENT, centreOf as centre } from '../src/index.js';
import { foot, standing, baseline, withFeet, moveTo } from './helpers.js';

const only = (result, rule) => result.violations.filter((v) => v.rule === rule);
const comparison = (result, rule, a, b) =>
  result.comparisons.find((c) => c.rule === rule && c.players[0] === a && c.players[1] === b);

// Front-row player 4 for the 7.4.3.1 tests: the front foot's toe end reaches
// y = 2.95 (toe-arc centre 3.00, half-width 0.05); the rear foot is further back.
const p4Feet = [foot(1.3, 3.3, 1.3, 3.0, 0.05), foot(1.7, 3.6, 1.7, 3.4, 0.05)];
// Back-row player 5 with the rear end of its rearmost foot at y = heelY + 0.05.
const p5FeetWithHeelArcAt = (heelY) => [
  foot(1.5, heelY, 1.5, heelY - 0.2, 0.05),
  foot(1.9, heelY - 0.1, 1.9, heelY - 0.3, 0.05),
];
const pair45 = (heelY) => withFeet(withFeet(baseline(), 4, p4Feet), 5, p5FeetWithHeelArcAt(heelY));

test('M4 baseline formation is legal and reports nine comparisons', () => {
  const r = check(baseline());
  assert.equal(r.legal, true);
  assert.deepEqual(r.violations, []);
  assert.equal(r.comparisons.length, 9);
});

test('M4 7.4.3.1 back-row level with front foot is legal', () => {
  // 5's heel end (2.90 + 0.05) is exactly level with 4's front-foot toe end (3.00 - 0.05).
  const r = check(pair45(2.9));
  assert.equal(r.legal, true);
  const c = comparison(r, '7.4.3.1', 'p4', 'p5');
  assert.equal(c.legal, true);
  assert.equal(c.level, true);
  assert.equal(c.deciding.featureA.playerId, 'p4');
  assert.equal(c.deciding.featureA.foot, 0);
  assert.equal(c.deciding.featureA.edge, 'front');
  assert.equal(c.deciding.featureB.playerId, 'p5');
  assert.equal(c.deciding.featureB.edge, 'back');
});

test('M4 7.4.3.1 back-row foot part further legal', () => {
  // Heel end 1 cm behind the front toe; the rest of 5 is in front of 4's toe.
  const r = check(pair45(2.91));
  assert.equal(r.legal, true);
  const c = comparison(r, '7.4.3.1', 'p4', 'p5');
  assert.equal(c.level, false);
  assert.ok(Math.abs(c.margin - 0.01) < 1e-9);
});

test('M4 7.4.3.1 back-row entirely in front of front foot illegal', () => {
  const r = check(pair45(2.8));
  assert.equal(r.legal, false);
  assert.equal(r.violations.length, 1);
  const [v] = r.violations;
  assert.equal(v.rule, '7.4.3.1');
  assert.deepEqual(v.players, ['p4', 'p5']);
  assert.deepEqual(v.deciding.featureA, { playerId: 'p4', foot: 0, edge: 'front', point: { x: 1.3, y: 2.95 } });
  assert.equal(v.deciding.featureB.playerId, 'p5');
  assert.equal(v.deciding.featureB.foot, 0);
  assert.equal(v.deciding.featureB.edge, 'back');
  assert.ok(Math.abs(v.deciding.featureB.point.y - 2.85) < 1e-9);
  assert.match(v.text, /7\.4\.3\.1/);
  assert.match(v.text, /p5/);
  assert.match(v.text, /p4/);
});

test('M4 7.4.3.1 no tolerance: 1 mm in front of level is illegal', () => {
  const r = check(pair45(2.899));
  assert.equal(r.legal, false);
  assert.deepEqual(only(r, '7.4.3.1')[0].players, ['p4', 'p5']);
});

test('M4 7.4.3.1 only the FRONT foot of the front-row player counts', () => {
  // 5's rearmost point (3.05) is behind 4's front toe (2.95) but in front of
  // 4's rear foot (3.35..3.65) and of 4's centre. Legal: the rear foot is irrelevant.
  const r = check(pair45(3.0));
  assert.equal(r.legal, true);
});

test('M4 7.4.3.1 one foot of the back-row player is enough', () => {
  // 5's left foot is well in front of 4; the right foot's heel end is level.
  const f = withFeet(withFeet(baseline(), 4, p4Feet), 5, [
    foot(1.5, 2.2, 1.5, 2.0, 0.05),
    foot(1.9, 2.9, 1.9, 2.7, 0.05),
  ]);
  const r = check(f);
  assert.equal(r.legal, true);
  const c = comparison(r, '7.4.3.1', 'p4', 'p5');
  assert.equal(c.deciding.featureB.foot, 1);
  assert.equal(c.level, true);
});

test('M4 7.4.3.1 pairs 3-6 and 2-1 are checked too', () => {
  const f36 = moveTo(moveTo(baseline(), 3, 4.5, 5), 6, 4.5, 4);
  assert.deepEqual(check(f36).violations.map((v) => v.players), [['p3', 'p6']]);
  const f21 = moveTo(moveTo(baseline(), 2, 7.5, 5), 1, 7.5, 4);
  assert.deepEqual(check(f21).violations.map((v) => v.players), [['p2', 'p1']]);
});

test("M4 owner's VolleyHQ case: 4 and 5 level side by side is legal", () => {
  // Owner, 2026-11-01: VolleyHQ flagged this as an overlap violation.
  const f = moveTo(moveTo(baseline(), 4, 1.5, 5), 5, 2.5, 5);
  const r = check(f);
  assert.equal(r.legal, true);
  assert.equal(comparison(r, '7.4.3.1', 'p4', 'p5').legal, true);
});

test('M4 diagonal pairs never compared (4 vs 1, 2 vs 5)', () => {
  // 1 stands far in front of 4, and 5 far in front of 2. Neither is compared.
  const f41 = {
    players: [
      standing(4, 1.5, 5), standing(3, 4.5, 1.5), standing(2, 7.5, 0.5),
      standing(5, 1.5, 7), standing(6, 4.5, 6), standing(1, 7.5, 1.5),
    ],
  };
  assert.equal(check(f41).legal, true);
  const f25 = {
    players: [
      standing(4, 1.5, 0.5), standing(3, 4.5, 1.5), standing(2, 7.5, 5),
      standing(5, 1.5, 1.5), standing(6, 4.5, 6), standing(1, 7.5, 7),
    ],
  };
  const r = check(f25);
  assert.equal(r.legal, true);
  const compared = r.comparisons.map((c) => c.players.join('-'));
  for (const diagonal of ['p4-p1', 'p1-p4', 'p2-p5', 'p5-p2', 'p4-p6', 'p3-p5', 'p3-p1', 'p2-p6']) {
    assert.ok(!compared.includes(diagonal), `${diagonal} must not be compared`);
  }
});

test('M4 7.4.3.2 row order: level is legal (front row)', () => {
  // 3 spans x 4.30..4.70. 2 centred on 4.1 spans 3.90..4.30: its rightmost
  // point is level with 3's leftmost point.
  const r = check(moveTo(baseline(), 2, 4.1, 1.5));
  assert.equal(r.legal, true);
  const c = comparison(r, '7.4.3.2', 'p3', 'p2');
  assert.equal(c.level, true);
  assert.equal(c.deciding.featureA.edge, 'left');
  assert.equal(c.deciding.featureB.edge, 'right');
});

test('M4 7.4.3.2 row order: part of one foot closer to the side line is legal', () => {
  // 2 centred on 4.3 overlaps 3 (2's right foot reaches 4.5, 3 starts at 4.3).
  assert.equal(check(moveTo(baseline(), 2, 4.3, 1.5)).legal, true);
});

test('M4 7.4.3.2 row order: right player entirely left of centre player is illegal', () => {
  const r = check(moveTo(baseline(), 2, 4.09, 1.5));
  assert.equal(r.legal, false);
  assert.equal(r.violations.length, 1);
  const [v] = r.violations;
  assert.equal(v.rule, '7.4.3.2');
  assert.deepEqual(v.players, ['p3', 'p2']);
  assert.equal(v.deciding.featureA.playerId, 'p3');
  assert.equal(v.deciding.featureB.playerId, 'p2');
  assert.match(v.text, /7\.4\.3\.2/);
});

test('M4 7.4.3.2 row order: back row level legal, crossed illegal', () => {
  assert.equal(check(moveTo(baseline(), 1, 4.1, 6)).legal, true);
  const r = check(moveTo(baseline(), 5, 4.91, 6));
  assert.deepEqual(r.violations.map((v) => [v.rule, ...v.players]), [['7.4.3.2', 'p5', 'p6']]);
});

test('M4 7.4.3.2 a side player is compared with BOTH other players of the row', () => {
  // 3 stands wide (x 1.95..3.25). 4 (2.80..3.20) and 2 (2.20..2.60) each
  // overlap 3, so the neighbour checks pass, but 2 is entirely left of 4.
  const f = withFeet(
    moveTo(moveTo(baseline(), 4, 3.0, 1.0), 2, 2.4, 2.0),
    3,
    [foot(2.0, 1.5, 2.0, 1.3), foot(3.2, 1.5, 3.2, 1.3)],
  );
  const r = check(f);
  assert.equal(comparison(r, '7.4.3.2', 'p4', 'p3').legal, true);
  assert.equal(comparison(r, '7.4.3.2', 'p3', 'p2').legal, true);
  assert.deepEqual(r.violations.map((v) => [v.rule, ...v.players]), [['7.4.3.2', 'p4', 'p2']]);
});

test('M4 7.4.3 position is read from the feet only, never a centre point', () => {
  // A stale centre (x, y) on the player object must not influence the verdict.
  const f = baseline();
  f.players = f.players.map((p) => (p.place === 5 ? { ...p, x: 1.5, y: 0.1 } : p));
  assert.equal(check(f).legal, true);
});

test('M4 7.4.3 last floor contact: each foot is judged where it last touched the floor', () => {
  // Model: a foot record IS the last floor contact. A player who has lifted
  // the front foot is still judged by where that foot last touched; moving
  // the last contact is what changes the verdict.
  const lifted = pair45(2.9);
  assert.equal(check(lifted).legal, true);
  const steppedForward = withFeet(lifted, 5, [foot(1.5, 2.8, 1.5, 2.6, 0.05), foot(1.9, 2.8, 1.9, 2.6, 0.05)]);
  assert.equal(check(steppedForward).legal, false);
});

test('M4 several faults are all reported, each pair once', () => {
  // 2 crosses 3 to the left and drops behind 1: one row fault, one pair fault.
  const r = check(moveTo(baseline(), 2, 3.5, 7));
  assert.deepEqual(
    r.violations.map((v) => [v.rule, ...v.players]).sort(),
    [['7.4.3.1', 'p2', 'p1'], ['7.4.3.2', 'p3', 'p2']].sort(),
  );
});

test('M4 feet given with the default half-width match explicit r = 0.05', () => {
  const a = check(withFeet(baseline(), 5, [foot(1.5, 6, 1.5, 5.8), foot(1.9, 6, 1.9, 5.8)]));
  const b = check(withFeet(baseline(), 5, [foot(1.5, 6, 1.5, 5.8, 0.05), foot(1.9, 6, 1.9, 5.8, 0.05)]));
  assert.deepEqual(a.comparisons, b.comparisons);
});

test('M5 the check judges one moment: just before the server starts the service action', () => {
  const r = check(baseline());
  assert.equal(r.moment, CHECK_MOMENT);
  assert.equal(CHECK_MOMENT, 'before-service-action');
});

test('M4 check rejects malformed formations', () => {
  assert.throws(() => check({ players: baseline().players.slice(0, 5) }), /six players/);
  const dup = baseline();
  dup.players[1] = { ...dup.players[1], place: 4 };
  assert.throws(() => check(dup), /place/);
  const badPlace = baseline();
  badPlace.players[0] = { ...badPlace.players[0], place: 7 };
  assert.throws(() => check(badPlace), /place/);
  assert.throws(() => check(withFeet(baseline(), 3, [stance(4.5, 1.5)[0]])), /two feet/);
  assert.throws(() => check(withFeet(baseline(), 3, [foot(1, 1, 1, NaN), foot(1, 1, 1, 1)])), /coordinates/);
  assert.throws(() => check(withFeet(baseline(), 3, [{ heel: { x: 1, y: 1 } }, foot(1, 1, 1, 1)])), /coordinates/);
  assert.throws(() => check(withFeet(baseline(), 3, [foot(1, 1, 1, 1, -0.1), foot(1, 1, 1, 1)])), /half-width/);
  assert.throws(() => check(null), /six players/);
});

test('D6 markers that still overlap front-to-back are legal; once apart, a fault', async () => {
  const { baseline, withFeet } = await import('./helpers.js');
  // Everyone as a drawn circle (default stance).
  const f = { players: baseline().players.map((p) => ({ ...p, feet: stance(...(({ x, y }) => [x, y])(centre(p))) })) };
  const moveTo = (fm, place, x, y) => withFeet(fm, place, stance(x, y));
  const c = centre(f.players.find((p) => p.place === 2));
  // Back player's centre 0.5 m closer to the net than the front player's: markers overlap.
  assert.equal(check(moveTo(f, 1, c.x + 0.2, c.y - 0.5)).legal, true);
  // 0.75 m closer: markers apart, fault on the pair 2–1.
  const r = check(moveTo(f, 1, c.x + 0.2, c.y - 0.75));
  assert.equal(r.legal, false);
  assert.equal(r.violations[0].rule, '7.4.3.1');
});
