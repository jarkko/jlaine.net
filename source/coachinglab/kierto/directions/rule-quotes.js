// Rule quotes, shared by directions A, B and C.
//
// Every text is a VERBATIM quote, copied exactly (including lower-case starts and the
// presence or absence of a final full stop). Do not paraphrase, shorten or explain them;
// the prototypes show them as quotes with their citation, and nothing about the rule is
// written in our own words.
//
// - 7.4.3, 7.4.3.1, 7.4.3.2: Lentopallon säännöt, lentopallotuomarit.fi/saannot/07_PelinRakenne.htm
// - moment, inCourt: Sarjamääräykset 2026–27 §16.5.3 (Lentopalloliiton tiedote 30.9.2026)

export const RULE = {
  feet: {
    text: 'Pelaajien keskinäinen sijainti määräytyy heidän lattiaa koskettavien jalkojensa mukaan (viimeinen kosketus lattiaan määrittää pelaajan sijainnin)',
    cite: 'Lentopallon säännöt 7.4.3',
  },
  '7.4.3.1': {
    text: 'takapelaajan tulee olla samassa linjassa tai jommankumman jalan jonkin osan on oltava kauempana keskirajasta kuin vastaavan etupelaajan etummainen jalka',
    cite: 'Lentopallon säännöt 7.4.3.1',
  },
  '7.4.3.2': {
    text: 'oikean- ja vasemmanpuoleisten pelaajien tulee olla samassa linjassa tai jommankumman jalan jonkin osan on oltava lähempänä ao. sivurajaa kuin samassa rivissä olevien muiden pelaajien kauempana oleva jalka.',
    cite: 'Lentopallon säännöt 7.4.3.2',
  },
  moment: {
    text: 'Vastaanottavan joukkueen tulee olla sijoittuneena oikein päätuomarin aloituslupavihellyksen hetkestä siihen hetkeen, kunnes syöttäjä aloittaa syöttösuorituksen.',
    cite: 'Sarjamääräykset 2026–27 §16.5.3',
  },
  inCourt: {
    text: 'Pelaajien (myös syöttävän joukkueen pl. aloitusta syöttävä pelaaja) pitää olla oman pelikenttänsä sisäpuolella aloitussyötön hetkellä.',
    cite: 'Sarjamääräykset 2026–27 §16.5.3',
  },
};

/** The order the rule details show the quotes in. */
export const RULE_ORDER = ['feet', '7.4.3.1', '7.4.3.2', 'moment'];

/** Interface sentence after a player is dropped outside the court (no rule claim). */
export const PUT_BACK = 'Pelaaja palautettiin kentälle.';
