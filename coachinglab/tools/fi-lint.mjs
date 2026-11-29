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
  [/, tai samassa linjassa\b/g, 'vaikutusala: anna jokaiselle vertailulle oma "tai samassa linjassa", ei pilkkua ennen tai-sanaa'],
  [/\b(?:on|ovat|olen|olet|olemme) (?:oikealla|vasemmalla)(?=[.,;:]|$)/g, 'sivu ilman viitekohtaa: kenen oikealla tai vasemmalla puolella?'],
  [/\blähesty\p{L}* (?:\p{L}+ )?hyökkäy(?:stä|ksen|s)\b/gu, 'käännöslaina: "lähestyy hyökkäystä" → "tulee hyökkäykseen"'],
  [/\b\d+(?:,\d+)? metrissä\b/g, 'etäisyys ilman viitekohtaa: "noin viiden metrin päässä verkosta"'],
  [/\bett(?:ei|en|et|emme|ette|eivät)\b[^.]*?, (?:ehtii|ehdin|pääsee|pääsen|saa|saan)\b/g, 'kielto ulottuu rinnasteisiin verbeihin: "että olen poissa X:n tieltä, ehdin …"'],
  [/\bpääs\p{L}* (?:\p{L}+ )?vauhtiin\b/gu, 'idiomi: "saa hyvän vauhdin hyökkäykseen"'],
  [/\bpassarin paikal(?:le|la|ta)\b/g, 'termi: "passarin kotipesä" tai "passarin koti" (sanasto setter_target)'],
  [/(?<!passarin )\bkotipes\w*/gi, 'yksinään "kotipesä" on outo (omistaja 2026-11-04): "passarin kotipesä" tai "passarin koti"'],
  [/^\p{Lu}\p{L}+ \p{L}+: näet\b/gmu, 'englannin kaava "Tap X: you see": "Napauta pelaajaa, niin näet …"'],
  [/\bja näe\b/g, 'käännöslaina "and see": "…, niin näet …"'],
  [/sääntö katkeaa/g, 'käännöslaina: sääntö ei katkea; "milloin tulee sijoittumisvirhe"'],
  [/\btämän (?:vasemmalla|oikealla)\b|hänen [^.]*\btämän\b/gu, 'pronominiketju: toista nimi, "X:n vasemmalla puolella"'],
  [/\b5 ?[-–] ?1\b(?!\.js|')/g, '"5–1" ei ole suomalaisessa käytössä (omistaja 2026-11-04): "Vastaanotto", "kaikki kuusi rotaatiota"'],
  [/\b(?:[Ss]yöttöön asti|[Ss]yöttöhetkellä|lyöntihetk\w*)/g, 'vanha sääntö (omistaja 2026-11-04): vastaanottava joukkue sijoittuu oikein, "kunnes syöttäjä aloittaa syötön" (SM 2026–27 §16.5.3)'],
  [/\b[Oo]t(?:an|at|taa|amme) syötön vastaan\b/g, '"vastaanotan syötön" (omistaja 2026-11-04)'],
  [/\bsekaisin\b/g, '"sekaisin" = sotkussa; "eri rotaatioista" tai "satunnaisessa järjestyksessä"'],
  [/\bnäet \w+ tulos\b/g, 'objekti: "näet tarkistuksen tuloksen" (omistaja 2026-11-28)'],
  [/\b[Vv]alitse, kumpi\b/g, '"kumpi" ilman vaihtoehtoja: sano ne, "Oletko pelaaja vai valmentaja?" (omistaja 2026-11-28)'],
  [/\b[Nn]apauta paikkasi\b/g, 'epäselvä: "Napauta kentällä kohtaa, jossa seisot." (omistaja 2026-11-28)'],
  [/\b[Nn]apauta\w*\b(?: [\wäöÄÖ]+)? (?:kohta|paikka|pelaaja|kenttä|nappi|painike)\b/g, 'napauttaa + partitiivi: "napauta kohtaa / pelaajaa / kenttää" (omistaja 2026-11-28)'],
  [/\b[Nn]apaut\w* (?:ensin )?(?:pelaajaa ja sitten )?kenttää/g, 'epämääräinen: "napauta kohtaa, johon pelaaja sijoittuu", ei "napauta kenttää" (omistaja 2026-11-28)'],
  [/\b[Tt]ulossa:|\b[Ll]isää (?:on )?tulossa\b/g, 'ei "tulossa"-lupauksia: näytä vain se, mikä on valmis (omistaja 2026-11-29)'],
  [/, alkuun \w+\.?/g, 'verbitön töksähdys ("Lentopallon työkalut, alkuun vastaanotto"): kirjoita kokonainen lause (omistaja 2026-11-29)'],
  [/\b[Ll]ait(?:to|on|toa|ot)\b/g, 'termi: setting on "passaus" / "passi", ei "laitto" (omistaja 2026-11-29)'],
  [/\bpassaus \/ (?:Volleyball — )?passing\b/gi, 'termi: passing = "vastaanotto" / "nosto"; "passaus" on setting (omistaja 2026-11-29)'],
  [/\b[Tt]äällä opit\b/g, 'käännöslaina "Here you\'ll learn": "Opi, …" (omistaja 2026-11-28)'],
  [/\b[Kk]aikki kuusi rotaatiota\b/g, 'täyte: tietysti kaikki kuusi; sano, mitä sovellus tekee (omistaja 2026-11-28)'],
  [/\bOletko (?:tänään )?pelaaja vai valmentaja\b/g, 'turha: molemmat ovet ovat kaikille (omistaja 2026-11-28)'],
  [/\b[Ee]i ota syöttöä\b/g, '"Ei ota syöttöä" (omistaja 2026-11-28): "ei vastaanota" tai "Muut"'],
  [/\b(?:[Ss]eiso[nt]|seisoo|[Ss]eisot)\b/g, 'puhu sijoittumisesta, ei seisomisesta (omistaja 2026-11-28): "mihin sijoitun"'],
  [/kierros arpoo/g, 'toimijaksi kierros: "Uudella kierroksella järjestys arvotaan uudelleen."'],
  [/Vaihda rooli\b/g, '"Vaihda roolia"'],
  [/\$\{[^}]+\} \p{L}+(?:tta|ttä|ta|tä)\b(?!\p{L})/gu, 'numero + partitiivi rikkoutuu luvulla 1: "Sallittu ${n}"'],
  [/\b[Ll]aillis|\b[Ll]aillinen/g, 'termi: "sallittu"'],
  [/[`'"]\$\{\w+\} (?:on|ja|ovat)\b/g, 'virke alkaa numerolla: käytä paikan nimeä ("Kolmonen on …")'],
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
