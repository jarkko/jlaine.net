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
import { placesByRole, tappedPlace, inArea } from '../engine/src/defence.js';
import { situations, versionsOf, BLOCKER_MAX_Y } from '../engine/data/defence-draft.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '../..');
const SITE = process.env.SITE_DIR || join(REPO, 'public');
const TOOL = join(REPO, 'source/coachinglab/lentislabra/puolustus');
const require = createRequire(join(process.env.PLAYWRIGHT_DIR || join(REPO, 'node_modules'), 'x.js'));
const { chromium } = require('playwright');
const PORT = 8000 + Math.floor(Math.random() * 900);
const BASE = `http://localhost:${PORT}/coachinglab/lentislabra/puolustus/`;
const PLAYBOOK = readFileSync(join(HERE, '../playbook/pelikirja-2018.md'), 'utf8');
const SHY = /­/g;
const VERSIONS = Object.fromEntries(Object.values(situations).flatMap((s) => versionsOf(s)).map((v) => [v.id, v]));

let server, browser;
before(async () => {
  server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: SITE, stdio: 'ignore' });
  browser = await chromium.launch({ channel: 'chrome' });
  for (let i = 0; i < 50; i++) { try { await fetch(BASE); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
});
after(async () => { await browser?.close(); server?.kill(); });

async function open(route, viewport = { width: 390, height: 844 }) {
  const page = await browser.newPage({ viewport });
  await page.route(/umami/, (r) => r.abort());
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(BASE + route);
  await page.locator('#app > *').first().waitFor();
  page.errors = errors;
  return page;
}
/** Click the court at a point in metres (the real pointer, through the SVG's viewBox). */
async function tapCourt(page, pt) {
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
const pickSituation = (page, id) => page.selectOption('.sit-select', id);

test('M15 W3 every situation screen in "why here" says the areas are one club\'s example, with its slide', async () => {
  const page = await open('miksi/');
  for (const s of Object.values(situations)) {
    await pickSituation(page, s.id);
    await page.waitForFunction((id) => document.querySelector('.stage').dataset.situation === id, s.id);
    const note = text(await page.locator('.example-note').innerText());
    assert.match(note, /yhden seuran esimerkki, eivät ainoa oikea ratkaisu\./, s.id);
    assert.ok(note.includes(`LP Kangasalan pelikirja (Outi Schutskoff, 2018), dia ${s.source.slide}`), s.id);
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
      const quotes = (await page.locator('.panel blockquote.reason-q').allInnerTexts()).map(text);
      for (const q of quotes) assert.ok(PLAYBOOK.includes(q), `${s.id} ${d.place}: not on the slide: ${q}`);
      const sources = await page.locator('.panel .reason-source').allInnerTexts();
      if (quotes.length) assert.ok(sources.some((t) => /LP Kangasalan pelikirja \(Outi Schutskoff, 2018\), dia (17|18|19|2\d)/.test(t)), `${s.id} ${d.place}`);
      await tapCourt(page, p); // tap again: deselect
    }
  }
  await page.close();
});

test('M17 the slide 23 green set moves together, and switching back restores the base', async () => {
  const page = await open('miksi/hyokkays-3/');
  const base = await discs(page);
  await page.getByRole('tab', { name: 'Vihreät paikat' }).click();
  const green = await discs(page);
  const g = VERSIONS['hyokkays-3-irti-verkolta'], b = situations['hyokkays-3'];
  const changed = [1, 2, 3, 4, 5, 6].filter((pl) => g.places[pl].x !== b.places[pl].x || g.places[pl].y !== b.places[pl].y);
  assert.ok(changed.length >= 2);
  for (const d of green) assert.equal(d.t, `translate(${g.places[d.place].x} ${g.places[d.place].y})`, `green ${d.place}`);
  await page.getByRole('tab', { name: 'Pelikirja' }).click();
  assert.deepEqual(await discs(page), base);
  await page.close();
});

test('M13 M17 D9 why here: the alternatives are tabs next to the playbook; the libero-at-6 tab puts the libero at 6 and the outside hitter at 5', async () => {
  const page = await open('miksi/hyokkays-4/');
  assert.deepEqual((await page.getByRole('tab').allInnerTexts()).map(text), ['Pelikirja', 'Raja auki', 'Perimetripuolustus', 'Libero kuutospaikalla']);
  const libero = async () => (await page.$$eval('.stage .c-plates .plate.role-libero', (ns) => ns.map((n) => n.dataset.place)));
  // P1: the libero is in the back row
  assert.deepEqual(await libero(), ['5']);
  await page.getByRole('tab', { name: 'Libero kuutospaikalla' }).click();
  assert.deepEqual(await libero(), ['6']);
  const backY = await page.$$eval('.stage .c-plates .plate.role-yleispelaaja', (ns) => ns.map((n) => n.dataset.place));
  assert.ok(backY.includes('5'));
  await page.getByRole('tab', { name: 'Raja auki' }).click();
  const a = VERSIONS['hyokkays-4-raja-auki'];
  for (const d of await discs(page)) assert.equal(d.t, `translate(${a.places[d.place].x} ${a.places[d.place].y})`, `A ${d.place}`);
  await page.close();
});

test('W3 why here, defence: reading block, six reasons; attack from their 4; from their 3, its green set and back; the broken block from their 6', async () => {
  const page = await open('miksi/');
  assert.equal(await page.locator('.stage').getAttribute('data-situation'), 'lukeva-perus');
  for (const p of Object.values(situations['lukeva-perus'].places)) {
    await tapCourt(page, p);
    assert.ok((await page.locator('.panel .reason').count()) >= 1, `reason for ${p.place}`);
    await tapCourt(page, p);
  }
  await page.getByRole('button', { name: 'Seuraava tilanne' }).click();
  await pickSituation(page, 'hyokkays-4');
  await page.waitForFunction(() => document.querySelector('.stage').dataset.situation === 'hyokkays-4');
  await pickSituation(page, 'hyokkays-3');
  await page.waitForFunction(() => document.querySelector('.stage').dataset.situation === 'hyokkays-3');
  const base = await discs(page);
  await page.getByRole('tab', { name: 'Vihreät paikat' }).click();
  assert.notDeepEqual(await discs(page), base);
  await page.getByRole('tab', { name: 'Pelikirja' }).click();
  assert.deepEqual(await discs(page), base);
  await pickSituation(page, 'takakentta-6');
  await page.waitForFunction(() => document.querySelector('.stage').dataset.situation === 'takakentta-6');
  assert.match(await page.locator('.example-note').innerText(), /dia 24/);
  assert.deepEqual(page.errors, []);
  await page.close();
});

// ---------- where do I stand ----------
async function question(page) {
  const d = await page.locator('.stage').evaluate((n) => ({ ...n.dataset }));
  const v = VERSIONS[d.version];
  const { expected } = placesByRole(v.table, d.role, d.row);
  return { ...d, v, expected };
}
/** A point nearest to `place`'s spot in v but outside its area, if the court has one. */
function outsidePoint(v, place) {
  const a = v.places[place].area;
  for (let y = 0.2; y < 8.9; y += 0.1) for (let x = 0.2; x < 8.9; x += 0.1) {
    const pt = { x, y };
    if (tappedPlace(v.places, pt) === place && a && !inArea(pt, a)) return pt;
  }
  return null;
}
const verdicts = async (page) => page.$$eval('.verdicts .verdict-row', (ns) => ns.map((n) => ({ kind: n.dataset.verdict, result: n.dataset.result, text: n.innerText })));
const next = (page) => page.locator('.next-btn').click();

test('D10 M18 where do I stand: each question names the version played and shows the other five in it', async () => {
  const page = await open('missa/yleispelaaja/');
  for (let k = 0; k < 6; k++) {
    const q = await question(page);
    const label = text(await page.locator('[data-version-name]').innerText());
    assert.ok(label.length > 0);
    const shown = await discs(page);
    assert.equal(shown.length, 5);
    for (const d of shown) assert.equal(d.t, `translate(${q.v.places[d.place].x} ${q.v.places[d.place].y})`, `${q.version} ${d.place}`);
    assert.ok(!shown.some((d) => d.place === q.expected), 'the asked player is hidden');
    assert.match(await page.locator('.example-note').innerText(), /yhden seuran esimerkki/); // M15
    await tapCourt(page, q.v.places[q.expected]);
    await next(page);
  }
  await page.locator('.done-score').waitFor();
  await page.close();
});

test('M13 M18 where do I stand: a wrong place names the right place by role and gets no area verdict; a right place inside the area gets both verdicts at once', async () => {
  const page = await open('missa/libero/');
  const WORD = { 1: 'ykköspaikka', 2: 'kakkospaikka', 3: 'kolmospaikka', 4: 'nelospaikka', 5: 'vitospaikka', 6: 'kuutospaikka' };
  // first question: tap a wrong place's spot
  let q = await question(page);
  const wrong = [1, 5, 6].find((pl) => pl !== q.expected);
  await tapCourt(page, q.v.places[wrong]);
  let v = await verdicts(page);
  assert.deepEqual(v.map((r) => r.kind), ['place', 'area']);
  assert.equal(v[0].result, 'illegal');
  assert.match(v[0].text, new RegExp(`Väärä paikka[\\s\\S]*Paikkasi on ${WORD[q.expected]}\\.`));
  assert.equal(v[1].result, 'none');
  assert.match(v[1].text, /Aluetta ei arvioida, koska paikka on väärä\./);
  assert.equal(await page.locator('.stage .example-spot').count(), 1);
  await next(page);
  // second: the right spot
  q = await question(page);
  await tapCourt(page, q.v.places[q.expected]);
  v = await verdicts(page);
  assert.equal(v[0].result, 'legal');
  assert.match(v[0].text, /Oikea paikka/);
  assert.equal(v[1].result, q.v.places[q.expected].area ? 'legal' : 'none');
  await page.close();
});

test('M15 M18 where do I stand: the right place outside its area is right, then outside', async () => {
  const page = await open('missa/libero/');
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
  const page = await open('missa/keskipelaaja/');
  const seen = { off: false, at: false };
  for (let k = 0; k < 6; k++) {
    const q = await question(page);
    const p = q.v.places[q.expected];
    const off = { x: p.x, y: BLOCKER_MAX_Y + 0.4 };
    if (p.blocker && !seen.off && tappedPlace(q.v.places, off) === q.expected) {
      await tapCourt(page, off);
      const v = await verdicts(page);
      assert.equal(v[0].result, 'illegal');
      assert.match(v[0].text, /Torjuja on verkolla/);
      assert.equal(v[1].result, 'none');
      seen.off = true;
    } else if (p.blocker) {
      await tapCourt(page, p);
      const v = await verdicts(page);
      assert.equal(v[0].result, 'legal');
      assert.match(v[1].text, /Torjujalla ei ole aluetta\./);
      seen.at = true;
    } else await tapCourt(page, p);
    await next(page);
  }
  assert.ok(seen.off || seen.at, 'no blocking question in the run');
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

// ---------- the build ----------
test('the site copy of the engine is the engine (lib/ is a copy of coachinglab/engine)', () => {
  const dir = readdirSync(TOOL).find((d) => existsSync(join(TOOL, d, 'app.js')));
  for (const [site, src] of [['lib/src/defence.js', 'src/defence.js'], ['lib/src/geometry.js', 'src/geometry.js'],
    ['lib/data/5-1.js', 'data/5-1.js'], ['lib/data/defence-draft.js', 'data/defence-draft.js'], ['lib/data/defence-reasons.js', 'data/defence-reasons.js']]) {
    assert.equal(readFileSync(join(TOOL, dir, site), 'utf8'), readFileSync(join(HERE, '../engine', src), 'utf8'), site);
  }
});

test('the tool is not linked from the Lentislabra page until the owner names it', () => {
  assert.doesNotMatch(readFileSync(join(REPO, 'source/coachinglab/lentislabra/index.html'), 'utf8'), /puolustus/);
});

test('PLACEHOLDER: the owner names the tool (copy.js PLACEHOLDER_NAME, every index.html <title>)', { todo: 'the owner names the tool' }, () => {
  const dir = readdirSync(TOOL).find((d) => existsSync(join(TOOL, d, 'app.js')));
  assert.doesNotMatch(readFileSync(join(TOOL, dir, 'copy.js'), 'utf8'), /PLACEHOLDER_NAME = '\[Nimi puuttuu\]'/);
});
