// 5-1 serve-receive formations: the six base formations ("perusmuodostelma")
// of playbook/pelikirja.md §4 "Vastaanotto: yksi passari takaa (5-1)".
//
// Positions are measured from the 2018 playbook diagrams (playbook/
// pelikirja-2018.md, slides 11–16, left diagram on each slide), not chosen:
// each marker centre was converted to metres and rounded to 0.1 m. They are
// examples, not the answer (model.md D4, M9). Each formation's `alternatives`
// holds the right-hand diagram of the same slide (the "Vaihtoehto" column),
// measured the same way; P6 (slide 12) has none. The measurement, calibration and
// provenance table are in README.md ("Data: 2018 slides 11–16").
//
// Coordinates follow src/geometry.js (metres; x from the left side line,
// y from the centre line). Each player stands in the default `stance` centred
// on the measured marker centre.
//
// Player ids are line-up slots, stable across rotations, so rotating one
// formation's line-up (M3) lands every id on its place in the next one:
//   P = passari, H = hakkuri, Y1/Y2 = yleispelaajat, K1/K2 = keskipelaajat.
// The libero takes the slot of whichever middle is in the back row (M2), so a
// K slot carries role 'libero' in places 5, 6 and 1.
//
// `receiver` = in reception on the slide (bold in the playbook table). `reason`
// is the one-line reason for the spot (M7), written later in Finnish by the
// owner. `spot` keeps the current playbook's words for the spot.
import { stance } from '../src/geometry.js';

const player = (id, role, place, x, y, spot, receiver = false) => ({
  id, role, place, feet: stance(x, y), receiver, reason: null, spot,
});

const formation = (id, slide, players, alternatives = []) => ({
  id,
  system: '5-1',
  source: `pelikirja-2018 dia ${slide}, vasen kuva; pelikirja.md §4, Passari ${id.slice(1)}-paikalla, perusmuodostelma`,
  players,
  alternatives,
});

// The alternative on the same slide (right-hand diagram, the "Vaihtoehto"
// column). `name` is the slide sentence that names it, verbatim.
const alternative = (rotation, slide, name, players) => ({
  id: `${rotation}-vaihtoehto`,
  rotation,
  system: '5-1',
  name,
  source: `pelikirja-2018 dia ${slide}, oikea kuva; pelikirja.md §4, Passari ${rotation.slice(1)}-paikalla, vaihtoehto`,
  players,
});

// A formation not on the 2018 slides, made realistic by the serve-start check
// (SM 2026–27 §16.5.3): the owner's line, with the spots derived from each
// player's job within the overlap rule (owner 2026-11-05). Draft spots, to be
// corrected by the owner on the court.
const ownerAlternative = (rotation, key, label, name, source, players) => ({
  id: `${rotation}-${key}`, rotation, system: '5-1', label, name, source, players,
});

export const formations = {
  // Passari 1-paikalla (hakkuri 4, keskipelaaja 3), dia 11
  P1: formation('P1', 11, [
    player('H', 'hakkuri', 4, 0.5, 3.2, 'etukenttä vasen, hyökkäysrajan tuntumassa'),
    player('K1', 'keskipelaaja', 3, 4.5, 2.6, 'etukenttä keskellä'), // x: owner 2026-11-02, oikeakätinen keskipelaaja lähestyy passarin vasemmalta; aloittaa keskeltä ("the more or less best position in the middle"). Dia 11: 5.5,
    player('Y1', 'yleispelaaja', 2, 7.8, 5.8, 'keskikenttä oikea-keski', true),
    player('P', 'passari', 1, 8.7, 6.4, '2:n takana keskikentällä oikealla, lähtee passarin paikalle'),
    player('Y2', 'yleispelaaja', 5, 1.9, 5.8, 'keskikenttä vasen-keski', true),
    player('K2', 'libero', 6, 5.0, 5.8, 'keskikenttä keskellä', true),
  ], [
    alternative('P1', 11, 'nelospaikalta voi siirtää hakkurin nostamaan ja kakkospaikalta yleispelaaja pois nostosta', [
      player('H', 'hakkuri', 4, 1.6, 5.9, 'keskikenttä vasen', true),
      player('K1', 'keskipelaaja', 3, 4.5, 2.6, 'etukenttä keskellä'), // x: kuten perusmuodostelma. Dia 11 oikea: 4.9,
      player('Y1', 'yleispelaaja', 2, 8.1, 2.2, 'verkolla oikealla'),
      player('P', 'passari', 1, 8.6, 3.5, '2:n takana verkolla'),
      player('Y2', 'yleispelaaja', 5, 4.4, 6.0, 'keskikenttä vasen-keski', true),
      player('K2', 'libero', 6, 7.2, 6.0, 'keskikenttä oikea-keski', true),
    ]),
    ownerAlternative('P1', 'kakkonen', 'Hakkuri kakkoseen',
      'Hakkuri lähtee nelosesta kakkoseen, kun syöttäjä on aloittanut syötön. Kakkospaikan yleispelaaja vastaanottaa syötön vasemmalla ja hyökkää nelosesta.',
      'omistaja 2026-11-05; SM 2026–27 §16.5.3', [
      player('H', 'hakkuri', 4, 0.6, 1.0, 'verkolla vasemmalla, lähtee kakkoseen'),
      player('K1', 'keskipelaaja', 3, 1.6, 1.3, 'verkolla hakkurin oikealla puolella, lähtee keskelle'),
      player('Y1', 'yleispelaaja', 2, 2.5, 5.8, 'keskikenttä vasen', true),
      player('P', 'passari', 1, 8.6, 6.6, 'oikealla, kakkosta syvemmällä, lähtee passarin paikalle'),
      player('Y2', 'yleispelaaja', 5, 4.8, 5.9, 'keskikenttä keskellä', true),
      player('K2', 'libero', 6, 7.1, 5.9, 'keskikenttä oikea', true),
    ]),
  ]),

  // Passari 6-paikalla (hakkuri 3, keskipelaaja 2), dia 12 (ei vaihtoehtoa)
  P6: formation('P6', 12, [
    player('Y2', 'yleispelaaja', 4, 1.5, 6.0, 'keskikenttä vasen', true),
    player('H', 'hakkuri', 3, 7.9, 2.0, 'verkolla oikea-keski'),
    player('K1', 'keskipelaaja', 2, 8.4, 3.5, 'verkolla oikealla'),
    player('K2', 'libero', 5, 4.2, 6.3, 'keskikenttä keskellä', true),
    player('P', 'passari', 6, 6.3, 2.6, 'etukenttä oikea-keski, lähtee passarin paikalle'),
    player('Y1', 'yleispelaaja', 1, 7.1, 6.3, 'keskikenttä oikea-keski', true),
  ]),

  // Passari 5-paikalla (hakkuri 2, keskipelaaja 4), dia 13
  P5: formation('P5', 13, [
    player('K2', 'keskipelaaja', 4, 0.8, 2.4, 'etukenttä vasen'),
    player('Y2', 'yleispelaaja', 3, 1.6, 5.9, 'keskikenttä vasen', true),
    player('H', 'hakkuri', 2, 8.3, 2.5, 'etukenttä oikea'),
    player('P', 'passari', 5, 3.5, 3.1, 'etukenttä vasen-keski, lähtee passarin paikalle'),
    player('Y1', 'yleispelaaja', 6, 4.3, 6.1, 'keskikenttä keskellä', true),
    player('K1', 'libero', 1, 7.2, 6.2, 'keskikenttä oikea', true),
  ], [
    alternative('P5', 13, 'tarvittaessa voi vaihtaa hakkurin nostamaan ja kolmospaikalla oleva yleispelaaja pois nostosta', [
      player('K2', 'keskipelaaja', 4, 0.6, 2.0, 'verkolla vasemmalla'),
      player('Y2', 'yleispelaaja', 3, 1.0, 3.6, 'etukenttä vasen'),
      player('H', 'hakkuri', 2, 7.7, 6.3, 'keskikenttä oikea (samalla syvyydellä kuin 1)', true),
      player('P', 'passari', 5, 1.7, 2.4, 'verkolla vasen-keski'),
      player('Y1', 'yleispelaaja', 6, 2.3, 6.5, 'keskikenttä vasen-keski', true),
      player('K1', 'libero', 1, 5.1, 6.4, 'keskikenttä oikea-keski', true),
    ]),
  ]),

  // Passari 4-paikalla (hakkuri 1, keskipelaaja 3) ⚠, dia 14
  P4: formation('P4', 14, [
    player('P', 'passari', 4, 0.5, 0.7, 'verkolla vasemmalla'),
    player('K2', 'keskipelaaja', 3, 1.1, 2.8, 'etukenttä vasen (4:n oikealla)'),
    player('Y2', 'yleispelaaja', 2, 1.5, 6.0, 'keskikenttä vasen (3:n takana)', true),
    player('Y1', 'yleispelaaja', 5, 4.2, 6.1, 'keskikenttä vasen-keski', true),
    player('K1', 'libero', 6, 6.9, 6.2, 'keskikenttä oikea-keski', true),
    player('H', 'hakkuri', 1, 8.3, 8.1, 'takakenttä oikea'),
  ], [
    alternative('P4', 14, 'tarvittaessa voidaan ottaa hakkuri nostamaan ja etukentällä oleva yleispelaaja pois nostosta', [
      player('P', 'passari', 4, 0.6, 0.9, 'verkolla vasemmalla'),
      player('K2', 'keskipelaaja', 3, 0.8, 2.2, 'verkolla vasemmalla (4:n alla)'),
      player('Y2', 'yleispelaaja', 2, 0.9, 3.5, 'etukenttä vasen'),
      player('Y1', 'yleispelaaja', 5, 2.0, 6.2, 'keskikenttä vasen', true),
      player('K1', 'libero', 6, 4.8, 6.2, 'keskikenttä keskellä', true),
      player('H', 'hakkuri', 1, 7.4, 6.2, 'keskikenttä oikea', true),
    ]),
  ]),

  // Passari 3-paikalla (hakkuri 6, keskipelaaja 2), dia 15
  P3: formation('P3', 15, [
    player('Y1', 'yleispelaaja', 4, 1.6, 5.7, 'keskikenttä vasen', true),
    player('P', 'passari', 3, 5.5, 1.2, 'verkolla keskellä'),
    player('K2', 'keskipelaaja', 2, 8.0, 2.8, 'etukenttä oikea'),
    player('K1', 'libero', 5, 4.5, 5.9, 'keskikenttä vasen-keski', true),
    player('H', 'hakkuri', 6, 5.6, 8.0, 'takakenttä keskellä'),
    player('Y2', 'yleispelaaja', 1, 7.1, 5.9, 'keskikenttä oikea-keski', true),
  ], [
    alternative('P3', 15, 'tarvittaessa voi tulla nostamaan ja ottaa nelospaikan yleispelaaja pois nostosta', [
      player('Y1', 'yleispelaaja', 4, 0.6, 2.8, 'etukenttä vasen'),
      player('P', 'passari', 3, 5.6, 1.3, 'verkolla keskellä'),
      player('K2', 'keskipelaaja', 2, 8.1, 2.5, 'etukenttä oikea'),
      player('K1', 'libero', 5, 2.0, 6.0, 'keskikenttä vasen', true),
      player('H', 'hakkuri', 6, 4.6, 6.0, 'keskikenttä keskellä', true),
      player('Y2', 'yleispelaaja', 1, 7.2, 6.1, 'keskikenttä oikea', true),
    ]),
  ]),

  // Passari 2-paikalla (hakkuri 5, keskipelaaja 4), dia 16
  P2: formation('P2', 16, [
    player('K1', 'keskipelaaja', 4, 0.8, 2.8, 'etukenttä vasen'),
    player('Y1', 'yleispelaaja', 3, 1.7, 5.6, 'keskikenttä vasen', true),
    player('P', 'passari', 2, 5.8, 1.4, 'verkolla oikea-keski'),
    player('H', 'hakkuri', 5, 2.8, 8.1, 'takakenttä vasen-keski'),
    player('Y2', 'yleispelaaja', 6, 4.3, 6.0, 'keskikenttä keskellä', true),
    player('K2', 'libero', 1, 7.1, 6.1, 'keskikenttä oikea', true),
  ], [
    alternative('P2', 16, 'tarvittaessa voidaan ottaa hakkuri nostamaan ja kolmospaikalla oleva yleispelaaja pois nostosta', [
      player('K1', 'keskipelaaja', 4, 0.8, 1.9, 'etukenttä vasen'),
      player('Y1', 'yleispelaaja', 3, 1.1, 3.1, 'etukenttä vasen (4:n alla)'),
      player('P', 'passari', 2, 5.8, 1.3, 'verkolla oikea-keski'),
      player('H', 'hakkuri', 5, 1.9, 6.0, 'keskikenttä vasen', true),
      player('Y2', 'yleispelaaja', 6, 4.4, 6.0, 'keskikenttä keskellä', true),
      player('K2', 'libero', 1, 7.0, 6.0, 'keskikenttä oikea', true),
    ]),
  ]),
};

/** Forward rotation order (sideout, M3): the setter goes 1 → 6 → 5 → 4 → 3 → 2. */
export const ROTATION_ORDER = ['P1', 'P6', 'P5', 'P4', 'P3', 'P2'];
