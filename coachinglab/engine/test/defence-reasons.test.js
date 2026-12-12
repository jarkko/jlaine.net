import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ROLE_LINES, SITUATION_LINES, SOURCE } from '../data/defence-reasons.js';
import { situations } from '../data/defence-draft.js';

// The 2018 transcription, one array of bullet texts per slide.
const md = readFileSync(new URL('../../playbook/pelikirja-2018.md', import.meta.url), 'utf8');
const bullets = {};
let slide = null;
for (const line of md.split('\n')) {
  const head = /^## Dia (\d+)\b/.exec(line);
  if (head) { slide = Number(head[1]); bullets[slide] = []; continue; }
  if (slide && /^>\s/.test(line)) {
    const t = line.replace(/^>\s*/, '').replace(/^-\s+/, '').trim();
    if (t) bullets[slide].push(t);
  }
}
const onSlide = (n, text) => bullets[n].some((b) => b.includes(text));

test('M16 every reason line is verbatim slide text from its own slide', () => {
  for (const lines of Object.values(ROLE_LINES.back)) for (const t of lines) assert.ok(onSlide(17, t), t);
  assert.ok(onSlide(17, ROLE_LINES.variation));
  for (const [id, r] of Object.entries(SITUATION_LINES)) {
    for (const t of [...r.all, ...Object.values(r.places).flat()]) assert.ok(onSlide(r.slide, t), `${id} (dia ${r.slide}): ${t}`);
  }
});

test('M16 reasons cover every playbook situation and the slide 23 green set, from the same slide', () => {
  const ids = [...Object.keys(situations).filter((id) => !situations[id].derived), 'hyokkays-3-irti-verkolta'];
  assert.deepEqual(Object.keys(SITUATION_LINES).sort(), ids.sort());
  for (const s of Object.values(situations).filter((x) => !x.derived)) assert.equal(SITUATION_LINES[s.id].slide, s.source.slide, s.id);
  assert.equal(SOURCE, 'LP Kangasalan pelikirja (Outi Schutskoff, 2018)');
});

test('M16 a place with no slide line of its own has none (blockers on slides 21–22, back row on slide 24 top)', () => {
  assert.equal(SITUATION_LINES['hyokkays-4'].places[3], undefined);
  assert.equal(SITUATION_LINES['hyokkays-2'].places[3], undefined);
  for (const id of ['rikkonainen-4', 'rikkonainen-2']) for (const pl of [5, 6, 1]) assert.equal(SITUATION_LINES[id].places[pl], undefined, `${id} ${pl}`);
});

test('M16 slide 23 base 4 quotes only the part of the bullet that is the base: helping the block, not coming off the net', () => {
  assert.deepEqual(SITUATION_LINES['hyokkays-3'].places[4], [
    'sen puolen pelaaja missä pallo enemmän on tai pääasiassa nelospaikka avustaa torjunnassa',
    'kakkos- ja nelospaikka hakee peipit',
  ]);
  for (const t of Object.values(SITUATION_LINES['hyokkays-3'].places).flat()) assert.doesNotMatch(t, /irti verkolta/);
  assert.deepEqual(SITUATION_LINES['hyokkays-3-irti-verkolta'].places[4], [
    'hyökkäyksen nopeuden mukaan etukentän pelaajat yrittävät päästä irti verkolta',
    'kakkos- ja nelospaikka hakee peipit',
  ]);
});

test('M7 M16 an alternative sentence is never a reason in the base: the green-only line "päästä irti verkolta" alone is only in the green set', () => {
  const short = 'hyökkäyksen nopeuden mukaan etukentän pelaajat yrittävät päästä irti verkolta';
  for (const [id, r] of Object.entries(SITUATION_LINES)) {
    const has = Object.values(r.places).flat().includes(short);
    assert.equal(has, id === 'hyokkays-3-irti-verkolta', id);
  }
});
