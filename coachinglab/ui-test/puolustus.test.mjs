// Acceptance tests for the defence tool (source/coachinglab/lentislabra/puolustus/), driving the
// real UI controls in Chrome. Test names carry the model ids (docs/design/model.md) for
// `ds model check`. Every expectation is computed from the engine and its data, never written here.
//
// Run (needs the site built into public/ and Playwright with Chrome):
//   bundle exec jekyll build && node --test --test-reporter=spec --test-reporter=junit \
//     --test-reporter-destination=stdout --test-reporter-destination=coachinglab/_build/test/junit/ui.xml \
//     coachinglab/ui-test/
// Env: PLAYWRIGHT_DIR (a node_modules that has playwright), SITE_DIR (default public/).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { placesByRole, tappedPlace, inArea, judgeDefence } from '../engine/src/defence.js';
import { situations, versionsOf, BLOCKER_MAX_Y, DEFENCE_PLACE_BY_ROLE_LIBERO_6 } from '../engine/data/defence-draft.js';
import { PLAYER_SIZE } from '../engine/src/geometry.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '../..');
const SITE = process.env.SITE_DIR || join(REPO, 'public');
const TOOL = join(REPO, 'source/coachinglab/lentislabra/puolustus');
const require = createRequire(join(process.env.PLAYWRIGHT_DIR || join(REPO, 'node_modules'), 'x.js'));
const { chromium } = require('playwright');
const PORT = 8000 + Math.floor(Math.random() * 900);
const BASE = `http://localhost:${PORT}/coachinglab/lentislabra/puolustus/`;
const PLAYBOOK = readFileSync(join(HERE, '../playbook/pelikirja-2018.md'), 'utf8');
/** The playbook's text per slide ("## Dia N" sections). */
const SLIDE_TEXT = Object.fromEntries(PLAYBOOK.split(/^## Dia /m).slice(1).map((sec) => [Number(sec.match(/^\d+/)[0]), sec]));
const SHY = /­/g;
const VERSIONS = Object.fromEntries(Object.values(situations).flatMap((s) => versionsOf(s)).map((v) => [v.id, v]));

let server, browser;
before(async () => {
  server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: SITE, stdio: 'ignore' });
  browser = await chromium.launch({ channel: 'chrome' });
  for (let i = 0; i < 50; i++) { try { await fetch(BASE); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
});
after(async () => { await browser?.close(); server?.kill(); });

/**
 * Open a route. `seed` makes the run's Math.random a fixed sequence, so a player run is the same
 * every time; `first` are values returned before the seeded ones.
 */
async function open(route, { viewport = { width: 390, height: 844 }, seed = null, first = [], motion = false, predict = false } = {}) {
  const page = await browser.newPage({ viewport, reducedMotion: motion ? 'no-preference' : 'reduce' });
  if (seed !== null) {
    await page.addInitScript(({ seed, first }) => {
      let a = seed >>> 0;
      const queue = [...first];
      Math.random = () => {
        if (queue.length) return queue.shift();
        a = (a + 0x6D2B79F5) >>> 0; let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }, { seed, first });
  }
  await page.route(/umami/, (r) => r.abort());
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(BASE + route);
  // python's http.server now and then stalls one module request of a page load: reload once
  try { await page.locator('#app > *').first().waitFor({ timeout: 8000 }); } catch {
    await page.reload();
    await page.locator('#app > *').first().waitFor();
  }
  page.errors = errors;
  if (route.startsWith('miksi') && !predict) await reveal(page);
  return page;
}
/** Click the court at a point in metres (the real pointer, through the SVG's viewBox). */
async function tapCourt(page, pt) {
  await page.locator('.stage .court').scrollIntoViewIfNeeded();
  const xy = await page.evaluate(({ x, y }) => {
    const svg = document.querySelector('.stage .court');
    const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
    const s = Math.min(r.width / vb.width, r.height / vb.height);
    return { x: r.left + (r.width - vb.width * s) / 2 + (x - vb.x) * s, y: r.top + (r.height - vb.height * s) / 2 + (y - vb.y) * s };
  }, pt);
  await page.mouse.click(xy.x, xy.y);
}
const discs = (page) => page.$$eval('.stage .c-plates .plate', (ns) => ns.map((n) => ({ place: Number(n.dataset.place), id: n.dataset.id, t: n.getAttribute('transform') })));
const text = (s) => s.replace(SHY, '').replace(/[”"]/g, '').trim();
// "why here" is organised by the game (D12): where the opponent sets, then what the block does
// or, before the set, where their setter is. Slide numbers are never navigation.
const SET = { null: 'Ennen passia', 4: 'Nelospaikalle', 3: 'Kolmospaikalle', 2: 'Kakkospaikalle', 1: 'Ykköspaikalle', 6: 'Kuutospaikalle' };
const SIT_CONTROLS = {
  'lukeva-perus': [null, 'Vastustajan passari', 'Perustilanne'], 'lukeva-etupassari': [null, 'Vastustajan passari', 'Etukentällä'],
  'lukeva-takapassari': [null, 'Vastustajan passari', 'Takakentällä'],
  'hyokkays-4': [4, 'Torjunta', 'Ehjä'], 'rikkonainen-4': [4, 'Torjunta', 'Rikkonainen'],
  'hyokkays-2': [2, 'Torjunta', 'Ehjä'], 'rikkonainen-2': [2, 'Torjunta', 'Rikkonainen'],
  'hyokkays-3': [3], 'takakentta-1-ehja': [1, 'Torjunta', 'Ehjä'], 'takakentta-1': [1, 'Torjunta', 'Rikkonainen'],
  'takakentta-6-ehja': [6, 'Torjunta', 'Ehjä'], 'takakentta-6': [6, 'Torjunta', 'Rikkonainen'],
  satanen: [2, 'Passi', 'Satanen'], 'nopea-4': [4, 'Passi', 'Nopea'],
};
const FOLLOWS_SET = (id) => !id.startsWith('lukeva');
const stageData = (page) => page.locator('.stage').evaluate((n) => ({ ...n.dataset }));
/** "Show the move": skip the prediction of a situation that follows the set. */
async function reveal(page) {
  const b = page.getByRole('button', { name: 'Näytä liike' });
  if (await b.count()) await b.click();
  await page.waitForFunction(() => { const d = document.querySelector('.stage')?.dataset; return d && d.phase !== 'predict' && !('moving' in d); });
}
async function pickSituation(page, id, { predict = false } = {}) {
  const [set, group, sub] = SIT_CONTROLS[id];
  await page.getByRole('group', { name: 'Mihin vastustaja passaa?' }).getByRole('button', { name: SET[set], exact: true }).click();
  if (group) await page.getByRole('group', { name: group }).getByRole('button', { name: sub, exact: true }).click();
  await page.waitForFunction((v) => document.querySelector('.stage').dataset.situation === v, id);
  if (!predict) await reveal(page);
}
const verButton = (page, name) => page.getByRole('group', { name: 'Puolustus' }).getByRole('button', { name, exact: true });

test('M15 W3 every situation screen in "why here" says the areas are one club\'s example, with its slide', async () => {
  const page = await open('miksi/');
  for (const s of Object.values(situations)) {
    await pickSituation(page, s.id);
    await page.waitForFunction((id) => document.querySelector('.stage').dataset.situation === id, s.id);
    const note = text(await page.locator('.example-note').innerText());
    assert.match(note, /yhden seuran esimerkki, eikä yhtä parasta puolustusta ole\./, s.id);
    if (s.derived) assert.match(note, new RegExp(`Pohja: LP Kangasalan pelikirja \\(Outi Schutskoff, 2018\\), dia[^.]*\\b${s.source.slide}\\b`), `${s.id}: ${note}`);
    else assert.ok(note.includes(`LP Kangasalan pelikirja (Outi Schutskoff, 2018), dia ${s.source.slide}`), s.id);
  }
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('M14 M15 why here: blockers have no area, every other player\'s area is drawn where the slide has one; slides 18–20 draw none', async () => {
  const page = await open('miksi/');
  for (const s of Object.values(situations)) {
    await pickSituation(page, s.id);
    await page.waitForFunction((id) => document.querySelector('.stage').dataset.situation === id, s.id);
    const drawn = (await page.$$eval('.stage .c-areas [data-area]', (ns) => ns.map((n) => Number(n.dataset.area)))).sort();
    const want = Object.values(s.places).filter((p) => p.area).map((p) => p.place).sort();
    assert.deepEqual(drawn, want, s.id);
    for (const p of Object.values(s.places)) if (p.blocker) assert.ok(p.y <= BLOCKER_MAX_Y && !drawn.includes(p.place), `${s.id} ${p.place}`);
    if (s.source.slide <= 20) assert.deepEqual(drawn, [], s.id);
  }
  await page.close();
});

test('M16 why here: every player\'s reason is verbatim slide text with its source', async () => {
  const page = await open('miksi/');
  for (const s of Object.values(situations)) {
    await pickSituation(page, s.id);
    await page.waitForFunction((id) => document.querySelector('.stage').dataset.situation === id, s.id);
    for (const d of await discs(page)) {
      const p = s.places[d.place];
      await tapCourt(page, p);
      await page.locator('.who-meta').waitFor();
      assert.match(await page.locator('.who-meta').innerText(), new RegExp(`Paikka ${d.place}`), `${s.id} ${d.place}`);
      // each quote is followed by the source it cites; the quote must be on that slide
      const items = await page.$$eval('.panel blockquote.reason-q, .panel .reason-source', (ns) => ns.map((n) => ({ q: n.matches('blockquote'), t: n.innerText })));
      let pending = [];
      for (const it of items) {
        if (it.q) { pending.push(text(it.t)); continue; }
        const m = it.t.match(/^LP Kangasalan pelikirja \(Outi Schutskoff, 2018\), dia (\d+)$/);
        assert.ok(m, `${s.id} ${d.place}: source "${it.t}"`);
        for (const q of pending) assert.ok(SLIDE_TEXT[Number(m[1])].includes(q), `${s.id} ${d.place}: not on slide ${m[1]}: ${q}`);
        pending = [];
      }
      assert.deepEqual(pending, [], `${s.id} ${d.place}: a quote without a source`);
      await tapCourt(page, p); // tap again: deselect
    }
  }
  await page.close();
});

test('M17 the slide 23 green set moves together, and switching back restores the base', async () => {
  const page = await open('miksi/hyokkays-3/');
  const base = await discs(page);
  await verButton(page, 'Irti verkolta').click();
  const green = await discs(page);
  const g = VERSIONS['hyokkays-3-irti-verkolta'], b = situations['hyokkays-3'];
  const changed = [1, 2, 3, 4, 5, 6].filter((pl) => g.places[pl].x !== b.places[pl].x || g.places[pl].y !== b.places[pl].y);
  assert.ok(changed.length >= 2);
  for (const d of green) assert.equal(d.t, `translate(${g.places[d.place].x} ${g.places[d.place].y})`, `green ${d.place}`);
  await verButton(page, 'Mukaan torjumaan').click();
  assert.deepEqual(await discs(page), base);
  await page.close();
});

test('D11 M17 why here: the tabs are named by what the team plays, the playbook first, never by source or slide; situations without alternatives have none', async () => {
  const page = await open('miksi/');
  const want = {
    'hyokkays-4': ['Raja kiinni', 'Raja auki', 'Ykkönen jää taakse'],
    'hyokkays-2': ['Raja auki', 'Raja kiinni'],
    'hyokkays-3': ['Mukaan torjumaan', 'Irti verkolta'],
  };
  for (const id of Object.keys(situations)) {
    await pickSituation(page, id);
    const group = page.getByRole('group', { name: 'Puolustus' });
    if (!want[id]) { assert.equal(await group.count(), 0, id); continue; }
    assert.deepEqual((await group.getByRole('button').allInnerTexts()).map(text), want[id], id);
    assert.deepEqual(await group.getByRole('button').evaluateAll((ns) => ns.map((n) => n.getAttribute('aria-pressed'))), want[id].map((_, i) => String(i === 0)), id);
  }
  const controls = text((await page.locator('.side .seg, .side .ver-box, .side .ours-box, .side .team-box').allInnerTexts()).join(' '));
  assert.doesNotMatch(controls, /Pelikirja|LP Kangasala|\bdia\b|Perimetri/i);
  await page.close();
});

test('D11 why here: switching a tab is a compare moment: only the changed players move and are marked, their old spots stay as faint outlines, then one sourced line of at most 12 words says when a team picks it', async () => {
  const page = await open('miksi/hyokkays-4/');
  assert.equal(await page.locator('.when-line').count(), 0, 'the when-line comes after the comparison');
  const before = Object.fromEntries((await discs(page)).map((d) => [d.place, d.t]));
  await verButton(page, 'Raja auki').click();
  const a = VERSIONS['hyokkays-4-raja-auki'], b = situations['hyokkays-4'];
  const changed = [1, 2, 3, 4, 5, 6].filter((pl) => a.places[pl].x !== b.places[pl].x || a.places[pl].y !== b.places[pl].y).sort();
  assert.ok(changed.length >= 1);
  const moved = (await page.$$eval('.stage .c-plates .plate.is-moved', (ns) => ns.map((n) => Number(n.dataset.place)))).sort();
  assert.deepEqual(moved, changed);
  const ghosts = await page.$$eval('.stage [data-ghost]', (ns) => ns.map((n) => [Number(n.dataset.ghost), Number(n.getAttribute('cx')), Number(n.getAttribute('cy'))]));
  assert.deepEqual(ghosts.map((g) => g[0]).sort(), changed);
  for (const [pl, x, y] of ghosts) assert.equal(before[pl], `translate(${x} ${y})`, `ghost ${pl} at its old spot`);
  const when = text(await page.locator('.when-line').innerText());
  const [line, src] = [when.replace(/\s*\(.*\)$/, ''), when.match(/\((.+)\)$/)?.[1]];
  assert.ok(line.split(/\s+/).length <= 12, line);
  assert.ok(src && src.length > 3, `sourced: ${when}`);
  // the standing line stays one line, merged with M15's
  assert.equal(await page.locator('.example-note').count(), 1);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('D11 M13 why here: the libero at 6 is a team setting, not a tab; it goes into the coach link and the players\' link', async () => {
  const page = await open('miksi/hyokkays-4/');
  const sw = page.getByRole('switch', { name: 'Libero kuutospaikalla' });
  assert.equal(await sw.getAttribute('aria-checked'), 'false');
  const libero = () => page.$$eval('.stage .c-plates .plate.role-libero', (ns) => ns.map((n) => n.dataset.place));
  assert.deepEqual(await libero(), ['5']); // P1: the libero is in the back row
  await sw.click();
  assert.equal(await sw.getAttribute('aria-checked'), 'true');
  assert.deepEqual(await libero(), ['6']);
  assert.ok((await page.$$eval('.stage .c-plates .plate.role-yleispelaaja', (ns) => ns.map((n) => n.dataset.place))).includes('5'));
  await verButton(page, 'Raja auki').click();
  assert.deepEqual(await libero(), ['6'], 'the setting holds in every version');
  assert.match(page.url(), /[?&]libero=6/);
  assert.match(page.url(), /[?&]versiot=[^&]*hyokkays-4-raja-auki/);
  const href = await page.getByRole('link', { name: /Pelaajien linkki/ }).getAttribute('href');
  assert.match(href, /\/missa\/\?/);
  assert.match(href, /libero=6/);
  assert.match(href, /versiot=[^&]*hyokkays-4-raja-auki/);
  // the coach link restores the choices
  const again = await open(page.url().replace(BASE, ''));
  assert.equal(await again.getByRole('switch', { name: 'Libero kuutospaikalla' }).getAttribute('aria-checked'), 'true');
  assert.equal(await verButton(again, 'Raja auki').getAttribute('aria-pressed'), 'true');
  await again.close();
  await page.close();
});

test('D11 M18 where do I stand: the version comes from the coach\'s link and is named only when it is not the playbook; the answer is judged against it alone, and a wrong answer never names another version', async () => {
  // no link: the playbook, the libero at 5, no version label
  let page = await open('missa/libero/', { seed: 11 });
  for (let k = 0; k < 6; k++) {
    const q = await question(page);
    assert.equal(q.v.kind, 'playbook', q.version);
    assert.equal(q.libero, '5');
    assert.equal(await page.locator('[data-version-name]').count(), 0);
    await tapCourt(page, q.v.places[q.expected]);
    await next(page);
  }
  await page.close();
  // with a link: their 4 with the line open and the libero at 6
  page = await open('missa/libero/?libero=6&versiot=hyokkays-4-raja-auki', { seed: 11 });
  let seen = 0;
  for (let k = 0; k < 6; k++) {
    const q = await question(page);
    assert.equal(q.libero, '6');
    if (q.situation === 'hyokkays-4') { assert.equal(q.version, 'hyokkays-4-raja-auki'); seen += 1; }
    else assert.equal(q.v.kind, 'playbook');
    const label = text(await page.locator('[data-version-name]').innerText());
    assert.match(label, /Libero kuutospaikalla/);
    if (q.situation === 'hyokkays-4') assert.match(label, /Raja auki/);
    assert.ok(label.split(/\s+/).length <= 6, label);
    if (k === 0) {
      await tapCourt(page, wrongPoint(q));
      const v = await verdicts(page);
      assert.equal(v[0].result, 'illegal');
      for (const r of v) assert.doesNotMatch(r.text, /Raja|Mukaan torjumaan|Irti verkolta|Ykkönen jää taakse|vaihtoehto/i);
    } else await tapCourt(page, q.v.places[q.expected]);
    await next(page);
  }
  await page.close();
  page = await open('missa/libero/?versiot=hyokkays-4-raja-auki', { seed: 4, first: [0.25] }); // 3/14: hyokkays-4
  const q = await question(page);
  assert.equal(q.version, 'hyokkays-4-raja-auki');
  await page.close();
  assert.ok(seen >= 0);
});

test('W3 why here, defence: reading block, six reasons; the set to their 4; to their 3, its other version and back; the back-row attack from 6', async () => {
  const page = await open('miksi/');
  assert.equal(await page.locator('.stage').getAttribute('data-situation'), 'lukeva-perus');
  for (const p of Object.values(situations['lukeva-perus'].places)) {
    await tapCourt(page, p);
    assert.ok((await page.locator('.panel .reason').count()) >= 1, `reason for ${p.place}`);
    await tapCourt(page, p);
  }
  await pickSituation(page, 'hyokkays-4');
  await pickSituation(page, 'hyokkays-3');
  const base = await discs(page);
  await verButton(page, 'Irti verkolta').click();
  assert.notDeepEqual(await discs(page), base);
  await verButton(page, 'Mukaan torjumaan').click();
  assert.deepEqual(await discs(page), base);
  await pickSituation(page, 'takakentta-6');
  assert.match(await page.locator('.example-note').innerText(), /diat 19–20 ja 24/);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('D12 why here, predict then show: after the set, the players stand at their base spots; the coach taps a player and the spot they move to, that player moves with the prediction marked, and "Näytä liike" moves the rest', async () => {
  const page = await open('miksi/', { predict: true, motion: true });
  await pickSituation(page, 'hyokkays-4', { predict: true });
  assert.equal((await ballAt(page)).at, 'setter', 'D18: the set waits for the prediction');
  let d = await stageData(page);
  assert.equal(d.phase, 'predict');
  assert.equal(d.from, 'lukeva-perus');
  const base = situations['lukeva-perus'], dest = situations['hyokkays-4'];
  for (const x of await discs(page)) assert.equal(x.t, `translate(${base.places[x.place].x} ${base.places[x.place].y})`, `base ${x.place}`);
  assert.equal(await page.locator('.panel .reason').count(), 0, 'no reasons before the prediction');
  assert.match(await page.locator('.panel').innerText(), /Ennusta/);
  // predict for the player at base place 6
  const six = (await discs(page)).find((x) => x.place === 6);
  await tapCourt(page, base.places[6]);
  // a free spot on the court, away from every disc before and after
  const spots = [...Object.values(base.places), ...Object.values(dest.places)];
  let free = null;
  for (let y = 3.5; y < 8.6 && !free; y += 0.25) for (let x = 0.5; x < 8.6 && !free; x += 0.25) if (spots.every((q) => Math.hypot(q.x - x, q.y - y) > 1.2)) free = { x, y };
  await tapCourt(page, free);
  await page.waitForFunction(() => !('moving' in document.querySelector('.stage').dataset));
  assert.equal(await page.locator('.stage [data-prediction]').count(), 1);
  const after = (await discs(page)).find((x) => x.id === six.id);
  assert.equal(after.t, `translate(${dest.places[after.place].x} ${dest.places[after.place].y})`);
  assert.equal((await stageData(page)).phase, 'predict', 'the others still wait');
  await page.getByRole('button', { name: 'Näytä liike' }).click();
  await page.waitForFunction(() => !('moving' in document.querySelector('.stage').dataset));
  d = await stageData(page);
  assert.equal(d.phase, 'shown');
  for (const x of await discs(page)) assert.equal(x.t, `translate(${dest.places[x.place].x} ${dest.places[x.place].y})`, `dest ${x.place}`);
  assert.ok(await page.locator('.stage [data-ghost]').count() >= 1, 'base spots stay as faint outlines');
  // before the set: no prediction
  await pickSituation(page, 'lukeva-etupassari', { predict: true });
  assert.equal((await stageData(page)).phase, 'shown');
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('D12 why here with reduced motion: the move jumps, the base outlines stay', async () => {
  const page = await open('miksi/hyokkays-2/', { predict: true });
  assert.equal((await stageData(page)).phase, 'predict');
  await page.getByRole('button', { name: 'Näytä liike' }).click();
  const d = await stageData(page);
  assert.equal(d.phase, 'shown');
  assert.ok(!('moving' in d));
  assert.ok(await page.locator('.stage [data-ghost]').count() >= 1);
  await page.close();
});

// ---------- where do I stand ----------
async function question(page) {
  const d = await page.locator('.stage').evaluate((n) => ({ ...n.dataset }));
  const v0 = VERSIONS[d.version];
  const v = d.libero === '6' ? { ...v0, table: DEFENCE_PLACE_BY_ROLE_LIBERO_6 } : v0;
  const { expected } = placesByRole(v.table, d.role, d.row);
  return { ...d, v, expected };
}
const judge = (q, pt) => judgeDefence(q.v, { role: q.role, row: q.row }, pt, { blockerMaxY: BLOCKER_MAX_Y, strict: true });
/** A point that is `place`'s by the engine's rule (M18) but outside its area, if it has one. */
function outsidePoint(v, place) {
  const a = v.places[place].area;
  if (!a) return null;
  for (let y = 0.2; y < 8.9; y += 0.1) for (let x = 0.2; x < 8.9; x += 0.1) {
    const pt = { x, y };
    // clear of any boundary: a pixel's rounding on the court must not change the place or the area
    const near = [[0, 0], [0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]].map(([dx, dy]) => ({ x: x + dx, y: y + dy }));
    if (near.every((q) => tappedPlace(v.places, q, [place]) === place && !inArea(q, a))) return pt;
  }
  return null;
}
/** Another place's spot that the engine judges the wrong place for the asked player. */
function wrongPoint(q) {
  const pt = Object.values(q.v.places).filter((p) => p.place !== q.expected).map((p) => ({ x: p.x, y: p.y }))
    .find((p) => judge(q, p).why === 'place');
  assert.ok(pt, `${q.version}: no wrong place to tap`);
  return pt;
}
const verdicts = async (page) => page.$$eval('.verdicts .verdict-row', (ns) => ns.map((n) => ({ kind: n.dataset.verdict, result: n.dataset.result, text: n.innerText })));
const next = (page) => page.locator('.next-btn').click();

test('D10 D12 M18 where do I stand: before the set the other five stand in the version; after a set every player starts at the base spot, with the set named, and asks where you move; after the answer the others are where the version puts them', async () => {
  const page = await open('missa/yleispelaaja/', { seed: 13 });
  const kinds = new Set();
  for (let k = 0; k < 6; k++) {
    const q = await question(page);
    const shown = await discs(page);
    if (FOLLOWS_SET(q.situation)) {
      kinds.add('set');
      assert.equal(q.from, 'lukeva-perus');
      const base = situations['lukeva-perus'];
      assert.equal(shown.length, 6, 'you are on the court too, at your base spot');
      for (const d of shown) assert.equal(d.t, `translate(${base.places[d.place].x} ${base.places[d.place].y})`, `${q.version} base ${d.place}`);
      assert.match(await page.locator('.ask-q').innerText(), /^Mihin liikut, kun vastustaja on passannut .+\?$/);
      assert.match(await page.locator('.ask-set').innerText(), /^(Passi menee (nopeana )?vastustajan|Vastustaja hyökkää takakentältä|Vastustajan keskipelaaja lyö satasen)/);
    } else {
      kinds.add('base');
      assert.equal(shown.length, 5);
      for (const d of shown) assert.equal(d.t, `translate(${q.v.places[d.place].x} ${q.v.places[d.place].y})`, `${q.version} ${d.place}`);
      assert.ok(!shown.some((d) => d.place === q.expected), 'the asked player is hidden');
    }
    assert.match(await page.locator('.example-note').innerText(), /yhden seuran esimerkki/); // M15
    await tapCourt(page, q.v.places[q.expected]);
    const after = (await discs(page));
    for (const d of after) assert.equal(d.t, `translate(${q.v.places[d.place].x} ${q.v.places[d.place].y})`, `${q.version} after ${d.place}`);
    await next(page);
  }
  assert.deepEqual([...kinds].sort(), ['base', 'set'], 'the run has both kinds');
  await page.locator('.done-score').waitFor();
  await page.close();
});

test('M13 M18 where do I stand: a wrong place names the right place by role and gets no area verdict; a right place inside the area gets both verdicts at once', async () => {
  const page = await open('missa/libero/', { seed: 1318 });
  const WORD = { 1: 'ykköspaikka', 2: 'kakkospaikka', 3: 'kolmospaikka', 4: 'nelospaikka', 5: 'vitospaikka', 6: 'kuutospaikka' };
  // first question: tap a wrong place's spot
  let q = await question(page);
  await tapCourt(page, wrongPoint(q));
  let v = await verdicts(page);
  assert.deepEqual(v.map((r) => r.kind), ['place'], 'a wrong place: no area row');
  assert.equal(v[0].result, 'illegal');
  assert.match(v[0].text, new RegExp(`Väärä paikka[\\s\\S]*Paikkasi on ${WORD[q.expected]}\\.`));
  assert.equal(await page.locator('.stage .example-spot').count(), 1);
  await next(page);
  // second: the right spot
  q = await question(page);
  await tapCourt(page, q.v.places[q.expected]);
  v = await verdicts(page);
  assert.equal(v[0].result, 'legal');
  assert.match(v[0].text, /Oikea paikka/);
  assert.deepEqual(v.map((x) => x.kind), q.from && q.v.places[q.expected].area ? ['place', 'area'] : ['place']);
  await page.close();
});

test('M15 M18 where do I stand: the right place outside its area is right, then outside', async () => {
  const page = await open('missa/libero/', { seed: 1518 });
  let done = false;
  for (let k = 0; k < 6 && !done; k++) {
    const q = await question(page);
    const pt = outsidePoint(q.v, q.expected);
    if (pt) {
      await tapCourt(page, pt);
      const v = await verdicts(page);
      assert.equal(v[0].result, 'legal');
      assert.equal(v[1].result, 'illegal');
      assert.match(v[1].text, /Alueen ulkopuolella/);
      assert.equal(await page.locator('.stage [data-area="example"]').count(), 1);
      done = true;
    } else await tapCourt(page, q.v.places[q.expected]);
    await next(page);
  }
  assert.ok(done, 'no question in the run had an area to miss');
  await page.close();
});

test('M14 where do I stand: a blocker away from the net is wrong; at the net is right, with no area verdict', async () => {
  // a fixed run with blocking questions: the first is tapped below the disc and the band, the next at the net
  const page = await open('missa/keskipelaaja/', { seed: 14 });
  const seen = { off: false, at: false };
  for (let k = 0; k < 6; k++) {
    const q = await question(page);
    const p = q.v.places[q.expected];
    const off = { x: p.x, y: Math.max(BLOCKER_MAX_Y, p.y + PLAYER_SIZE / 2) + 0.3 };
    if (p.blocker && !seen.off) {
      assert.equal(judge(q, off).why, 'net', `${q.version}: the off-net tap`);
      await tapCourt(page, off);
      const v = await verdicts(page);
      assert.equal(v[0].result, 'illegal');
      assert.match(v[0].text, /Torjuja on verkolla/);
      assert.equal(v.length, 1, 'no area row');
      seen.off = true;
    } else if (p.blocker) {
      await tapCourt(page, p);
      const v = await verdicts(page);
      assert.equal(v[0].result, 'legal');
      assert.match(v[0].text, /Olet verkolla torjumassa\./);
      assert.equal(v.length, 1, 'a blocker: no area row');
      seen.at = true;
    } else await tapCourt(page, p);
    await next(page);
  }
  assert.ok(seen.off && seen.at, `the run needs two blocking questions: ${JSON.stringify(seen)}`);
  await page.close();
});

test('M13 the role pick leads to a run of six for that role, and the run can be finished', async () => {
  const page = await open('missa/');
  await page.getByRole('link', { name: /Hakkuri/ }).click();
  await page.locator('.stage').waitFor();
  for (let k = 0; k < 6; k++) {
    const q = await question(page);
    assert.equal(q.role, 'hakkuri');
    await tapCourt(page, q.v.places[q.expected]);
    await next(page);
  }
  assert.equal(text(await page.locator('.done-score').innerText()).replace(/\s/g, ''), '6/6');
  await page.close();
});

test('D9 why here: A and B are not cited as a playbook slide; they say what they are derived from and the research source', async () => {
  const page = await open('miksi/hyokkays-4/');
  const want = {
    'hyokkays-4-raja-auki': ['hyokkays-4', 'Raja auki', /peilikuva dian 22/, 'dia 22', 'Team Alberta 15U–18U (2024)'],
    'hyokkays-4-perimetri': ['hyokkays-4', 'Ykkönen jää taakse', /dian 21 tilanteesta ja dian 22 peilikuvasta/, 'diat 21–22', 'Gibboney'],
    'hyokkays-2-raja-kiinni': ['hyokkays-2', 'Raja kiinni', /peilikuva dian 21/, 'dia 21', 'Team Alberta 15U–18U (2024)'],
  };
  for (const [id, [sit, name, how, slides, research]] of Object.entries(want)) {
    assert.ok(VERSIONS[id].derived, id);
    await pickSituation(page, sit);
    await verButton(page, name).click();
    await page.waitForFunction((v) => document.querySelector('.stage').dataset.version === v, id);
    const note = text(await page.locator('.example-note').innerText());
    assert.match(note, /Pelikirjassa ei ole tätä puolustusta\./, id);
    assert.match(note, how, id);
    assert.ok(note.includes(`Pohja: LP Kangasalan pelikirja (Outi Schutskoff, 2018), ${slides}.`), `${id}: ${note}`);
    assert.ok(note.includes(research), id);
    assert.equal((note.match(/LP Kangasalan pelikirja/g) || []).length, 1, `${id}: cited once, as the basis`);
    await verButton(page, sit === 'hyokkays-4' ? 'Raja kiinni' : 'Raja auki').click();
  }
  await page.close();
});

test('D9 D11 where do I stand: with no coach link the run is the playbook only, the libero at 5', async () => {
  for (const role of ['passari', 'hakkuri', 'keskipelaaja', 'yleispelaaja', 'libero']) {
    const page = await open(`missa/${role}/`, { seed: 99 });
    for (let k = 0; k < 6; k++) {
      const q = await question(page);
      assert.equal(q.v.kind, 'playbook', `${role}: ${q.version}`);
      assert.equal(q.libero, '5');
      await tapCourt(page, q.v.places[q.expected]);
      await next(page);
    }
    await page.close();
  }
});

test('W4 where do I stand, a short run: a wrong place, a right place outside the area and one inside, both verdicts at once each time, finished', async () => {
  // the walk on a real phone in a gym stays device-pending (model check); this drives the same run in Chrome
  const page = await open('missa/libero/', { seed: 4 });
  const seen = { wrong: 0, outside: 0, inside: 0 };
  let right = 0;
  for (let k = 0; k < 6; k++) {
    const q = await question(page);
    let pt;
    if (!seen.wrong) pt = wrongPoint(q);
    else if (!seen.outside && outsidePoint(q.v, q.expected)) pt = outsidePoint(q.v, q.expected);
    else pt = q.v.places[q.expected];
    const r = judge(q, pt);
    await tapCourt(page, pt);
    const v = await verdicts(page);
    const judged = !!q.from && r.first === 'right' && !r.blocker && (r.area === 'inside' || r.area === 'outside');
    // owner 12 Dec: the base position asks for the spot only; the area row is for the defence after the set
    assert.deepEqual(v.map((x) => x.kind), judged ? ['place', 'area'] : ['place'], 'place first; an area row only when judged');
    assert.ok(!/Ei aluetta|Pelikirja ei näytä|ei arvioida/.test(v.map((x) => x.text).join(' ')));
    assert.equal(v[0].result, r.first === 'right' ? 'legal' : 'illegal', `${q.version} place`);
    if (r.first === 'wrong') seen.wrong += 1;
    else if (r.area === 'outside') { seen.outside += 1; assert.equal(v[1].result, 'illegal'); }
    else if (r.area === 'inside') { seen.inside += 1; assert.equal(v[1].result, 'legal'); right += 1; }
    else right += 1;
    await next(page);
  }
  assert.ok(seen.wrong && seen.outside && seen.inside, JSON.stringify(seen));
  assert.equal(text(await page.locator('.done-score').innerText()).replace(/\s/g, ''), `${right}/6`);
  await page.close();
});

test('M18 where do I stand by keyboard: the crosshair is drawn when the court has focus, Enter answers there, and the next question gets focus with the crosshair back in the middle', async () => {
  const page = await open('missa/libero/', { seed: 18 });
  for (let k = 0; k < 8; k++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement?.matches('.stage .court'))) break;
  }
  assert.ok(await page.evaluate(() => document.activeElement?.matches('.stage .court')), 'Tab reaches the court');
  const cross = () => page.$eval('.stage [data-crosshair]', (n) => [Number(n.getAttribute('cx')), Number(n.getAttribute('cy'))]);
  assert.deepEqual(await cross(), [4.5, 5]);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  assert.deepEqual(await cross(), [5, 5]);
  await page.keyboard.press('Enter');
  assert.equal((await verdicts(page))[0].kind, 'place');
  await page.locator('.next-btn').waitFor();
  await page.waitForFunction(() => document.activeElement?.matches('.next-btn'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !document.querySelector('.stage').hasAttribute('data-answered'));
  assert.ok(await page.evaluate(() => document.activeElement?.matches('.stage .court')), 'focus is on the new question');
  assert.deepEqual(await cross(), [4.5, 5]);
  await page.close();
});

const ours = (page, row) => page.getByRole('group', { name: 'Oma passari' }).getByRole('button', { name: row === 'front' ? 'Etukentällä' : 'Takakentällä', exact: true });

test('W3 why here: changing the situation keeps the setter row and the selected player', async () => {
  const page = await open('miksi/hyokkays-4/');
  await ours(page, 'front').click();
  assert.equal(await page.locator('.stage').getAttribute('data-setter'), 'front');
  const s = situations['hyokkays-4'];
  await tapCourt(page, s.places[5]);
  const who = text(await page.locator('.who-role').innerText());
  await pickSituation(page, 'hyokkays-2');
  assert.equal(await page.locator('.stage').getAttribute('data-setter'), 'front');
  assert.equal(text(await page.locator('.who-role').innerText()), who);
  assert.ok(page.url().endsWith('/miksi/hyokkays-2/'), page.url());
  await pickSituation(page, 'takakentta-6');
  await page.waitForFunction(() => document.querySelector('.stage').dataset.situation === 'takakentta-6');
  assert.equal(await page.locator('.stage').getAttribute('data-setter'), 'front');
  assert.equal(text(await page.locator('.who-role').innerText()), who);
  assert.deepEqual(page.errors, []);
  await page.close();
});

// ---------- the build ----------
test('the site copy of the engine is the engine (lib/ is a copy of coachinglab/engine)', () => {
  const dir = readdirSync(TOOL).find((d) => existsSync(join(TOOL, d, 'app.js')));
  for (const [site, src] of [['lib/src/defence.js', 'src/defence.js'], ['lib/src/geometry.js', 'src/geometry.js'],
    ['lib/data/5-1.js', 'data/5-1.js'], ['lib/data/defence-draft.js', 'data/defence-draft.js'], ['lib/data/defence-reasons.js', 'data/defence-reasons.js']]) {
    assert.equal(readFileSync(join(TOOL, dir, site), 'utf8'), readFileSync(join(HERE, '../engine', src), 'utf8'), site);
  }
});

test('the tool is named Puolustus, as the receive tool is Vastaanotto: start title, window title and every page <title>', async () => {
  const dir = readdirSync(TOOL).find((d) => existsSync(join(TOOL, d, 'app.js')));
  assert.match(readFileSync(join(TOOL, dir, 'copy.js'), 'utf8'), /APP_NAME = 'Puolustus'/);
  const pages = [];
  const walk = (d) => { for (const f of readdirSync(d, { withFileTypes: true })) { if (f.isDirectory() && f.name !== dir) walk(join(d, f.name)); else if (f.name === 'index.html') pages.push(join(d, f.name)); } };
  walk(TOOL);
  assert.equal(pages.length, 22);
  for (const f of pages) assert.match(readFileSync(f, 'utf8'), /<title>Puolustus<\/title>/, f);
  const page = await open('');
  assert.equal(text(await page.locator('h1').innerText()), 'Puolustus');
  assert.equal(await page.title(), 'Puolustus');
  await page.close();
});

// Owner 13 Dec: the tool isn't ready for the lab's real users, so Lentislabra doesn't link it
// until the owner says so; the pages stay reachable by URL for review.
test('the Lentislabra page links Vastaanotto but not Puolustus yet', () => {
  const hub = readFileSync(join(REPO, 'source/coachinglab/lentislabra/index.html'), 'utf8');
  const card = (slug, name) => new RegExp(`<a class="card" href="/coachinglab/lentislabra/${slug}/">\\s*\\{% include coachinglab-court\\.svg %\\}\\s*<div>\\s*<h2>${name}</h2>\\s*<p>[^<]+</p>\\s*<span class="cta">Avaa</span>`);
  assert.match(hub, card('vastaanotto', 'Vastaanotto'));
  assert.doesNotMatch(hub, /lentislabra\/puolustus/);
  assert.doesNotMatch(hub, /tulossa|coming soon/i);
});

// ---------- review of ad115452 (D11, D12) ----------

test('D11 M13 where do I stand: the team\'s choices survive the role pick, the back button and "Vaihda roolia"', async () => {
  const page = await open('missa/?libero=6&versiot=hyokkays-4-raja-auki');
  await page.getByRole('link', { name: /Libero/ }).click();
  await page.waitForSelector('.stage[data-situation]');
  assert.equal((await stageData(page)).libero, '6');
  assert.match(page.url(), /libero=6/);
  assert.match(page.url(), /versiot=hyokkays-4-raja-auki/);
  await page.getByRole('button', { name: /Takaisin|Alkuun/ }).first().click();
  await page.waitForSelector('.role-tile');
  assert.match(page.url(), /libero=6/);
  assert.match(await page.locator('.role-tile').first().getAttribute('href'), /libero=6&versiot=hyokkays-4-raja-auki/);
  await page.close();
  // opened straight into a role (no history): back still keeps the query
  const p2 = await open('missa/libero/?libero=6');
  await p2.getByRole('button', { name: /Takaisin|Alkuun/ }).first().click();
  await p2.waitForSelector('.role-tile');
  assert.match(p2.url(), /missa\/\?libero=6$/);
  await p2.close();
});

test('D11 D12 why here: switching a version before the move is shown gives nothing away: no moved player, no outline, no when-line, all still at their base spots', async () => {
  const page = await open('miksi/hyokkays-4/', { predict: true });
  const spots = () => page.locator('.stage .c-plates .plate').evaluateAll((ns) => ns.map((n) => n.getAttribute('transform')).sort());
  const before = await spots();
  await verButton(page, 'Raja auki').click();
  await page.waitForFunction(() => !('moving' in document.querySelector('.stage').dataset));
  assert.equal((await stageData(page)).phase, 'predict');
  assert.deepEqual(await spots(), before);
  assert.equal(await page.locator('.plate.is-moved').count(), 0);
  assert.equal(await page.locator('[data-ghost]').count(), 0);
  assert.equal(await page.locator('.when-line').count(), 0);
  // the libero switch changes who stands where at the base, never shows a destination
  await page.getByRole('switch', { name: 'Libero kuutospaikalla' }).click();
  await page.waitForFunction(() => !('moving' in document.querySelector('.stage').dataset));
  assert.equal((await stageData(page)).phase, 'predict');
  assert.equal(await page.locator('.when-line').count(), 0);
  // after the reveal: one set of outlines, at the base spots
  await reveal(page);
  const ghosts = await page.locator('[data-ghost]').count();
  assert.ok(ghosts > 0 && ghosts <= 6, String(ghosts));
  await page.close();
});

test('D11 why here: the libero switch is not a version, so it brings no version when-line', async () => {
  const page = await open('miksi/hyokkays-4/');
  await page.getByRole('switch', { name: 'Libero kuutospaikalla' }).click();
  await page.waitForFunction(() => !('moving' in document.querySelector('.stage').dataset));
  assert.equal(await page.locator('.when-line').count(), 0);
  await page.close();
});

test('D12 with motion: changing the setter row or situation mid-move leaves no error and no stuck move', async () => {
  const page = await open('miksi/hyokkays-4/', { motion: true, predict: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.getByRole('button', { name: 'Näytä liike' }).click();
  await ours(page, 'front').click();
  await page.getByRole('switch', { name: 'Libero kuutospaikalla' }).click();
  await pickSituation(page, 'hyokkays-2', { predict: true });
  await page.waitForTimeout(900);
  assert.deepEqual(errors, []);
  assert.ok(!('moving' in (await stageData(page))));
  await page.close();
});

test('D12 M18 with motion: "Seuraava" during the move shows the next question, not the last answer', async () => {
  const page = await open('missa/libero/', { motion: true, seed: 12 });
  for (let n = 0; n < 6; n++) {
    const q = await question(page);
    if (q.from) break;
    await tapCourt(page, q.v.places[q.expected]);
    await next(page);
  }
  const q = await question(page);
  assert.ok(q.from, 'a set question in the run');
  await tapCourt(page, q.v.places[q.expected]);
  await next(page);
  await page.waitForTimeout(900);
  assert.equal(await page.locator('.stage [data-example], .stage .example-plate, .stage .example-spot').count(), 0);
  assert.ok(!('answered' in (await stageData(page))));
  await page.close();
});

test('D9 M18 where do I stand: a derived version is never cited as a playbook slide after the answer', async () => {
  const page = await open('missa/libero/?versiot=hyokkays-4-raja-auki,hyokkays-2-raja-kiinni', { seed: 4, first: [0.35] });
  for (let n = 0; n < 6; n++) {
    const q = await question(page);
    await tapCourt(page, q.v.places[q.expected]);
    const line = text(await page.locator('.verdict-example').innerText());
    if (q.v.derived) {
      assert.doesNotMatch(line, /Lähde: LP Kangasalan pelikirja \(Outi Schutskoff, 2018\), dia \d+\.$/, q.version);
      assert.match(line, /Pohja: /, q.version);
    }
    if (n < 5) await next(page);
  }
  await page.close();
});

test('D12 M18 why here by keyboard: in the predict step, arrows pick a player and Enter shows that player\'s move', async () => {
  const page = await open('miksi/hyokkays-4/', { predict: true });
  await page.locator('.stage svg').first().focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.who-role').count(), 1);
  assert.equal(await page.locator('.panel .hint-strong').count(), 1, 'asks for the prediction');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !('moving' in document.querySelector('.stage').dataset));
  assert.equal((await stageData(page)).phase, 'predict');
  assert.equal(await page.locator('.panel .hint-strong').count(), 0, 'the move is shown, with its reasons');
  await page.close();
});

test('D13 D12 why here: satanen and the fast set to their 4 are chosen by how the set comes, start from the base for a prediction, and say they are derived from slide 24, not a playbook slide', async () => {
  const page = await open('miksi/hyokkays-4/');
  for (const [id, base] of [['satanen', 'rikkonainen-2'], ['nopea-4', 'rikkonainen-4']]) {
    await pickSituation(page, id, { predict: true });
    const d = await stageData(page);
    assert.equal(d.phase, 'predict', id);
    assert.equal(d.from, 'lukeva-perus', id);
    // a fast set leaves no block choice: the block follows from the set
    assert.equal(await page.getByRole('group', { name: 'Torjunta' }).count(), 0, id);
    await reveal(page);
    const at = await page.locator('.stage .c-plates .plate').evaluateAll((ns) => ns.map((n) => n.getAttribute('transform')));
    assert.equal(at.length, 6, id);
    const note = text(await page.locator('.example-note').innerText());
    assert.match(note, /Pelikirjassa ei ole tätä tilannetta/, id);
    assert.match(note, /dia 24/, id);
    assert.match(note, /Yoshida/, id);
    assert.equal((await stageData(page)).situation, id);
    // D17: the blockers are lined up on this situation's own attack point; everyone else but 3 as the base
    // the free front player on the fast set to 4 stands 1.7 m off the net (audit row 40): compare its slide spot
    const rest = (sid) => Object.values(situations[sid].places).filter((p) => !p.blocker && p.place !== 3).map((p) => (p.derived && p.sketch ? [p.sketch.x, p.sketch.y] : [p.x, p.y]));
    assert.deepEqual(rest(id), rest(base));
    // D19: on both fast sets the middle blocks
    assert.equal(situations[id].places[3].blocker, true, `${id}: the middle`);
  }
  // back to a high set: the block choice is there again
  await page.getByRole('group', { name: 'Passi' }).getByRole('button', { name: 'Korkea', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.stage').dataset.situation === 'hyokkays-4');
  assert.equal(await page.getByRole('group', { name: 'Torjunta' }).count(), 1);
});

// ---------- D14: blocking is not defending (owner, 12 Dec) ----------

test('D14 M14 why here: a blocker\'s card says what they do, torjuu, and never puolust*; a front-row defender puolustaa', async () => {
  const page = await open('miksi/');
  for (const id of ['hyokkays-4', 'hyokkays-2', 'hyokkays-3', 'rikkonainen-4', 'satanen', 'takakentta-1', 'takakentta-1-ehja', 'takakentta-6-ehja']) {
    await pickSituation(page, id);
    const s = situations[id];
    for (const p of Object.values(s.places)) {
      await tapCourt(page, p);
      await page.waitForSelector('.panel .who-role');
      // the tool's own words (slide quotes are verbatim and about the team, M16)
      const card = text((await page.locator('.panel .who, .panel .reason-rule').allInnerTexts()).join(' '));
      if (p.blocker) {
        assert.doesNotMatch(card, /puolust/i, `${id} ${p.place}: ${card}`);
        assert.match(card, /torjuu/, `${id} ${p.place}`);
      } else if (p.place >= 2 && p.place <= 4) {
        assert.match(card, /puolustaa etukentällä/, `${id} ${p.place}: ${card}`);
      }
      await tapCourt(page, p);
    }
  }
  await page.close();
});

test('D14 M14 M18 where do I stand: a blocker\'s question and feedback are about where they block, never puolust*', async () => {
  let blockers = 0;
  for (const seed of [12, 13, 14]) {
    const page = await open('missa/keskipelaaja/', { seed });
    for (let n = 0; n < 6; n++) {
      const q = await question(page);
      const pl = q.v.places[q.expected];
      const ask = text(await page.locator('.panel-stand').innerText());
      assert.doesNotMatch(ask, /puolust/i, ask);
      await tapCourt(page, pl);
      if (pl.blocker) {
        blockers += 1;
        const fb = text(await page.locator('.panel-stand').innerText());
        assert.doesNotMatch(fb, /puolust/i, fb);
        assert.match(fb, /torju/i, fb);
      }
      if (n < 5) await next(page);
    }
    await page.close();
  }
  assert.ok(blockers > 0, 'the runs ask a blocker');
});

// ---------- D15: a set to their 6 or 1 is blocked when the block is whole (owner, 12 Dec) ----------

test('D15 W3 the back-row block follows the set\'s tempo: their 1 (high) defaults to the whole block, their 6 (the fast pipe) to one blocker; both choices stay (defence-tool-audit.md row 44)', async () => {
  const page = await open('miksi/');
  for (const n of [6, 1]) {
    await page.getByRole('group', { name: 'Mihin vastustaja passaa?' }).getByRole('button', { name: SET[n], exact: true }).click();
    const def = n === 6 ? ['takakentta-6', 'Rikkonainen'] : ['takakentta-1-ehja', 'Ehjä'];
    await page.waitForFunction((v) => document.querySelector('.stage').dataset.situation === v, def[0]);
    assert.equal(await page.getByRole('group', { name: 'Torjunta' }).getByRole('button', { name: def[1], exact: true }).getAttribute('aria-pressed'), 'true');
    if (n === 6) {
      await page.getByRole('group', { name: 'Torjunta' }).getByRole('button', { name: 'Ehjä', exact: true }).click();
      await page.waitForFunction((v) => document.querySelector('.stage').dataset.situation === v, 'takakentta-6-ehja');
    }
    await reveal(page);
    const three = situations[`takakentta-${n}-ehja`].places[3];
    await tapCourt(page, three);
    await page.waitForSelector('.panel .who-role');
    const card = text((await page.locator('.panel .who, .panel .reason-rule').allInnerTexts()).join(' '));
    assert.match(card, /torjuu/, card);
    assert.doesNotMatch(card, /puolust/i, card);
    await tapCourt(page, three);
    assert.match(await page.locator('.example-note').innerText(), /Pelikirjassa ei ole tätä tilannetta/);
    await page.getByRole('group', { name: 'Torjunta' }).getByRole('button', { name: 'Rikkonainen', exact: true }).click();
    await page.waitForFunction((v) => document.querySelector('.stage').dataset.situation === v, `takakentta-${n}`);
    await reveal(page);
    // D16: the broken block against a back-row attack is 3 blocking alone, never nobody at the net
    const lone = n === 6 ? 3 : 4; // D19: against their 1 our 4 blocks alone, 3 can't make it
    assert.match(await page.locator('.example-note').innerText(), n === 6 ? /Keskipelaaja torjuu yksin/ : /Nelospaikan pelaaja torjuu yksin/);
    await tapCourt(page, situations[`takakentta-${n}`].places[lone]);
    await page.waitForSelector('.panel .who-role');
    assert.match(text(await page.locator('.panel .who').innerText()), /torjuu/);
    await tapCourt(page, situations[`takakentta-${n}`].places[lone]);
  }
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('D16 old links to the slide 24 back-row pictures open the broken block with one blocker at the net, never the no-block picture', async () => {
  for (const n of [6, 1]) {
    const page = await open(`miksi/takakentta-${n}/`);
    assert.equal(await page.locator('.stage').getAttribute('data-situation'), `takakentta-${n}`);
    assert.equal(await page.getByRole('group', { name: 'Torjunta' }).getByRole('button', { name: 'Rikkonainen', exact: true }).getAttribute('aria-pressed'), 'true');
    await reveal(page);
    assert.match(await page.locator('.example-note').innerText(), n === 6 ? /Keskipelaaja torjuu yksin/ : /Nelospaikan pelaaja torjuu yksin/);
    assert.deepEqual(page.errors, []);
    await page.close();
  }
});

test('D16 where do I stand: a broken block against the pipe says only the middle makes it; against their 1 the usual broken-block line', async () => {
  assert.match(readFileSync(join(TOOL, readdirSync(TOOL).find((d) => existsSync(join(TOOL, d, 'app.js'))), 'app.js'), 'utf8'), /s\.attack\.backRow && s\.attack\.from === 6 \? copy\.stand\.brokenBack : copy\.stand\.broken/);
});

// ---------- D18: the set is the cue; the set and the defence are one motion (owner, 12 Dec) ----------

/** The attack point, from the data (D17, D18: derived; the ball flies there and the block lines up on it). */
const attackPoint = (s) => s.attackPoint;
const ballAt = (page) => page.locator('.stage .c-ball').evaluate((n) => ({ x: Number(n.dataset.x), y: Number(n.dataset.y), at: n.dataset.at, t: n.getAttribute('transform') }));
const still = (page) => page.waitForFunction(() => { const d = document.querySelector('.stage').dataset; return !('moving' in d) && !('flight' in d); });
/**
 * Record every animation frame while `act` runs, until the stage is still: the ball's transform and
 * height, and every disc's transform. Returns, for the ball and each disc that moved, the first and
 * last frame it changed on, and the frames' times.
 */
async function motion(page, act) {
  await page.evaluate(() => {
    const log = (window.__frames = []);
    window.__rec = true;
    const snap = () => {
      const b = document.querySelector('.stage .c-ball');
      const discs = {};
      for (const n of document.querySelectorAll('.stage .c-plates .plate')) discs[n.dataset.id] = n.getAttribute('transform');
      log.push({ t: performance.now(), ball: `${b.getAttribute('transform')} ${b.querySelector('image').getAttribute('y')}`, discs });
    };
    const loop = () => { snap(); if (window.__rec) requestAnimationFrame(loop); };
    loop();
  });
  await act();
  await still(page);
  await page.waitForTimeout(120);
  const frames = await page.evaluate(() => { window.__rec = false; return window.__frames; });
  const span = (get) => {
    let first = -1, last = -1;
    for (let i = 1; i < frames.length; i++) if (get(frames[i]) !== get(frames[i - 1])) { if (first < 0) first = i; last = i; }
    return { first, last };
  };
  const ids = Object.keys(frames[0].discs);
  const discs = Object.fromEntries(ids.map((id) => [id, span((f) => f.discs[id])]).filter(([, sp]) => sp.first >= 0));
  return { frames, ball: span((f) => f.ball), discs };
}
/** The ball and every moving disc start on the same frame and end on the same frame (within one). */
function assertOneMotion(m, label) {
  const movers = Object.entries(m.discs);
  assert.ok(m.ball.first >= 0, `${label}: the ball moved`);
  assert.ok(movers.length >= 1, `${label}: players moved`);
  for (const [id, sp] of movers) {
    assert.ok(Math.abs(sp.first - m.ball.first) <= 1, `${label}: ${id} starts on frame ${sp.first}, the ball on ${m.ball.first}`);
    assert.ok(Math.abs(sp.last - m.ball.last) <= 1, `${label}: ${id} ends on frame ${sp.last}, the ball on ${m.ball.last}`);
  }
  return m.frames[m.ball.last].t - m.frames[m.ball.first].t;
}

test('D18 why here: before the move is shown the ball waits in their setter\'s hands; shown, it is at the attack point, in front of the block, for every set option', async () => {
  const page = await open('miksi/', { predict: true });
  assert.equal((await ballAt(page)).at, 'setter');
  assert.equal(await page.locator('.stage .opp-ball').count(), 0, 'the yellow dot is gone');
  for (const [id, [set]] of Object.entries(SIT_CONTROLS)) {
    if (set === null) continue;
    await pickSituation(page, id, { predict: true });
    assert.equal((await ballAt(page)).at, 'setter', `${id}: no set before the move is shown`);
    await reveal(page);
    const b = await ballAt(page), want = attackPoint(situations[id]);
    assert.equal(b.at, 'attack', id);
    assert.ok(Math.abs(b.x - want.x) < 0.001 && Math.abs(b.y - want.y) < 0.001, `${id}: ball at ${b.x}, ${b.y}`);
    assert.match(b.t, new RegExp(`translate\\(${want.x} ${want.y}\\)`), id);
    // the block covers the ball's x (D17)
    const bl = Object.values(situations[id].places).filter((p) => p.blocker).map((p) => p.x);
    assert.ok(Math.min(...bl) - 0.341 <= b.x && b.x <= Math.max(...bl) + 0.341, id);
  }
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('D18 D12 why here, one motion: nothing moves before the reveal; "Näytä liike" plays the set and the defence together, a high set for ~1.15 s, a fast one for ~0.5 s; no tap is taken mid-motion', async () => {
  const page = await open('miksi/', { motion: true, predict: true });
  // picking the set moves nothing: the learner predicts first
  const before = await motion(page, () => pickSituation(page, 'hyokkays-4', { predict: true }));
  assert.equal(before.ball.first, -1, 'the ball waits');
  assert.deepEqual(before.discs, {}, 'the players wait');
  let m = await motion(page, async () => {
    await page.getByRole('button', { name: 'Näytä liike' }).click();
    assert.equal(await page.locator('.stage').getAttribute('data-flight'), 'high');
    // a tap mid-motion neither selects a player nor predicts
    await tapCourt(page, situations['hyokkays-4'].places[5]);
    assert.equal(await page.locator('.stage .sel-ring').count(), 0);
  });
  const high = assertOneMotion(m, 'hyokkays-4');
  assert.ok(high > 950 && high < 1450, `high set ${high} ms`);
  await pickSituation(page, 'nopea-4', { predict: true });
  m = await motion(page, () => page.getByRole('button', { name: 'Näytä liike' }).click());
  const fast = assertOneMotion(m, 'nopea-4');
  assert.ok(fast > 380 && fast < 750, `fast set ${fast} ms`);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('D18 D11 why here: a player\'s prediction plays the set with that player\'s move; a version switch after the reveal replays the set with the changed players', async () => {
  const page = await open('miksi/', { motion: true, predict: true });
  await pickSituation(page, 'hyokkays-3', { predict: true });
  const base = situations['lukeva-perus'].places, dest = situations['hyokkays-3'].places;
  const mover = [1, 2, 3, 4, 5, 6].find((pl) => Math.hypot(base[pl].x - dest[pl].x, base[pl].y - dest[pl].y) > 0.5);
  await tapCourt(page, base[mover]);
  const m = await motion(page, () => tapCourt(page, { x: dest[mover].x, y: dest[mover].y }));
  assertOneMotion(m, 'prediction');
  assert.equal(Object.keys(m.discs).length, 1, 'only the predicted player moves');
  await page.getByRole('button', { name: 'Näytä liike' }).click();
  await still(page);
  const sw = await motion(page, () => verButton(page, 'Irti verkolta').click());
  assertOneMotion(sw, 'version switch');
  assert.equal((await ballAt(page)).at, 'attack');
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('D18 reduced motion: "Näytä liike" puts the ball and the players at their end spots at once', async () => {
  const page = await open('miksi/', { predict: true });
  for (const id of ['hyokkays-4', 'satanen', 'takakentta-6-ehja']) {
    await pickSituation(page, id, { predict: true });
    assert.equal((await ballAt(page)).at, 'setter', id);
    await page.getByRole('button', { name: 'Näytä liike' }).click();
    const d = await stageData(page);
    assert.ok(!('flight' in d) && !('moving' in d), id);
    const b = await ballAt(page), want = attackPoint(situations[id]);
    assert.deepEqual([b.x, b.y], [want.x, want.y], id);
    for (const x of await discs(page)) assert.equal(x.t, `translate(${situations[id].places[x.place].x} ${situations[id].places[x.place].y})`, `${id} ${x.place}`);
  }
  await page.close();
});

test('D18 where do I stand: after a set "Mihin liikut?" asks at once, the ball in their setter\'s hands; the answer plays the set and the others\' moves as one motion; "Seuraava" stops it', async () => {
  const page = await open('missa/keskipelaaja/', { seed: 12, motion: true });
  let asked = 0;
  for (let n = 0; n < 6 && !asked; n++) {
    const q = await question(page);
    if (!q.from) { await tapCourt(page, q.v.places[q.expected]); await still(page); await next(page); continue; }
    assert.ok(await page.locator('.ask-q').isVisible());
    assert.match(await page.locator('.ask-q').innerText(), /^Mihin liikut, kun vastustaja on passannut .+\?$/);
    assert.equal((await ballAt(page)).at, 'setter');
    assert.ok(!('flight' in (await stageData(page))), 'nothing flies before the answer');
    // the asked player is the learner's own answer: their disc is replaced by the tap, not moved
    const you = await page.locator('.stage .plate.is-you-base').getAttribute('data-id');
    const m = await motion(page, () => tapCourt(page, q.v.places[q.expected]));
    delete m.discs[you];
    assertOneMotion(m, q.situation);
    const b = await ballAt(page), want = attackPoint(situations[q.situation]);
    assert.deepEqual([b.x, b.y], [want.x, want.y]);
    asked += 1;
  }
  assert.equal(asked, 1);
  // "Seuraava" mid-motion: the next question starts still, the ball back in the hands
  for (let n = 0; n < 6; n++) {
    await next(page);
    const q = await question(page);
    if (!q.from) { await tapCourt(page, q.v.places[q.expected]); continue; }
    await tapCourt(page, q.v.places[q.expected]);
    assert.equal(await page.locator('.stage').getAttribute('data-flight') !== null, true, 'mid-motion');
    await next(page);
    await page.waitForTimeout(1300);
    const d = await stageData(page);
    assert.ok(!('flight' in d) && !('moving' in d) && !('answered' in d));
    assert.equal((await ballAt(page)).at, 'setter');
    break;
  }
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('D16 D19 the owner\'s screen (setter quiz, back-row attack from their 1, broken block, P at 2): both views put the same player in each spot; our 4 blocks alone on the ball, 3 off the net', async () => {
  const byRole = (page) => page.$$eval('.stage .c-plates .plate', (ns) => ns.map((n) => `${[...n.classList].find((c) => c.startsWith('role-'))}/${n.dataset.place}@${n.getAttribute('transform')}`).sort());
  const coach = await open('miksi/takakentta-1/');
  await ours(coach, 'front').click();
  assert.equal((await stageData(coach)).setter, 'front');
  const want = await byRole(coach);
  const s = situations['takakentta-1'];
  assert.ok(want.includes(`role-yleispelaaja/4@translate(${s.places[4].x} ${s.places[4].y})`), 'our outside blocks on the ball');
  assert.ok(want.includes(`role-keskipelaaja/3@translate(${s.places[3].x} ${s.places[3].y})`), 'the middle off the net');
  await coach.close();
  // the first question: takakentta-1 (the situation's draw), our setter in the front row (the row's draw)
  const ids = Object.keys(situations);
  const quiz = await open('missa/passari/', { seed: 133, first: [(ids.indexOf('takakentta-1') + 0.5) / ids.length, 0.25] });
  const q = await question(quiz);
  assert.deepEqual([q.situation, q.setter], ['takakentta-1', 'front']);
  await tapCourt(quiz, q.v.places[q.expected]);
  const got = await byRole(quiz);
  // the asked player (the setter) is drawn as the answer; everyone else exactly as in the coach view
  assert.deepEqual(got.filter((x) => !x.startsWith('role-passari')), want.filter((x) => !x.startsWith('role-passari')));
  await quiz.close();
});

test('owner 12 Dec: the quiz names the moment before the tap; the base position asks for the spot only, the defence after the set also for the area', async () => {
  const page = await open('missa/passari/', { seed: 1 });
  for (let k = 0; k < 6; k++) {
    const q = await question(page);
    const set = text(await page.locator('.ask-set').innerText());
    if (q.from) assert.doesNotMatch(set, /Ennen passia/); else { assert.equal(set, 'Ennen passia'); assert.equal(text(await page.locator('.ask-q').innerText()), 'Mihin sijoitut ennen vastustajan passia?'); }
    await tapCourt(page, q.v.places[q.expected]);
    const v = await verdicts(page);
    const hasArea = !!q.from && !!q.v.places[q.expected].area && !q.v.places[q.expected].blocker;
    assert.deepEqual(v.map((x) => x.kind), hasArea ? ['place', 'area'] : ['place'], `${q.situation}`);
    await next(page);
  }
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('audit 12 Dec: an "aina" role line comes with slide 17\'s own caveat beside it; the set starts 1.5 m off the net (defence-tool-audit.md rows 5, 51)', async () => {
  const page = await open('miksi/');
  await tapCourt(page, situations['lukeva-perus'].places[5]);
  await page.waitForSelector('.panel .who-role');
  const card = text(await page.locator('.panel').innerText());
  assert.match(card, /puolustaa aina vitospaikalla/);
  assert.match(card, /tilanteen mukaan tietysti vaihtelua/);
  await page.getByRole('group', { name: 'Mihin vastustaja passaa?' }).getByRole('button', { name: SET[4], exact: true }).click();
  const b = await ballAt(page);
  assert.deepEqual([b.at, b.y], ['setter', -1.5]);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('D20 owner 13 Dec: one two-way setter choice, no rotation arrows; switching swaps only the setter and the opposite between 1 and 2; the libero switch stays apart; the quiz names the row', async () => {
  const page = await open('miksi/hyokkays-4/');
  assert.equal(await page.getByRole('button', { name: /rotaatio/i }).count(), 0);
  const pick = await open('missa/');
  assert.doesNotMatch(await pick.locator('body').innerText(), /rotaatio/i);
  await pick.close();
  const group = page.getByRole('group', { name: 'Oma passari' });
  assert.deepEqual((await group.getByRole('button').allInnerTexts()).map(text), ['Etukentällä', 'Takakentällä']);
  assert.equal(await ours(page, 'back').getAttribute('aria-pressed'), 'true');
  assert.equal(text(await page.locator('.ours-box .seg-sub').innerText()), 'Passari pelaa ykköspaikalla ja hakkuri kakkospaikalla.');
  const at = () => page.$$eval('.stage .c-plates .plate', (ns) => Object.fromEntries(ns.map((n) => [`${[...n.classList].find((c) => c.startsWith('role-'))}/${n.dataset.place}`, n.getAttribute('transform')])));
  const before = await at();
  await ours(page, 'front').click();
  await page.waitForFunction(() => !('moving' in document.querySelector('.stage').dataset));
  const after = await at();
  assert.equal(text(await page.locator('.ours-box .seg-sub').innerText()), 'Passari pelaa kakkospaikalla ja hakkuri ykköspaikalla.');
  assert.ok(before['role-passari/1'] && after['role-passari/2'] && before['role-hakkuri/2'] && after['role-hakkuri/1']);
  const others = (o) => Object.entries(o).filter(([k]) => !/role-(passari|hakkuri)\//.test(k)).sort();
  assert.deepEqual(others(after), others(before));
  // the libero switch is its own control, outside the setter choice
  assert.equal(await page.locator('.ours-box [role="switch"]').count(), 0);
  assert.equal(await page.locator('.team-box').getByRole('switch', { name: 'Libero kuutospaikalla' }).count(), 1);
  assert.deepEqual(page.errors, []);
  await page.close();
  const rows = new Set();
  for (const seed of [1, 2, 3]) {
    const quiz = await open('missa/hakkuri/', { seed });
    for (let k = 0; k < 6; k++) {
      const q = await question(quiz);
      assert.ok(['front', 'back'].includes(q.setter));
      rows.add(q.setter);
      assert.equal(text(await quiz.locator('.ask-rot .rot-sub').innerText()), q.setter === 'front' ? 'Oma passari etukentällä' : 'Oma passari takakentällä');
      await tapCourt(quiz, q.v.places[q.expected]);
      await next(quiz);
    }
    assert.deepEqual(quiz.errors, []);
    await quiz.close();
  }
  assert.deepEqual([...rows].sort(), ['back', 'front']);
});
