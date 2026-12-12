// SEAM: how the versions of a situation (the playbook, the slide 23 green set, the D9
// alternatives A–C) are presented. On hold: the owner wants research on presenting alternatives
// without confusing people before the UI is settled. Until that decision this is deliberately
// minimal: a row of toggle buttons in the coach view, the version's name in the player view.
// The judging rule stays (D10): a spot is judged only against the version being played.
import { copy, shy } from './copy.js';

/** The name of a version, for the buttons and for "Joukkueen puolustus" in a question. */
export const versionLabel = (v) => shy(copy.versions[v.kind] || copy.versions[v.id] || v.name);

/**
 * The version buttons of the coach view (one pressed at a time). `versions` from versionsOf();
 * `onPick(i)` on a change. Returns { node, set(i) }; not shown when the situation has one version.
 */
export function versionTabs(versions, onPick) {
  const h = (tag, attrs, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
    n.append(...kids);
    return n;
  };
  const btns = versions.map((v, i) => h('button', { type: 'button', class: 'ver-tab', 'data-version': v.id, 'aria-pressed': 'false', onclick: () => onPick(i) }, versionLabel(v)));
  const node = h('div', { class: 'ver-tabs', role: 'group', 'aria-label': copy.why.version }, ...btns);
  return {
    node,
    set(i) { btns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); },
  };
}
