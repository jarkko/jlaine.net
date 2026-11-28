// PLACEHOLDER COPY. Every user-facing string in direction C lives here, written by
// the agent for Jarkko to rewrite. Nothing outside this file is shown to a person.

/** Place nicknames as players say them (pelikirja: "nelonen ja vitonen"). */
export const PLACE = {
  1: { nom: 'ykkönen', gen: 'ykkösen', par: 'ykköstä' },
  2: { nom: 'kakkonen', gen: 'kakkosen', par: 'kakkosta' },
  3: { nom: 'kolmonen', gen: 'kolmosen', par: 'kolmosta' },
  4: { nom: 'nelonen', gen: 'nelosen', par: 'nelosta' },
  5: { nom: 'vitonen', gen: 'vitosen', par: 'vitosta' },
  6: { nom: 'kuutonen', gen: 'kuutosen', par: 'kuutosta' },
};

import { PUT_BACK } from '../../rule-quotes.js';
import { RULE_SOURCE } from '../../place-rule.js';

const cap = (s) => s[0].toUpperCase() + s.slice(1);

export const copy = {
  appName: 'Vastaanotto',
  start: {
    title: 'Vastaanotto',
    lead: 'Kuusi rotaatiota ja pelaajien perustelut pelikirjasta.',
    whyTitle: 'Miksi tässä?',
    whyText: 'Valmentajalle. Napauta pelaajaa, niin näet syyn. Vedä pelaajaa ja kokeile sääntöä.',
    standTitle: 'Mihin sijoitun?',
    standText: 'Pelaajalle. Valitse roolisi. Napauta kuudessa rotaatiossa kohtaa, johon sijoitut.',
    about: 'Tarkistus: säännöt 7.4.3 ja §16.5.3. Paikat on mitattu pelikirjan 2018 kuvista (diat 11–16), perustelut ovat lainauksia pelikirjan luvusta 4. Mitään ei tallenneta.',
  },
  back: 'Alkuun',
  roles: {
    passari: 'passari', hakkuri: 'hakkuri', keskipelaaja: 'keskipelaaja',
    yleispelaaja: 'yleispelaaja', libero: 'libero',
  },
  roleLetter: { passari: 'P', hakkuri: 'H', keskipelaaja: 'K', yleispelaaja: 'Y', libero: 'L' },
  rotationName: (place) => `Passari ${place}-paikalla`,
  prevRotation: 'Edellinen rotaatio',
  nextRotation: 'Seuraava rotaatio',
  why: {
    title: 'Miksi tässä?',
    idleHead: 'Napauta pelaajaa',
    idleText: 'Napauta pelaajaa, niin näet, miksi hän sijoittuu siihen. Vedä pelaajaa, niin näet, missä kohdassa tulee sijoittumisvirhe.',
    reset: 'Palauta muodostelma',
    receiver: 'vastaanottaja',
    legalHead: 'Sallittu',
    levelHead: 'Samassa linjassa',
    levelText: 'Samassa linjassa oleminen on sallittua.',
    faultHead: 'Sijoittumisvirhe',
    offCourt: PUT_BACK,
    legalText: 'Sijoittuminen on sallittu.',
    ruleSource: RULE_SOURCE,
    ruleOpen: 'Sääntö',
    keyRef: 'Pari tai rivi, johon pelaajaa verrataan',
    keyLive: 'Ratkaiseva pari',
    keyLevel: 'Samassa linjassa: sallittu',
    keyBad: 'Sijoittumisvirhe',
    // Formation switch: the column headings of pelikirja.md §4's tables, verbatim (not placeholders).
    // The alternative's own sentence is quoted from the engine data (2018 slide text), never written here.
    modeBase: 'Perusmuodostelma',
    modeAlt: 'Vaihtoehto',
    altSource: (slide) => `Pelikirja 2018, dia ${slide}`,
    // Rule text: verbatim quotes in ../../rule-quotes.js, shown with their citation. Never written here.
  },
  stand: {
    title: 'Mihin sijoitun?',
    chooseHead: 'Mikä on roolisi?',
    chooseText: 'Kuusi kysymystä eri rotaatioista. Napauta kohtaa, johon sijoitut.',
    you: 'Sinä',
    // The question never names the place (owner, 2026-11-02). Row prefix only where it
    // carries meaning: passari and yleispelaaja (front = 4, 3, 2; back = 5, 6, 1).
    youAre: (role, place) => cap(['passari', 'yleispelaaja'].includes(role) ? `${[2, 3, 4].includes(place) ? 'etu' : 'taka'}${role}` : role),
    tapHint: 'Napauta kohtaa, johon sijoitut',
    next: 'Seuraava',
    finish: 'Katso tulos',
    legalHead: 'Sallittu',
    faultHead: 'Sijoittumisvirhe',
    exampleLine: (slide) => `Esimerkki: paikka pelikirjan 2018 kuvassa (dia ${slide}).`,
    resultHead: (legal, illegal) => `Sallittu ${legal}, sijoittumisvirhe ${illegal}`,
    resultText: 'Rotaatiot tulivat satunnaisessa järjestyksessä. Uudella kierroksella ne arvotaan uudelleen.',
    again: 'Uusi kierros',
    changeRole: 'Vaihda roolia',
    quit: 'Lopeta kierros',
    progress: (i) => `Kysymys ${i}/6`,
    verdictShort: { legal: 'Sallittu', illegal: 'Virhe' },
  },
  // Violations. `who` is the place of the player it is said about; `you` = the hidden player.
  fault: {
    frontBack: (back, front) => `${cap(PLACE[back].nom)} on ${PLACE[front].par} lähempänä verkkoa.`,
    frontBackYouBack: (front) => `Olet ${PLACE[front].par} lähempänä verkkoa.`,
    frontBackYouFront: (back) => `Olet ${PLACE[back].par} kauempana verkosta.`,
    row: (right, left) => `${cap(PLACE[right].nom)} on ${PLACE[left].gen} vasemmalla puolella.`,
    rowYouRight: (left) => `Olet ${PLACE[left].gen} vasemmalla puolella.`,
    rowYouLeft: (right) => `Olet ${PLACE[right].gen} oikealla puolella.`,
    pairNote: (f, b) => `Vastaavat pelaajat ${f} ja ${b}`,
    rowNote: (a, b) => `Sama rivi, ${a} ja ${b}`,
  },
};

// Player reasons (M7) are not placeholder copy: they are verbatim pelikirja §4 quotes
// in ../../pelikirja-s4.js, or a visible empty slot.
