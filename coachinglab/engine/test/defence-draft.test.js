import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROLES } from '../src/index.js';
import { formations, ROTATION_ORDER } from '../data/5-1.js';
import { PLAYER_SIZE } from '../src/geometry.js';
import { situations, DEFENCE_PLACE_BY_ROLE, defencePlace, STATUS, BLOCKER_MAX_Y, SLIDE_24_BACK_ROW, BLOCK_Y, versionsOf, SETTER_ROWS, setterRowOf } from '../data/defence-draft.js';
import { defenceLineup } from '../src/defence.js';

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
  assert.deepEqual(DEFENCE_PLACE_BY_ROLE.source, { backRow: { slide: 17 }, frontRow: 'Pohjois-Suomi, 6v6 pelisysteemit (2025), s. 16; omistaja 2026-11-28' });
  // the front-row switch rests on federation material (defence-tool-audit.md row 4)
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
  // D16: kept as data (the base of the blocked version), never a playable situation
  for (const [id, undrawn] of [['takakentta-1', 4], ['takakentta-6', 3]]) {
    const s = SLIDE_24_BACK_ROW[id];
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
    const s = situations[id].derived ? SLIDE_24_BACK_ROW[id] : situations[id];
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
  assert.deepEqual([green.places[3].x, green.places[3].y], [main.places[3].x, main.places[3].y]);
  // 6: the red example spot moved forward to 6.5 m (defence-tool-audit.md row 35); same area
  assert.equal(main.places[6].y, 6.5);
  assert.deepEqual(green.places[6].area, main.places[6].area);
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

test('D13 satanen and the fast set to their 4 are derived from slide 24 (but for the middle, who blocks), never a playbook slide of their own, and pending the owner\'s check', () => {
  const from = { satanen: 'rikkonainen-2', 'nopea-4': 'rikkonainen-4' };
  for (const [id, base] of Object.entries(from)) {
    const s = situations[id], b = situations[base];
    assert.equal(s.derived, true, id);
    assert.match(s.pending, /owner check/, id);
    assert.match(s.research, /quick-sets-defence\.md/, id);
    assert.deepEqual(s.source, b.source, id);
    // D13 amended: the middle closes the block (owner, 12 Dec)
    assert.deepEqual(s.block, [...b.block, 3], id);
    assert.equal(s.attack.from, b.attack.from, id);
    assert.equal(s.attack.fast, true, id);
    for (const pl of PLACES) {
      if (pl === 3) { assert.match(s.places[3].note, /stays at the net/, id); continue; }
      // D17: blockers are lined up on their own attacker; compare the slide sketch
      // the free front player on the fast set to 4 stands 1.7 m off the net (audit row 40); compare its sketch
      const moved = s.places[pl].blocker || s.places[pl].derived;
      const [ps, pb] = moved ? [s.places[pl].sketch, s.places[pl].blocker ? b.places[pl].sketch : b.places[pl]] : [s.places[pl], b.places[pl]];
      assert.deepEqual([ps.x, ps.y, s.places[pl].area], [pb.x, pb.y, b.places[pl].area], `${id} ${pl}`);
      assert.match(s.places[pl].note, /^Derived: slide 24/, `${id} ${pl}`);
    }
  }
  // the slide is hit by their middle, from behind their setter
  assert.equal(situations.satanen.opponents.find((o) => o.attacker).place, 3);
});

test('D16 a back-row attack: Rikkonainen is one blocker (their 6: 3; their 1: our 4, D19), the one who did not make it off the net; slide 24\'s no-block diagram is only its base', () => {
  for (const from of [6, 1]) {
    const s = situations[`takakentta-${from}`], b = SLIDE_24_BACK_ROW[`takakentta-${from}`];
    assert.equal(s.derived, true, s.id);
    assert.match(s.pending, /owner check/, s.id);
    assert.deepEqual(s.attack, b.attack, s.id);
    assert.deepEqual(s.opponents, b.opponents, s.id);
    const lone = from === 6 ? 3 : 4, off = from === 6 ? 4 : 3;
    assert.deepEqual(s.block, [lone], s.id);
    assert.deepEqual(b.block, [], b.id);
    assert.equal(s.places[lone].area, null);
    assert.equal(s.places[lone].x, s.attackPoint.x, `${s.id}: the lone blocker on the ball`);
    for (const pl of [5, 6, 1]) assert.deepEqual([s.places[pl].x, s.places[pl].y, s.places[pl].area], [b.places[pl].x, b.places[pl].y, b.places[pl].area], `${s.id} ${pl}`);
    // 2 takes the short balls 1.5 m off the net, in slide 24's area (audit row 47)
    assert.deepEqual([s.places[2].sketch.x, s.places[2].sketch.y, s.places[2].area], [b.places[2].x, b.places[2].y, b.places[2].area], `${s.id} 2`);
    assert.equal(s.places[2].y, 1.5);
    // the helper who did not make it plays off the net for short balls
    for (const pl of [off, 2]) assert.ok(s.places[pl].y > BLOCKER_MAX_Y && s.places[pl].area, `${s.id} ${pl} off the net`);
  }
  // their 1: 3 off the net at slide 24's free front player's spot (D19: can't make it)
  assert.deepEqual(situations['takakentta-1'].places[3].area, situations['rikkonainen-4'].places[4].area);
  assert.equal(situations['takakentta-1'].places[3].cantMakeIt, true);
  // the whole block against their 1: our 4 on the ball, 3 inside
  const w = situations['takakentta-1-ehja'];
  assert.ok(Math.abs(w.places[4].x - Math.max(w.attackPoint.x - PLAYER_SIZE / 2, PLAYER_SIZE / 2)) < 0.001);
  assert.ok(w.places[3].blocker && w.places[3].x > w.places[4].x);
});

test('D16 a back-row attack: Ehjä is 3 and 4 blocking together', () => {
  for (const from of [6, 1]) {
    const s = situations[`takakentta-${from}-ehja`], b = SLIDE_24_BACK_ROW[`takakentta-${from}`];
    assert.equal(s.derived, true, s.id);
    assert.match(s.pending, /owner check/, s.id);
    assert.deepEqual(s.block, [4, 3], s.id);
    for (const pl of [4, 3]) assert.equal(s.places[pl].area, null, `${s.id} ${pl}`);
    for (const pl of [5, 6, 1]) assert.deepEqual([s.places[pl].x, s.places[pl].y, s.places[pl].area], [b.places[pl].x, b.places[pl].y, b.places[pl].area], `${s.id} ${pl}`);
    // 2 takes the short balls 1.5 m off the net, in slide 24's area (audit row 47)
    assert.deepEqual([s.places[2].sketch.x, s.places[2].sketch.y, s.places[2].area], [b.places[2].x, b.places[2].y, b.places[2].area], `${s.id} 2`);
    assert.equal(s.places[2].y, 1.5);
  }
});

test('D16 every situation for a set to their 6 or 1 has someone blocking at the net, 3 in all but the broken block against their 1 (D19) (owner, 12 Dec)', () => {
  const back = Object.values(situations).filter((s) => s.attack && s.attack.backRow);
  assert.deepEqual(back.map((s) => s.id).sort(), ['takakentta-1', 'takakentta-1-ehja', 'takakentta-6', 'takakentta-6-ehja']);
  for (const s of back) {
    const pl = s.id === 'takakentta-1' ? 4 : 3;
    assert.ok(s.block.includes(pl) && s.places[pl].blocker && s.places[pl].y <= BLOCKER_MAX_Y, s.id);
  }
});

test('D17 every blocker in every version stands at the net: the disc touches the net line (owner, 12 Dec)', () => {
  assert.equal(BLOCK_Y, PLAYER_SIZE / 2);
  for (const s of Object.values(situations)) {
    for (const v of [s, ...s.alternatives]) {
      for (const p of Object.values(v.places).filter((q) => q.blocker)) {
        assert.ok(Math.abs(p.y - BLOCK_Y) < 0.001, `${v.id} ${p.place} at y ${p.y}`);
        assert.ok(p.sketch && typeof p.sketch.x === 'number', `${v.id} ${p.place}: keeps the slide sketch spot`);
      }
    }
  }
});

test('D17 a block is set in front of the attacker: its span covers the attacker\'s x; two blockers stand shoulder to shoulder', () => {
  const R = PLAYER_SIZE / 2;
  for (const s of Object.values(situations).filter((x) => x.opponents.some((o) => o.attacker))) {
    for (const v of [s, ...s.alternatives]) {
      const bl = Object.values(v.places).filter((q) => q.blocker).sort((a, b) => a.x - b.x);
      const att = v.opponents.find((o) => o.attacker);
      assert.ok(bl.length && att, v.id);
      const lo = bl[0].x - R, hi = bl[bl.length - 1].x + R;
      assert.ok(att.x >= lo - 0.001 && att.x <= hi + 0.001, `${v.id}: block ${lo.toFixed(2)}–${hi.toFixed(2)}, attacker at ${att.x}`);
      for (let i = 1; i < bl.length; i++) {
        const gap = bl[i].x - bl[i - 1].x - 2 * R;
        assert.ok(gap >= -0.001 && gap <= 0.1, `${v.id}: gap ${gap.toFixed(2)} between ${bl[i - 1].place} and ${bl[i].place}`);
      }
      for (const p of bl) assert.ok(p.x >= R - 0.001 && p.x <= 9 - R + 0.001, `${v.id} ${p.place} inside the court`);
    }
  }
});

test('D17 the block call decides the line-up: line closed puts the outside blocker one radius outside the ball, line open one radius inside it', () => {
  const R = PLAYER_SIZE / 2;
  const att = (v) => v.opponents.find((o) => o.attacker).x;
  const s = situations;
  const open = s['hyokkays-4'].alternatives.find((a) => a.id === 'hyokkays-4-raja-auki');
  const closed2 = s['hyokkays-2'].alternatives.find((a) => a.id === 'hyokkays-2-raja-kiinni');
  // their 4 (our right): slide 21 line closed, 2 one radius outside the ball (inside hand on it,
  // defence-tool-audit.md row 17); A line open, 2 one radius inside
  assert.ok(Math.abs(s['hyokkays-4'].places[2].x - Math.min(att(s['hyokkays-4']) + R, 9 - R)) < 0.001);
  assert.ok(Math.abs(open.places[2].x - (att(open) - R)) < 0.001);
  // their 2 (our left): slide 22 line open, 4 inside the ball; A line closed, 4 on the ball
  assert.ok(Math.abs(s['hyokkays-2'].places[4].x - (att(s['hyokkays-2']) + R)) < 0.001);
  assert.ok(Math.abs(closed2.places[4].x - Math.max(att(closed2) - R, R)) < 0.001);
  // the middle closes inside the outside blocker
  assert.ok(s['hyokkays-4'].places[3].x < s['hyokkays-4'].places[2].x);
  assert.ok(s['hyokkays-2'].places[3].x > s['hyokkays-2'].places[4].x);
  // their 1 (our far left): 4 on the line, 3 inside; their 6: centred on the attacker
  assert.ok(s['takakentta-1-ehja'].places[4].x < s['takakentta-1-ehja'].places[3].x);
  const six = s['takakentta-6-ehja'];
  assert.ok(Math.abs((six.places[4].x + six.places[3].x) / 2 - att(six)) < 0.001);
});

test('D17 D18 the attack point is realistic: no point within 0.7 m of a sideline, a front-row point at least 0.4 m off the net, a back-row point 1.8–2.8 m from the net (owner, 12 Dec)', () => {
  for (const s of Object.values(situations)) {
    for (const v of versionsOf(s)) {
      const ap = v.attackPoint, att = v.opponents.find((o) => o.attacker);
      if (!att) { assert.equal(ap, null, v.id); continue; }
      assert.ok(ap.derived, `${v.id}: the attack point is marked derived`);
      assert.ok(ap.x >= 0.7 && ap.x <= 9 - 0.7, `${v.id}: x ${ap.x} too near a sideline`);
      if (s.attack.backRow) assert.ok(-ap.y >= 1.8 && -ap.y <= 2.8, `${v.id}: back-row point ${-ap.y} m from the net`);
      else assert.ok(-ap.y >= 0.4 && -ap.y <= 1, `${v.id}: front-row point ${-ap.y} m from the net`);
      // one source: the attacker is drawn on it and the block lines up on it
      assert.equal(att.x, ap.x, v.id);
      const bl = Object.values(v.places).filter((p) => p.blocker).map((p) => p.x);
      assert.ok(Math.min(...bl) - BLOCK_Y - 0.001 <= ap.x && ap.x <= Math.max(...bl) + BLOCK_Y + 0.001, `${v.id}: block covers the ball`);
    }
  }
});

test('D13 the middle never gives up the net: in every front-row attack with a whole block (high, fast, satanen) 3 blocks at the net, shoulder to shoulder with the outside blocker (owner, 12 Dec)', () => {
  // slide 24's broken block (rikkonainen-*) is the club's own drawing of 3 off the net, kept as drawn
  for (const s of Object.values(situations).filter((x) => x.attack && x.attack.from && !x.attack.backRow && !x.id.startsWith('rikkonainen'))) {
    for (const v of versionsOf(s)) {
      const three = v.places[3];
      assert.ok(three.blocker, `${v.id}: 3 blocks`);
      assert.equal(three.y, BLOCK_Y, `${v.id}: 3 at the net`);
      if (v.block.length === 2) {
        const [a, b] = v.block.map((pl) => v.places[pl].x);
        assert.ok(Math.abs(Math.abs(a - b) - 2 * BLOCK_Y) < 0.001, `${v.id}: shoulder to shoulder`);
      }
    }
  }
});

test('D19 the middle blocks if they can: 3 is a blocker in every situation\'s default version, but where the middle can\'t make it (slide 24\'s broken block and the broken block against their 1, marked) (owner, 12 Dec; research: middle-blocker-block-or-release.md)', () => {
  for (const s of Object.values(situations)) {
    const three = s.places[3];
    if (three.cantMakeIt === true) { assert.ok(!three.blocker && (s.id.startsWith('rikkonainen') || s.id === 'takakentta-1'), s.id); continue; }
    assert.ok(three.blocker, `${s.id}: 3 blocks`);
    assert.equal(three.y, BLOCK_Y, `${s.id}: 3 at the net`);
  }
  assert.deepEqual(Object.values(situations).filter((s) => s.places[3].cantMakeIt === true).map((s) => s.id).sort(), ['rikkonainen-2', 'rikkonainen-4', 'takakentta-1']);
  // the fast sets keep slide 24's drop-off spot as data only
  for (const id of ['nopea-4', 'satanen']) assert.ok(situations[id].places[3].cantMakeIt.area, id);
  // satanen: our 4 on the ball (line closed: one radius outside it), 3 inside (Afonso et al. 2008;
  // Team Alberta); the slide is hit about 1 m from the sideline (audit row 41)
  const sat = situations.satanen;
  assert.equal(sat.attackPoint.x, 1);
  assert.ok(Math.abs(sat.places[4].x - (sat.attackPoint.x - PLAYER_SIZE / 2)) < 0.001);
  assert.ok(sat.places[3].x > sat.places[4].x);
});


test('audit 12 Dec: the free front player stands 1–1.7 m off the net on the fast set to 4 and against a back-row attack; 6 at 6.5 m against the quick; every moved example spot is in its own area (defence-tool-audit.md rows 35, 40, 47)', async () => {
  const { inArea } = await import('../src/defence.js');
  const moved = [];
  for (const s of Object.values(situations)) for (const p of Object.values(s.places)) if (p.derived && /defence-tool-audit/.test(p.derived)) moved.push([s.id, p]);
  assert.deepEqual([...new Set(moved.map(([id]) => id))].sort(), ['nopea-4', 'takakentta-1', 'takakentta-1-ehja', 'takakentta-6', 'takakentta-6-ehja']);
  for (const [id, p] of moved) {
    assert.ok(p.y >= 1 && p.y <= 1.7, `${id} ${p.place} at ${p.y}`);
    assert.ok(p.area && inArea(p, p.area), `${id} ${p.place} inside its area`);
    assert.ok(p.sketch, `${id} ${p.place} keeps the slide spot`);
  }
  const six = situations['hyokkays-3'].places[6];
  assert.equal(six.y, 6.5);
  assert.ok(inArea(six, six.area));
});

test('D20: within each setter row the three rotations give every role the same place and spot, in every version', () => {
  assert.deepEqual([...SETTER_ROWS.front, ...SETTER_ROWS.back].sort(), [...ROTATION_ORDER].sort());
  for (const rid of ROTATION_ORDER) {
    const setter = formations[rid].players.find((p) => p.role === 'passari');
    assert.equal(setterRowOf(rid), setter.place >= 2 && setter.place <= 4 ? 'front' : 'back', rid);
  }
  // a role and row names one player (the two middles and the two outsides are one per row)
  const spots = (v, rid) => Object.fromEntries(defenceLineup(formations[rid].players, v.table)
    .map((p) => { const s = v.places[p.defPlace]; return [`${p.role}/${p.row}`, { place: p.defPlace, x: s.x, y: s.y, blocker: !!s.blocker, area: s.area || null }]; }));
  const differ = [];
  for (const s of Object.values(situations)) {
    for (const v of versionsOf(s)) {
      for (const [row, rids] of Object.entries(SETTER_ROWS)) {
        const first = spots(v, rids[0]);
        assert.equal(Object.keys(first).length, 6, `${v.id} ${rids[0]}: six role/row keys`);
        for (const rid of rids.slice(1)) {
          try { assert.deepEqual(spots(v, rid), first); } catch { differ.push(`${v.id} ${row}: ${rid} ≠ ${rids[0]}`); }
        }
      }
    }
  }
  assert.deepEqual(differ, []);
});
