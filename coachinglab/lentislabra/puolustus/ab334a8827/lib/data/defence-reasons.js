// Reasons for the defence places (model.md M16): the slide text for each place,
// verbatim from LP Kangasalan pelikirja (Outi Schutskoff, 2018), slides 17–24
// (playbook/pelikirja-2018.md). Every line here is a substring of one bullet of
// its slide; test/defence-reasons.test.js checks that against the transcription.
// Nothing is added that is not on the slide: a place the slide gives no line of
// its own has none here and keeps only its place-by-role reason (M13).
// The lines per place follow the notes in data/defence-draft.js.

export const SOURCE = 'LP Kangasalan pelikirja (Outi Schutskoff, 2018)';

/** Slide 17, the back row by role. The front row is not on a slide (owner 2026-11-28). */
export const ROLE_LINES = {
  slide: 17,
  back: {
    libero: ['libero/keskipelaaja puolustaa aina vitospaikalla'],
    keskipelaaja: ['libero/keskipelaaja puolustaa aina vitospaikalla'],
    yleispelaaja: ['yleispelaaja puolustaa kuutospaikalla ja on sieltä valmiina hyökkäämään'],
    hakkuri: ['hakkuri ja passari pelaavat aina ykköspaikalla ja hakkuri on valmiina hyökkäämään sieltä'],
    passari: ['hakkuri ja passari pelaavat aina ykköspaikalla ja hakkuri on valmiina hyökkäämään sieltä'],
  },
  /** Slide 17's own caveat under the libero line. */
  variation: 'tilanteen mukaan tietysti vaihtelua myös pelaajien vahvuuksien mukaan ja vastustajasta riippuen',
};

const KATSE = 'katse kohdistuu pallo – PASSARI – pallo – hyökkääjä';
const LAITA = 'laitatorjujat ovat keskellä omaa torjuntatilaansa';
const LAITA_PASSI = 'laitatorjujat seuraavat vastustajan passia ja ottavat torjuntapaikan tarkasti passista riippuen (mitä on sovittu, raja auki vai kiinni)';
const KESKI = 'keskitorjuja on keskellä kenttää';
const REAGOI = 'takakentän pelaajat reagoivat passiin ja siirtyvät puolustuspaikoille';
const NOSTAA = 'passari nostaa puolustuspallot liberolle tai keskipelaajalle, joka passaa';
const RIKKI = 'Jos keskitorjuja ei ehdi torjumaan, laitatorjuja ottaa pallon kohdan – puolustus reagoi tilanteeseen';
const VAPAA = 'Vapaa verkkopelaaja aina irti puolustamaan';
const PIENET = 'Keskitorjuja hakee pienet kun ei ehdi torjumaan';
const TAKA = 'takapelaajat puolustavat samassa linjassa';
const ETU = 'etupelaajat hakevat pienet';
const SIDE18 = 'takakentän pelaajista 1- ja 5-paikan pelaajat on 1m irti sivurajasta ja 2,5m irti takarajasta';
// Slide 23's bullet on the front players covers both sets: coming off the net is the green set,
// helping the block is the base (red) set. Each set quotes only its own verbatim part (M16).
const AVUSTAA_23 = 'sen puolen pelaaja missä pallo enemmän on tai pääasiassa nelospaikka avustaa torjunnassa';
const PEIPIT_23 = 'kakkos- ja nelospaikka hakee peipit';
const VIISTO_23 = 'viitos- ja ykköspaikka puolustaa viistolyönnit';

/**
 * Per situation (and the slide 23 green set): `slide`, `all` (the lines for the
 * whole situation, shown before a player is tapped) and `places` (place → lines).
 */
export const SITUATION_LINES = {
  'lukeva-perus': {
    slide: 18,
    all: [KATSE],
    places: { 4: [LAITA, LAITA_PASSI], 3: [KESKI], 2: [LAITA, LAITA_PASSI], 5: [SIDE18], 1: [SIDE18], 6: ['6-paikan pelaaja on 1m irti takarajasta'] },
  },
  'lukeva-etupassari': {
    slide: 19,
    all: [KATSE, 'kaikki torjujat ovat passarin etupuolella'],
    places: {
      4: ['4-paikan pelaaja on valmiina torjumaan passarin peipin ja auttamaan keskihyökkäyksessä paterissa/takapaterissa/satasessa ja mahdollisessa kolmen metrin hyökkäyksessä 6- ja 1-paikoilta'],
      3: ['3-paikan pelaaja vastaa keskihyökkäyksen torjunnasta, on valmiina kolmen metrin hyökkäykseen sekä vastustajan nelospaikan hyökkäykseen'],
      2: ['2-paikan pelaaja on vastuussa nelospaikan hyökkäyksestä ja avustaa siirrossa sekä 6-paikan hyökkäyksessä'],
      5: [REAGOI], 6: [REAGOI], 1: [REAGOI],
    },
  },
  'lukeva-takapassari': {
    slide: 20,
    all: [KATSE],
    places: {
      4: ['4-paikan pelaaja on vastuussa 2-paikan hyökkäyksestä, avustaa keskihyökkäyksessä ja 6-paikan hyökkäyksessä', LAITA],
      3: ['3-paikan pelaaja on vastuussa keskihyökkäyksestä ja 6-paikan hyökkäyksestä ja lukee tilanteen laitoihin', KESKI],
      2: ['2-paikan pelaaja on vastuussa 4-paikan hyökkäyksessä, avustaa 6-paikan hyökkäyksessä sekä siirrossa', LAITA],
      5: [REAGOI], 6: [REAGOI], 1: [REAGOI],
    },
  },
  'hyokkays-4': {
    slide: 21,
    all: [NOSTAA],
    places: {
      2: ['raja kiinni, laitatorjujan vasen käsi pallon kohdalla'],
      4: ['nelospaikka puolustaa tiukemmat viistot ja hakee tsekit ja peipit, nousee kolmen metrin viivalle'],
      1: ['ykköspaikka hakee peipit ja käsistä sivuun lähtevät'],
      5: ['vitospaikka puolustaa viistolyönnit sekä pitkän kulman ja on valmiina torjunnan kosketuksiin – näkee pelaajan ja pallon'],
      6: ['kuutospaikka ottaa torjunnan kosketukset ja sijoituslyönnit ykkösestä sekä menee torjunnan väliin jos semmoinen jää'],
    },
  },
  'hyokkays-2': {
    slide: 22,
    all: [NOSTAA],
    places: {
      4: ['raja auki, laitatorjujan vasen käsi pallon kohdalla'],
      2: ['kakkospaikka hakee peipit'],
      1: ['ykköspaikka puolustaa mahdollisen viistolyönnin ja hakee tsekit'],
      5: ['vitospaikka puolustaa rajan'],
      6: ['kuutospaikka hakee torjunnan kosketukset ja menee torjunnan väliin jos semmoinen jää'],
    },
  },
  'hyokkays-3': {
    slide: 23,
    all: [NOSTAA],
    places: {
      3: ['torjutaan pallo'],
      4: [AVUSTAA_23, PEIPIT_23],
      2: [PEIPIT_23],
      5: [VIISTO_23], 1: [VIISTO_23],
      6: ['kuutospaikka hakee torjunnan kosketukset'],
    },
  },
  'hyokkays-3-irti-verkolta': {
    slide: 23,
    all: [NOSTAA],
    places: {
      3: ['torjutaan pallo'],
      4: ['hyökkäyksen nopeuden mukaan etukentän pelaajat yrittävät päästä irti verkolta', PEIPIT_23],
      2: ['hyökkäyksen nopeuden mukaan etukentän pelaajat yrittävät päästä irti verkolta', PEIPIT_23],
      5: [VIISTO_23], 1: [VIISTO_23],
      6: ['kuutospaikka hakee torjunnan kosketukset'],
    },
  },
  'rikkonainen-4': { slide: 24, all: [RIKKI], places: { 2: [RIKKI], 3: [PIENET], 4: [VAPAA] } },
  'rikkonainen-2': { slide: 24, all: [RIKKI], places: { 4: [RIKKI], 3: [PIENET], 2: [VAPAA] } },
  'takakentta-1': { slide: 24, all: ['Hyökkäys 1- ja 6-paikoilta'], places: { 4: [ETU], 3: [ETU], 2: [ETU], 5: [TAKA], 6: [TAKA], 1: [TAKA] } },
  'takakentta-6': { slide: 24, all: ['Hyökkäys 1- ja 6-paikoilta'], places: { 4: [ETU], 3: [ETU], 2: [ETU], 5: [TAKA], 6: [TAKA], 1: [TAKA] } },
};
