// Swedish strings for direction B: the same shape as copy.js (Finnish, the original), checked by
// scripts/test-i18n.mjs. Official Swedish (SVBF) vocabulary, owner's decision 2026-11-28:
// framlinjespelare / baklinjespelare, position 1–6, i linje, uppställningsfel, mottagande lag;
// roles passare, vänsterspiker, center, högerspiker, libero. "hen" for a player (any gender).
// Rule text: verbatim quotes in ./directions/rule-quotes-sv.js, never written here.

const SHY = '­';
export const shy = (s) => s
  .replace(/(?<=[Uu]ppställnings)(?=fel)/g, SHY)
  .replace(/(?<=[Vv]änster)(?=spiker)/g, SHY)
  .replace(/(?<=[Hh]öger)(?=spiker)/g, SHY)
  .replace(/(?<=Grund)(?=formation)/g, SHY);

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const pos = (n) => `position ${n}`;
const player = (n) => `spelaren på ${pos(n)}`; // the subject of a fault line is the player, not the place
const CREDIT = 'LP Kangasalas spelbok (Outi Schutskoff, 2018)';
// The part's name inside the Lentislabra hub (owner): one key, used for the start title, the
// window title and the exported page title.
const APP_NAME = 'Mottagning';
/** The definite form of a role phrase ("vänsterspiker i framlinjen" -> "vänsterspikern i framlinjen"). */
const DEFINITE = { passare: 'passaren', vänsterspiker: 'vänsterspikern', center: 'centern', högerspiker: 'högerspikern', libero: 'liberon' };
const definite = (who) => shy(who.replace(/\u00ad/g, '').replace(/^\p{L}+/u, (w) => DEFINITE[w] || w));

export const copy = {
  langName: 'Svenska',
  appName: APP_NAME,
  hub: 'Volleylabbet', // the hub one level up: the owner's Swedish name (2026-11-29)
  noscript: 'Den här övningen behöver JavaScript.',
  quote: (s) => `”${s}”`,
  rotId: (rid) => rid, // P1–P6: passaren på position 1–6
  start: {
    title: APP_NAME,
    lede: 'När motståndarna servar ställer laget upp i mottagning enligt rotationen. Lär dig var alla står och varför.',
    playerDoor: 'Var står jag?',
    playerDoorSub: 'Tryck där du står när motståndarna servar. Du ser direkt om din placering är tillåten.',
    playerDoorCta: 'Spela',
    coachDoor: 'Varför här?',
    coachDoorSub: `Var spelarna står och varför, från ${CREDIT}. Dra en spelare för att se var uppställningsfelet börjar.`,
    coachDoorCta: 'Öppna',
    puzzleDoor: 'Var står alla?',
    puzzleDoorSub: `Placera spelarna på planen och kontrollera om uppställningen är tillåten. Till sist ser du formationen från ${CREDIT}.`,
    puzzleDoorCta: 'Börja',
    about: 'Regler och källor',
  },
  roles: {
    passari: 'Passare', hakkuri: 'Högerspiker', keskipelaaja: 'Center', yleispelaaja: 'Vänsterspiker', libero: 'Libero',
  },
  // a role inside a sentence
  roleWord: {
    passari: 'passare', hakkuri: 'högerspiker', keskipelaaja: 'center', yleispelaaja: 'vänsterspiker', libero: 'libero',
  },
  roleLetter: { passari: 'P', hakkuri: 'H', keskipelaaja: 'C', yleispelaaja: 'V', libero: 'L' },
  rotationName: (n) => `Passare på ${pos(n)}`,
  place: (n) => `Position ${n}`,
  back: 'Till start',
  why: {
    title: 'Varför här?',
    hint: 'Tryck på en spelare för att se varför hen står där. Dra en spelare för att se var uppställningsfelet börjar.',
    prev: 'Föregående rotation',
    next: 'Nästa rotation',
    reset: 'Återställ platserna',
    receivers: 'Mottagare',
    receiver: 'Mottagare',
    notReceiver: 'Övriga',
    receiverInline: 'mottagare',
    notReceiverInline: 'tar inte emot',
    rules: 'Regler',
    backUp: 'Tillbaka',
    legalMoved: 'Tillåten',
    ruleSource: 'Regel 7.4.3',
    illegal: 'Uppställningsfel',
    offCourt: 'Utanför planen',
    offCourtLine: 'Spelaren flyttades tillbaka till planen.',
    level: 'I linje',
    levelLine: (a, b) => `${cap(player(a))} och ${player(b)} står i linje. Det är tillåtet.`,
    rule: 'Regel',
    // the column headings of the playbook's tables (pelikirja.md §4), translated
    modeBase: 'Grundformation',
    modeAlt: 'Alternativ',
    altSource: (slide) => `${CREDIT}, sidan ${slide}, översatt från finska`,
    ownerAltSource: 'De nya reglerna tillåter detta: uppställningen kontrolleras bara tills servaren börjar sin serverörelse (Regelkommentarer 2026-27).',
  },
  fault: {
    frontBack: (back, front) => `${cap(player(back))} står närmare nätet än ${player(front)}.`,
    leftRight: (left, right) => `${cap(player(right))} står till vänster om ${player(left)}.`,
    youFrontBack: (front) => `Du står närmare nätet än ${player(front)}.`,
    youBackFront: (back) => `${cap(player(back))} står närmare nätet än du.`,
    youLeftOf: (left) => `Du står till vänster om ${player(left)}.`,
    youRightOf: (right) => `Du står till höger om ${player(right)}.`,
  },
  stand: {
    title: 'Var står jag?',
    pickRole: 'Välj din roll',
    pickRoleSub: 'Sex frågor, en från varje rotation.',
    prompt: 'Var står du?',
    you: (label) => `Du: ${label}`,
    // framlinjen / baklinjen only for the passare and the vänsterspiker (as in Finnish; plural vänsterspikers)
    rowRole: (role, place) => {
      const word = copy.roleWord[role];
      return ['passari', 'yleispelaaja'].includes(role) ? `${word} i ${[2, 3, 4].includes(place) ? 'framlinjen' : 'baklinjen'}` : word;
    },
    tapHint: 'Tryck där du står när motståndarna servar.',
    legal: 'Tillåten',
    illegal: 'Uppställningsfel',
    exampleLine: (slide) => `Den streckade cirkeln visar en exempelplats från ${CREDIT}${slide ? `, sidan ${slide}` : ''}.`,
    next: 'Nästa',
    finish: 'Se resultatet',
    quit: 'Avsluta',
    question: (i, n) => `Fråga ${i}/${n}`,
    done: 'Resultat',
    again: 'Spela igen',
    changeRole: 'Byt roll',
    tally: { legal: 'tillåten', illegal: 'fel' },
  },
  puzzle: {
    title: 'Var står alla?',
    bench: 'Spelare',
    hint: 'Dra spelarna till planen, eller tryck först på en spelare och sedan där hen står.',
    hintPicked: (who) => `Tryck där ${definite(who)} står.`,
    hintKeys: 'Flytta spelaren med piltangenterna. Delete-tangenten tar hen från planen.',
    hintReady: 'Kontrollera om uppställningen är tillåten.',
    toBench: 'Ta bort från planen',
    clear: 'Töm planen',
    check: 'Kontrollera',
    again: 'Flytta spelare',
    ghostLine: (slide) => `De streckade cirklarna visar exempelplatser från ${CREDIT}${slide ? `, sidan ${slide}` : ''}.`,
    moreFaults: (n) => (n === 1 ? 'Ytterligare ett fel är markerat på planen.' : `Ytterligare ${n} fel är markerade på planen.`),
    progress: (i, n) => `Rotation ${i}/${n}`,
    score: (ok, n) => `${ok}/${n} rätt placerade`,
    legalCount: (ok, n) => `Tillåtna rotationer: ${ok}/${n}`,
    tag: { front: 'fram', back: 'bak' },
  },
  vocab: {
    button: 'Ordlista',
    title: 'Ordlista',
    rows: '”I framlinjen” eller ”i baklinjen” efter rollen anger om spelaren spelar i framlinjen eller i baklinjen, till exempel vänsterspiker i framlinjen och passare i baklinjen.',
  },
  about: {
    title: 'Regler och källor',
    lead: 'Appen kontrollerar uppställningen enligt regel 7.4.3 och Regelkommentarer 2026-27.',
    language: 'Språk',
    body: [
      `Spelarnas platser är uppskattade från bilderna i ${CREDIT}, sidorna 11–16. Pratbubblorna bygger på regel 7.4.3 och spelboken. Citaten ur spelboken kommer från dess kapitel 4 och är översatta från finska.`,
      'Appen sparar ingenting om dig, och du behöver inget konto. Sidvisningar räknas anonymt, utan kakor.',
    ],
    close: 'Stäng',
  },
  // Finnish texts that come from data, keyed by the Finnish original: see copy-en.js.
  fromFi: {
    playbookSource: `${CREDIT}, kapitel 4, översatt från finska`,
    lines: {
      'Pysyn vitosen edessä ja kolmosen vasemmalla puolella, kunnes syöttäjä aloittaa syötön.': 'Jag håller mig framför position 5 och till vänster om position 3 tills servaren börjar sin serverörelse.',
      'Pysyn kuutosen edessä, nelosen oikealla puolella ja kakkosen vasemmalla puolella, kunnes syöttäjä aloittaa syötön.': 'Jag håller mig framför position 6, till höger om position 4 och till vänster om position 2 tills servaren börjar sin serverörelse.',
      'Pysyn ykkösen edessä ja kolmosen oikealla puolella, kunnes syöttäjä aloittaa syötön.': 'Jag håller mig framför position 1 och till höger om position 3 tills servaren börjar sin serverörelse.',
      'Pysyn nelosen takana ja kuutosen vasemmalla puolella, kunnes syöttäjä aloittaa syötön.': 'Jag håller mig bakom position 4 och till vänster om position 6 tills servaren börjar sin serverörelse.',
      'Pysyn kolmosen takana, vitosen oikealla puolella ja ykkösen vasemmalla puolella, kunnes syöttäjä aloittaa syötön.': 'Jag håller mig bakom position 3, till höger om position 5 och till vänster om position 1 tills servaren börjar sin serverörelse.',
      'Pysyn kakkosen takana ja kuutosen oikealla puolella, kunnes syöttäjä aloittaa syötön.': 'Jag håller mig bakom position 2 och till höger om position 6 tills servaren börjar sin serverörelse.',
      'Hyökkään nelosesta.': 'Jag anfaller från position 4.',
      'Hyökkään kakkosesta.': 'Jag anfaller från position 2.',
      'Hyökkään laidasta nelospaikalta.': 'Jag anfaller från kanten, från position 4.',
      'Sijoitun niin, että olen poissa vastaanottajien tieltä, ehdin ottaa aivan lyhyen syötön keskeltä ja saan hyvän vauhdin valitsemaani hyökkäykseen: pateriin, takapateriin tai siirtoon.': 'Jag ställer mig så att jag är ur vägen för mottagarna, hinner ta en riktigt kort serve i mitten och får en bra ansats till det anfall jag väljer: en kortboll framför passaren, en kortboll bakom passaren eller en förskjuten kortboll.',
      'Vastaanotan syötön.': 'Jag tar emot serven.',
      'En ota syöttöä vastaan.': 'Jag tar inte emot serven.',
      'Vastaanotan syötön vasemmalla. Hyökkään nelosesta.': 'Jag tar emot serven till vänster. Jag anfaller från position 4.',
      'Vastaanotan syötön aivan vasemmalla. Hyökkään nelosesta.': 'Jag tar emot serven längst till vänster. Jag anfaller från position 4.',
      'Kun syöttäjä on aloittanut syötön, lähden passarin kotipesään.': 'När servaren har börjat sin serverörelse går jag till passarens zon.',
      'Kun syöttäjä on aloittanut syötön, lähden kakkoseen. Hyökkään kakkosesta.': 'När servaren har börjat sin serverörelse går jag till position 2. Jag anfaller från position 2.',
      'En ota syöttöä vastaan. Kun syöttäjä on aloittanut syötön, siirryn keskelle.': 'Jag tar inte emot serven. När servaren har börjat sin serverörelse flyttar jag mig till mitten.',
      'Peruutan vauhdin suoraan kakkospaikalle.': 'Jag backar direkt till position 2 för ansatsen.',
      'Pelikirjamme mukaan hyökkään takakentältä kuutospaikalta.': 'Enligt vår spelbok anfaller jag från baklinjen, från position 6.',
      'Pelikirjamme mukaan hyökkään takakentältä ykköspaikalta.': 'Enligt vår spelbok anfaller jag från baklinjen, från position 1.',
      // the owner's formation (engine-data P1-kakkonen): its switch label and its line
      'Hakkuri kakkoseen': 'Högerspiker till 2',
      'Hakkuri lähtee nelosesta kakkoseen, kun syöttäjä on aloittanut syötön. Kakkospaikan yleispelaaja vastaanottaa syötön vasemmalla ja hyökkää nelosesta.': 'Högerspikern går från position 4 till position 2 när servaren har börjat sin serverörelse. Vänsterspikern på position 2 tar emot serven till vänster och anfaller från position 4.',
    },
    playbook: {
      // pelikirja-s4.js (chapter 4)
      'nelospaikan pelaaja nostossa': 'spelaren på position 4 i mottagningen',
      'hakkuri kolmospaikalla, peruuttaa vauhdin suoraan kakkospaikalle': 'högerspiker på position 3, backar direkt till position 2 för ansatsen',
      'kakkospaikalta tuleva keskipelaaja ottaa tarvittaessa lyhyen keskelle tulevan syötön': 'centern som kommer från position 2 tar vid behov en kort serve mot mitten',
      // the 2018 slides' sentences naming the alternative (engine-data `name`)
      'nelospaikalta voi siirtää hakkurin nostamaan ja kakkospaikalta yleispelaaja pois nostosta': 'från position 4 kan högerspikern flyttas till mottagningen och från position 2 vänsterspikern ur mottagningen',
      'tarvittaessa voi vaihtaa hakkurin nostamaan ja kolmospaikalla oleva yleispelaaja pois nostosta': 'vid behov kan högerspikern bytas in i mottagningen och vänsterspikern på position 3 tas ur mottagningen',
      'tarvittaessa voidaan ottaa hakkuri nostamaan ja etukentällä oleva yleispelaaja pois nostosta': 'vid behov kan högerspikern tas in i mottagningen och vänsterspikern i framlinjen tas ur mottagningen',
      'tarvittaessa voi tulla nostamaan ja ottaa nelospaikan yleispelaaja pois nostosta': 'vid behov kan [högerspikern] komma in i mottagningen och ta vänsterspikern på position 4 ur mottagningen',
      'tarvittaessa voidaan ottaa hakkuri nostamaan ja kolmospaikalla oleva yleispelaaja pois nostosta': 'vid behov kan högerspikern tas in i mottagningen och vänsterspikern på position 3 tas ur mottagningen',
    },
  },
};
