// 5-1 serve-receive formations: the six base formations ("perusmuodostelma")
// of playbook/pelikirja.md §4 "Vastaanotto: yksi passari takaa (5-1)".
//
// Coordinates follow src/geometry.js (metres; x from the left side line,
// y from the centre line). Each player stands in the default `stance` centred
// on a lane point taken from the playbook's words; the mapping table and every
// deviation from it are in README.md ("Data").
//
// Player ids are line-up slots, stable across rotations, so rotating one
// formation's line-up (M3) lands every id on its place in the next one:
//   P = passari, H = hakkuri, Y1/Y2 = yleispelaajat, K1/K2 = keskipelaajat.
// The libero takes the slot of whichever middle is in the back row (M2), so a
// K slot carries role 'libero' in places 5, 6 and 1.
//
// `receiver` = bold in the playbook table. `reason` is the one-line reason for
// the spot (M7), written later in Finnish by the owner. `spot` keeps the
// playbook's words for the spot.
import { stance } from '../src/geometry.js';

// Width lanes and depths (README.md, "Mapping table").
const X = { vasen: 1.5, 'vasen-keski': 3.0, keskellä: 4.5, 'oikea-keski': 6.0, oikea: 7.5 };
const Y = { verkolla: 0.5, etukenttä: 1.5, hyökkäysraja: 2.7, keskikenttä: 5.0, takakenttä: 7.0 };

const player = (id, role, place, x, y, spot, receiver = false) => ({
  id, role, place, feet: stance(x, y), receiver, reason: null, spot,
});

const formation = (id, players) => ({
  id, system: '5-1', source: `pelikirja.md §4, Passari ${id.slice(1)}-paikalla, perusmuodostelma`, players,
});

export const formations = {
  // Passari 1-paikalla (hakkuri 4, keskipelaaja 3)
  P1: formation('P1', [
    player('H', 'hakkuri', 4, X.vasen, Y.hyökkäysraja, 'etukenttä vasen, hyökkäysrajan tuntumassa'),
    player('K1', 'keskipelaaja', 3, X.keskellä, Y.etukenttä, 'etukenttä keskellä'),
    player('Y1', 'yleispelaaja', 2, X['oikea-keski'], Y.keskikenttä, 'keskikenttä oikea-keski', true),
    // "2:n takana": 0.6 m deeper than 2 so the setter is behind 2, still mid court.
    player('P', 'passari', 1, X.oikea, 5.6, '2:n takana keskikentällä oikealla, lähtee passarin paikalle'),
    player('Y2', 'yleispelaaja', 5, X['vasen-keski'], Y.keskikenttä, 'keskikenttä vasen-keski', true),
    player('K2', 'libero', 6, X.keskellä, Y.keskikenttä, 'keskikenttä keskellä', true),
  ]),

  // Passari 6-paikalla (hakkuri 3, keskipelaaja 2)
  P6: formation('P6', [
    player('Y2', 'yleispelaaja', 4, X.vasen, Y.keskikenttä, 'keskikenttä vasen', true),
    player('H', 'hakkuri', 3, X['oikea-keski'], Y.verkolla, 'verkolla oikea-keski'),
    player('K1', 'keskipelaaja', 2, X.oikea, Y.verkolla, 'verkolla oikealla'),
    player('K2', 'libero', 5, X.keskellä, Y.keskikenttä, 'keskikenttä keskellä', true),
    player('P', 'passari', 6, X['oikea-keski'], Y.etukenttä, 'etukenttä oikea-keski, lähtee passarin paikalle'),
    player('Y1', 'yleispelaaja', 1, X['oikea-keski'], Y.keskikenttä, 'keskikenttä oikea-keski', true),
  ]),

  // Passari 5-paikalla (hakkuri 2, keskipelaaja 4)
  P5: formation('P5', [
    player('K2', 'keskipelaaja', 4, X.vasen, Y.etukenttä, 'etukenttä vasen'),
    player('Y2', 'yleispelaaja', 3, X.vasen, Y.keskikenttä, 'keskikenttä vasen', true),
    player('H', 'hakkuri', 2, X.oikea, Y.etukenttä, 'etukenttä oikea'),
    player('P', 'passari', 5, X['vasen-keski'], Y.etukenttä, 'etukenttä vasen-keski, lähtee passarin paikalle'),
    player('Y1', 'yleispelaaja', 6, X.keskellä, Y.keskikenttä, 'keskikenttä keskellä', true),
    player('K1', 'libero', 1, X.oikea, Y.keskikenttä, 'keskikenttä oikea', true),
  ]),

  // Passari 4-paikalla (hakkuri 1, keskipelaaja 3) ⚠
  P4: formation('P4', [
    // 0.5 m left of the "vasen" lane so that 3 can be "4:n oikealla".
    player('P', 'passari', 4, 1.0, Y.verkolla, 'verkolla vasemmalla'),
    player('K2', 'keskipelaaja', 3, X.vasen, Y.etukenttä, 'etukenttä vasen (4:n oikealla)'),
    player('Y2', 'yleispelaaja', 2, X.vasen, Y.keskikenttä, 'keskikenttä vasen (3:n takana)', true),
    player('Y1', 'yleispelaaja', 5, X['vasen-keski'], Y.keskikenttä, 'keskikenttä vasen-keski', true),
    player('K1', 'libero', 6, X['oikea-keski'], Y.keskikenttä, 'keskikenttä oikea-keski', true),
    player('H', 'hakkuri', 1, X.oikea, Y.takakenttä, 'takakenttä oikea'),
  ]),

  // Passari 3-paikalla (hakkuri 6, keskipelaaja 2)
  P3: formation('P3', [
    player('Y1', 'yleispelaaja', 4, X.vasen, Y.keskikenttä, 'keskikenttä vasen', true),
    player('P', 'passari', 3, X.keskellä, Y.verkolla, 'verkolla keskellä'),
    player('K2', 'keskipelaaja', 2, X.oikea, Y.etukenttä, 'etukenttä oikea'),
    player('K1', 'libero', 5, X['vasen-keski'], Y.keskikenttä, 'keskikenttä vasen-keski', true),
    player('H', 'hakkuri', 6, X.keskellä, Y.takakenttä, 'takakenttä keskellä'),
    player('Y2', 'yleispelaaja', 1, X['oikea-keski'], Y.keskikenttä, 'keskikenttä oikea-keski', true),
  ]),

  // Passari 2-paikalla (hakkuri 5, keskipelaaja 4)
  P2: formation('P2', [
    player('K1', 'keskipelaaja', 4, X.vasen, Y.etukenttä, 'etukenttä vasen'),
    player('Y1', 'yleispelaaja', 3, X.vasen, Y.keskikenttä, 'keskikenttä vasen', true),
    player('P', 'passari', 2, X['oikea-keski'], Y.verkolla, 'verkolla oikea-keski'),
    player('H', 'hakkuri', 5, X['vasen-keski'], Y.takakenttä, 'takakenttä vasen-keski'),
    player('Y2', 'yleispelaaja', 6, X.keskellä, Y.keskikenttä, 'keskikenttä keskellä', true),
    player('K2', 'libero', 1, X.oikea, Y.keskikenttä, 'keskikenttä oikea', true),
  ]),
};

/** Forward rotation order (sideout, M3): the setter goes 1 → 6 → 5 → 4 → 3 → 2. */
export const ROTATION_ORDER = ['P1', 'P6', 'P5', 'P4', 'P3', 'P2'];
