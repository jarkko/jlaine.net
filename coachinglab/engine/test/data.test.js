import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check, rotate, centreOf, ROLES } from '../src/index.js';
import { readFileSync } from 'node:fs';
import { formations, ROTATION_ORDER } from '../data/5-1.js';

const BACK_ROW = new Set([5, 6, 1]);
const ALTERNATIVES = ROTATION_ORDER.flatMap((key) => formations[key].alternatives);
const ALL = [...ROTATION_ORDER.map((key) => formations[key]), ...ALTERNATIVES];

test('M6 every formation in data/5-1.js passes check', () => {
  assert.deepEqual(Object.keys(formations).sort(), ['P1', 'P2', 'P3', 'P4', 'P5', 'P6']);
  for (const key of ROTATION_ORDER) {
    const r = check(formations[key]);
    assert.equal(r.legal, true, `${key}: ${r.violations.map((v) => v.text).join('; ')}`);
  }
});

test('M6 every alternative formation in data/5-1.js passes check', () => {
  assert.equal(ALTERNATIVES.length, 6);
  for (const f of ALTERNATIVES) {
    const r = check(f);
    assert.equal(r.legal, true, `${f.id}: ${r.violations.map((v) => v.text).join('; ')}`);
  }
});

test('alternatives: one per 2018 slide that has a right-hand diagram (none for P6, slide 12)', () => {
  assert.deepEqual(
    ROTATION_ORDER.filter((key) => formations[key].alternatives.length > 0),
    ['P1', 'P5', 'P4', 'P3', 'P2'],
  );
  assert.deepEqual(formations.P6.alternatives, []);
});

test('alternatives: the name is the 2018 slide sentence, verbatim', () => {
  const slides = readFileSync(new URL('../../playbook/pelikirja-2018.md', import.meta.url), 'utf8');
  for (const f of ALTERNATIVES.filter((a) => a.id.endsWith('-vaihtoehto'))) {
    assert.equal(typeof f.name, 'string');
    assert.ok(slides.includes(f.name), `${f.id}: "${f.name}" not in pelikirja-2018.md`);
    assert.match(f.source, /oikea kuva/);
    assert.equal(f.id, `${f.rotation}-vaihtoehto`);
  }
});

test('owner alternatives: P1 hakkuri kakkoseen, sourced to the owner and the serve-start rule', () => {
  const owned = ALTERNATIVES.filter((a) => !a.id.endsWith('-vaihtoehto'));
  assert.deepEqual(owned.map((a) => a.id), ['P1-kakkonen']);
  for (const f of owned) { assert.match(f.source, /omistaja .*§16\.5\.3/); assert.equal(typeof f.label, 'string'); }
});

test('M2 alternatives keep the rotation: every slot in the same place and role as the base formation', () => {
  for (const key of ROTATION_ORDER) {
    const base = formations[key];
    for (const alt of base.alternatives) {
      assert.equal(alt.rotation, key);
      for (const p of alt.players) {
        const q = base.players.find((b) => b.id === p.id);
        assert.equal(p.place, q.place, `${alt.id} ${p.id}`);
        assert.equal(p.role, q.role, `${alt.id} ${p.id}`);
      }
    }
  }
});

test('M2 every player carries a role; the libero is only in the back row', () => {
  for (const f of ALL) {
    const key = f.id;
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
  for (const f of ALL) {
    const key = f.id;
    assert.equal(f.players.filter((p) => p.receiver === true).length, 3, key);
    for (const p of f.players) {
      assert.equal(typeof p.receiver, 'boolean');
      assert.ok('reason' in p && p.reason === null, `${key} ${p.id} reason placeholder`);
      assert.equal(typeof p.spot, 'string', `${key} ${p.id} keeps the playbook wording`);
    }
  }
});

test('M5 data: every player stands inside the 9 × 9 m court', () => {
  // D6: the player is the drawn circle, which may reach over a line; the centre must be inside.
  for (const { id: key, players } of ALL) {
    for (const p of players) {
      const c = centreOf(p);
      assert.ok(c.x > 0 && c.x < 9 && c.y > 0 && c.y < 9, `${key} ${p.id}`);
    }
  }
});
