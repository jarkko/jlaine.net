// Swedish rule quotes for direction B, the same keys as rule-quotes.js (Finnish).
//
// Every text is a VERBATIM quote, copied exactly, as listed in
// ~/Sites/jlaine.net/coachinglab/playbook/research/rules-en-sv.md; scripts/test-i18n.mjs checks
// them against that file. Never paraphrased or translated by us.
//
// - feet, 7.4.3.1, 7.4.3.2: Svensk Volleyboll, "Spelregler Volleyboll 2025-28", p. 24
//   https://volleyboll.se/download/18.53227dde19d24de7c344e52b/1774624545261/Regelbok%202025-28.pdf
// - moment, inCourt: "Regelkommentarer 2026-27 – Gäller från 12 oktober", section 2, p. 2
//   https://volleyboll.se/download/18.3c713ca71a0fb5d8ac073f36/1791196115378/Regelkommentarer%202026-27%20-%20G%C3%A4ller%20fr%C3%A5n%2012%20oktober.pdf

export const RULE = {
  feet: {
    text: 'Spelarnas positioner är bestämda och kontrolleras med hjälp av fötternas kontakt med golvet (sista kontakt med golvet bestämmer spelarnas position) på följande sätt:',
    cite: 'Spelregler Volleyboll 2025-28, 7.4.3',
  },
  '7.4.3.1': {
    text: 'Varje baklinjespelare måste vara i linje med eller ha åtminstone en del av en fot längre från mittlinjen än den främre foten hos motsvarande framlinjespelare.',
    cite: 'Spelregler Volleyboll 2025-28, 7.4.3.1',
  },
  '7.4.3.2': {
    text: 'Varje höger- (vänster-) spelare måste vara i linje med eller ha åtminstone en del av en fot närmare höger (vänster) sidlinje än fötterna längst från höger (vänster) sidlinje hos de andra spelarna i denna rad (framlinje/baklinje).',
    cite: 'Spelregler Volleyboll 2025-28, 7.4.3.2',
  },
  moment: {
    text: 'Mottagande lag måste stå i rätt rotationsordning när domaren blåser till serve, men får förflytta sig när servaren börjar sin serverörelse (börjar röra armen för uppkast eller börjar rörelse för ansats till serve).',
    cite: 'Regelkommentarer 2026-27, avsnitt 2',
  },
  inCourt: {
    text: 'Spelare måste befinna sig på spelplanen fram till servetillslaget.',
    cite: 'Regelkommentarer 2026-27, avsnitt 2',
  },
};
