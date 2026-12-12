// The versions of a situation as tabs (D11, plan-defence-alternatives.md): the playbook's version
// first, every tab named by what the team plays, never by its source. The libero at 6 (D9 C) is a
// team setting, not a tab. A spot is judged only against the version being played (D10).
import { copy, shy } from './copy.js';

/** The name of a version (D11): what the team plays, in the playbook's own words. */
export const versionLabel = (v) => shy(copy.versions[v.id] || '');
/** The tabs of a situation: every version but the libero setting (D9 C). */
export const tabVersions = (all) => all.filter((v) => v.kind !== 'C');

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
