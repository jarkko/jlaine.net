import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judge, centreOf } from '../src/index.js';
import { formations } from '../data/5-1.js';

// P4 is the playbook's ⚠ rotation: the place-2 outside hitter (Y2) receives on
// the far left, directly behind the middle in place 3 (K2).
const P4 = formations.P4;
const planned = centreOf(P4.players.find((p) => p.id === 'Y2'));

test('M9 D3 judge: the planned spot is correct', () => {
  const r = judge(P4, 'Y2', planned, 0.5);
  assert.equal(r.verdict, 'correct');
  assert.deepEqual(r.violations, []);
  assert.deepEqual(r.planned, planned);
  assert.equal(r.distance, 0);
});

test('M9 D3 judge: a tap within the tolerance is correct, including exactly at it', () => {
  assert.equal(judge(P4, 'Y2', { x: planned.x + 0.3, y: planned.y + 0.4 }, 0.5).verdict, 'correct');
});

test('M9 D3 judge: a legal spot away from the plan is legal-not-planned', () => {
  const r = judge(P4, 'Y2', { x: 2.5, y: 4.0 }, 0.5);
  assert.equal(r.verdict, 'legal-not-planned');
  assert.deepEqual(r.violations, []);
  assert.ok(r.distance > 0.5);
});

test('M9 D3 judge: an illegal spot names the row it breaks (left of 3)', () => {
  // Centred on x = 1.0 the player spans 0.80..1.20; K2 in place 3 starts at 1.30.
  const r = judge(P4, 'Y2', { x: 1.0, y: planned.y }, 0.5);
  assert.equal(r.verdict, 'illegal');
  assert.deepEqual(r.violations.map((v) => [v.rule, ...v.players]), [['7.4.3.2', 'K2', 'Y2']]);
});

test('M9 D3 judge: an illegal spot names the pair it breaks (behind 1)', () => {
  const r = judge(P4, 'Y2', { x: 1.5, y: 7.5 }, 0.5);
  assert.equal(r.verdict, 'illegal');
  assert.deepEqual(r.violations.map((v) => [v.rule, ...v.players]), [['7.4.3.1', 'Y2', 'H']]);
});

test('M9 legality comes first: a tap near the plan that breaks the rule is illegal, not correct', () => {
  // 0.41 m left of the plan is inside a 0.5 m tolerance but crosses K2.
  const r = judge(P4, 'Y2', { x: planned.x - 0.41, y: planned.y }, 0.5);
  assert.equal(r.verdict, 'illegal');
  // Level with K2 (0.40 m left) is still legal, so still correct.
  assert.equal(judge(P4, 'Y2', { x: planned.x - 0.4, y: planned.y }, 0.5).verdict, 'correct');
});

test('M8 judge never changes the stored formation', () => {
  const before = JSON.stringify(P4);
  judge(P4, 'Y2', { x: 1.0, y: 2.0 }, 0.5);
  assert.equal(JSON.stringify(P4), before);
});

test('M9 judge rejects an unknown player or a bad tap or tolerance', () => {
  assert.throws(() => judge(P4, 'nobody', planned, 0.5), /player/);
  assert.throws(() => judge(P4, 'Y2', { x: NaN, y: 1 }, 0.5), /tap/);
  assert.throws(() => judge(P4, 'Y2', null, 0.5), /tap/);
  assert.throws(() => judge(P4, 'Y2', planned, -1), /tolerance/);
});
