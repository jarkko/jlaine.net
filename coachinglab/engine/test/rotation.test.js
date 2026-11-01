import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rotate, rotatePlace } from '../src/index.js';
import { baseline } from './helpers.js';

test('M3 rotating forward moves 2→1, 1→6, 6→5, 5→4, 4→3, 3→2', () => {
  const moves = [1, 2, 3, 4, 5, 6].map((p) => [p, rotatePlace(p)]);
  assert.deepEqual(moves, [[1, 6], [2, 1], [3, 2], [4, 3], [5, 4], [6, 5]]);
});

test('M3 rotating back is the exact inverse of rotating forward', () => {
  for (const p of [1, 2, 3, 4, 5, 6]) {
    assert.equal(rotatePlace(rotatePlace(p, 1), -1), p);
  }
  assert.equal(rotatePlace(1, -1), 2);
  assert.equal(rotatePlace(6, -1), 1);
});

test('M3 rotation cycles back after 6', () => {
  for (const p of [1, 2, 3, 4, 5, 6]) {
    assert.equal(rotatePlace(p, 6), p);
    assert.equal(rotatePlace(p, -6), p);
    assert.equal(rotatePlace(p, 13), rotatePlace(p, 1));
  }
  const start = baseline().players;
  let players = start;
  for (let i = 0; i < 6; i += 1) players = rotate(players);
  assert.deepEqual(players.map((p) => [p.id, p.place]), start.map((p) => [p.id, p.place]));
});

test('M3 rotate moves every player together and keeps the order', () => {
  const start = baseline().players;
  const next = rotate(start);
  for (const p of next) {
    const before = start.find((s) => s.id === p.id);
    assert.equal(p.place, rotatePlace(before.place));
    assert.equal(p.role, before.role);
  }
  // Order around the court is unchanged: the player after X is still after X.
  const after = (players, id) => {
    const place = players.find((p) => p.id === id).place;
    return players.find((p) => p.place === rotatePlace(place, -1)).id;
  };
  for (const p of start) assert.equal(after(next, p.id), after(start, p.id));
  // Input is not mutated.
  assert.deepEqual(start.map((p) => p.place), [4, 3, 2, 5, 6, 1]);
});

test('M3 rotate accepts a step count, including backwards', () => {
  const start = baseline().players;
  assert.deepEqual(rotate(rotate(start, 2), -2), start);
});

test('M3 rotation rejects invalid input', () => {
  assert.throws(() => rotatePlace(0), /place/);
  assert.throws(() => rotatePlace(3, 1.5), /steps/);
});
