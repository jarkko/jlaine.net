// Itsearviointi: the coach rates how often each behaviour shows in their practices, sees what the
// principle says after answering it, and gets a profile per principle at the end. Data and copy
// come from the page's #sa-data JSON (built by coachinglab/tools/periaatteet-pages.mjs); this file
// holds no Finnish. Nothing is stored, and nothing is sent unless the coach presses the send button
// (a test questionnaire, set in the generator's SITE.submit). The answers live in memory and in the URL fragment
// (#profiili-v2-3241x0…-1k.3), which never leaves the browser (the analytics tag excludes the hash). The
// fragment is kept in sync with replaceState, so a reload, back and forward, a page the browser
// dropped (as some do around the print dialog) and a copied link all bring the answers back.
const DATA = JSON.parse(document.getElementById('sa-data').textContent);
const { ui: UI, groups: GROUPS } = DATA;
const app = document.getElementById('app');
const N = GROUPS.length;
const NA = 0;
const SURVEY = DATA.survey.questions;
const SUBMIT = DATA.submit; // { endpoint, privacy } or null: then nothing is ever sent
const BG = N; // the optional background step comes after the principles
const PROFILE = N + 1;
let answers = new Map(); // statement id -> 1..4, or NA
let bg = new Map(); // background question key -> option key (single), a Set of option keys (multi) or a string (text)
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
const CURQ = new Map(SURVEY.map((q) => [q.key, { type: q.type, keys: new Set((q.options ?? []).map((o) => o.key)), max: q.maxLength }]));
// a text question with showWhen lives inside its parent question, under the option that opens it, and
// counts only while that option is chosen
const TEXTS = SURVEY.filter((q) => q.type === 'text' && q.showWhen);
const textFor = (pk, ok) => TEXTS.find((t) => t.showWhen.question === pk && t.showWhen.option === ok);
const shown = (t) => {
  if (!t.showWhen) return true;
  const v = bg.get(t.showWhen.question);
  return v instanceof Set ? v.has(t.showWhen.option) : v === t.showWhen.option;
};
const textOf = (q) => (shown(q) ? (bg.get(q.key) ?? '').trim() : '');
// text in the link: UTF-8 bytes as base64url (no dots or padding, so it fits the dot-separated list)
const b64e = (str) => btoa(String.fromCharCode(...new TextEncoder().encode(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = (tok) => { try { return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(tok.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))); } catch { return ''; } };
const viewOf = (s) => (s < 0 ? 'alku' : s < N ? String(s + 1) : s === BG ? 'taustatiedot' : 'profiili');
const encode = () => {
  const V = LINK.versions[LINK.version];
  const code = V.s.map((id) => (answers.has(id) ? String(answers.get(id)) : 'x')).join('').replace(/x+$/, '');
  const bcode = V.b.map((q) => {
    const v = bg.get(q.key);
    if (v === undefined) return '';
    if (q.type === 'text') return v && shown(SURVEY.find((x) => x.key === q.key) ?? q) ? b64e(v) : ''; // the version's entry has no showWhen
    if (q.type === 'single') return (q.options.indexOf(v) + 1).toString(36);
    return q.options.reduce((m, o, i) => (v.has(o) ? m + 2 ** i : m), 0).toString(36);
  }).join('.').replace(/\.+$/, '');
  return code || bcode ? `-v${LINK.version}-${code}${bcode ? `-${bcode}` : ''}` : '';
};
const fragment = (s) => { const a = encode(); return s < 0 && !a ? '' : `#${viewOf(s)}${a}`; };
const parse = (hash) => {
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
      if (cur && q.type === 'text' && cur.type === 'text' && tok) {
        const t = b64d(tok).slice(0, cur.max);
        if (t) gotBg.set(q.key, t);
        return;
      }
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
    <p class="privacy">${SUBMIT ? `${esc(UI.privacySend)} <a href="${esc(SUBMIT.privacy)}" target="_blank" rel="noopener">${esc(UI.privacyLink)}<span class="vh"> ${esc(UI.newTab)}</span></a>` : esc(UI.privacy)}</p>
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
      <button type="button" class="btn btn-primary" data-act="next">${esc(last ? UI.bgNext : UI.next)}</button>
    </div>
  </section>`;
}

function textField(t) {
  return `<div class="choice-more" id="more-${t.key}"${shown(t) ? '' : ' hidden'}>
      <label for="bg-${t.key}">${esc(t.label)}</label>
      <input type="text" id="bg-${t.key}" class="bg-text" data-key="${t.key}" maxlength="${t.maxLength}" autocomplete="off" value="${esc(bg.get(t.key) ?? '')}">
    </div>`;
}

function question(q) {
  if (q.type === 'text') return q.showWhen ? '' : `<div class="bgq bgq-text">${textField(q)}</div>`; // a dependent one is drawn inside its parent
  const v = bg.get(q.key);
  const multi = q.type === 'multi';
  const opts = q.options.map((o) => {
    const t = textFor(q.key, o.key);
    const checked = multi ? v?.has(o.key) : v === o.key;
    return `<label class="choice"><input type="${multi ? 'checkbox' : 'radio'}" name="bg-${q.key}" value="${esc(o.key)}"${o.exclusive ? ' data-exclusive' : ''}${t ? ` aria-controls="more-${t.key}" aria-expanded="${checked ? 'true' : 'false'}"` : ''}${checked ? ' checked' : ''}><span>${esc(o.label)}</span></label>${t ? textField(t) : ''}`;
  }).join('');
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
    <p class="progress"><span>${esc(UI.bgStep)}</span><span class="track" aria-hidden="true"><span class="fill" style="width:100%"></span></span></p>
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
  // a chosen option with its own text shows the text in its place ("Muu tilaisuus: …")
  const shownLabel = (q, o) => { const t = textFor(q.key, o.key); const x = t && textOf(t); return x ? `${t.label}: ${x}` : o.label; };
  const rows = SURVEY.filter((q) => bg.has(q.key) && !(q.type === 'text' && (q.showWhen || !textOf(q)))).map((q) => {
    const v = bg.get(q.key);
    const text = q.type === 'text' ? textOf(q) : q.type === 'multi' ? q.options.filter((o) => v.has(o.key)).map((o) => shownLabel(q, o)).join(', ') : shownLabel(q, q.options.find((o) => o.key === v) ?? { label: label(q, v) });
    return `<div><dt>${esc(q.label)}</dt><dd>${esc(text)}</dd></div>`;
  }).join('');
  return `${rows ? `<section class="bg-summary"><h3 class="sec">${esc(UI.bgTitle)}</h3><dl>${rows}</dl></section>` : ''}
    <p class="bg-edit"><button type="button" class="btn btn-quiet" data-act="bg">${esc(rows ? UI.bgEdit : UI.bgAdd)}</button></p>`;
}

// Sending (a test): only on the button, one request at a time, and the same answers only once. The
// state lives outside the markup so a re-render (back, forward, an edit) shows it unchanged.
let send = { state: 'idle', sentKey: null }; // idle | sending | error; sentKey: the payload last sent
const payload = () => {
  const out = {};
  for (const [id, v] of answers) out[id.replace(/\./g, '_')] = String(v);
  for (const q of SURVEY) {
    const v = bg.get(q.key);
    if (v === undefined) continue;
    if (q.type === 'text') { const t = textOf(q); if (t) out[q.key] = t; continue; }
    out[q.key] = q.type === 'multi' ? q.options.filter((o) => v.has(o.key)).map((o) => o.key) : v;
  }
  return out;
};
function sendBlock() {
  if (!SUBMIT) return '';
  const key = JSON.stringify(payload());
  const sent = send.state !== 'sending' && send.sentKey === key;
  const busy = send.state === 'sending';
  const status = sent ? UI.sent : send.state === 'error' ? UI.sendError : '';
  const cls = sent ? ' is-sent' : send.state === 'error' ? ' is-error' : '';
  return `<div class="send">
      <p class="send-note">${esc(UI.sendNote)} <a href="${esc(SUBMIT.privacy)}" target="_blank" rel="noopener">${esc(UI.privacyLink)}<span class="vh"> ${esc(UI.newTab)}</span></a></p>
      ${sent ? '' : `<button type="button" class="btn btn-primary" data-act="send"${busy ? ' aria-disabled="true" aria-busy="true"' : ''}>${esc(busy ? UI.sending : send.state === 'error' ? UI.sendRetry : UI.send)}</button>`}
      <p class="send-status${cls}" role="status" tabindex="-1">${esc(status)}</p>
    </div>`;
}
async function submit() {
  if (!SUBMIT || send.state === 'sending') return;
  const body = payload();
  const key = JSON.stringify(body);
  if (send.sentKey === key || !Object.keys(body).length) return;
  send = { ...send, state: 'sending' };
  // update the button and the status in place: the focused button keeps focus, and the status region
  // stays in the page so screen readers announce its new text
  const refresh = () => {
    const box = app.querySelector('.send');
    if (!box) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = sendBlock();
    const status = box.querySelector('.send-status');
    const fresh = tmp.querySelector('.send-status');
    const cur = box.querySelector('[data-act=send]');
    const next = tmp.querySelector('[data-act=send]');
    status.className = fresh.className;
    status.textContent = fresh.textContent;
    if (cur && next) {
      for (const a of ['aria-disabled', 'aria-busy']) { if (next.hasAttribute(a)) cur.setAttribute(a, 'true'); else cur.removeAttribute(a); }
      cur.textContent = next.textContent;
    } else if (cur) {
      const hadFocus = document.activeElement === cur;
      cur.remove();
      if (hadFocus) status.focus(); // the button is gone once sent; focus the confirmation
    } else if (next) status.before(next);
  };
  refresh();
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 20000);
  let ok = false;
  try {
    const res = await fetch(SUBMIT.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ answers: body }), credentials: 'omit', signal: abort.signal });
    ok = res.ok && (await res.json().catch(() => null))?.status === 'received';
  } catch { ok = false; }
  clearTimeout(timer);
  send = ok ? { state: 'idle', sentKey: key } : { ...send, state: 'error' };
  refresh();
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
    ${bgSummary()}
    ${sendBlock()}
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
  else if (step === BG) app.innerHTML = background();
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
  const url = `${location.origin}${location.pathname}${fragment(PROFILE)}`;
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

// open or close the text fields that belong to this question's options (the text itself is kept, so
// unticking by mistake loses nothing; it is sent and linked only while its option is chosen)
function showTexts(q) {
  q.querySelectorAll('.choice input[aria-controls]').forEach((i) => {
    i.setAttribute('aria-expanded', i.checked ? 'true' : 'false');
    document.getElementById(i.getAttribute('aria-controls')).hidden = !i.checked;
  });
}
app.addEventListener('input', (e) => {
  const input = e.target.closest('.bg-text');
  if (!input) return;
  const v = input.value.slice(0, CURQ.get(input.dataset.key).max);
  if (v.trim()) bg.set(input.dataset.key, v); else bg.delete(input.dataset.key);
  sync();
});
app.addEventListener('change', (e) => {
  const input = e.target.closest('input');
  if (!input || input.classList.contains('bg-text')) return;
  const q = input.closest('.bgq');
  if (q) {
    const key = q.dataset.key;
    if (q.dataset.type === 'multi') {
      // an exclusive choice ("no training", "none of these") clears the others, and the others clear it
      if (input.checked) {
        const ex = input.hasAttribute('data-exclusive');
        q.querySelectorAll('input:checked').forEach((i) => { if (i !== input && (ex || i.hasAttribute('data-exclusive'))) i.checked = false; });
      }
      const set = new Set([...q.querySelectorAll('.choice input:checked')].map((i) => i.value));
      if (set.size) bg.set(key, set); else bg.delete(key);
    } else {
      bg.set(key, input.value);
      q.querySelector('[data-act=clear]').hidden = false;
    }
    showTexts(q);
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
  else if (act === 'send') submit();
  else if (act === 'bg') go(BG);
  else if (act === 'clear') {
    const q = btn.closest('.bgq');
    q.querySelectorAll('input').forEach((i) => { i.checked = false; });
    bg.delete(q.dataset.key);
    btn.hidden = true;
    q.querySelector('input').focus(); // the button is gone; keep focus in the question
    sync();
  } else if (act === 'restart') {
    undo = { answers, bg };
    answers = new Map();
    bg = new Map();
    step = -1;
    history.pushState(OURS, '', location.pathname);
    render({ notice: `<div class="notice" role="status"><p>${esc(UI.cleared)}</p><button type="button" class="btn btn-quiet" data-act="undo">${esc(UI.undo)}</button></div>` });
  } else if (act === 'undo' && undo) {
    ({ answers, bg } = undo);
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
  if (!has() || (history.state?.sa !== 1 && (p.answers.size || p.bg.size))) ({ answers, bg } = p);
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
