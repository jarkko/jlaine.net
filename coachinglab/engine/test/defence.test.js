import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  rowOf, placesByRole, defenceLineup, inArea, tappedPlace, judgeDefence,
} from '../src/defence.js';
import { formations, ROTATION_ORDER } from '../data/5-1.js';
import {
  situations, versionsOf, DEFENCE_PLACE_BY_ROLE, DEFENCE_PLACE_BY_ROLE_LIBERO_6, BLOCKER_MAX_Y,
} from '../data/defence-draft.js';
import { PLAYER_SIZE } from '../src/geometry.js';

const STD = DEFENCE_PLACE_BY_ROLE;
const L6 = DEFENCE_PLACE_BY_ROLE_LIBERO_6;
const opts = { blockerMaxY: BLOCKER_MAX_Y };
const versions = Object.values(situations).flatMap((s) => versionsOf(s));
const spot = (v, place) => ({ x: v.places[place].x, y: v.places[place].y });

test('M13 rows: 4, 3, 2 are the front row; 5, 6, 1 the back row', () => {
  assert.deepEqual([4, 3, 2].map(rowOf), ['front', 'front', 'front']);
  assert.deepEqual([5, 6, 1].map(rowOf), ['back', 'back', 'back']);
  assert.throws(() => rowOf(7), RangeError);
});

test('M13 place by role (slide 17): libero/keskipelaaja 5, yleispelaaja 6, passari and hakkuri 1; front row 4, 3, 2', () => {
  assert.equal(placesByRole(STD, 'libero', 'back').expected, 5);
  assert.equal(placesByRole(STD, 'keskipelaaja', 'back').expected, 5);
  assert.equal(placesByRole(STD, 'yleispelaaja', 'back').expected, 6);
  assert.equal(placesByRole(STD, 'passari', 'back').expected, 1);
  assert.equal(placesByRole(STD, 'hakkuri', 'back').expected, 1);
  assert.equal(placesByRole(STD, 'yleispelaaja', 'front').expected, 4);
  assert.equal(placesByRole(STD, 'keskipelaaja', 'front').expected, 3);
  assert.equal(placesByRole(STD, 'passari', 'front').expected, 2);
  assert.equal(placesByRole(STD, 'hakkuri', 'front').expected, 2);
  assert.throws(() => placesByRole(STD, 'libero', 'front'), RangeError);
  assert.throws(() => placesByRole(STD, 'passari', 'middle'), RangeError);
});

test('M13 D9 accepted variation: libero at 6 and yleispelaaja at 5 are also right, in either table; nothing else is', () => {
  for (const table of [STD, L6]) {
    assert.deepEqual([...placesByRole(table, 'libero', 'back').accepted].sort(), [5, 6]);
    assert.deepEqual([...placesByRole(table, 'yleispelaaja', 'back').accepted].sort(), [5, 6]);
    assert.deepEqual(placesByRole(table, 'passari', 'back').accepted, [1]);
    assert.deepEqual(placesByRole(table, 'yleispelaaja', 'front').accepted, [4]);
  }
  assert.equal(placesByRole(L6, 'libero', 'back').expected, 6);
  assert.equal(placesByRole(L6, 'yleispelaaja', 'back').expected, 5);
});

test('M13 M2 M3 in every 5-1 rotation, in both tables, each row takes its three places once; roles come from the rotation', () => {
  for (const table of [STD, L6]) {
    for (const rid of ROTATION_ORDER) {
      const lineup = defenceLineup(formations[rid].players, table);
      assert.deepEqual(lineup.map((p) => p.defPlace).sort(), [1, 2, 3, 4, 5, 6], rid);
      for (const p of lineup) assert.equal(rowOf(p.defPlace), rowOf(p.place), `${rid} ${p.id}: stays in its row`);
    }
  }
  // the same role at the net in one rotation and at the back in another (the setter: P1 back, P4 front)
  const setter = (rid) => defenceLineup(formations[rid].players, STD).find((p) => p.role === 'passari').defPlace;
  assert.equal(setter('P1'), 1);
  assert.equal(setter('P4'), 2);
});

test('M15 inside area: rectangles and polygons include their edges', () => {
  const rect = { shape: 'rect', x0: 1, y0: 1, x1: 3, y1: 4 };
  assert.ok(inArea({ x: 2, y: 2 }, rect));
  assert.ok(inArea({ x: 1, y: 4 }, rect));
  assert.ok(!inArea({ x: 3.01, y: 2 }, rect));
  const tri = { shape: 'polygon', points: [[0, 0], [4, 0], [0, 4]] };
  assert.ok(inArea({ x: 1, y: 1 }, tri));
  assert.ok(inArea({ x: 2, y: 2 }, tri)); // on the edge
  assert.ok(!inArea({ x: 3, y: 3 }, tri));
  assert.throws(() => inArea({ x: 0, y: 0 }, { shape: 'circle' }), RangeError);
});

test('M15 every version: each spot is inside its own area, so tapping the playbook spot is inside', () => {
  for (const v of versions) {
    for (const p of Object.values(v.places)) if (p.area) assert.ok(inArea(p, p.area), `${v.id} ${p.place}`);
  }
});

test('M18 the tapped place is the place whose spot in that version is nearest the tap', () => {
  const v = versionsOf(situations['lukeva-perus'])[0];
  for (const p of Object.values(v.places)) assert.equal(tappedPlace(v.places, p), p.place);
  assert.equal(tappedPlace(v.places, { x: 0.5, y: 8.9 }), 5);
});

test('M18 M15 a tap inside the asked player\'s own area is the right place, even nearer another spot (slide 22 front 2, slide 21 back 1)', () => {
  const v22 = versionsOf(situations['hyokkays-2'])[0];
  const r22 = judgeDefence(v22, { role: 'hakkuri', row: 'front' }, { x: 2.3, y: 2.3 }, { ...opts, strict: true });
  assert.equal(r22.first, 'right');
  assert.equal(r22.tapped, 2);
  assert.equal(r22.area, 'inside');
  const v21 = versionsOf(situations['hyokkays-4'])[0];
  const r21 = judgeDefence(v21, { role: 'passari', row: 'back' }, { x: 7.8, y: 2.2 }, { ...opts, strict: true });
  assert.equal(r21.first, 'right');
  assert.equal(r21.tapped, 1);
  assert.equal(r21.area, 'inside');
});

test('M18 M15 sweep: in every version, no point inside the asked player\'s own area is judged the wrong place', () => {
  const roleFor = (table, row, place) => Object.entries(row === 'front' ? table.frontRow : table.backRow)
    .find(([, pl]) => pl === place)[0];
  let n = 0;
  for (const v of versions) {
    for (const p of Object.values(v.places)) {
      if (!p.area || p.blocker) continue;
      const row = rowOf(p.place);
      const who = { role: roleFor(v.table, row, p.place), row };
      for (let x = 0; x <= 9; x += 0.1) {
        for (let y = 0; y <= 9; y += 0.1) {
          const tap = { x, y };
          if (!inArea(tap, p.area)) continue;
          for (const strict of [true, false]) {
            const r = judgeDefence(v, who, tap, { ...opts, strict });
            assert.equal(r.first, 'right', `${v.id} ${p.place} (${x.toFixed(1)}, ${y.toFixed(1)}) strict=${strict}`);
            assert.equal(r.area, 'inside', `${v.id} ${p.place} (${x.toFixed(1)}, ${y.toFixed(1)})`);
          }
          n += 1;
        }
      }
    }
  }
  assert.ok(n > 1000);
});

test('M18 outside every area the tapped place is the nearest spot; inside another player\'s area it is that player\'s place', () => {
  const v = versionsOf(situations['hyokkays-4'])[0]; // slide 21
  const r = judgeDefence(v, { role: 'libero', row: 'back' }, { x: 7.8, y: 2.2 }, { ...opts, strict: true });
  assert.equal(r.first, 'wrong');
  assert.equal(r.tapped, 1);
});

test('M18 one tap, two verdicts: the right place inside its area, then outside its area', () => {
  const v = versionsOf(situations['hyokkays-4'])[0]; // slide 21: 5 has the purple box (0.1–4.6, 4.1–8.8)
  const inside = judgeDefence(v, { role: 'libero', row: 'back' }, spot(v, 5), opts);
  assert.equal(inside.first, 'right');
  assert.equal(inside.area, 'inside');
  assert.equal(inside.example.place, 5);
  const outside = judgeDefence(v, { role: 'libero', row: 'back' }, { x: 0.3, y: 8.95 }, opts);
  assert.equal(outside.tapped, 5);
  assert.equal(outside.first, 'right');
  assert.equal(outside.area, 'outside');
});

test('M18 M13 a wrong place gets no area verdict and names the right place by role', () => {
  const v = versionsOf(situations['hyokkays-4'])[0];
  const r = judgeDefence(v, { role: 'passari', row: 'back' }, spot(v, 5), opts);
  assert.equal(r.first, 'wrong');
  assert.equal(r.why, 'place');
  assert.equal(r.expected, 1);
  assert.equal(r.area, null);
  assert.equal(r.example.place, 1);
});

test('M13 D9 the libero at 6 is right in the playbook version, and judged against the 6 area there', () => {
  const v = versionsOf(situations['hyokkays-4'])[0];
  const r = judgeDefence(v, { role: 'libero', row: 'back' }, spot(v, 6), opts);
  assert.equal(r.first, 'right');
  assert.equal(r.variation, true);
  assert.equal(r.expected, 5);
  assert.equal(r.area, 'inside');
  assert.equal(r.example.place, 6);
});

test('M13 D10 strict (player view): the version fixes the place, the 5–6 swap is not accepted where the other player stands', () => {
  const [base, ...rest] = versionsOf(situations['hyokkays-4']);
  const c = rest.at(-1);
  const libero = { role: 'libero', row: 'back' };
  const strict = { ...opts, strict: true };
  assert.equal(judgeDefence(base, libero, spot(base, 6), strict).first, 'wrong');
  assert.equal(judgeDefence(base, libero, spot(base, 6), strict).expected, 5);
  assert.equal(judgeDefence(c, libero, spot(c, 6), strict).first, 'right');
  const r = judgeDefence(c, libero, spot(c, 5), strict);
  assert.equal(r.first, 'wrong');
  assert.equal(r.expected, 6);
  assert.equal(r.example.place, 6);
});

test('M14 a blocker is judged at the net or not and gets no area verdict', () => {
  const v = versionsOf(situations['hyokkays-4'])[0]; // slide 21: 3 and 2 block
  const at = judgeDefence(v, { role: 'keskipelaaja', row: 'front' }, spot(v, 3), opts);
  assert.equal(at.blocker, true);
  assert.equal(at.first, 'right');
  assert.equal(at.atNet, true);
  assert.equal(at.area, null);
  const off = judgeDefence(v, { role: 'keskipelaaja', row: 'front' }, { x: spot(v, 3).x, y: 1.8 }, opts);
  assert.equal(off.tapped, 3);
  assert.equal(off.first, 'wrong');
  assert.equal(off.why, 'net');
  assert.equal(off.atNet, false);
  assert.equal(off.area, null);
});

test('M14 M1 a tap anywhere on a blocker\'s disc drawn at the net is at the net; below the disc and the band it is not', () => {
  const R = PLAYER_SIZE / 2;
  let deep = 0;
  for (const v of versions) {
    for (const p of Object.values(v.places)) {
      if (!p.blocker) continue;
      const role = Object.entries(v.table.frontRow).find(([, pl]) => pl === p.place)[0];
      const who = { role, row: 'front' };
      const edge = judgeDefence(v, who, { x: p.x, y: p.y + R }, { ...opts, strict: true });
      assert.equal(edge.first, 'right', `${v.id} ${p.place} lower edge of the disc`);
      assert.equal(edge.atNet, true);
      const below = judgeDefence(v, who, { x: p.x, y: Math.max(BLOCKER_MAX_Y, p.y + R) + 0.1 }, { ...opts, strict: true });
      // below the disc is never at the net; it may fall in a defender's area (wrong place) instead
      assert.equal(below.first, 'wrong', `${v.id} ${p.place} below`);
      // D17: the disc touches the net, so the whole disc is inside the band
      if (p.y + R <= BLOCKER_MAX_Y) deep += 1;
    }
  }
  assert.ok(deep > 0);
});

test('M14 at the net is not blocking: slide 23 red 4 is at the net and a defender with an area', () => {
  const v = versionsOf(situations['hyokkays-3'])[0];
  const r = judgeDefence(v, { role: 'yleispelaaja', row: 'front' }, spot(v, 4), opts);
  assert.equal(r.blocker, false);
  assert.equal(r.atNet, null);
  assert.equal(r.area, 'inside');
});

test('M15 slides 18–20 draw no areas: only the place is judged, the area verdict is "none"', () => {
  for (const id of ['lukeva-perus', 'lukeva-etupassari', 'lukeva-takapassari']) {
    const v = versionsOf(situations[id])[0];
    const r = judgeDefence(v, { role: 'yleispelaaja', row: 'back' }, spot(v, 6), opts);
    assert.equal(r.first, 'right', id);
    assert.equal(r.area, 'none', id);
  }
});

test('M15 no distance verdict: the result carries no distance, only place and area', () => {
  const v = versionsOf(situations['hyokkays-2'])[0];
  const r = judgeDefence(v, { role: 'yleispelaaja', row: 'back' }, { x: 4.5, y: 6 }, opts);
  for (const key of Object.keys(r)) assert.doesNotMatch(key, /dist|metre|near|far/i);
});

test('M18 D10 the answer is judged only against the version being played', () => {
  const [base, lineOpen] = versionsOf(situations['hyokkays-4']);
  assert.equal(lineOpen.id, 'hyokkays-4-raja-auki');
  // slide 21's 1 comes up for tips (green box to y 5.2), and deep on the line is another player's area;
  // line open, 1 digs the line deep (lane from y 4.2)
  const deep = { x: 8.8, y: 5.6 };
  const inBase = judgeDefence(base, { role: 'passari', row: 'back' }, deep, opts);
  assert.equal(inBase.first, 'wrong');
  assert.notEqual(inBase.tapped, 1);
  const inLineOpen = judgeDefence(lineOpen, { role: 'passari', row: 'back' }, deep, opts);
  assert.equal(inLineOpen.first, 'right');
  assert.equal(inLineOpen.area, 'inside');
});

test('M17 D9 D10 versions: the playbook first, then the slide 23 green set and the A and B alternatives, then the libero at 6', () => {
  const ids = (id) => versionsOf(situations[id]).map((v) => `${v.kind}:${v.id}`);
  assert.deepEqual(ids('hyokkays-4'), ['playbook:hyokkays-4', 'A:hyokkays-4-raja-auki', 'B:hyokkays-4-perimetri', 'C:hyokkays-4-libero-6']);
  assert.deepEqual(ids('hyokkays-2'), ['playbook:hyokkays-2', 'A:hyokkays-2-raja-kiinni', 'C:hyokkays-2-libero-6']);
  assert.deepEqual(ids('hyokkays-3'), ['playbook:hyokkays-3', 'green:hyokkays-3-irti-verkolta', 'C:hyokkays-3-libero-6']);
  assert.deepEqual(ids('lukeva-perus'), ['playbook:lukeva-perus', 'C:lukeva-perus-libero-6']);
  for (const v of versions) {
    assert.deepEqual(Object.keys(v.places).map(Number).sort(), [1, 2, 3, 4, 5, 6], v.id);
    assert.equal(v.table, v.kind === 'C' ? L6 : STD, v.id);
    if (v.kind === 'A' || v.kind === 'B') assert.match(v.pending, /^pending owner check/, v.id);
  }
});

test('D9 no 6-up anywhere: slide 25 is out', () => {
  for (const v of versions) {
    assert.doesNotMatch(v.id, /kuutonen/, v.id);
    assert.notEqual(v.source.slide, 25, v.id);
  }
});

test('D9 A is the mirror of the other side\'s slide; B keeps slide 21\'s block and sends 1 and 6 deep', () => {
  const mirror = { 1: 5, 2: 4, 3: 3, 4: 2, 5: 1, 6: 6 };
  for (const [altId, fromId] of [['hyokkays-4-raja-auki', 'hyokkays-2'], ['hyokkays-2-raja-kiinni', 'hyokkays-4']]) {
    const alt = versions.find((v) => v.id === altId);
    for (const p of Object.values(situations[fromId].places)) {
      const q = alt.places[mirror[p.place]];
      // D17: a blocker is lined up on the attacker; its slide sketch is what is mirrored
      const [pp, qq] = p.blocker ? [p.sketch, q.sketch] : [p, q];
      assert.equal(qq.x, Math.round((9 - pp.x) * 10) / 10, `${altId} ${p.place}`);
      assert.equal(qq.y, pp.y, `${altId} ${p.place}`);
      assert.equal(q.blocker, p.blocker, `${altId} ${p.place}`);
    }
  }
  const b = versions.find((v) => v.id === 'hyokkays-4-perimetri');
  const base = situations['hyokkays-4'];
  assert.deepEqual(b.block, base.block);
  for (const pl of [2, 3, 4, 5]) assert.deepEqual(spot(b, pl), spot(base, pl), `B ${pl}`);
  assert.ok(b.places[1].y > base.places[1].y + 1.5, 'B: 1 stays deep');
  assert.ok(b.places[6].x < base.places[6].x, 'B: 6 deep in the middle, not towards the line');
});

test('M17 the libero-at-6 version keeps the playbook spots and swaps only the back-row roles', () => {
  const [base, ...rest] = versionsOf(situations['hyokkays-2']);
  const c = rest.at(-1);
  assert.equal(c.places, base.places);
  assert.equal(c.source.slide, base.source.slide);
});
