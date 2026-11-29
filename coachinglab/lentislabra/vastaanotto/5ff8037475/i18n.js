// The interface language. Every screen reads its strings through the live bindings below
// (`copy`, `shy`, `RULE`), which setLang() swaps when the route's language changes, so a language
// switch re-renders in place without a reload. Nothing is stored: the language is only in the URL.
import { copy as fi, shy as fiShy } from './copy.js';
import { copy as en, shy as enShy } from './copy-en.js';
import { copy as sv, shy as svShy } from './copy-sv.js';
import { RULE as RULE_FI } from './directions/rule-quotes.js';
import { RULE as RULE_EN } from './directions/rule-quotes-en.js';
import { RULE as RULE_SV } from './directions/rule-quotes-sv.js';
import { LANGS, DEFAULT_LANG } from './route-path.js';

export { LANGS, DEFAULT_LANG };
export const PACKS = {
  fi: { copy: fi, shy: fiShy, RULE: RULE_FI },
  en: { copy: en, shy: enShy, RULE: RULE_EN },
  sv: { copy: sv, shy: svShy, RULE: RULE_SV },
};

export let lang = DEFAULT_LANG;
export let copy = fi;
export let shy = fiShy;
export let RULE = RULE_FI;

export function setLang(l) {
  const p = PACKS[l] ? l : DEFAULT_LANG;
  lang = p; ({ copy, shy, RULE } = PACKS[p]);
  if (typeof document !== 'undefined') document.documentElement.lang = p;
}

/** A Finnish text from data (speech bubbles, the owner's formation) in the interface language. */
export const fromFi = (t) => (copy.fromFi ? copy.fromFi.lines[t] ?? t : t);
/** A verbatim playbook quote: the Finnish original, or its translation (shown labelled as one). */
export const playbookQuote = (t) => (copy.fromFi ? copy.fromFi.playbook[t] ?? t : t);
