// Itsearviointi: the coach rates how often each behaviour shows in their practices, sees what the
// principle says after answering it, and gets a profile per principle at the end. Data and copy
// come from the page's #sa-data JSON (built by coachinglab/tools/periaatteet-pages.mjs); this file
// holds no Finnish. Nothing is stored or sent: the answers live in memory and in the URL fragment
// (#profiili-v1-3241x0…), which never leaves the browser (the analytics tag excludes the hash). The
// fragment is kept in sync with replaceState, so a reload, back and forward, a page the browser
// dropped (as some do around the print dialog) and a copied link all bring the answers back.
const DATA = JSON.parse(document.getElementById('sa-data').textContent);
const { ui: UI, groups: GROUPS } = DATA;
const app = document.getElementById('app');
const N = GROUPS.length;
const NA = 0;
let answers = new Map(); // statement id -> 1..4, or NA
let undoAnswers = null;
let step = -1; // -1 intro, 0..N-1 a principle, N the profile
// Result link: one character per statement in the order of a frozen, versioned list (1–4, 0 = not for
// me, x = unanswered). An old link decodes with its own version's list: answers to removed statements
// are dropped, new statements stay unanswered.
const LINK = DATA.link;
const CURRENT = new Set(GROUPS.flatMap((g) => g.items.map((it) => it.id)));
const viewOf = (s) => (s < 0 ? 'alku' : s < N ? String(s + 1) : 'profiili');
const encode = () => {
  const code = LINK.versions[LINK.version].map((id) => (answers.has(id) ? String(answers.get(id)) : 'x')).join('').replace(/x+$/, '');
  return code ? `-v${LINK.version}-${code}` : '';
};
const fragment = (s) => { const a = encode(); return s < 0 && !a ? '' : `#${viewOf(s)}${a}`; };
const parse = (hash) => {
  const m = /^#?([a-z0-9]+)(?:-v(\d+)-([0-4x]*))?$/.exec(hash);
  const got = new Map();
  if (!m) return { view: -1, answers: got };
  const [, view, ver, code = ''] = m;
  const ids = ver ? LINK.versions[ver] : null;
  if (ids) [...code].forEach((c, i) => { if (c !== 'x' && CURRENT.has(ids[i])) got.set(ids[i], Number(c)); });
  const n = Number(view);
  return { view: view === 'profiili' ? N : Number.isInteger(n) && n >= 1 && n <= N ? n - 1 : -1, answers: got };
};
// Our own history entries carry a marker (no answers in it), so a fragment that comes from outside (a
// pasted link in an open tab) can be told from one of our older entries.
const OURS = { sa: 1 };
const sync = (push = false) => history[push ? 'pushState' : 'replaceState'](OURS, '', `${location.pathname}${fragment(step)}`);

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
    <p class="privacy">${esc(UI.privacy)}</p>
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
    <p class="progress"><span>${esc(fill(UI.stepOf, { i: i + 1, n: N }))}</span><span class="track" aria-hidden="true"><span class="fill" style="width:${((i + 1) / N) * 100}%"></span></span></p>
    <p class="step-doc">${esc(g.doc)}</p>
    <h2 tabindex="-1">${esc(g.label)}</h2>
    ${g.motto ? `<p class="motto">${esc(g.motto)}</p>` : ''}
    <p class="q">${esc(UI.question)}</p>
    ${g.items.map(statement).join('')}
    <div class="reveal" aria-live="polite">${reveal(g)}</div>
    <div class="step-nav">
      <button type="button" class="btn btn-quiet" data-act="back">${esc(UI.back)}</button>
      <button type="button" class="btn btn-primary" data-act="next">${esc(last ? UI.finish : UI.next)}</button>
    </div>
  </section>`;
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
      <div class="meter" role="img" aria-label="${esc(band)}"><i style="width:${width}%"></i></div>
      ${s?.low ? `<p class="tag">${esc(UI.lowTag)}</p>
      <div class="low-items">${lowItems.length ? `<p>${esc(UI.lowItems)}</p><ul>${lowItems.map((it) => `<li>${esc(it.text)}</li>`).join('')}</ul>` : ''}
      ${extLink(g.href, UI.readMore)}</div>` : ''}
    </li>`;
  };
  return `<section class="result">
    <h1 class="vh">${esc(UI.title)}</h1>
    <h2 tabindex="-1" class="result-title">${esc(UI.resultTitle)}</h2>
    <p class="lede">${esc(UI.resultLede)}</p>
    <div class="summary">${summary}</div>
    ${docs.map((d) => `<h3 class="sec">${esc(d)}</h3><ul class="profile">${rows.filter((r) => r.g.doc === d).map(row).join('')}</ul>`).join('')}
    <p class="link-note">${esc(UI.linkNote)}</p>
    <div class="actions">
      <button type="button" class="btn btn-quiet" data-act="copy">${esc(UI.copyLink)}</button>
      <button type="button" class="btn btn-quiet" data-act="print">${esc(UI.print)}</button>
      <button type="button" class="btn btn-quiet" data-act="restart">${esc(UI.restart)}</button>
    </div>
    <div class="copy-status" role="status"></div>
  </section>`;
}

function render({ focus = true, notice = '' } = {}) {
  if (step < 0) app.innerHTML = intro(notice);
  else if (step < N) app.innerHTML = principle(step);
  else app.innerHTML = profile();
  if (focus) {
    window.scrollTo(0, 0);
    (app.querySelector('h2[tabindex]') || app.querySelector('h1'))?.focus({ preventScroll: true });
  }
}

function go(s) {
  step = s;
  sync(true);
  render();
}

let copyTimer;
async function copyLink() {
  const box = app.querySelector('.copy-status');
  const url = `${location.origin}${location.pathname}${fragment(N)}`;
  clearTimeout(copyTimer);
  try {
    await navigator.clipboard.writeText(url);
    box.innerHTML = `<p>${esc(UI.copied)}</p>`;
    copyTimer = setTimeout(() => { box.innerHTML = ''; }, 4000);
  } catch {
    // no clipboard (an insecure page, an old browser, a refused permission): show it to copy by hand
    box.innerHTML = `<label for="copy-url">${esc(UI.copyFallback)}</label><input id="copy-url" class="copy-url" type="text" readonly value="${esc(url)}">`;
    const input = box.querySelector('input');
    input.focus();
    input.select();
  }
}

app.addEventListener('change', (e) => {
  const input = e.target.closest('input[type=radio]');
  if (!input) return;
  const id = input.closest('.stmt').dataset.id;
  answers.set(id, Number(input.value));
  sync();
  const g = GROUPS[step];
  const wasOpen = app.querySelector('.why');
  if (answered(g)) {
    app.querySelectorAll('.src[hidden]').forEach((p) => { p.hidden = false; });
    if (!wasOpen) app.querySelector('.reveal').innerHTML = reveal(g);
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
  else if (act === 'next') go(step + 1);
  else if (act === 'back') go(step - 1);
  else if (act === 'print') window.print();
  else if (act === 'copy') copyLink();
  else if (act === 'restart') {
    undoAnswers = answers;
    answers = new Map();
    step = -1;
    history.pushState(OURS, '', location.pathname);
    render({ notice: `<div class="notice" role="status"><p>${esc(UI.cleared)}</p><button type="button" class="btn btn-quiet" data-act="undo">${esc(UI.undo)}</button></div>` });
  } else if (act === 'undo' && undoAnswers) {
    answers = undoAnswers;
    undoAnswers = null;
    go(N);
  }
});

// Back and forward: the step comes from the entry's fragment. On our own entries the answers in
// memory win (an older entry holds an older code) and the entry is rewritten to match; with nothing in
// memory (just cleared) the fragment's answers come back. A fragment from outside (a pasted link)
// brings its own answers.
window.addEventListener('popstate', () => {
  const p = parse(location.hash);
  if (!answers.size || (history.state?.sa !== 1 && p.answers.size)) answers = p.answers;
  step = answers.size ? p.view : -1; // with nothing answered there is only the intro
  sync();
  render();
});

// A fresh load (a reload, a copied link, a page the browser dropped) restores what its fragment holds.
const start = parse(location.hash);
answers = start.answers;
step = answers.size ? start.view : -1;
sync();
render({ focus: false });
