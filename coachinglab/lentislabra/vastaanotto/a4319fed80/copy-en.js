// English strings for direction B: the same shape as copy.js (Finnish, the original), checked by
// scripts/test-i18n.mjs. British English (kit.toml: en_GB). Terms: FIVB Official Volleyball Rules
// 2025–2028 (front-row / back-row player, position 1–6, level with, positional fault) and
// Volleyball World roles (setter, opposite, middle blocker, outside hitter, libero). "Overlap"
// is not a rule term. Rule text: verbatim quotes in ./directions/rule-quotes-en.js, never written here.

export const shy = (s) => s;

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const pos = (n) => `position ${n}`;
const player = (n) => `the player in ${pos(n)}`; // the subject of a fault line is the player, not the place
const CREDIT = 'LP Kangasala playbook (Outi Schutskoff, 2018)';
// The part's name inside the Lentislabra hub (owner): one key, used for the start title, the
// window title and the exported page title.
const APP_NAME = 'Serve receive';

export const copy = {
  langName: 'English',
  appName: APP_NAME,
  hub: 'Volleyball Lab', // the hub one level up: the owner's own English name ("Lentislabra / Volleyball lab")
  noscript: 'This exercise needs JavaScript.',
  quote: (s) => `“${s}”`,
  // the rotation as the court shows it: S1–S6, setter in position 1–6 (the URL keeps P1–P6)
  rotId: (rid) => `S${rid.slice(1)}`,
  start: {
    title: APP_NAME,
    lede: 'When the opponents serve, your team lines up to receive according to the rotation. Learn where everyone stands and why.',
    playerDoor: 'Where do I stand?',
    playerDoorSub: 'Tap the spot where you stand when the opponents serve. You see straight away whether your position is allowed.',
    playerDoorCta: 'Play',
    coachDoor: 'Why here?',
    coachDoorSub: `Where the players stand and why, from the ${CREDIT}. Drag a player to see where a positional fault begins.`,
    coachDoorCta: 'Open',
    puzzleDoor: 'Who stands where?',
    puzzleDoorSub: `Place the players on the court and check whether the line-up is allowed. Then you see the formation from the ${CREDIT}.`,
    puzzleDoorCta: 'Start',
    about: 'Rules and sources',
  },
  roles: {
    passari: 'Setter', hakkuri: 'Opposite', keskipelaaja: 'Middle blocker', yleispelaaja: 'Outside hitter', libero: 'Libero',
  },
  // a role inside a sentence
  roleWord: {
    passari: 'setter', hakkuri: 'opposite', keskipelaaja: 'middle blocker', yleispelaaja: 'outside hitter', libero: 'libero',
  },
  roleLetter: { passari: 'S', hakkuri: 'OP', keskipelaaja: 'MB', yleispelaaja: 'OH', libero: 'L' },
  rotationName: (n) => `Setter in ${pos(n)}`,
  place: (n) => `Position ${n}`,
  back: 'Home',
  why: {
    title: 'Why here?',
    hint: 'Tap a player to see why they stand there. Drag a player to see where a positional fault begins.',
    prev: 'Previous rotation',
    next: 'Next rotation',
    reset: 'Reset positions',
    receivers: 'Receivers',
    receiver: 'Receiver',
    notReceiver: 'Others',
    receiverInline: 'receiver',
    notReceiverInline: 'not receiving',
    rules: 'Rules',
    backUp: 'Back',
    legalMoved: 'Allowed',
    ruleSource: 'Rule 7.4.3',
    illegal: 'Positional fault',
    offCourt: 'Off the court',
    offCourtLine: 'The player was put back on the court.',
    level: 'Level',
    levelLine: (a, b) => `${cap(player(a))} and ${player(b)} are level. That is allowed.`,
    rule: 'Rule',
    // the column headings of the playbook's tables (pelikirja.md §4), translated
    modeBase: 'Base formation',
    modeAlt: 'Alternative',
    altSource: (slide) => `${CREDIT}, slide ${slide}, translated from Finnish`,
    ownerAltSource: 'The new rules allow this: positions are checked only until the server starts the serve (FIVB rule test 2026).',
  },
  fault: {
    frontBack: (back, front) => `${cap(player(back))} is closer to the net than ${player(front)}.`,
    leftRight: (left, right) => `${cap(player(right))} is to the left of ${player(left)}.`,
    youFrontBack: (front) => `You are closer to the net than ${player(front)}.`,
    youBackFront: (back) => `${cap(player(back))} is closer to the net than you.`,
    youLeftOf: (left) => `You are to the left of ${player(left)}.`,
    youRightOf: (right) => `You are to the right of ${player(right)}.`,
  },
  stand: {
    title: 'Where do I stand?',
    pickRole: 'Choose your role',
    pickRoleSub: 'Six questions, one from each rotation.',
    prompt: 'Where do you stand?',
    you: (label) => `You: ${label}`,
    // front-row / back-row only for the setter and the outside hitters (as in Finnish)
    rowRole: (role, place) => {
      const word = copy.roleWord[role];
      return ['passari', 'yleispelaaja'].includes(role) ? `${[2, 3, 4].includes(place) ? 'front-row' : 'back-row'} ${word}` : word;
    },
    tapHint: 'Tap the spot where you stand when the opponents serve.',
    legal: 'Allowed',
    illegal: 'Positional fault',
    exampleLine: (slide) => `The dashed outline shows an example spot from the ${CREDIT}${slide ? `, slide ${slide}` : ''}.`,
    next: 'Next',
    finish: 'See result',
    quit: 'Quit',
    question: (i, n) => `Question ${i}/${n}`,
    done: 'Result',
    again: 'Play again',
    changeRole: 'Change role',
    tally: { legal: 'allowed', illegal: 'fault' },
  },
  puzzle: {
    title: 'Who stands where?',
    bench: 'Players',
    hint: 'Drag the players onto the court, or tap a player first and then the spot where they stand.',
    hintPicked: (who) => `Tap the spot where the ${who} stands.`,
    hintKeys: 'Move the player with the arrow keys. The Delete key takes them off the court.',
    hintReady: 'Check whether the line-up is allowed.',
    toBench: 'Take off the court',
    clear: 'Clear the court',
    check: 'Check',
    again: 'Move players',
    ghostLine: (slide) => `The dashed outlines show example spots from the ${CREDIT}${slide ? `, slide ${slide}` : ''}.`,
    moreFaults: (n) => (n === 1 ? 'One more fault is marked on the court.' : `${n} more faults are marked on the court.`),
    progress: (i, n) => `Rotation ${i}/${n}`,
    score: (ok, n) => `${ok}/${n} players correct`,
    legalCount: (ok, n) => `Rotations allowed: ${ok}/${n}`,
    tag: { front: 'front', back: 'back' },
  },
  vocab: {
    button: 'Glossary',
    title: 'Glossary',
    rows: 'Front-row or back-row before a role says whether the player plays in the front row or the back row, for example front-row outside hitter and back-row setter.',
  },
  about: {
    title: 'Rules and sources',
    lead: 'The app checks positions against rule 7.4.3 and the FIVB’s 2026 rule test on the receiving team’s positions.',
    language: 'Language',
    body: [
      `The players’ spots are estimated from the diagrams in the ${CREDIT}, slides 11–16. The speech bubbles are based on rule 7.4.3 and the playbook. The playbook quotes are from its chapter 4, translated from Finnish.`,
      'The app stores nothing about you, and you need no account. Page views are counted anonymously, without cookies.',
    ],
    close: 'Close',
  },
  // Finnish texts that come from data, keyed by the Finnish original (scripts/test-i18n.mjs checks
  // that every one has its translation). `lines`: the speech bubbles (directions/bubbles.js) and
  // the owner's formation line and label (engine-data); plain interface copy. `playbook`: verbatim
  // quotes from the LP Kangasala playbook (pelikirja-s4.js reasons, the 2018 slides' sentences),
  // shown only as a translation, with `playbookSource` saying so.
  fromFi: {
    playbookSource: `${CREDIT}, chapter 4, translated from Finnish`,
    lines: {
      'Pysyn vitosen edessä ja kolmosen vasemmalla puolella, kunnes syöttäjä aloittaa syötön.': 'I stay in front of position 5 and to the left of position 3 until the server starts the serve.',
      'Pysyn kuutosen edessä, nelosen oikealla puolella ja kakkosen vasemmalla puolella, kunnes syöttäjä aloittaa syötön.': 'I stay in front of position 6, to the right of position 4 and to the left of position 2 until the server starts the serve.',
      'Pysyn ykkösen edessä ja kolmosen oikealla puolella, kunnes syöttäjä aloittaa syötön.': 'I stay in front of position 1 and to the right of position 3 until the server starts the serve.',
      'Pysyn nelosen takana ja kuutosen vasemmalla puolella, kunnes syöttäjä aloittaa syötön.': 'I stay behind position 4 and to the left of position 6 until the server starts the serve.',
      'Pysyn kolmosen takana, vitosen oikealla puolella ja ykkösen vasemmalla puolella, kunnes syöttäjä aloittaa syötön.': 'I stay behind position 3, to the right of position 5 and to the left of position 1 until the server starts the serve.',
      'Pysyn kakkosen takana ja kuutosen oikealla puolella, kunnes syöttäjä aloittaa syötön.': 'I stay behind position 2 and to the right of position 6 until the server starts the serve.',
      'Hyökkään nelosesta.': 'I attack from position 4.',
      'Hyökkään kakkosesta.': 'I attack from position 2.',
      'Hyökkään laidasta nelospaikalta.': 'I attack on the outside, from position 4.',
      'Sijoitun niin, että olen poissa vastaanottajien tieltä, ehdin ottaa aivan lyhyen syötön keskeltä ja saan hyvän vauhdin valitsemaani hyökkäykseen: pateriin, takapateriin tai siirtoon.': 'I stand where I am out of the receivers’ way, can still take a very short serve in the middle and get a good approach for the attack I choose: a front quick, a back quick or a shifted quick.',
      'Vastaanotan syötön.': 'I receive the serve.',
      'En ota syöttöä vastaan.': 'I don’t receive the serve.',
      'Vastaanotan syötön vasemmalla. Hyökkään nelosesta.': 'I receive the serve on the left. I attack from position 4.',
      'Vastaanotan syötön aivan vasemmalla. Hyökkään nelosesta.': 'I receive the serve on the far left. I attack from position 4.',
      'Kun syöttäjä on aloittanut syötön, lähden passarin kotipesään.': 'Once the server has started the serve, I go to the setter’s target zone.',
      'Kun syöttäjä on aloittanut syötön, lähden kakkoseen. Hyökkään kakkosesta.': 'Once the server has started the serve, I go to position 2. I attack from position 2.',
      'En ota syöttöä vastaan. Kun syöttäjä on aloittanut syötön, siirryn keskelle.': 'I don’t receive the serve. Once the server has started the serve, I move to the middle.',
      'Peruutan vauhdin suoraan kakkospaikalle.': 'I drop back straight to position 2 for my approach.',
      'Pelikirjamme mukaan hyökkään takakentältä kuutospaikalta.': 'In our playbook, I attack from the back row, from position 6.',
      'Pelikirjamme mukaan hyökkään takakentältä ykköspaikalta.': 'In our playbook, I attack from the back row, from position 1.',
      // the owner's formation (engine-data P1-kakkonen): its switch label and its line
      'Hakkuri kakkoseen': 'Opposite to 2',
      'Hakkuri lähtee nelosesta kakkoseen, kun syöttäjä on aloittanut syötön. Kakkospaikan yleispelaaja vastaanottaa syötön vasemmalla ja hyökkää nelosesta.': 'The opposite goes from position 4 to position 2 once the server has started the serve. The outside hitter in position 2 receives the serve on the left and attacks from position 4.',
    },
    playbook: {
      // pelikirja-s4.js (chapter 4)
      'nelospaikan pelaaja nostossa': 'the position 4 player in reception',
      'hakkuri kolmospaikalla, peruuttaa vauhdin suoraan kakkospaikalle': 'opposite in position 3, drops back straight to position 2 for the approach',
      'kakkospaikalta tuleva keskipelaaja ottaa tarvittaessa lyhyen keskelle tulevan syötön': 'the middle blocker coming from position 2 takes a short serve to the middle if needed',
      // the 2018 slides' sentences naming the alternative (engine-data `name`)
      'nelospaikalta voi siirtää hakkurin nostamaan ja kakkospaikalta yleispelaaja pois nostosta': 'the opposite can be moved from position 4 into reception, and the outside hitter in position 2 out of reception',
      'tarvittaessa voi vaihtaa hakkurin nostamaan ja kolmospaikalla oleva yleispelaaja pois nostosta': 'if needed, the opposite can be switched into reception and the outside hitter in position 3 out of reception',
      'tarvittaessa voidaan ottaa hakkuri nostamaan ja etukentällä oleva yleispelaaja pois nostosta': 'if needed, the opposite can be brought into reception and the front-row outside hitter taken out of reception',
      'tarvittaessa voi tulla nostamaan ja ottaa nelospaikan yleispelaaja pois nostosta': 'if needed, [the opposite] can come into reception and take the outside hitter in position 4 out of reception',
      'tarvittaessa voidaan ottaa hakkuri nostamaan ja kolmospaikalla oleva yleispelaaja pois nostosta': 'if needed, the opposite can be brought into reception and the outside hitter in position 3 taken out of reception',
    },
  },
};
