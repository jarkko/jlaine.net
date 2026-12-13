// Every user-facing string of the defence tool. Finnish only in this slice; nothing here is final
// wording. The slide quotes (reasons) are not here:
// they come verbatim from lib/data/defence-reasons.js (model.md M16).

const SHY = '­';
/** Soft hyphens in the long compounds, so they break on a phone at the largest text size. */
export const shy = (s) => s
  .replace(/(yleis|keski)(?=pelaaja)/gi, `$1${SHY}`)
  .replace(/(Perimetri|perimetri)(?=puolustus)/g, `$1${SHY}`)
  .replace(/(Takakenttä|takakenttä)(?=hyökkäys)/g, `$1${SHY}`)
  .replace(/^(etu|taka)(?=[a-zä])/g, `$1${SHY}`);

// The part's name inside the Lentislabra hub (owner 2026-12-12, as the receive tool is
// "Vastaanotto"): one key, used for the start title, the window title and every page <title>.
export const APP_NAME = 'Puolustus';

const PLACE_STEM = { 1: 'ykkös', 2: 'kakkos', 3: 'kolmos', 4: 'nelos', 5: 'vitos', 6: 'kuutos' };
/** "ykköspaikka", "ykköspaikalla", "ykköspaikalta" (never "ykköseltä"). */
export const placeWord = {
  nom: (n) => `${PLACE_STEM[n]}paikka`,
  ade: (n) => `${PLACE_STEM[n]}paikalla`,
  ela: (n) => `${PLACE_STEM[n]}paikalta`,
};
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const SOURCE = 'LP Kangasalan pelikirja (Outi Schutskoff, 2018)';

export const copy = {
  appName: APP_NAME, // the part's name inside Lentislabra (owner 2026-12-12)
  hub: 'Lentislabra', // the hub one level up (owner's name)
  source: (slide) => `${SOURCE}, dia ${slide}`,
  start: {
    lede: 'Kun vastustaja hyökkää, jokaisella pelaajalla on oma puolustuspaikkansa. Opi, mikä paikka kuuluu kenellekin ja miksi.',
    coachDoor: 'Miksi tässä?',
    coachDoorSub: `Puolustuspaikat ja perustelut: ${SOURCE}. Napauta pelaajaa, niin näet, miksi hän on siinä.`,
    coachDoorCta: 'Avaa',
    playerDoor: 'Missä pelaan?',
    playerDoorSub: 'Napauta kohtaa, jossa pelaat. Näet heti, onko paikka oikea ja oletko sen alueella.',
    playerDoorCta: 'Pelaa',
  },
  roles: { passari: 'Passari', hakkuri: 'Hakkuri', keskipelaaja: 'Keskipelaaja', yleispelaaja: 'Yleispelaaja', libero: 'Libero' },
  roleLetter: { passari: 'P', hakkuri: 'H', keskipelaaja: 'K', yleispelaaja: 'Y', libero: 'L' },
  // the asked player by role, as in the receive tool: etu- and taka- only for passari and yleispelaaja
  rowRole: (role, row) => (['passari', 'yleispelaaja'].includes(role) ? `${row === 'front' ? 'etu' : 'taka'}${role}` : role),
  back: 'Alkuun',
  backUp: 'Takaisin',
  // short names for the situation picker; the slide's own title is shown under the court
  situations: {
    'lukeva-perus': 'Lukeva torjunta',
    'lukeva-etupassari': 'Lukeva torjunta, etupassari',
    'lukeva-takapassari': 'Lukeva torjunta, takapassari',
    'hyokkays-4': 'Hyökkäys nelospaikalta',
    'hyokkays-2': 'Hyökkäys kakkospaikalta',
    'hyokkays-3': 'Hyökkäys kolmospaikalta',
    'rikkonainen-4': 'Rikkonainen torjunta, hyökkäys nelospaikalta',
    'rikkonainen-2': 'Rikkonainen torjunta, hyökkäys kakkospaikalta',
    'takakentta-1': 'Takakenttähyökkäys ykköspaikalta, rikkonainen torjunta',
    'takakentta-6': 'Takakenttähyökkäys kuutospaikalta, rikkonainen torjunta',
    'takakentta-1-ehja': 'Takakenttähyökkäys ykköspaikalta',
    'takakentta-6-ehja': 'Takakenttähyökkäys kuutospaikalta',
    satanen: 'Satanen',
    'nopea-4': 'Nopea passi nelospaikalle',
  },
  // the versions a team can play (D9, D10). Shown behind a seam until the owner decides how (versions.js).
  // D11: each tab is named by what the team plays (owner 2026-12-12), in the playbook's own words:
  // slide 21 "raja kiinni", slide 22 "raja auki", slide 23 "mennä mukaan torjumaan" / "päästä irti
  // verkolta". No Finnish source names D9 B: it is named by what the players do. Owner's check.
  versions: {
    'hyokkays-4': 'Raja kiinni',
    'hyokkays-2': 'Raja auki',
    'hyokkays-3': 'Mukaan torjumaan',
    'hyokkays-3-irti-verkolta': 'Irti verkolta',
    'hyokkays-4-raja-auki': 'Raja auki',
    'hyokkays-2-raja-kiinni': 'Raja kiinni',
    'hyokkays-4-perimetri': 'Ykkönen jää taakse',
  },
  // D11: when a team picks the version, at most 12 words, with its source
  when: {
    raja: { text: 'Joukkue sopii etukäteen, jättääkö torjunta rajan auki vai kiinni.', src: `${SOURCE}, dia 18; Team Alberta 15U–18U (2024)` },
    'hyokkays-4-perimetri': { text: 'Kun vastustaja lyö enemmän kuin pelaa peippejä.', src: 'J. Forman, coachingvb; B. Gibboney, AVCA (2014)' },
    'hyokkays-3': { text: 'Hyökkäyksen nopeus ratkaisee: nopeaa vastaan mennään mukaan torjumaan.', src: `${SOURCE}, dia 23` },
    'hyokkays-3-irti-verkolta': { text: 'Hyökkäyksen nopeus ratkaisee: kun ehtii, lähdetään irti verkolta.', src: `${SOURCE}, dia 23` },
  },
  // D20: our setter's row, the only difference between rotations in defence (owner, 13 Dec)
  ours: {
    caption: 'Oma passari',
    front: 'Etukentällä',
    back: 'Takakentällä',
    line: { front: 'Oma passari etukentällä', back: 'Oma passari takakentällä' },
    sub: {
      front: 'Passari pelaa kakkospaikalla ja hakkuri ykköspaikalla.',
      back: 'Passari pelaa ykköspaikalla ja hakkuri kakkospaikalla.',
    },
  },
  // D9 C as a team setting (D11), in the coach's link
  libero: {
    label: 'Libero kuutospaikalla',
    sub: 'Yleispelaaja puolustaa silloin vitospaikalla.',
    when: 'Kun libero lukee pelin parhaiten eikä yleispelaaja hyökkää takakentältä.',
    src: 'J. Forman, coachingvb',
  },
  playersLink: 'Pelaajien linkki',
  playersLinkSub: 'Kysymykset näillä valinnoilla',
  // D9 A and B are not in the playbook: derived from its slides, pending the owner's check. Never
  // cited as a playbook slide; the research source is playbook/research/defence-systems.md §4.
  derived: {
    'hyokkays-4-raja-auki': { how: 'Pelikirjassa ei ole tätä puolustusta. Paikat ja alueet ovat peilikuva dian 22 tilanteesta.', slides: 'dia 22', research: 'Team Alberta 15U–18U (2024)' },
    'hyokkays-2-raja-kiinni': { how: 'Pelikirjassa ei ole tätä puolustusta. Paikat ja alueet ovat peilikuva dian 21 tilanteesta.', slides: 'dia 21', research: 'Team Alberta 15U–18U (2024)' },
    // D13: the fast sets, derived from slide 24 (D19: on the fast set to 4 the middle blocks) (playbook/research/quick-sets-defence.md)
    satanen: { how: 'Pelikirjassa ei ole tätä tilannetta. Paikat ja alueet ovat dian 24 tilanteesta, mutta keskitorjuja tulee mukaan torjuntaan laitatorjujan viereen.', slides: 'dia 24', research: 'Yoshida ym. (2017), Afonso ym. (2008), Team Alberta' },
    'nopea-4': { how: 'Pelikirjassa ei ole tätä tilannetta. Paikat ja alueet ovat dian 24 tilanteesta, mutta keskitorjuja tulee mukaan torjuntaan laitatorjujan viereen.', slides: 'dia 24', research: 'Yoshida ym. (2017)' },
    // D15, D16: a back-row attack, derived from the jobs (slides 19–20), slide 22's block and slide 24
    'takakentta-1': { how: 'Pelikirjassa ei ole tätä tilannetta. Nelospaikan pelaaja torjuu yksin vasemmalla puolella. Keskipelaaja ei ehdi torjumaan, joten hän puolustaa irti verkosta.', slides: 'diat 19–20, 22 ja 24' },
    'takakentta-6': { how: 'Pelikirjassa ei ole tätä tilannetta. Keskipelaaja torjuu yksin keskellä.', slides: 'diat 19–20 ja 24' },
    'takakentta-1-ehja': { how: 'Pelikirjassa ei ole tätä tilannetta. Keskipelaaja ja nelospaikan pelaaja torjuvat vasemmalla puolella.', slides: 'diat 19–20, 22 ja 24' },
    'takakentta-6-ehja': { how: 'Pelikirjassa ei ole tätä tilannetta. Keskipelaaja ja nelospaikan pelaaja torjuvat keskellä.', slides: 'diat 19–20, 22 ja 24' },
    'hyokkays-4-perimetri': { how: 'Pelikirjassa ei ole tätä puolustusta. Paikat ja alueet on koottu dian 21 tilanteesta ja dian 22 peilikuvasta.', slides: 'diat 21–22', research: 'J. Forman, coachingvb; B. Gibboney, AVCA (2014)' },
  },
  derivedSource: (d) => `Pohja: ${SOURCE}, ${d.slides}.${d.research ? ` Lähde: ${d.research}.` : ''}`,
  // M15: on every situation screen
  // M15 merged with D11's "no single best": one standing line per screen
  example: (hasAreas) => (hasAreas
    ? 'Alueet ovat yhden seuran esimerkki, eikä yhtä parasta puolustusta ole.'
    : 'Paikat ovat yhden seuran esimerkki, eikä yhtä parasta puolustusta ole.'),
  // D12: "why here" is organised by the game, not by slides
  set: {
    caption: 'Mihin vastustaja passaa?',
    none: 'Ennen passia',
    to: { 4: 'Nelospaikalle', 3: 'Kolmospaikalle', 2: 'Kakkospaikalle', 1: 'Ykköspaikalle', 6: 'Kuutospaikalle' },
    pass: 'Passi',
    high: 'Korkea',
    fast: 'Nopea',
    slide: 'Satanen',
    block: 'Torjunta',
    whole: 'Ehjä',
    broken: 'Rikkonainen',
    setter: 'Vastustajan passari',
    basic: 'Perustilanne',
    front: 'Etukentällä',
    backRow: 'Takakentällä',
  },
  predict: {
    hint: 'Ennusta ensin: napauta pelaajaa ja sitten paikkaa, johon hän liikkuu passin jälkeen.',
    pickSpot: (who) => `Napauta paikkaa, johon ${who} liikkuu passin jälkeen.`,
    reveal: 'Näytä liike',
    from: 'Kaikki lähtevät perustilanteen paikoilta.',
  },
  why: {
    title: 'Miksi tässä?',
    hint: 'Napauta pelaajaa, niin näet, miksi hän on siinä.',
    situation: 'Tilanne',
    prevSituation: 'Edellinen tilanne',
    nextSituation: 'Seuraava tilanne',
    version: 'Puolustus',
    place: (n) => `Paikka ${n}`,
    blocker: 'torjuu',
    defender: 'puolustaa',
    // the front row by role is the owner's rule (2026-11-28), not a slide line. D14: the verb is
    // the player's job in this situation: a blocker torjuu, a defender puolustaa (owner, 12 Dec)
    frontRole: (role, place, blocker) => (blocker
      ? `${cap(role)} torjuu ${placeWord.ade(place)}.`
      : `${cap(role)} puolustaa etukentällä ${placeWord.ade(place)}.`),
    // version C (D9): the swapped back-row roles (back row: always a defender)
    swapped: (role, place) => `Tässä puolustuksessa ${role} puolustaa ${placeWord.ade(place)}.`,
  },
  stand: {
    title: 'Missä pelaan?',
    pickRole: 'Valitse roolisi',
    pickRoleSub: 'Kuusi kysymystä eri tilanteista ja rotaatioista.',
    // owner 12 Dec: the question says the moment and what is asked, so it reads on its own
    prompt: 'Mihin sijoitut ennen vastustajan passia?',
    moveTo: (n, high) => `Mihin liikut, kun vastustaja on passannut ${high ? 'korkean passin ' : ''}${PLACE_STEM[n]}paikalle?`,
    moveFast: 'Mihin liikut, kun vastustaja on passannut nopean passin nelospaikalle?',
    moveSlide: 'Mihin liikut, kun vastustaja on passannut satasen keskipelaajalle?',
    moveBack: (n) => `Mihin liikut, kun vastustaja on passannut ${PLACE_STEM[n]}paikalle takakenttähyökkäykseen?`,
    // D12: the set, said as the game says it (slide 24: "Jos keskitorjuja ei ehdi torjumaan")
    beforeSet: 'Ennen passia',
    setTo: (n) => `Passi menee vastustajan ${PLACE_STEM[n]}paikalle.`,
    backAttack: (n) => `Vastustaja hyökkää takakentältä ${placeWord.ela(n)}.`,
    broken: 'Keskitorjuja ei ehdi torjumaan.',
    // D16: against a back-row attack the middle always blocks; the broken block is the helper missing
    brokenBack: 'Vain keskipelaaja ehtii torjumaan.',
    slideLine: 'Vastustajan keskipelaaja lyö satasen passarin takaa.',
    fastTo: 'Passi menee nopeana vastustajan nelospaikalle.',
    you: (who) => `Sinä: ${who}`,
    playing: 'Joukkueen puolustus',
    tapHint: 'Napauta kohtaa, jossa pelaat.',
    place: { right: 'Oikea paikka', wrong: 'Väärä paikka', net: 'Liian kaukana verkosta' },
    rightPlaceIs: (n) => `Paikkasi on ${placeWord.nom(n)}.`,
    atNet: 'Olet verkolla torjumassa.',
    offNet: 'Torjuja on verkolla.',
    area: { inside: 'Alueella', outside: 'Alueen ulkopuolella' },
    exampleLine: (slide) => `Katkoviiva näyttää esimerkkipaikan. Lähde: ${SOURCE}, dia ${slide}.`,
    exampleLineDerived: (d) => `Katkoviiva näyttää esimerkkipaikan. Pohja: ${SOURCE}, ${d.slides}.${d.research ? ` Lähde: ${d.research}.` : ''}`,
    next: 'Seuraava',
    finish: 'Katso tulos',
    question: (i, n) => `Kysymys ${i}/${n}`,
    done: 'Tulos',
    again: 'Pelaa uudestaan',
    changeRole: 'Vaihda roolia',
    scoreLine: 'Oikea paikka ja alueella',
  },
};
