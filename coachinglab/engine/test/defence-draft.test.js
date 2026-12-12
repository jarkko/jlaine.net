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

test('D7 D9 defence draft: the situations from slides 18–24 (slide 25 is out)', () => {
  assert.deepEqual(Object.keys(situations), [
    'lukeva-perus', 'lukeva-etupassari', 'lukeva-takapassari',
    'hyokkays-4', 'hyokkays-2', 'hyokkays-3',
    'rikkonainen-4', 'rikkonainen-2', 'takakentta-1', 'takakentta-6',
    'satanen', 'nopea-4', 'takakentta-1-ehja', 'takakentta-6-ehja',
  ]);
  assert.deepEqual(ALL.filter((s) => s.alternativeTo).map((s) => s.id), [
    'hyokkays-4-raja-auki', 'hyokkays-4-perimetri', 'hyokkays-2-raja-kiinni', 'hyokkays-3-irti-verkolta',
  ]);
  for (const s of ALL) {
    assert.ok(s.source.slide >= 18 && s.source.slide <= 24, s.id);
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

test('D13 satanen and the fast set to their 4 are derived from slide 24, never a playbook slide of their own, and pending the owner\'s check', () => {
  const from = { satanen: 'rikkonainen-2', 'nopea-4': 'rikkonainen-4' };
  for (const [id, base] of Object.entries(from)) {
    const s = situations[id], b = situations[base];
    assert.equal(s.derived, true, id);
    assert.match(s.pending, /owner check/, id);
    assert.match(s.research, /quick-sets-defence\.md/, id);
    assert.deepEqual(s.source, b.source, id);
    assert.deepEqual(s.block, b.block, id);
    assert.equal(s.attack.from, b.attack.from, id);
    assert.equal(s.attack.fast, true, id);
    for (const pl of PLACES) {
      assert.deepEqual([s.places[pl].x, s.places[pl].y, s.places[pl].area], [b.places[pl].x, b.places[pl].y, b.places[pl].area], `${id} ${pl}`);
      assert.match(s.places[pl].note, /^Derived: slide 24/, `${id} ${pl}`);
    }
  }
  // the slide is hit by their middle, from behind their setter
  assert.equal(situations.satanen.opponents.find((o) => o.attacker).place, 3);
});

test('D15 a back-row attack from their 6 or 1 is blocked by 3 when the block is whole; slide 24 is the broken block', async () => {
  const { BLOCKER_MAX_Y } = await import('../data/defence-draft.js');
  for (const from of [6, 1]) {
    const s = situations[`takakentta-${from}-ehja`], b = situations[`takakentta-${from}`];
    assert.equal(s.derived, true, s.id);
    assert.match(s.pending, /owner check/, s.id);
    assert.deepEqual(s.attack, b.attack, s.id);
    assert.deepEqual(s.opponents, b.opponents, s.id);
    assert.deepEqual(s.block, [3], s.id);
    assert.deepEqual(b.block, [], b.id);
    const three = s.places[3];
    assert.equal(three.blocker, true);
    assert.equal(three.area, null);
    assert.ok(three.y <= BLOCKER_MAX_Y, `${s.id} 3 at the net`);
    // everyone else as on slide 24's back-row diagram (their jobs: front players take the short balls, the back row in line)
    for (const pl of [1, 2, 4, 5, 6]) {
      assert.deepEqual([s.places[pl].x, s.places[pl].y, s.places[pl].area], [b.places[pl].x, b.places[pl].y, b.places[pl].area], `${s.id} ${pl}`);
      assert.equal(s.places[pl].blocker, false);
    }
  }
  // against their 1 (our left) 3 blocks shifted toward our left: slide 22's 3, beside 4
  const one = situations['takakentta-1-ehja'].places[3], s22 = situations['hyokkays-2'].places[3];
  assert.deepEqual([one.x, one.y], [s22.x, s22.y]);
  assert.ok(one.x < 4.5);
  // against their 6 the middle blocks where slide 24 draws 3, at the net in the centre (slides 19–20: 3 vastaa 6-paikan hyökkäyksestä)
  const six = situations['takakentta-6-ehja'].places[3], b6 = situations['takakentta-6'].places[3];
  assert.equal(six.x, b6.x);
  assert.equal(six.y, situations['hyokkays-3'].places[3].y);
});

test('D15 every blocker against an attack stands as close to the net as the blocks drawn on slides 21–24, not just within BLOCKER_MAX_Y', () => {
  // the drawn blocks: the playbook's own situations with an attack (slides 21–24), not derived
  const drawn = Object.values(situations).filter((s) => s.attack && !s.derived)
    .flatMap((s) => Object.values(s.places).filter((p) => p.blocker).map((p) => p.y));
  const lo = Math.min(...drawn), hi = Math.max(...drawn);
  assert.ok(hi <= 1.1, `drawn blocks ${lo}–${hi}`);
  // every version of every situation with an attack: playbook, alternatives, derived
  for (const s of Object.values(situations).filter((x) => x.attack)) {
    for (const v of [s, ...s.alternatives]) {
      for (const p of Object.values(v.places).filter((q) => q.blocker)) {
        assert.ok(p.y >= lo && p.y <= hi, `${v.id} ${p.place} at y ${p.y}, drawn blocks ${lo}–${hi}`);
      }
    }
  }
});
