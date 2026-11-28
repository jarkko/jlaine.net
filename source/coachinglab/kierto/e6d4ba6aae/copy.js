// PLACEHOLDER COPY. Every user-facing string in direction B lives here so Jarkko can
// rewrite it in one place. Written by the agent from the termbase (fi column);
// nothing here is final wording. "­" is a soft hyphen for long compounds.

const SHY = '­';
export const shy = (s) => s
  .replace(/vastaanotto(?=ryhmitys)/g, `vastaanotto${SHY}`)
  .replace(/sijoittumis(?=virhe)/g, `sijoittumis${SHY}`)
  .replace(/^(etu|taka)(?=[a-zä])/g, `$1${SHY}`)
  .replace(/yleis(?=pelaaja)/g, `yleis${SHY}`)
  .replace(/keski(?=pelaaja)/g, `keski${SHY}`)
  .replace(/Yleis(?=pelaaja)/g, `Yleis${SHY}`)
  .replace(/Keski(?=pelaaja)/g, `Keski${SHY}`)
  .replace(/Sijoittumis(?=virhe)/g, `Sijoittumis${SHY}`)
  .replace(/Vastaanotto(?=ryhmitys)/g, `Vastaanotto${SHY}`)
  .replace(/Perus(?=muodostelma)/g, `Perus${SHY}`);

import { PUT_BACK } from './directions/rule-quotes.js';
import { PLACE } from './directions/c/proto/copy.js'; // place nicknames (pelikirja: "nelonen ja vitonen")
const cap = (s) => s[0].toUpperCase() + s.slice(1);
import { RULE_SOURCE } from './directions/place-rule.js';

// PLACEHOLDER: all strings below.
export const copy = {
  appName: 'Vastaanotto',
  start: {
    title: 'Vastaanotto',
    lede: 'Kun vastustaja syöttää, joukkue sijoittuu vastaanottoon rotaation mukaan. Opi, mihin kukin sijoittuu ja miksi.',
    playerDoor: 'Mihin sijoitun?',
    playerDoorSub: 'Napauta kohtaa, johon sijoitut, kun vastustaja syöttää. Näet heti, onko sijoittuminen sallittu.',
    playerDoorCta: 'Pelaa',
    coachDoor: 'Miksi tässä?',
    coachDoorSub: 'Pelaajien sijoittuminen ja perustelut LP Kangasalan pelikirjasta (Outi Schutskoff). Vedä pelaajaa, niin näet, missä kohdassa tulee sijoittumisvirhe.',
    coachDoorCta: 'Avaa',
    about: 'Säännöt ja lähteet',
  },
  roles: {
    passari: 'Passari', hakkuri: 'Hakkuri', keskipelaaja: 'Keskipelaaja', yleispelaaja: 'Yleispelaaja', libero: 'Libero',
  },
  roleLetter: { passari: 'P', hakkuri: 'H', keskipelaaja: 'K', yleispelaaja: 'Y', libero: 'L' },
  rotationName: (n) => `Passari ${n}\u2011paikalla`,
  place: (n) => `Paikka ${n}`,
  back: 'Alkuun',
  why: {
    title: 'Miksi tässä?',
    hint: 'Napauta pelaajaa, niin näet, miksi hän sijoittuu siihen. Vedä pelaajaa, niin näet, missä kohdassa tulee sijoittumisvirhe.',
    prev: 'Edellinen rotaatio',
    next: 'Seuraava rotaatio',
    reset: 'Palauta paikat',
    receivers: 'Vastaanottajat',
    receiver: 'Vastaanottaja',
    notReceiver: 'Muut',
    receiverInline: 'vastaanottaja',
    notReceiverInline: 'ei vastaanota',
    rules: 'Säännöt',
    backUp: 'Takaisin',
    legalMoved: 'Sallittu',
    ruleSource: RULE_SOURCE,
    illegal: 'Sijoittumisvirhe',
    offCourt: 'Kentän ulkopuolella',
    offCourtLine: PUT_BACK,
    level: 'Samassa linjassa',
    levelLine: (a, b) => `${cap(PLACE[a].nom)} ja ${PLACE[b].nom} ovat samassa linjassa. Se on sallittua.`,
    rule: 'Sääntö',
    // Formation switch: the column headings of pelikirja.md §4's tables, verbatim (not placeholders).
    // The alternative's own sentence is quoted from the engine data (2018 slide text), never written here.
    modeBase: 'Perusmuodostelma',
    modeAlt: 'Vaihtoehto',
    altSource: (slide) => `LP Kangasalan pelikirja (Outi Schutskoff, 2018), dia ${slide}`,
    ownerAltSource: 'Uudet säännöt sallivat tämän: sijoittuminen tarkistetaan vain, kunnes syöttäjä aloittaa syötön (SM 2026–27 §16.5.3).',
  },
  // How the overlap check's result is said. Built from the engine's structured fields, not its English text.
  fault: {
    frontBack: (back, front) => `${cap(PLACE[back].nom)} on ${PLACE[front].par} lähempänä verkkoa.`,
    leftRight: (left, right) => `${cap(PLACE[right].nom)} on ${PLACE[left].gen} vasemmalla puolella.`,
    youFrontBack: (front) => `Olet ${PLACE[front].par} lähempänä verkkoa.`,
    youBackFront: (back) => `${cap(PLACE[back].nom)} on sinua lähempänä verkkoa.`,
    youLeftOf: (left) => `Olet ${PLACE[left].gen} vasemmalla puolella.`,
    youRightOf: (right) => `Olet ${PLACE[right].gen} oikealla puolella.`,
  },
  // Rule text: verbatim quotes in ./directions/rule-quotes.js, shown with their citation. Never written here.
  stand: {
    title: 'Mihin sijoitun?',
    pickRole: 'Valitse roolisi',
    pickRoleSub: 'Kuusi kysymystä, yksi jokaisesta rotaatiosta.',
    prompt: 'Mihin sijoitut?',
    you: (label) => `Sinä: ${label}`,
    // the asked player by role, never by place (owner): etu-/taka- only for passari and yleispelaaja
    // (etu- in places 4, 3, 2; taka- in 5, 6, 1); keskipelaaja, hakkuri and libero without a prefix
    rowRole: (role, place) => (['passari', 'yleispelaaja'].includes(role) ? `${[2, 3, 4].includes(place) ? 'etu' : 'taka'}${role}` : role),
    tapHint: 'Napauta kohtaa, johon sijoitut, kun vastustaja syöttää.',
    legal: 'Sallittu',
    illegal: 'Sijoittumisvirhe',
    exampleLine: (slide) => `Katkoviiva näyttää esimerkkipaikan LP Kangasalan pelikirjasta (Outi Schutskoff, 2018${slide ? `, dia ${slide}` : ''}).`,
    next: 'Seuraava',
    finish: 'Katso tulos',
    quit: 'Lopeta',
    question: (i, n) => `Kysymys ${i}/${n}`,
    done: 'Tulos',
    again: 'Pelaa uudestaan',
    changeRole: 'Vaihda roolia',
    tally: { legal: 'sallittu', illegal: 'virhe' },
  },
  about: {
    title: 'Säännöt ja lähteet',
    lead: 'Sovellus tarkistaa paikat sääntöjen 7.4.3 ja §16.5.3 mukaan.',
    body: [
      'Pelaajien paikat on arvioitu LP Kangasalan pelikirjan (Outi Schutskoff, 2018) kuvista (diat 11–16). Puhekuplat perustuvat sääntöön 7.4.3 ja pelikirjaan. Lainaukset ovat pelikirjan luvusta 4.',
      'Sovellus ei tallenna sinusta mitään, eikä tiliä tarvita. Sivujen käyttökerrat lasketaan nimettömästi ilman evästeitä.',
    ],
    close: 'Sulje',
  },
};

// Player reasons (M7) are not placeholder copy: they are verbatim pelikirja §4 quotes
// in ./directions/pelikirja-s4.js, or a visible empty slot.
