import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judge, centreOf } from '../src/index.js';
import { formations } from '../data/5-1.js';

// P4 is the playbook's ⚠ rotation: the place-2 outside hitter (Y2) receives on
// the far left, behind the middle in place 3 (K2, centred on x = 1.1, so its
// feet span 0.9–1.3) and in front of the opposite in place 1 (H, y = 8.1).
const P4 = formations.P4;
const example = centreOf(P4.players.find((p) => p.id === 'Y2'));

test('M9 D4 judge: the 2018 spot is legal and comes back as the example, not as a grade', () => {
  const r = judge(P4, 'Y2', example);
  assert.equal(r.verdict, 'legal');
  assert.deepEqual(r.violations, []);
  assert.deepEqual(r.example, example);
  assert.equal(r.distance, 0);
});

test('M9 D4 judge: every legal answer is accepted, however far from the example', () => {
  for (const tap of [{ x: 2.5, y: 4.0 }, { x: 4.0, y: 7.5 }, { x: 0.8, y: 3.0 }]) {
    const r = judge(P4, 'Y2', tap);
    assert.equal(r.verdict, 'legal', JSON.stringify(tap));
    assert.deepEqual(r.violations, []);
    assert.ok(r.distance > 1);
  }
});

test('M9 D4 judge: the verdict is only ever illegal or legal, and there is no tolerance', () => {
  const verdicts = new Set();
  for (let x = 0.3; x <= 8.7; x += 0.4) {
    for (let y = 0.3; y <= 8.7; y += 0.4) verdicts.add(judge(P4, 'Y2', { x, y }).verdict);
  }
  assert.deepEqual([...verdicts].sort(), ['illegal', 'legal']);
  // A fourth argument (the old D3 tolerance) changes nothing.
  assert.deepEqual(judge(P4, 'Y2', example, 0), judge(P4, 'Y2', example));
});

test('M9 D4 judge: an illegal answer names the row it breaks (left of 3)', () => {
  // D6: the player is the 0.68 m circle. Centred on x = 0.3 it spans −0.04–0.64; K2 (place 3) starts at 0.76.
  const r = judge(P4, 'Y2', { x: 0.3, y: example.y });
  assert.equal(r.verdict, 'illegal');
  assert.deepEqual(r.violations.map((v) => [v.rule, ...v.players]), [['7.4.3.2', 'K2', 'Y2']]);
});

test('M9 D4 judge: an illegal answer names the pair it breaks (behind 1)', () => {
  const r = judge(P4, 'Y2', { x: example.x, y: 8.85 }); // H (place 1) at y 8.1: circles apart
  assert.equal(r.verdict, 'illegal');
  assert.deepEqual(r.violations.map((v) => [v.rule, ...v.players]), [['7.4.3.1', 'Y2', 'H']]);
});

test('M9 D4 judge: level with 3 is legal; 1 mm further left is illegal', () => {
  // D6: Y2's rightmost point is x + 0.34; K2's leftmost is 1.1 − 0.34 = 0.76. Touching circles are level.
  assert.equal(judge(P4, 'Y2', { x: 0.42, y: example.y }).verdict, 'legal');
  assert.equal(judge(P4, 'Y2', { x: 0.419, y: example.y }).verdict, 'illegal');
});

test('M8 judge never changes the stored formation', () => {
  const before = JSON.stringify(P4);
  judge(P4, 'Y2', { x: 0.5, y: 2.0 });
  assert.equal(JSON.stringify(P4), before);
});

test('M9 judge rejects an unknown player or a bad tap', () => {
  assert.throws(() => judge(P4, 'nobody', example), /player/);
  assert.throws(() => judge(P4, 'Y2', { x: NaN, y: 1 }), /tap/);
  assert.throws(() => judge(P4, 'Y2', null), /tap/);
});
