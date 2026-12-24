// node --test tools/periaatteet-checks.test.mjs  (from coachinglab/)
// The generator's own page checks: the self-assessment page is a link page, and every page stays a draft.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linkPageProblems, draftProblems, DRAFT } from './periaatteet-checks.mjs';

const ENDPOINT = 'https://join.koivupiilo.fi/coachinglab/q/itsearviointi-2026-27';
const OLD = 'Vanhat tuloslinkit eivät enää avaa tulosta. Voit vastata uudelleen.';
const good = `<html><body><main><h1>Itsearviointi</h1><a class="btn btn-primary" href="${ENDPOINT}">Avaa</a><p>${OLD}</p></main><footer><p>${DRAFT}.</p></footer></body></html>`;

test('a correct link page has no problems', () => {
  assert.deepEqual(linkPageProblems(good, ENDPOINT), []);
});
test('a script of any kind fails the link page', () => {
  assert.notDeepEqual(linkPageProblems(good.replace('</main>', '<script src="app.js"></script></main>'), ENDPOINT), []);
  assert.notDeepEqual(linkPageProblems(good.replace('</main>', '<script>1</script></main>'), ENDPOINT), []);
});
test('only the site-wide analytics script is allowed, and only when named', () => {
  const umami = 'https://umami.example/script.js';
  const withTag = good.replace('<body>', `<body><script defer src="${umami}"></script>`);
  assert.deepEqual(linkPageProblems(withTag, ENDPOINT, umami), []);
  assert.notDeepEqual(linkPageProblems(withTag, ENDPOINT), []);
  assert.notDeepEqual(linkPageProblems(withTag.replace('</main>', '<script src="app.js"></script></main>'), ENDPOINT, umami), []);
});
test('a link page without the endpoint link fails', () => {
  assert.notDeepEqual(linkPageProblems(good.replace(`href="${ENDPOINT}"`, 'href="./"'), ENDPOINT), []);
});
test('a link page without the old-links line fails', () => {
  assert.notDeepEqual(linkPageProblems(good.replace(OLD, 'Muuta.'), ENDPOINT), []);
});
test('every page needs the draft line in its footer', () => {
  assert.deepEqual(draftProblems({ 'a.html': good }), []);
  assert.notDeepEqual(draftProblems({ 'a.html': good, 'b.html': good.replace(DRAFT, 'Valmis') }), []);
});
test('the hub needs the draft line in its lede', () => {
  const hub = (lede) => `<p class="lede">${lede}</p><footer><p>${DRAFT}.</p></footer>`;
  assert.deepEqual(draftProblems({ 'index.html': hub(`${DRAFT}: x`) }), []);
  assert.notDeepEqual(draftProblems({ 'index.html': hub('x') }), []);
});
