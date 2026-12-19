// Page checks shared by tools/periaatteet-pages.mjs and its tests.
export const DRAFT = 'Luonnos kollegoille kommentoitavaksi';
export const OLD_LINKS = 'Vanhat tuloslinkit eivät enää avaa tulosta. Voit vastata uudelleen.';

/** The self-assessment page is a static link page: no script, the endpoint link, the old-links line. */
/** `analyticsSrc`: the one site-wide analytics script a page may carry (jlaine.net's Umami tag); anything else fails. */
export const linkPageProblems = (html, endpoint, analyticsSrc = null) => [
  ...(/<script\b/i.test(analyticsSrc ? html.replaceAll(new RegExp(`<script\\b[^>]*\\ssrc="${analyticsSrc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*></script>`, 'g'), '') : html) ? ['itsearviointi/index.html: sivulla ei saa olla skriptiä'] : []),
  ...(html.includes(`href="${endpoint}"`) ? [] : [`itsearviointi/index.html: linkki ${endpoint} puuttuu`]),
  ...(html.includes(OLD_LINKS) ? [] : ['itsearviointi/index.html: vanhojen tuloslinkkien rivi puuttuu']),
];

/** Every page keeps the draft line in its footer; the hub also in its lede. */
export const draftProblems = (files) => Object.entries(files).flatMap(([f, html]) => [
  ...(/<footer>[\s\S]*?<\/footer>/.exec(html)?.[0].includes(DRAFT) ? [] : [`${f}: luonnosmerkintä puuttuu alatunnisteesta`]),
  ...(f === 'index.html' && !/<p class="lede">([^<]*)</.exec(html)?.[1].includes(DRAFT) ? [`${f}: luonnosmerkintä puuttuu ingressistä`] : []),
]);
