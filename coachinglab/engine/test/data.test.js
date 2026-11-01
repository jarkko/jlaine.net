import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check, rotate, centreOf, ROLES } from '../src/index.js';
import { formations, ROTATION_ORDER } from '../data/5-1.js';

const BACK_ROW = new Set([5, 6, 1]);

test('M6 every formation in data/5-1.js passes check', () => {
  assert.deepEqual(Object.keys(formations).sort(), ['P1', 'P2', 'P3', 'P4', 'P5', 'P6']);
  for (const key of ROTATION_ORDER) {
    const r = check(formations[key]);
    assert.equal(r.legal, true, `${key}: ${r.violations.map((v) => v.text).join('; ')}`);
  }
});

test('M2 every player carries a role; the libero is only in the back row', () => {
  for (const key of ROTATION_ORDER) {
    const f = formations[key];
    assert.equal(f.players.length, 6);
    for (const p of f.players) {
      assert.ok(ROLES.includes(p.role), `${key} ${p.id}: role ${p.role}`);
      if (p.role === 'libero') assert.ok(BACK_ROW.has(p.place), `${key}: libero in place ${p.place}`);
    }
    assert.equal(f.players.filter((p) => p.role === 'libero').length, 1, key);
  }
});

test('M2 the setter is in the place the rotation is named after', () => {
  for (const key of ROTATION_ORDER) {
    const setter = formations[key].players.find((p) => p.role === 'passari');
    assert.equal(`P${setter.place}`, key);
    assert.equal(formations[key].id, key);
    assert.equal(formations[key].system, '5-1');
  }
});

test('M3 the six formations are one rotation cycle (P1 → P6 → … → P2 → P1)', () => {
  assert.deepEqual(ROTATION_ORDER, ['P1', 'P6', 'P5', 'P4', 'P3', 'P2']);
  ROTATION_ORDER.forEach((key, i) => {
    const next = formations[ROTATION_ORDER[(i + 1) % 6]];
    const rotated = rotate(formations[key].players);
    for (const p of rotated) {
      const q = next.players.find((n) => n.id === p.id);
      assert.equal(q.place, p.place, `${key} → ${next.id}: ${p.id}`);
      // M2: the middle slot is the libero in the back row and the middle in front.
      const expectedRole = p.id.startsWith('K')
        ? (BACK_ROW.has(q.place) ? 'libero' : 'keskipelaaja')
        : p.role;
      assert.equal(q.role, expectedRole, `${next.id} ${p.id}`);
    }
  });
});

test('M7 data: three receivers marked and a reason slot per player', () => {
  for (const key of ROTATION_ORDER) {
    const f = formations[key];
    assert.equal(f.players.filter((p) => p.receiver === true).length, 3, key);
    for (const p of f.players) {
      assert.equal(typeof p.receiver, 'boolean');
      assert.ok('reason' in p && p.reason === null, `${key} ${p.id} reason placeholder`);
      assert.equal(typeof p.spot, 'string', `${key} ${p.id} keeps the playbook wording`);
    }
  }
});

test('M5 data: every foot is inside the 9 × 9 m court', () => {
  for (const key of ROTATION_ORDER) {
    for (const p of formations[key].players) {
      for (const f of p.feet) {
        for (const pt of [f.heel, f.toe]) {
          assert.ok(pt.x >= 0.05 && pt.x <= 8.95 && pt.y >= 0.05 && pt.y <= 8.95, `${key} ${p.id}`);
        }
      }
      const c = centreOf(p);
      assert.ok(c.x > 0 && c.x < 9 && c.y > 0 && c.y < 9);
    }
  }
});
