// SEAM: how the versions of a situation (the playbook, the slide 23 green set, the D9
// alternatives A–C) are presented. On hold (coordinator, 2026-12-09): the owner wants research on
// presenting alternatives without confusing people before the UI is settled. Until that decision
// this is deliberately minimal: plain tabs in the coach view, the version's name in the player
// view. The judging rule stays (D10): a spot is judged only against the version being played.
import { copy, shy } from './copy.js';

/** The name of a version, for tabs and for "Joukkueen puolustus" in a question. */
export const versionLabel = (v) => shy(copy.versions[v.kind] || copy.versions[v.id] || v.name);

/**
 * The version tabs of the coach view. `versions` from versionsOf(); `onPick(i)` on a change.
 * Returns { node, set(i) }; hidden when the situation has one version.
 */
export function versionTabs(versions, onPick) {
  const h = (tag, attrs, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
    n.append(...kids);
    return n;
  };
  const tabs = versions.map((v, i) => h('button', { type: 'button', role: 'tab', class: 'ver-tab', 'data-version': v.id, 'aria-selected': 'false', tabindex: '-1', onclick: () => onPick(i) }, versionLabel(v)));
  const node = h('div', { class: 'ver-tabs', role: 'tablist', 'aria-label': copy.why.version }, ...tabs);
  node.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const i = (tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true') + d + tabs.length) % tabs.length;
    onPick(i); tabs[i].focus();
  });
  return {
    node,
    set(i) { tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; }); },
  };
}
