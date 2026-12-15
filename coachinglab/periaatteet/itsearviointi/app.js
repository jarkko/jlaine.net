// Itsearviointi: the coach rates how often each behaviour shows in their practices, sees what the
// principle says after answering it, and gets a profile per principle at the end. Data and copy
// come from the page's #sa-data JSON, or on a strict-CSP host from data.js run just before this
// module (both built by coachinglab/tools/periaatteet-pages.mjs); this file
// holds no Finnish. Nothing is stored, and nothing is sent unless the coach presses the send button
// (a test questionnaire, set in the generator's SITE.submit). The answers live in memory and in the URL fragment
// (#profiili-v2-3241x0…-1k.3), which never leaves the browser (the analytics tag excludes the hash). The
// fragment is kept in sync with replaceState, so a reload, back and forward, a page the browser
// dropped (as some do around the print dialog) and a copied link all bring the answers back.
// No markup here carries a style attribute (a strict CSP blocks them): bar widths go in data-w and
// are set through the style object after each render.
const DATA = self.saData ?? JSON.parse(document.getElementById('sa-data').textContent);
const { ui: UI, groups: GROUPS } = DATA;
const app = document.getElementById('app');
const N = GROUPS.length;
const NA = 0;
const SURVEY = DATA.survey.questions;
const SUBMIT = DATA.submit; // { endpoint, privacy } or null: then nothing is ever sent
const BG = N; // the optional background step comes after the principles
const PROFILE = N + 1;
let answers = new Map(); // statement id -> 1..4, or NA
let bg = new Map(); // background question key -> option key (single) or a Set of option keys (multi)
let undo = null;
let step = -1; // -1 intro, 0..N-1 a principle, BG the background, PROFILE the profile
const has = () => answers.size > 0 || bg.size > 0;
// Result link: #<view>-v<version>-<ratings>-<background>. Ratings: one character per statement in the
// order of a frozen, versioned list (1–4, 0 = not for me, x = unanswered). Background: one token per
// question in the version's order, joined with dots: a single choice as its option's position (base
// 36, from 1), a multiple choice as a bit mask over the version's options (base 36). An old link
// decodes with its own version's lists: answers to removed statements, questions and options are
// dropped, new ones stay unanswered.
const LINK = DATA.link;
const CURRENT = new Set(GROUPS.flatMap((g) => g.items.map((it) => it.id)));
const CURQ = new Map(SURVEY.map((q) => [q.key, { type: q.type, keys: new Set(q.options.map((o) => o.key)) }]));
const viewOf = (s) => (s < 0 ? 'alku' : s < N ? String(s + 1) : s === BG ? 'taustatiedot' : 'profiili');
const encode = () => {
  const V = LINK.versions[LINK.version];
  const code = V.s.map((id) => (answers.has(id) ? String(answers.get(id)) : 'x')).join('').replace(/x+$/, '');
  const bcode = V.b.map((q) => {
    const v = bg.get(q.key);
    if (v === undefined) return '';
    if (q.type === 'single') return (q.options.indexOf(v) + 1).toString(36);
    return q.options.reduce((m, o, i) => (v.has(o) ? m + 2 ** i : m), 0).toString(36);
  }).join('.').replace(/\.+$/, '');
  return code || bcode ? `-v${LINK.version}-${code}${bcode ? `-${bcode}` : ''}` : '';
};
const fragment = (s) => { const a = encode(); return s < 0 && !a ? '' : `#${viewOf(s)}${a}`; };
const parse = (hash) => {
  // links of versions 3 and 4 may carry a base64url text token (a since-removed free-text question):
  // accept its characters so the link still opens; the token itself is skipped below
  const m = /^#?([a-z0-9]+)(?:-v(\d+)-([0-4x]*)(?:-([0-9A-Za-z._-]*))?)?$/.exec(hash);
  const got = new Map();
  const gotBg = new Map();
  if (!m) return { view: -1, answers: got, bg: gotBg };
  const [, view, ver, code = '', bcode = ''] = m;
  const V = ver ? LINK.versions[ver] : null;
  if (V) {
    [...code].forEach((c, i) => { if (c !== 'x' && CURRENT.has(V.s[i])) got.set(V.s[i], Number(c)); });
    bcode.split('.').forEach((tok, i) => {
      const q = V.b[i];
      const cur = q && CURQ.get(q.key);
      const n = parseInt(tok, 36);
      if (!/^[0-9a-z]+$/.test(tok) || !cur || cur.type !== q.type || !(n > 0)) return;
      if (q.type === 'single') {
        if (cur.keys.has(q.options[n - 1])) gotBg.set(q.key, q.options[n - 1]);
      } else {
        const set = new Set(q.options.filter((o, j) => Math.floor(n / 2 ** j) % 2 === 1 && cur.keys.has(o)));
        if (set.size) gotBg.set(q.key, set);
      }
    });
  }
  const n = Number(view);
  return { view: view === 'profiili' ? PROFILE : view === 'taustatiedot' ? BG : Number.isInteger(n) && n >= 1 && n <= N ? n - 1 : -1, answers: got, bg: gotBg };
};
// Our own history entries carry a marker (no answers in it), so a fragment that comes from outside (a
// pasted link in an open tab) can be told from one of our older entries.
const OURS = { sa: 1 };
const entry = () => (save.sent ? { ...OURS, sent: true } : OURS);
const sync = (push = false) => history[push ? 'pushState' : 'replaceState'](entry(), '', `${location.pathname}${fragment(step)}`);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (_, k) => vars[k]);
const answered = (g) => g.items.every((it) => answers.has(it.id));
const stats = (g) => {
  const vals = g.items.map((it) => answers.get(it.id)).filter((v) => v && v !== NA);
  if (!vals.length) return null;
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  return { mean, band: Math.min(4, Math.max(1, Math.round(mean))), low: mean < 2.5 };
};
const extLink = (href, label, cls = 'read') => `<a class="${cls}" href="${href}" target="_blank" rel="noopener">${esc(label)}<span class="vh"> ${esc(UI.newTab)}</span></a>`;

function intro(notice = '') {
  return `${notice}<div class="sa-intro">
    <h1>${esc(UI.title)}</h1>
    <p class="lede">${esc(UI.lede)}</p>
    <p class="privacy">${SUBMIT ? `${esc(UI.privacySave)} <a href="${esc(SUBMIT.privacy)}" target="_blank" rel="noopener">${esc(UI.privacyLink)}<span class="vh"> ${esc(UI.newTab)}</span></a>` : esc(UI.privacy)}</p>
    <button type="button" class="btn btn-primary" data-act="start">${esc(UI.start)}</button>
  </div>`;
}

function statement(it) {
  const v = answers.get(it.id);
  const name = `s-${it.id}`;
  const opts = UI.scale.map((label, i) => `<label class="opt"><input type="radio" name="${name}" value="${i + 1}"${v === i + 1 ? ' checked' : ''}>${esc(label)}</label>`).join('');
  return `<fieldset class="stmt" data-id="${it.id}">
    <legend>${esc(it.text)}</legend>
    <div class="scale">${opts}</div>
    <label class="na"><input type="radio" name="${name}" value="${NA}"${v === NA ? ' checked' : ''}>${esc(UI.na)}</label>
    <div class="src"${answered(GROUPS[step]) ? '' : ' hidden'}>
      <p><strong>${esc(UI.source)}</strong> ”${it.quoteHtml}”</p>
      <a class="src-link" href="${it.crumbHref}" target="_blank" rel="noopener">${it.crumbHtml}<span class="vh"> ${esc(UI.newTab)}</span></a>
    </div>
  </fieldset>`;
}

function reveal(g) {
  if (!answered(g)) return `<p class="hint">${esc(UI.waitHint)}</p>`;
  const why = g.why.map((w) => (w.lead ? `<p><strong>${w.html}</strong></p>` : `<p>${w.html}</p>`)).join('');
  return `<div class="why">
    <h3>${esc(UI.revealTitle)}</h3>
    ${g.whyLabel ? `<p class="label">${esc(g.whyLabel)}</p>` : ''}
    ${why}
    ${extLink(g.href, UI.readMore)}
  </div>
  ${g.sourcesHtml ? `<section class="sources step-sources"><h3 class="label">${esc(UI.sources)}</h3><ul>${g.sourcesHtml}</ul></section>` : ''}`;
}

function principle(i) {
  const g = GROUPS[i];
  const last = i === N - 1;
  return `<section class="step">
    <h1 class="vh">${esc(UI.title)}</h1>
    <p class="progress"><span aria-hidden="true">${esc(fill(UI.stepOf, { i: i + 1, n: N }))}</span><span class="vh">${esc(fill(UI.stepOfSr, { i: i + 1, n: N }))}</span><span class="track" aria-hidden="true"><span class="fill" data-w="${((i + 1) / N) * 100}"></span></span></p>
    <p class="step-doc">${esc(g.doc)}</p>
    <h2 tabindex="-1">${esc(g.label)}</h2>
    ${g.motto ? `<p class="motto">${esc(g.motto)}</p>` : ''}
    <p class="q">${esc(UI.question)}</p>
    ${g.items.map(statement).join('')}
    <div class="reveal">${reveal(g)}</div>
    <p class="vh reveal-live" role="status"></p>
    <div class="step-nav">
      <button type="button" class="btn btn-quiet" data-act="back">${esc(UI.back)}</button>
      <button type="button" class="btn btn-primary" data-act="next">${esc(last ? UI.bgNext : UI.next)}</button>
    </div>
  </section>`;
}

function question(q) {
  const v = bg.get(q.key);
  const multi = q.type === 'multi';
  const opts = q.options.map((o) => `<label class="choice"><input type="${multi ? 'checkbox' : 'radio'}" name="bg-${q.key}" value="${esc(o.key)}"${o.exclusive ? ' data-exclusive' : ''}${(multi ? v?.has(o.key) : v === o.key) ? ' checked' : ''}><span>${esc(o.label)}</span></label>`).join('');
  return `<fieldset class="bgq" data-key="${q.key}" data-type="${q.type}" aria-describedby="hint-${q.key}">
    <legend>${esc(q.label)}</legend>
    <p class="bg-hint" id="hint-${q.key}">${esc(multi ? UI.bgMulti : UI.bgSingle)}</p>
    <div class="choices">${opts}</div>
    ${multi ? '' : `<button type="button" class="btn-text" data-act="clear"${v ? '' : ' hidden'}>${esc(UI.bgClear)}</button>`}
  </fieldset>`;
}

function background() {
  return `<section class="step bg-step">
    <h1 class="vh">${esc(UI.title)}</h1>
    <p class="progress"><span>${esc(UI.bgStep)}</span><span class="track" aria-hidden="true"><span class="fill" data-w="100"></span></span></p>
    <h2 tabindex="-1">${esc(UI.bgTitle)}</h2>
    <p class="bg-lede">${esc(UI.bgLede)}</p>
    ${SURVEY.map(question).join('')}
    <div class="step-nav">
      <button type="button" class="btn btn-quiet" data-act="back">${esc(UI.back)}</button>
      <button type="button" class="btn btn-primary" data-act="next">${esc(UI.finish)}</button>
    </div>
  </section>`;
}

function bgSummary() {
  const label = (q, k) => q.options.find((o) => o.key === k)?.label ?? '';
  const rows = SURVEY.filter((q) => bg.has(q.key)).map((q) => {
    const v = bg.get(q.key);
    return `<div><dt>${esc(q.label)}</dt><dd>${esc(q.type === 'multi' ? q.options.filter((o) => v.has(o.key)).map((o) => o.label).join(', ') : label(q, v))}</dd></div>`;
  }).join('');
  return `${rows ? `<section class="bg-summary"><h3 class="sec">${esc(UI.bgTitle)}</h3><dl>${rows}</dl></section>` : ''}
    <p class="bg-edit"><button type="button" class="btn btn-quiet" data-act="bg">${esc(rows ? UI.bgEdit : UI.bgAdd)}</button></p>`;
}

// Saving: finishing saves. The answers go to SUBMIT.endpoint when the coach opens the profile after
// answering in this page; a profile opened from a link or a reload sends nothing. One response is sent
// once: after a successful send, later edits update the profile but are not sent (every post is a new
// response, and one coach must count once). The sent flag lives in memory and in our history entries
// (history.state survives a reload, back and forward), never in storage. A failed send can be retried;
// "Aloita alusta" starts a new response, which is sent once again. Saving never holds up the profile;
// its status is one line at the top.
let save = { state: 'idle', sent: !!history.state?.sent }; // idle | saving | error
let armed = false; // the coach has answered or finished in this page
const payload = () => {
  const out = {};
  for (const [id, v] of answers) out[id.replace(/\./g, '_')] = String(v);
  for (const q of SURVEY) {
    const v = bg.get(q.key);
    if (v === undefined) continue;
    out[q.key] = q.type === 'multi' ? q.options.filter((o) => v.has(o.key)).map((o) => o.key) : v;
  }
  return out;
};
const saveState = () => (save.state !== 'idle' ? save.state : save.sent ? 'saved' : '');
const saveText = (st) => (st === 'saving' ? UI.saving : st === 'saved' ? UI.saved : st === 'error' ? UI.saveError : '');
function saveLine() {
  if (!SUBMIT) return '';
  const st = saveState();
  return `<p class="save" data-state="${st}">${UI.saveTag ? `<span class="save-tag">${esc(UI.saveTag)}</span>` : ''}<span class="save-text" role="status" tabindex="-1">${esc(saveText(st))}</span>${showRetry(st) ? retryButton(st) : ''}</p>`;
}
// after an error the retry stays in place (disabled while a retry is saving) until saving succeeds
const showRetry = (st) => st === 'error' || (st === 'saving' && save.failed);
const retryButton = (st) => `<button type="button" class="btn-text save-retry" data-act="save"${st === 'saving' ? ' aria-disabled="true"' : ''}>${esc(UI.saveRetry)}</button>`;
// update the line in place: the status region stays in the page so its new text is announced, and a
// focused retry button keeps focus (or hands it to the status once it is gone)
function refreshSave() {
  const line = app.querySelector('.save');
  if (!line) return;
  const st = saveState();
  line.dataset.state = st;
  const text = line.querySelector('.save-text');
  text.textContent = saveText(st);
  const retry = line.querySelector('.save-retry');
  if (showRetry(st) && !retry) line.insertAdjacentHTML('beforeend', retryButton(st));
  if (showRetry(st) && retry) { if (st === 'saving') retry.setAttribute('aria-disabled', 'true'); else retry.removeAttribute('aria-disabled'); }
  if (!showRetry(st) && retry) {
    const hadFocus = document.activeElement === retry;
    retry.remove();
    if (hadFocus) text.focus();
  }
}
async function submit() {
  if (!SUBMIT || save.state === 'saving') return;
  const body = payload();
  if (save.sent || !Object.keys(body).length) return;
  save = { ...save, state: 'saving' };
  refreshSave();
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 20000);
  let ok = false;
  try {
    const res = await fetch(SUBMIT.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ version: SUBMIT.version, answers: body }), credentials: 'omit', signal: abort.signal });
    ok = res.ok && (await res.json().catch(() => null))?.status === 'received';
  } catch { ok = false; }
  clearTimeout(timer);
  save = ok ? { state: 'idle', sent: true } : { ...save, state: 'error', failed: true };
  if (ok) sync(); // the current entry remembers what was sent, for a reload
  refreshSave();
}

function profile() {
  const rows = GROUPS.map((g) => ({ g, s: stats(g) }));
  const lows = rows.filter((r) => r.s?.low);
  const summary = lows.length
    ? `<p>${esc(UI.lowSummary)}</p><ul>${lows.map(({ g }) => `<li><span class="sum-doc">${esc(g.docShort)}</span><a href="#rivi-${g.unit}" data-jump="rivi-${g.unit}">${esc(g.label)}</a></li>`).join('')}</ul>`
    : `<p>${esc(UI.noLow)}</p>`;
  const docs = [...new Set(GROUPS.map((g) => g.doc))];
  const row = ({ g, s }) => {
    const band = s ? fill(UI.average, { band: UI.band[s.band - 1] }) : UI.notRated;
    const width = s ? Math.max(4, ((s.mean - 1) / 3) * 100) : 0;
    const lowItems = s?.low ? g.items.filter((it) => [1, 2].includes(answers.get(it.id))) : [];
    return `<li id="rivi-${g.unit}" class="${s?.low ? 'low' : ''}">
      <div class="row-head"><span class="row-name">${esc(g.label)}</span><span class="row-band">${esc(band)}</span></div>
      <div class="meter" role="img" aria-label="${esc(band)}"><i data-w="${width}"></i></div>
      ${s?.low ? `<p class="tag">${esc(UI.lowTag)}</p>
      <div class="low-items">${lowItems.length ? `<p>${esc(UI.lowItems)}</p><ul>${lowItems.map((it) => `<li>${esc(it.text)}</li>`).join('')}</ul>` : ''}
      ${extLink(g.href, UI.readMore)}</div>` : ''}
    </li>`;
  };
  return `<section class="result">
    <h1 class="vh">${esc(UI.title)}</h1>
    <h2 tabindex="-1" class="result-title">${esc(UI.resultTitle)}</h2>
    ${saveLine()}
    <p class="lede">${esc(UI.resultLede)}</p>
    <div class="summary">${summary}</div>
    ${docs.map((d) => `<h3 class="sec">${esc(d)}</h3><ul class="profile">${rows.filter((r) => r.g.doc === d).map(row).join('')}</ul>`).join('')}
    ${bgSummary()}
    <p class="link-note">${esc(UI.linkNote)}</p>
    <div class="actions">
      <button type="button" class="btn btn-quiet btn-swap" data-act="copy"><span class="swap-a">${esc(UI.copyLink)}</span><span class="swap-b" aria-hidden="true">✓ ${esc(UI.copiedButton)}</span></button>
      <button type="button" class="btn btn-quiet" data-act="print">${esc(UI.print)}</button>
      <button type="button" class="btn btn-quiet" data-act="restart">${esc(UI.restart)}</button>
    </div>
    <p class="vh copy-live" role="status"></p>
    <div class="copy-fallback"></div>
  </section>`;
}

function render({ focus = true, notice = '' } = {}) {
  if (step < 0) app.innerHTML = intro(notice);
  else if (step < N) app.innerHTML = principle(step);
  else if (step === BG) app.innerHTML = background();
  else app.innerHTML = profile();
  app.querySelectorAll('[data-w]').forEach((el) => { el.style.width = `${el.dataset.w}%`; });
  if (focus) {
    window.scrollTo(0, 0);
    (app.querySelector('h2[tabindex]') || app.querySelector('h1'))?.focus({ preventScroll: true });
  }
  if (step === PROFILE && armed) submit(); // finishing saves; the profile is already on screen
}

function go(s) {
  step = s;
  sync(true);
  render();
}

let copyTimer;
// Copied: the button's own label says so for two seconds (both labels share one grid cell, so the
// width never jumps; the original label stays in the accessibility tree), and a hidden live region
// announces it.
async function copyLink() {
  const btn = app.querySelector('[data-act=copy]');
  const live = app.querySelector('.copy-live');
  const box = app.querySelector('.copy-fallback');
  const url = `${location.origin}${location.pathname}${fragment(PROFILE)}`;
  clearTimeout(copyTimer);
  try {
    await navigator.clipboard.writeText(url);
    box.innerHTML = '';
    btn.classList.add('is-done');
    live.textContent = '';
    setTimeout(() => { live.textContent = UI.copied; }, 50);
    copyTimer = setTimeout(() => { btn.classList.remove('is-done'); live.textContent = ''; }, 2000);
  } catch {
    // no clipboard (an insecure page, an old browser, a refused permission): show it to copy by hand
    box.innerHTML = `<label for="copy-url">${esc(UI.copyFallback)}</label><input id="copy-url" class="copy-url" type="text" readonly value="${esc(url)}">`;
    const input = box.querySelector('input');
    input.focus();
    input.select();
  }
}

app.addEventListener('change', (e) => {
  const input = e.target.closest('input');
  if (!input) return;
  armed = true;
  const q = input.closest('.bgq');
  if (q) {
    const key = q.dataset.key;
    if (q.dataset.type === 'multi') {
      // an exclusive choice ("no training", "none of these") clears the others, and the others clear it
      if (input.checked) {
        const ex = input.hasAttribute('data-exclusive');
        q.querySelectorAll('input:checked').forEach((i) => { if (i !== input && (ex || i.hasAttribute('data-exclusive'))) i.checked = false; });
      }
      const set = new Set([...q.querySelectorAll('input:checked')].map((i) => i.value));
      if (set.size) bg.set(key, set); else bg.delete(key);
    } else {
      bg.set(key, input.value);
      q.querySelector('[data-act=clear]').hidden = false;
    }
    sync();
    return;
  }
  const id = input.closest('.stmt').dataset.id;
  answers.set(id, Number(input.value));
  sync();
  const g = GROUPS[step];
  const wasOpen = app.querySelector('.why');
  if (answered(g)) {
    app.querySelectorAll('.src[hidden]').forEach((p) => { p.hidden = false; });
    if (!wasOpen) {
      // the explanation opens below the answers; a short status says so, instead of a live region
      // that would read the whole text out while the coach is still on a radio button
      app.querySelector('.reveal').innerHTML = reveal(g);
      const live = app.querySelector('.reveal-live');
      setTimeout(() => { live.textContent = UI.revealed; }, 50);
    }
  }
});

// In-page jumps (a citation to its source, the summary to a profile row) scroll without touching the
// URL hash, because the hash is the step.
const jumpTo = (id) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  el.classList.remove('hl');
  void el.offsetWidth;
  el.classList.add('hl');
};
app.addEventListener('click', (e) => {
  const jump = e.target.closest('[data-jump], a.cite');
  if (jump) {
    e.preventDefault();
    jumpTo(jump.dataset.jump ?? jump.getAttribute('href').slice(1));
    return;
  }
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const act = btn.dataset.act;
  if (act === 'start') go(0);
  else if (act === 'next') { if (step + 1 === PROFILE) armed = true; go(step + 1); }
  else if (act === 'back') go(step - 1);
  else if (act === 'print') window.print();
  else if (act === 'copy') copyLink();
  else if (act === 'save') submit();
  else if (act === 'bg') go(BG);
  else if (act === 'clear') {
    const q = btn.closest('.bgq');
    q.querySelectorAll('input').forEach((i) => { i.checked = false; });
    bg.delete(q.dataset.key);
    btn.hidden = true;
    q.querySelector('input').focus(); // the button is gone; keep focus in the question
    sync();
  } else if (act === 'restart') {
    undo = { answers, bg, save, armed };
    answers = new Map();
    bg = new Map();
    save = { state: 'idle', sent: false }; // a new response
    armed = false;
    step = -1;
    history.pushState(entry(), '', location.pathname);
    render({ notice: `<div class="notice" role="status"><p>${esc(UI.cleared)}</p><button type="button" class="btn btn-quiet" data-act="undo">${esc(UI.undo)}</button></div>` });
  } else if (act === 'undo' && undo) {
    ({ answers, bg, save, armed } = undo);
    undo = null;
    go(PROFILE);
  }
});

// Back and forward: the step comes from the entry's fragment. On our own entries the answers in
// memory win (an older entry holds an older code) and the entry is rewritten to match; with nothing in
// memory (just cleared) the fragment's answers come back. A fragment from outside (a pasted link)
// brings its own answers.
window.addEventListener('popstate', () => {
  const p = parse(location.hash);
  if (!has() || (history.state?.sa !== 1 && (p.answers.size || p.bg.size))) {
    ({ answers, bg } = p);
    // the answers come from the entry, so does whether they were sent (an entry from outside: not ours)
    if (save.state !== 'saving') save = { state: 'idle', sent: history.state?.sa === 1 && !!history.state.sent };
  }
  step = has() ? p.view : -1; // with nothing answered there is only the intro
  sync();
  render();
});

// A fresh load (a reload, a copied link, a page the browser dropped) restores what its fragment holds.
const start = parse(location.hash);
({ answers, bg } = start);
step = has() ? start.view : -1;
sync();
render({ focus: false });
