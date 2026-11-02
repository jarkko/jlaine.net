#!/usr/bin/env node
// Finnish lint for coachinglab UI and content strings. Catches errors the owner has already
// had to point out, so they never reach him again. Not a substitute for a Finnish review.
// Usage: node tools/fi-lint.mjs <file>...   (exit 1 on any hit)
import { readFileSync } from 'node:fs';

const RULES = [
  [/\b(ykkös|kakkos|kolmos|nelos|vitos|kuutos)elt[aä]\b/gi, 'paikkanumero: "ykkösestä" tai "ykköspaikalta", ei "ykköseltä" (omistaja 2026-11-02)'],
  [/\b(?:(?:ykkös|kakkos|kolmos|nelos|vitos|kuutos)en|\p{L}+:n|\$\{[^}]+\}:n|hänen|pelaajan|passarin|libero(?:n)?|hakkurin|keskipelaajan|yleispelaajan) (?:vasemmalla|oikealla)\b(?! puolella)/giu, 'sivu: "kuutosen vasemmalla puolella", ei pelkkä "kuutosen vasemmalla" (omistaja 2026-11-02)'],
  [/\b(?:vasemmalla|oikealla) ja \p{L}+n (?:vasemmalla|oikealla) puolella/giu, 'sivu: jokaiselle sivulle oma "puolella"'],
  [/\b[Kk]ierto\b(?! \(hyökkäyskuvio\))|\b[Kk]ierro(?:t|ssa|n|ksi)\b/g, 'termi: "rotaatio", ei "kierto" (omistaja 2026-11-02)'],
  [/\b[Kk]un\b[^.,]*\baloittaa\b[^.]*,\s*(?:menen|lähden|siirryn|liikun)\b/g, 'aikamuoto: tapahtuman jälkeen perfekti, "kun syöttäjä on aloittanut syötön, lähden …"'],
  [/\b(?:Se|se) (?:odottaa|ottaa|hyökkää|seisoo|menee|lähtee|pysyy|peruuttaa|siirtyy|nostaa)\b/g, 'pelaaja on "hän", ei "se" (omistaja 2026-11-02): tarkista, viittaako "se" pelaajaan'],
];

let hits = 0;
for (const file of process.argv.slice(2)) {
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    for (const [re, msg] of RULES) {
      for (const m of line.matchAll(re)) { hits++; console.log(`${file}:${i + 1}: "${m[0]}" — ${msg}`); }
    }
  });
}
if (hits) { console.log(`${hits} osumaa`); process.exit(1); }
