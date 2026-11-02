import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  stance, footExtreme, playerExtreme, centreOf,
  FOOT_HALF_WIDTH, FOOT_LENGTH, STANCE_WIDTH, PLAYER_SIZE, playerExtreme as px,
} from '../src/index.js';
import { foot } from './helpers.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);

test('M1 stance: two parallel feet facing the net, centred on the point', () => {
  const [l, r] = stance(3, 5); // D6: the default stance spans the drawn marker
  assert.ok(l.toe.y < l.heel.y, 'toe points to the net (smaller y)');
  close(l.heel.x, 3 - STANCE_WIDTH / 2);
  close(r.heel.x, 3 + STANCE_WIDTH / 2);
  // Footprint length (heel end to toe end) is FOOT_LENGTH.
  close(footExtreme(l, 'back').y - footExtreme(l, 'front').y, FOOT_LENGTH);
  const c = centreOf({ feet: [l, r] });
  close(c.x, 3);
  close(c.y, 5);
});

test('M1 foot extremes include the half-width of the footprint', () => {
  const f = foot(2, 4, 2, 3.8);
  assert.deepEqual(footExtreme(f, 'front'), { x: 2, y: 3.8 - FOOT_HALF_WIDTH });
  assert.deepEqual(footExtreme(f, 'back'), { x: 2, y: 4 + FOOT_HALF_WIDTH });
  assert.deepEqual(footExtreme(f, 'left'), { x: 2 - FOOT_HALF_WIDTH, y: 4 });
  assert.deepEqual(footExtreme(f, 'right'), { x: 2 + FOOT_HALF_WIDTH, y: 4 });
  const sideways = foot(1, 2, 1.2, 2, 0);
  assert.deepEqual(footExtreme(sideways, 'left'), { x: 1, y: 2 });
  assert.deepEqual(footExtreme(sideways, 'right'), { x: 1.2, y: 2 });
  assert.throws(() => footExtreme(f, 'up'), /side/);
  assert.throws(() => playerExtreme({ feet: [f, f] }, 'up'), /side/);
});

test('M1 playerExtreme says which foot decides', () => {
  const p = { feet: [foot(1, 5, 1, 4.8, 0), foot(1.4, 4.6, 1.4, 4.4, 0)] };
  assert.deepEqual(playerExtreme(p, 'front'), { foot: 1, point: { x: 1.4, y: 4.4 } });
  assert.deepEqual(playerExtreme(p, 'back'), { foot: 0, point: { x: 1, y: 5 } });
  assert.deepEqual(playerExtreme(p, 'left'), { foot: 0, point: { x: 1, y: 5 } });
  assert.deepEqual(playerExtreme(p, 'right'), { foot: 1, point: { x: 1.4, y: 4.6 } });
});

test('M1 stance options change width and foot size', () => {
  const [l, r] = stance(4, 4, { width: 0.5, length: 0.3, halfWidth: 0.04 });
  close(r.heel.x - l.heel.x, 0.5);
  close(footExtreme(l, 'back').y - footExtreme(l, 'front').y, 0.3);
  assert.equal(l.r, 0.04);
  assert.throws(() => stance(4, 4, { length: 0.05, halfWidth: 0.05 }), /length/);
});

test('D6 stance spans the drawn marker: depth and width are PLAYER_SIZE', () => {
  const p = { feet: stance(4, 5) };
  close(px(p, 'back').point.y - px(p, 'front').point.y, PLAYER_SIZE);
  close(px(p, 'right').point.x - px(p, 'left').point.x, PLAYER_SIZE);
});
