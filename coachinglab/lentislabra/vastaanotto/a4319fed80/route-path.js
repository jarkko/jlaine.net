// The language part of a route, kept apart from the router (app.js) so Node can test it
// (scripts/test-i18n.mjs). Finnish, the default, has no prefix, so every old link keeps working:
// miksi/P1 is Finnish, en/miksi/P1 English, sv/miksi/P1 Swedish. The route words (miksi, missa,
// kokoa, tulos) and the rotation ids (P1–P6) are the same in every language.

export const LANGS = ['fi', 'en', 'sv'];
export const DEFAULT_LANG = 'fi';

/** A route ('en/miksi/P1', 'kokoa/P3/') as its language and the rest of its parts. */
export function splitLang(route) {
  const parts = route.split('/').filter(Boolean);
  const lang = parts[0] !== DEFAULT_LANG && LANGS.includes(parts[0]) ? parts.shift() : DEFAULT_LANG;
  return { lang, parts };
}

/** The route with its language prefix: none for Finnish ('' is the start page). */
export const withLang = (lang, route) => (lang === DEFAULT_LANG || !LANGS.includes(lang) ? route : route ? `${lang}/${route}` : lang);
