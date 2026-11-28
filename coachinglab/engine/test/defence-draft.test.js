import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROLES } from '../src/index.js';
import { formations, ROTATION_ORDER } from '../data/5-1.js';
import { situations, DEFENCE_PLACE_BY_ROLE, defencePlace, STATUS, BLOCKER_MAX_Y } from '../data/defence-draft.js';

const PLACES = [1, 2, 3, 4, 5, 6];
const BACK_ROW = new Set([5, 6, 1]);
const FRONT_ROW = new Set([4, 3, 2]);

const ALL = Object.values(situations).flatMap((s) => [s, ...s.alternatives]);

/** Ray casting; points on the boundary count as inside. */
function inPolygon(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    // on the edge
    const cross = (x - xi) * (yj - yi) - (y - yi) * (xj - xi);
    if (Math.abs(cross) < 1e-9 && x >= Math.min(xi, xj) && x <= Math.max(xi, xj)
      && y >= Math.min(yi, yj) && y <= Math.max(yi, yj)) return true;
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function inArea(x, y, area) {
  if (area.shape === 'rect') return x >= area.x0 && x <= area.x1 && y >= area.y0 && y <= area.y1;
  if (area.shape === 'polygon') return inPolygon(x, y, area.points);
  throw new Error(`unknown area shape ${area.shape}`);
}

test('D7 defence draft: the situations from slides 18–25', () => {
  assert.deepEqual(Object.keys(situations), [
    'lukeva-perus', 'lukeva-etupassari', 'lukeva-takapassari',
    'hyokkays-4', 'hyokkays-2', 'hyokkays-3',
    'rikkonainen-4', 'rikkonainen-2', 'takakentta-1', 'takakentta-6',
  ]);
  assert.deepEqual(ALL.filter((s) => s.alternativeTo).map((s) => s.id), [
    'hyokkays-4-kuutonen-ylhaalla', 'hyokkays-2-kuutonen-ylhaalla',
    'hyokkays-3-irti-verkolta', 'hyokkays-3-kuutonen-ylhaalla',
  ]);
  for (const s of ALL) {
    assert.ok(s.source.slide >= 18 && s.source.slide <= 25, s.id);
    if (s.alternativeTo) assert.ok(situations[s.alternativeTo].alternatives.includes(s), s.id);
  }
});

test('D7 defence draft: every situation has all six places, each sourced and noted', () => {
  for (const s of ALL) {
    assert.deepEqual(Object.keys(s.places).map(Number).sort(), PLACES, s.id);
    for (const [key, p] of Object.entries(s.places)) {
      assert.equal(p.place, Number(key), `${s.id} ${key}`);
      assert.deepEqual(p.source, s.source, `${s.id} ${key}: source`);
      assert.equal(typeof p.note, 'string', `${s.id} ${key}: note`);
      assert.ok(p.note.length > 0, `${s.id} ${key}: note`);
    }
  }
});

test('D7 defence draft: every spot is inside the 9 × 9 m court', () => {
  for (const s of ALL) {
    for (const p of Object.values(s.places)) {
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y), `${s.id} ${p.place}`);
      assert.ok(p.x > 0 && p.x < 9 && p.y > 0 && p.y < 9, `${s.id} ${p.place}: (${p.x}, ${p.y})`);
    }
  }
});

test('D7 defence draft: every area lies in the court and contains its own spot', () => {
  let areas = 0;
  for (const s of ALL) {
    for (const p of Object.values(s.places)) {
      if (p.area === null) continue;
      areas += 1;
      const a = p.area;
      assert.equal(typeof a.drawn, 'string', `${s.id} ${p.place}: drawn`);
      const pts = a.shape === 'rect' ? [[a.x0, a.y0], [a.x1, a.y1]] : a.points;
      if (a.shape === 'rect') assert.ok(a.x0 < a.x1 && a.y0 < a.y1, `${s.id} ${p.place}: rect`);
      else assert.ok(a.points.length >= 3, `${s.id} ${p.place}: polygon`);
      for (const [x, y] of pts) assert.ok(x >= 0 && x <= 9 && y >= 0 && y <= 9, `${s.id} ${p.place}: (${x}, ${y})`);
      assert.ok(inArea(p.x, p.y, a), `${s.id} ${p.place}: spot (${p.x}, ${p.y}) outside its ${a.drawn}`);
    }
  }
  assert.ok(areas > 40, `areas: ${areas}`);
});

test('D7 defence draft: slide 18 distances are used exactly', () => {
  const { places } = situations['lukeva-perus'];
  assert.deepEqual([places[5].x, places[5].y], [1, 6.5]); // 1 m from the side line, 2.5 m from the end line
  assert.deepEqual([places[1].x, places[1].y], [8, 6.5]);
  assert.equal(places[6].y, 8); // 1 m from the end line
});

test('D7 defence draft: the mirrored 6-up is the slide 25 left diagram mirrored, and marked derived', () => {
  const left = situations['hyokkays-2'].alternatives.find((a) => a.id === 'hyokkays-2-kuutonen-ylhaalla');
  const mirror = situations['hyokkays-4'].alternatives.find((a) => a.id === 'hyokkays-4-kuutonen-ylhaalla');
  assert.equal(mirror.derived, true);
  const swap = { 1: 5, 2: 4, 3: 3, 4: 2, 5: 1, 6: 6 };
  for (const p of Object.values(left.places)) {
    const q = mirror.places[swap[p.place]];
    assert.equal(q.x, Math.round((9 - p.x) * 10) / 10, `place ${p.place}`);
    assert.equal(q.y, p.y, `place ${p.place}`);
  }
});

test('D7 slide 17: defensive place by role; front row confirmed by the owner', () => {
  assert.deepEqual(DEFENCE_PLACE_BY_ROLE.backRow, { libero: 5, keskipelaaja: 5, yleispelaaja: 6, hakkuri: 1, passari: 1 });
  assert.deepEqual(DEFENCE_PLACE_BY_ROLE.frontRow, { yleispelaaja: 4, keskipelaaja: 3, hakkuri: 2, passari: 2 });
  assert.equal('derived' in DEFENCE_PLACE_BY_ROLE, false);
  assert.deepEqual(DEFENCE_PLACE_BY_ROLE.source, { backRow: { slide: 17 }, frontRow: 'omistaja 2026-11-28' });
  for (const role of Object.keys(DEFENCE_PLACE_BY_ROLE.backRow)) assert.ok(ROLES.includes(role), role);
  assert.throws(() => defencePlace('libero', 'front'), RangeError);
  assert.throws(() => defencePlace('passari', 'middle'), RangeError);
});

test('D7 slide 17: in every 5-1 rotation each row gets places 1–6 once by role', () => {
  for (const key of ROTATION_ORDER) {
    const got = formations[key].players
      .map((p) => defencePlace(p.role, BACK_ROW.has(p.place) ? 'back' : 'front'))
      .sort();
    assert.deepEqual(got, PLACES, key);
  }
});

test('D7 the area carries the judging: a blocker is at the net with no area; every other player has an area (owner: off the net = not blocking)', () => {
  for (const s of ALL) {
    const places = Object.values(s.places);
    const noBoxes = [18, 19, 20].includes(s.source.slide);
    if (!places.some((p) => p.area)) assert.ok(noBoxes, `${s.id}: no areas, but slide ${s.source.slide} draws boxes`);
    for (const p of places) {
      assert.equal(typeof p.blocker, 'boolean', `${s.id} ${p.place}: blocker flag`);
      assert.equal(p.blocker, s.block.includes(p.place), `${s.id} ${p.place}: blocker flag matches block`);
      if (p.blocker) {
        assert.ok(p.y <= BLOCKER_MAX_Y, `${s.id} ${p.place}: blocker off the net (y ${p.y})`);
        assert.ok(FRONT_ROW.has(p.place), `${s.id} ${p.place}: blocker in the back row`);
        assert.equal(p.area, null, `${s.id} ${p.place}: blocker has an area`);
      } else if (!noBoxes) {
        assert.ok(p.area, `${s.id} ${p.place}: defender with no area`);
      }
    }
  }
});

test('D7 slide 24: no block against the back-row attack; front players defend short balls; nothing left open (owner)', () => {
  for (const [id, undrawn] of [['takakentta-1', 4], ['takakentta-6', 3]]) {
    const s = situations[id];
    assert.deepEqual(s.block, [], id);
    assert.ok(Object.values(s.places).every((p) => !p.blocker), id);
    const p = s.places[undrawn];
    assert.match(p.area.drawn, /^not drawn \(slide text \+ owner/, id);
    assert.ok(inArea(p.x, p.y, p.area), id);
    assert.match(p.note, /^"etupelaajat hakevat pienet"\. Front-row short-ball defender, not a blocker\. Owner 2026-11-28 .*"no, the whole theme of this slide is a broken block"/, id);
  }
  for (const id of ['rikkonainen-4', 'rikkonainen-2']) {
    for (const place of [5, 6, 1]) assert.match(situations[id].places[place].note, /"no, their areas are self-explanatory"/, `${id} ${place}`);
  }
  for (const id of ['rikkonainen-4', 'rikkonainen-2', 'takakentta-1', 'takakentta-6']) {
    const s = situations[id];
    assert.equal(s.unclear, undefined, id);
    for (const p of Object.values(s.places)) assert.doesNotMatch(p.note, /[Uu]nclear|read (here )?as|No job line/, `${id} ${p.place}`);
  }
});

test('D7 header status: all owner questions answered', () => {
  assert.match(STATUS, /all owner questions answered 2026-11-28/);
});

test('D7 slide 18: the girls line is not applied (owner: too precise)', () => {
  const s = situations['lukeva-perus'];
  assert.match(s.girlsNote, /too precise/);
  assert.deepEqual([s.places[5].y, s.places[1].y, s.places[6].y], [6.5, 6.5, 8]);
});

test('D7 slide 23: red is the main set, green the alternative set (owner)', () => {
  const main = situations['hyokkays-3'];
  const green = main.alternatives.find((a) => a.id === 'hyokkays-3-irti-verkolta');
  assert.match(green.reason, /^Owner 2026-11-28: "the green is the alternative where the outsides don't have time to block the middle attack/);
  assert.deepEqual(green.block, [3]);
  for (const place of [4, 2, 5, 1]) {
    const [a, b] = [main.places[place], green.places[place]];
    assert.notDeepEqual([a.x, a.y], [b.x, b.y], `green ${place} is its own spot`);
  }
  for (const place of [3, 6]) {
    assert.deepEqual([green.places[place].x, green.places[place].y], [main.places[place].x, main.places[place].y]);
  }
  // Green 4 and 2 are off the net, green 5 and 1 deeper than red.
  for (const place of [4, 2, 5, 1]) assert.ok(green.places[place].y > main.places[place].y, `green ${place} deeper`);
});

test('D7 slide 25: the free net player stands at 3 m and the area covers 2.5–3 m from the net (owner)', () => {
  const sixUps = ALL.filter((s) => s.id.endsWith('-kuutonen-ylhaalla'));
  assert.equal(sixUps.length, 3);
  const free = { 'hyokkays-2-kuutonen-ylhaalla': [2], 'hyokkays-3-kuutonen-ylhaalla': [4, 2], 'hyokkays-4-kuutonen-ylhaalla': [4] };
  for (const s of sixUps) {
    for (const place of free[s.id]) {
      const p = s.places[place];
      assert.equal(p.y, 3, `${s.id} ${place}`);
      for (const y of [2.5, 2.75, 3]) assert.ok(inArea(p.x, y, p.area), `${s.id} ${place}: y ${y} outside area`);
      assert.match(p.note, /2,5 m in the drawing/);
    }
  }
});

test('D7 slides 21–22: the box beside the block is the tip area of 1 (21) and 2 (22), not the blockers\' (owner)', () => {
  for (const [id, owner, box] of [['hyokkays-4', 1, 'green box'], ['hyokkays-2', 2, 'blue box']]) {
    const s = situations[id];
    const p = s.places[owner];
    assert.equal(p.area.drawn, box, id);
    assert.match(p.note, /tip area\. Owner 2026-11-28 on the box: "yeah, so it means the area where the mentioned player defends tips/, id);
    for (const b of s.block) {
      assert.equal(s.places[b].area, null, `${id} blocker ${b}`);
      assert.ok(inArea(s.places[b].x, s.places[b].y, p.area), `${id}: blocker ${b} is drawn inside the tip area`);
      assert.doesNotMatch(s.places[b].note, /read (here )?as/, `${id} blocker ${b}: no open reading left`);
    }
  }
});
