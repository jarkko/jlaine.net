// DRAFT; all owner questions answered 2026-11-28. Defence spots and areas for the 5-1 system,
// from LP Kangasalan pelikirja (Outi Schutskoff, 2018), slides 17–24
// (playbook/pelikirja-2018.md "Dia 17"–"Dia 24"; pelikirja.md §5). Slide 25 (6-up)
// is out of scope (model.md D9); the D9 alternatives A–C are at the end of this file.
//
// ESTIMATED FROM THE SLIDE IMAGES, NOT MEASURED ON A COURT. The slides are
// drawings, not to scale. Each diagram was rendered at 300 dpi and calibrated
// on its own, as for the receive data (README.md "How it was measured"):
// x from the two side lines (0 and 9 m), y from the net (0) to our end line
// (9 m). Marker centres and box/ellipse outlines were converted to metres.
// Spots are rounded to 0.1 m. On these slides a marker is about 1.5 m wide and
// 1.8 m deep on the court scale, so a blocker drawn touching the net has its
// centre about 0.9 m from the net: read y ≈ 0.8–1.2 at the net as "at the net".
// BLOCKER_MAX_Y (1.3 m) is that band plus 0.1 m of drawing slack: a blocker's
// spot is never deeper than that.
//
// Where the slide TEXT gives a distance, the spot uses it and keeps the drawn
// position in `drawn` (slide 18: 1 m from the side line, 2.5 m from the end
// line, 6 is 1 m from the end line; slide 21: 4 rises to the 3 m line).
// Everything else is the drawing.
//
// Two layers (model.md D7):
//   1. which defensive place a player takes by role is standard (slide 17,
//      DEFENCE_PLACE_BY_ROLE below) and is judged right or wrong;
//   2. the exact spot varies; it is compared against the `area` the slide draws
//      for that situation. The area carries the judging; the spot is one
//      club's example, not the answer.
//
// Blockers (owner 2026-11-28: "if the player is off the net, they are not
// blocking"). Each place has an explicit `blocker` flag, true only for the
// players in the situation's `block` list, and every blocker is at the net
// (y ≤ BLOCKER_MAX_Y). A blocker has `area: null`; every other player is a
// defender with an area, except on slides 18–20, which draw no boxes at all.
// Being at the net does not make a player a blocker: on slide 23 (red set) 4
// and 2 stay at the net as defenders, and slide 24's back-row-attack diagrams
// have no block at all (owner: "no, the whole theme of this slide is a broken
// block"); their front players are short-ball defenders ("etupelaajat hakevat
// pienet"), and the two drawn with no ellipse of their own get an area from the
// slide text and the owner, not from the drawing. On slides 21–22 and slide 24
// top-left, the box drawn around the block is the area of the player the slide
// names (owner 2026-11-28), not the blockers'.
//
// Coordinates follow src/geometry.js and data/5-1.js: metres on our 9 × 9 m
// half, seen from our end line facing the net; x from the left side line
// (0, places 4/5) to the right one (9, places 2/1); y from the centre line
// (0, the net) to our end line (9). Opponent markers (`opponents`) are as drawn,
// with negative y on their side; their half is drawn shorter than 9 m.
//
// Shapes:
//   place entry = { place, x, y, blocker, area: area | null,
//                   source: { slide, diagram? }, note, drawn?: { x, y } }
//   area        = { shape: 'rect', x0, y0, x1, y1, drawn }
//               | { shape: 'polygon', points: [[x, y], …], drawn }
//   `drawn` on an area names the outline on the slide ('blue box', 'blue ellipse').
//   Areas are clipped to the court. Ellipses are stored as 24-point polygons.
//   `note` quotes the slide text that gives the job (Finnish, verbatim) and
//   says in English where the slide is unclear. No reason is added that is not
//   on the slide.

export const SOURCE = 'LP Kangasalan pelikirja (Outi Schutskoff, 2018), diat 17–24';
export const STATUS = 'draft: estimated from the slide images, not measured; all owner questions answered 2026-11-28';

/** A blocker's spot is at most this far from the net (metres); see the header. */
export const BLOCKER_MAX_Y = 1.3;
// D17 (owner 12 Dec: "this still doesn't look like a good block to me"): a blocker is drawn
// with the disc touching the net line, its centre one disc radius from the net
// (PLAYER_SIZE / 2, src/geometry.js). The slide sketches overstate the gap (see above); the
// sketch spot is kept in `sketch`.
export const BLOCK_Y = 0.34;

// ---------------------------------------------------------------------------
// Layer 1: defensive place by role (slide 17).

/**
 * Slide 17, "Yleistä puolustuspaikoista". The back row is from the slide. The
 * front row is not on the slide: it is the standard 5-1 blocking line-up
 * (setter or opposite on the right = 2, middle = 3, outside = 4), confirmed by
 * the owner on 2026-11-28. In a 5-1 the setter and the opposite are always in
 * different rows, and the libero replaces the back-row middle, so each row gets
 * each place once.
 */
export const DEFENCE_PLACE_BY_ROLE = {
  backRow: {
    libero: 5,
    keskipelaaja: 5,
    yleispelaaja: 6,
    hakkuri: 1,
    passari: 1,
  },
  frontRow: {
    yleispelaaja: 4,
    keskipelaaja: 3,
    hakkuri: 2,
    passari: 2,
  },
  source: { backRow: { slide: 17 }, frontRow: 'Pohjois-Suomi, 6v6 pelisysteemit (2025), s. 16; omistaja 2026-11-28' },
  notes: {
    backRow: [
      'libero/keskipelaaja puolustaa aina vitospaikalla',
      'tilanteen mukaan tietysti vaihtelua myös pelaajien vahvuuksien mukaan ja vastustajasta riippuen',
      'yleispelaaja puolustaa kuutospaikalla ja on sieltä valmiina hyökkäämään',
      'hakkuri ja passari pelaavat aina ykköspaikalla ja hakkuri on valmiina hyökkäämään sieltä',
    ],
    frontRow: 'Not on the slide. Standard 5-1 blocking positions (setter/opposite right = 2, middle = 3, outside = 4), confirmed by the owner 2026-11-28 and drawn in the Pohjois-Suomi district deck, 6v6 pelisysteemit (2025) p. 16 (defence-tool-audit.md row 4).',
  },
};

/** Defensive place for a role in a row ('front' | 'back'). Throws on an unknown role. */
export function defencePlace(role, row) {
  const table = row === 'front' ? DEFENCE_PLACE_BY_ROLE.frontRow : DEFENCE_PLACE_BY_ROLE.backRow;
  if (row !== 'front' && row !== 'back') throw new RangeError(`row must be 'front' or 'back', not "${row}"`);
  const place = table[role];
  if (place === undefined) throw new RangeError(`no ${row}-row defence place for role "${role}"`);
  return place;
}

// ---------------------------------------------------------------------------
// Builders.

const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;
const clamp = (v) => Math.min(9, Math.max(0, v));

const rect = (x0, y0, x1, y1, drawn) => ({
  shape: 'rect', x0: clamp(x0), y0: clamp(y0), x1: clamp(x1), y1: clamp(y1), drawn,
});

// Sutherland–Hodgman against the court square [0, 9] × [0, 9].
function clipToCourt(points) {
  const edges = [
    [(p) => p[0] >= 0, (a, b) => [0, a[1] + ((b[1] - a[1]) * (0 - a[0])) / (b[0] - a[0])]],
    [(p) => p[0] <= 9, (a, b) => [9, a[1] + ((b[1] - a[1]) * (9 - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= 0, (a, b) => [a[0] + ((b[0] - a[0]) * (0 - a[1])) / (b[1] - a[1]), 0]],
    [(p) => p[1] <= 9, (a, b) => [a[0] + ((b[0] - a[0]) * (9 - a[1])) / (b[1] - a[1]), 9]],
  ];
  let out = points;
  for (const [inside, cut] of edges) {
    const input = out;
    out = [];
    input.forEach((cur, i) => {
      const prev = input[(i + input.length - 1) % input.length];
      if (inside(cur)) {
        if (!inside(prev)) out.push(cut(prev, cur));
        out.push(cur);
      } else if (inside(prev)) {
        out.push(cut(prev, cur));
      }
    });
  }
  return out;
}

/**
 * An ellipse drawn on the slide, as a 24-point polygon clipped to the court.
 * Centre (cx, cy), semi-axes rx, ry (metres), axis rx turned `deg` degrees from
 * +x towards +y (away from the net). Parameters are the outline fitted on the
 * 300 dpi slide and converted to metres.
 */
function ellipse(cx, cy, rx, ry, deg, drawn) {
  const a = (deg * Math.PI) / 180;
  const pts = [];
  for (let i = 0; i < 24; i += 1) {
    const t = (i * 2 * Math.PI) / 24;
    const u = rx * Math.cos(t);
    const v = ry * Math.sin(t);
    pts.push([cx + u * Math.cos(a) - v * Math.sin(a), cy + u * Math.sin(a) + v * Math.cos(a)]);
  }
  return { shape: 'polygon', points: clipToCourt(pts).map(([x, y]) => [r2(x), r2(y)]), drawn };
}

/** Mirror a rectangular area left–right (x → 9 − x); the areas mirrored (slides 21–22) are all boxes. */
function mirrorArea(area) {
  if (!area) return null;
  if (area.shape !== 'rect') throw new RangeError('only boxes are mirrored');
  return { ...area, x0: r1(9 - area.x1), x1: r1(9 - area.x0) };
}

const MIRROR_PLACE = { 1: 5, 2: 4, 3: 3, 4: 2, 5: 1, 6: 6 };

/** One of our places in a situation. `extra` may carry `drawn: {x, y}`. */
const at = (place, x, y, area, note, extra = {}) => ({ place, x: r1(x), y: r1(y), area, note, ...extra });

/** Attach the situation's source and the blocker flag to every place; key them 1–6. */
function placesOf(source, list, block) {
  const places = {};
  for (const p of list) places[p.place] = { ...p, blocker: block.includes(p.place), source: { ...source } };
  return places;
}

const situation = ({ id, name, source, attack, block, notes, opponents = [], places, alternatives = [], ...rest }) => ({
  id, name, system: '5-1', source, attack, block, notes, opponents, places: placesOf(source, places, block), alternatives, ...rest,
});

const alternative = ({ id, alternativeTo, name, source, block, notes, opponents = [], places, ...rest }) => ({
  id, alternativeTo, name, system: '5-1', source, block, notes, opponents, places: placesOf(source, places, block), ...rest,
});

// Lines repeated on slides 21–23.
const PASSARI_NOSTAA = 'passari nostaa puolustuspallot liberolle tai keskipelaajalle, joka passaa';
const KATSE = 'katse kohdistuu pallo – PASSARI – pallo – hyökkääjä';
const TAKAKENTTA_REAGOI = 'takakentän pelaajat reagoivat passiin ja siirtyvät puolustuspaikoille';
// Slides 21–22: the box beside the block is the tip area of the player the
// slide names for tips (1 on slide 21, 2 on slide 22), not the blockers' area.
const TIP_AREA_OWNER = 'Owner 2026-11-28 on the box: "yeah, so it means the area where the mentioned player defends tips. whether the blockers are in that area is slightly irrelevant, although they of course sometimes can also defend bad, high, tips".';

// Slide 24, top diagrams: the back row's drawn ellipses need no job text.
const BACK_ROW_SELF = 'Drawn in the back row; the ellipse is the job (owner 2026-11-28 on a job line: "no, their areas are self-explanatory").';
// Slide 24, bottom diagrams: nobody blocks the back-row attack.
const NO_BLOCK_24 = 'Owner 2026-11-28 on blocking the back-row attack: "no, the whole theme of this slide is a broken block".';

// Slide 18's back-row spots, from its text (used again on slides 19 and 20).
const BACK_18 = {
  5: { x: 1.0, y: 6.5 }, // 1 m from the left side line, 2.5 m from the end line
  1: { x: 8.0, y: 6.5 }, // 1 m from the right side line, 2.5 m from the end line
  6: { x: 4.5, y: 8.0 }, // 1 m from the end line; x: court centre (see note)
};
const SLIDE18_SIDE = 'takakentän pelaajista 1- ja 5-paikan pelaajat on 1m irti sivurajasta ja 2,5m irti takarajasta';
const SLIDE18_SIX = '6-paikan pelaaja on 1m irti takarajasta';

// ---------------------------------------------------------------------------
// Layer 2: situations.

export const situations = {
  // Slide 18 — base reading block.
  'lukeva-perus': situation({
    id: 'lukeva-perus',
    name: 'Lukeva torjunta – perustilanne',
    source: { slide: 18 },
    attack: null,
    block: [4, 3, 2],
    notes: [KATSE, 'tytöillä puolustajat ovat metrin lähempänä'],
    girlsNote: 'Slide 18: "tytöillä puolustajat ovat metrin lähempänä". Not applied: the owner rejected it as too precise (2026-11-28: "this is slightly too precise in my mind already").',
    places: [
      at(4, 2.06, 1.12, null, '"laitatorjujat ovat keskellä omaa torjuntatilaansa"; "laitatorjujat seuraavat vastustajan passia ja ottavat torjuntapaikan tarkasti passista riippuen (mitä on sovittu, raja auki vai kiinni)". Drawn at the net; spot is the drawing.'),
      at(3, 4.5, 1.1, null, '"keskitorjuja on keskellä kenttää". x = court centre from the text (drawn at x 4.6).', { drawn: { x: 4.6, y: 1.1 } }),
      at(2, 7.48, 1.2, null, '"laitatorjujat ovat keskellä omaa torjuntatilaansa"; "laitatorjujat seuraavat vastustajan passia ja ottavat torjuntapaikan tarkasti passista riippuen (mitä on sovittu, raja auki vai kiinni)". Drawn at the net; spot is the drawing.'),
      at(5, BACK_18[5].x, BACK_18[5].y, null, `"${SLIDE18_SIDE}". Spot from the text; the drawing has 5 further in (x 2.0, y 6.1).`, { drawn: { x: 2.0, y: 6.1 } }),
      at(6, BACK_18[6].x, BACK_18[6].y, null, `"${SLIDE18_SIX}". y from the text. The slide gives no x; x = court centre ("takakenttä keskellä, syvimpänä", pelikirja.md §5). Drawn at x 4.9, y 7.1.`, { drawn: { x: 4.9, y: 7.1 } }),
      at(1, BACK_18[1].x, BACK_18[1].y, null, `"${SLIDE18_SIDE}". Spot from the text; the drawing has 1 further in (x 7.5, y 6.0).`, { drawn: { x: 7.5, y: 6.0 } }),
    ],
  }),

  // Slide 19 — reading block, opponent setter in the front row.
  'lukeva-etupassari': situation({
    id: 'lukeva-etupassari',
    name: 'Lukeva torjunta – etupassaritilanne',
    source: { slide: 19 },
    attack: { setter: 'front' },
    block: [4, 3, 2],
    notes: [KATSE, 'kaikki torjujat ovat passarin etupuolella', TAKAKENTTA_REAGOI],
    opponents: [
      { place: 2, x: 3.3, y: -1.0, setter: true },
      { place: 1, x: 0.6, y: -4.0 },
      { place: 6, x: 4.1, y: -4.1 },
      { place: 3, x: 4.9, y: -3.3 },
      { place: 4, x: 9.2, y: -3.4 },
    ],
    places: [
      at(4, 3.34, 0.95, null, '"4-paikan pelaaja on valmiina torjumaan passarin peipin ja auttamaan keskihyökkäyksessä paterissa/takapaterissa/satasessa ja mahdollisessa kolmen metrin hyökkäyksessä 6- ja 1-paikoilta". Drawn at the net in front of the opponent setter (setter drawn at x 3.3).'),
      at(3, 5.46, 0.9, null, '"3-paikan pelaaja vastaa keskihyökkäyksen torjunnasta, on valmiina kolmen metrin hyökkäykseen sekä vastustajan nelospaikan hyökkäykseen"'),
      at(2, 7.66, 0.9, null, '"2-paikan pelaaja on vastuussa nelospaikan hyökkäyksestä ja avustaa siirrossa sekä 6-paikan hyökkäyksessä"'),
      at(5, BACK_18[5].x, BACK_18[5].y, null, `"${TAKAKENTTA_REAGOI}". No distances on this slide; spot from slide 18 ("${SLIDE18_SIDE}"). Drawn at x 2.0, y 6.1.`, { drawn: { x: 2.0, y: 6.1 } }),
      at(6, BACK_18[6].x, BACK_18[6].y, null, `"${TAKAKENTTA_REAGOI}". Spot from slide 18 ("${SLIDE18_SIX}"). Drawn shallower than on slide 18: x 4.7, y 6.6.`, { drawn: { x: 4.7, y: 6.6 } }),
      at(1, BACK_18[1].x, BACK_18[1].y, null, `"${TAKAKENTTA_REAGOI}". Spot from slide 18 ("${SLIDE18_SIDE}"). Drawn at x 7.3, y 6.0.`, { drawn: { x: 7.3, y: 6.0 } }),
    ],
  }),

  // Slide 20 — reading block, opponent setter in the back row (penetrating).
  'lukeva-takapassari': situation({
    id: 'lukeva-takapassari',
    name: 'Lukeva torjunta – takapassaritilanne',
    source: { slide: 20 },
    attack: { setter: 'back' },
    block: [4, 3, 2],
    notes: [KATSE, 'keskitorjuja on keskellä kenttää', 'laitatorjujat ovat keskellä omaa torjuntatilaansa', TAKAKENTTA_REAGOI],
    opponents: [
      { place: 1, x: 3.3, y: -0.9, setter: true },
      { place: 2, x: -0.2, y: -3.7 },
      { place: 6, x: 4.1, y: -4.1 },
      { place: 3, x: 5.2, y: -3.5 },
      { place: 4, x: 9.4, y: -3.6 },
    ],
    places: [
      at(4, 2.06, 1.12, null, '"4-paikan pelaaja on vastuussa 2-paikan hyökkäyksestä, avustaa keskihyökkäyksessä ja 6-paikan hyökkäyksessä"; "laitatorjujat ovat keskellä omaa torjuntatilaansa"'),
      at(3, 4.5, 1.1, null, '"3-paikan pelaaja on vastuussa keskihyökkäyksestä ja 6-paikan hyökkäyksestä ja lukee tilanteen laitoihin"; "keskitorjuja on keskellä kenttää". x = court centre from the text (drawn at x 4.6).', { drawn: { x: 4.6, y: 1.1 } }),
      at(2, 7.48, 1.1, null, '"2-paikan pelaaja on vastuussa 4-paikan hyökkäyksessä, avustaa 6-paikan hyökkäyksessä sekä siirrossa"; "laitatorjujat ovat keskellä omaa torjuntatilaansa"'),
      at(5, BACK_18[5].x, BACK_18[5].y, null, `"${TAKAKENTTA_REAGOI}". Drawn as on slide 18 (x 2.0, y 6.1); spot from slide 18's text ("${SLIDE18_SIDE}").`, { drawn: { x: 2.0, y: 6.1 } }),
      at(6, BACK_18[6].x, BACK_18[6].y, null, `"${TAKAKENTTA_REAGOI}". Drawn as on slide 18 (x 4.9, y 7.1); spot from slide 18's text ("${SLIDE18_SIX}").`, { drawn: { x: 4.9, y: 7.1 } }),
      at(1, BACK_18[1].x, BACK_18[1].y, null, `"${TAKAKENTTA_REAGOI}". Drawn as on slide 18 (x 7.5, y 6.0); spot from slide 18's text ("${SLIDE18_SIDE}").`, { drawn: { x: 7.5, y: 6.0 } }),
    ],
  }),

  // Slide 21 — attack from the opponent's 4 (our right).
  'hyokkays-4': situation({
    id: 'hyokkays-4',
    name: 'Puolustuspaikat: hyökkäys vastustajan nelospaikalta',
    source: { slide: 21 },
    attack: { from: 4 },
    block: [3, 2],
    notes: ['raja kiinni, laitatorjujan vasen käsi pallon kohdalla', PASSARI_NOSTAA],
    opponents: [{ place: 4, x: 8.9, y: -1.3, attacker: true }],
    places: [
      at(3, 7.23, 0.92, null, 'Two-player block with 2, drawn at the net. The slide gives 3 no line of its own. No area: the green box around the block is 1\'s tip area (owner 2026-11-28).'),
      at(2, 8.49, 0.83, null, '"raja kiinni, laitatorjujan vasen käsi pallon kohdalla". Blocks with 3 at the net. No area: the green box around the block is 1\'s tip area (owner 2026-11-28).'),
      at(4, 1.54, 3.0, rect(0.0, 0.1, 4.9, 4.3, 'blue box'),
        '"nelospaikka puolustaa tiukemmat viistot ja hakee tsekit ja peipit, nousee kolmen metrin viivalle". y = 3 m from the text (drawn at y 2.9).',
        { drawn: { x: 1.5, y: 2.9 } }),
      at(1, 7.35, 4.26, rect(4.1, 0.1, 9.0, 5.2, 'green box'),
        `"ykköspaikka hakee peipit ja käsistä sivuun lähtevät". The green box is 1's tip area. ${TIP_AREA_OWNER}`),
      at(5, 1.44, 5.88, rect(0.1, 4.1, 4.6, 8.8, 'purple box'),
        '"vitospaikka puolustaa viistolyönnit sekä pitkän kulman ja on valmiina torjunnan kosketuksiin – näkee pelaajan ja pallon". Arrow drawn from 5 towards the court centre (down and right). The attack line on the slide runs from the attacker to 5.'),
      at(6, 5.19, 7.12, rect(3.6, 5.0, 9.0, 9.0, 'red box'),
        '"kuutospaikka ottaa torjunnan kosketukset ja sijoituslyönnit ykkösestä sekä menee torjunnan väliin jos semmoinen jää". Arrow drawn from 6 to the right.'),
    ],
  }),

  // Slide 22 — attack from the opponent's 2 (our left).
  'hyokkays-2': situation({
    id: 'hyokkays-2',
    name: 'Puolustuspaikat: hyökkäys vastustajan kakkospaikalta',
    source: { slide: 22 },
    attack: { from: 2 },
    block: [4, 3],
    notes: ['raja auki, laitatorjujan vasen käsi pallon kohdalla', PASSARI_NOSTAA],
    opponents: [{ place: 2, x: 0.4, y: -0.9, attacker: true }],
    places: [
      at(4, 1.26, 0.88, null, '"raja auki, laitatorjujan vasen käsi pallon kohdalla". Blocks with 3 at the net. No area: the blue box around the block is 2\'s tip area (owner 2026-11-28).'),
      at(3, 2.34, 0.83, null, 'Two-player block with 4, drawn at the net. The slide gives 3 no line of its own. No area: the blue box around the block is 2\'s tip area (owner 2026-11-28).'),
      at(2, 4.11, 1.82, rect(0.0, 0.1, 5.0, 4.7, 'blue box'),
        `"kakkospaikka hakee peipit". The blue box is 2's tip area. ${TIP_AREA_OWNER}`),
      at(1, 7.61, 3.92, rect(4.6, 0.1, 9.0, 5.2, 'green box'),
        '"ykköspaikka puolustaa mahdollisen viistolyönnin ja hakee tsekit". Arrows drawn from 1 forwards and to the left.'),
      at(5, 0.74, 6.29, rect(0.1, 4.2, 2.7, 9.0, 'purple lane'),
        '"vitospaikka puolustaa rajan". Arrow drawn from 5 forwards. The attack line on the slide runs down the left side line.'),
      at(6, 5.18, 7.37, rect(2.4, 5.0, 9.0, 9.0, 'red box'),
        '"kuutospaikka hakee torjunnan kosketukset ja menee torjunnan väliin jos semmoinen jää". Arrows drawn from 6 both ways.'),
    ],
  }),

  // Slide 23 — attack from the opponent's 3 (middle). Red spots = main;
  // green spots = alternative (see alternatives).
  'hyokkays-3': situation({
    id: 'hyokkays-3',
    name: 'Puolustuspaikat: hyökkäys vastustajan kolmospaikalta',
    source: { slide: 23 },
    attack: { from: 3 },
    block: [3],
    notes: [
      'torjutaan pallo',
      'hyökkäyksen nopeuden mukaan etukentän pelaajat yrittävät päästä irti verkolta tai mennä mukaan torjumaan, sen puolen pelaaja missä pallo enemmän on tai pääasiassa nelospaikka avustaa torjunnassa',
      PASSARI_NOSTAA,
    ],
    reading: 'Red = main, green = alternative (owner 2026-11-28); the green spots go together as one set (see alternatives).',
    opponents: [{ place: 3, x: 4.5, y: -1.0, attacker: true }],
    places: [
      at(3, 4.48, 0.89, null, '"torjutaan pallo". Drawn at the net facing the attacker; no area.'),
      at(4, 3.18, 0.88, ellipse(2.19, 1.52, 2.15, 1.49, 0, 'blue ellipse'),
        '"kakkos- ja nelospaikka hakee peipit"; "…etukentän pelaajat yrittävät päästä irti verkolta tai mennä mukaan torjumaan, sen puolen pelaaja missä pallo enemmän on tai pääasiassa nelospaikka avustaa torjunnassa". Red 4, drawn at the net next to 3.'),
      at(2, 5.89, 0.98, ellipse(6.80, 1.52, 2.31, 1.49, 0, 'blue ellipse'),
        '"kakkos- ja nelospaikka hakee peipit". Red 2, drawn at the net next to 3.'),
      at(5, 1.17, 4.0, ellipse(2.14, 4.94, 2.15, 2.72, 0, 'blue ellipse'),
        '"viitos- ja ykköspaikka puolustaa viistolyönnit". Red 5, mid court left.'),
      at(1, 7.91, 3.91, ellipse(6.76, 5.00, 2.35, 2.73, 0, 'blue ellipse'),
        '"viitos- ja ykköspaikka puolustaa viistolyönnit". Red 1, mid court right.'),
      // the example spot at about 6.5 m (defence-tool-audit.md row 35: FIVB Top Volley p. 22, 6 moves
      // forward against the quick; Yoshida et al. 2017, middle-back 6.54 m); the slide drew 7.89
      at(6, 4.59, 6.5, ellipse(4.51, 7.30, 4.46, 1.73, 0, 'blue ellipse'),
        '"kuutospaikka hakee torjunnan kosketukset". Arrows drawn from 6 both ways along the end line.'),
    ],
    alternatives: [],
  }),

  // Slide 24 — broken block, four diagrams.
  'rikkonainen-4': situation({
    id: 'rikkonainen-4',
    name: 'Puolustuspaikat, kun rikkonainen torjunta: hyökkäys vastustajan nelospaikalta',
    source: { slide: 24, diagram: 'top-left' },
    attack: { from: 4 },
    block: [2],
    notes: [
      'Jos keskitorjuja ei ehdi torjumaan, laitatorjuja ottaa pallon kohdan – puolustus reagoi tilanteeseen',
      'Vapaa verkkopelaaja aina irti puolustamaan',
      'Keskitorjuja hakee pienet kun ei ehdi torjumaan',
    ],
    opponents: [{ place: 4, x: 8.2, y: -1.3, attacker: true }],
    places: [
      at(2, 8.11, 1.08, null, '"Jos keskitorjuja ei ehdi torjumaan, laitatorjuja ottaa pallon kohdan". Blocks alone at the net, so no area. Drawn on the right end of the ellipse around 3, which is 3\'s short-ball area (a blocker inside a defender\'s area, as on slides 21–22).'),
      at(3, 5.35, 2.1, ellipse(6.08, 1.84, 2.80, 1.66, 14, 'blue ellipse'),
        '"Keskitorjuja hakee pienet kun ei ehdi torjumaan". Ellipse tilted; it also reaches the blocker 2.'),
      at(4, 1.64, 3.15, ellipse(2.22, 2.69, 2.09, 2.63, 16, 'blue ellipse'),
        '"Vapaa verkkopelaaja aina irti puolustamaan"'),
      at(5, 2.43, 5.82, ellipse(1.68, 6.48, 1.61, 2.61, 0, 'blue ellipse'), BACK_ROW_SELF),
      at(6, 5.05, 6.47, ellipse(4.58, 6.14, 1.51, 3.06, 0, 'blue ellipse'),
        BACK_ROW_SELF),
      at(1, 7.51, 6.63, ellipse(7.43, 5.90, 1.51, 3.07, 0, 'blue ellipse'),
        BACK_ROW_SELF),
    ],
  }),

  'rikkonainen-2': situation({
    id: 'rikkonainen-2',
    name: 'Puolustuspaikat, kun rikkonainen torjunta: hyökkäys vastustajan kakkospaikalta',
    source: { slide: 24, diagram: 'top-right' },
    attack: { from: 2 },
    block: [4],
    notes: [
      'Jos keskitorjuja ei ehdi torjumaan, laitatorjuja ottaa pallon kohdan – puolustus reagoi tilanteeseen',
      'Vapaa verkkopelaaja aina irti puolustamaan',
      'Keskitorjuja hakee pienet kun ei ehdi torjumaan',
    ],
    opponents: [{ place: 2, x: 0.9, y: -1.2, attacker: true }],
    places: [
      at(4, 0.89, 1.09, null, '"Jos keskitorjuja ei ehdi torjumaan, laitatorjuja ottaa pallon kohdan". Blocks alone at the net; no ellipse.'),
      at(3, 3.82, 2.29, ellipse(3.03, 2.02, 2.10, 1.70, -31, 'blue ellipse'),
        '"Keskitorjuja hakee pienet kun ei ehdi torjumaan". Ellipse tilted.'),
      at(2, 7.38, 2.8, ellipse(6.91, 1.92, 2.01, 1.68, 0, 'blue ellipse'),
        '"Vapaa verkkopelaaja aina irti puolustamaan"'),
      at(5, 1.58, 6.38, ellipse(1.41, 5.95, 1.30, 3.01, 0, 'blue ellipse'),
        BACK_ROW_SELF),
      at(6, 4.26, 6.29, ellipse(4.13, 6.19, 1.44, 2.88, 0, 'blue ellipse'),
        BACK_ROW_SELF),
      at(1, 7.02, 5.88, ellipse(7.19, 6.38, 1.80, 2.75, 0, 'blue ellipse'),
        BACK_ROW_SELF),
    ],
  }),

  'takakentta-1': situation({
    id: 'takakentta-1',
    name: 'Puolustuspaikat, kun rikkonainen torjunta: hyökkäys vastustajan 1-paikalta',
    source: { slide: 24, diagram: 'bottom-left' },
    attack: { from: 1, backRow: true },
    block: [],
    notes: ['Hyökkäys 1- ja 6-paikoilta', 'takapelaajat puolustavat samassa linjassa, etupelaajat hakevat pienet'],
    opponents: [{ place: 1, x: 0.8, y: -3.5, attacker: true }],
    places: [
      // Not drawn: an ellipse with the mean radii of the other two front
      // players' ellipses in this diagram (3 and 2), centred on the drawn spot.
      at(4, 0.78, 1.04, ellipse(0.78, 1.04, 2.25, 2.01, 0, 'not drawn (slide text + owner 2026-11-28)'),
        `"etupelaajat hakevat pienet". Front-row short-ball defender, not a blocker. ${NO_BLOCK_24} Drawn at the net on the left, on the edge of 3's ellipse, with no ellipse of its own; the area is from the slide text and the owner, sized like the other front players' ellipses.`),
      at(3, 3.82, 1.98, ellipse(3.03, 2.15, 2.52, 1.95, -36, 'blue ellipse'),
        '"etupelaajat hakevat pienet". Ellipse tilted.'),
      at(2, 7.51, 2.58, ellipse(6.88, 2.07, 1.97, 2.07, 0, 'blue ellipse'),
        '"etupelaajat hakevat pienet"'),
      at(5, 1.45, 6.49, ellipse(1.39, 5.83, 1.51, 2.98, 0, 'blue ellipse'),
        '"takapelaajat puolustavat samassa linjassa"'),
      at(6, 4.07, 6.4, ellipse(4.29, 5.78, 1.50, 3.05, 0, 'blue ellipse'),
        '"takapelaajat puolustavat samassa linjassa"'),
      at(1, 7.14, 6.36, ellipse(7.36, 6.47, 1.67, 2.60, 0, 'blue ellipse'),
        '"takapelaajat puolustavat samassa linjassa"'),
    ],
  }),

  'takakentta-6': situation({
    id: 'takakentta-6',
    name: 'Puolustuspaikat, kun rikkonainen torjunta: hyökkäys vastustajan 6-paikalta',
    source: { slide: 24, diagram: 'bottom-right' },
    attack: { from: 6, backRow: true },
    block: [],
    notes: ['Hyökkäys 1- ja 6-paikoilta', 'takapelaajat puolustavat samassa linjassa, etupelaajat hakevat pienet'],
    opponents: [{ place: 6, x: 4.3, y: -3.9, attacker: true }],
    places: [
      at(4, 1.41, 2.74, ellipse(1.92, 2.40, 1.93, 2.41, 0, 'blue ellipse'),
        '"etupelaajat hakevat pienet"'),
      // Not drawn: an ellipse with the mean radii of the other two front
      // players' ellipses in this diagram (4 and 2), centred on the drawn spot.
      at(3, 4.37, 1.15, ellipse(4.37, 1.15, 2.00, 2.39, 0, 'not drawn (slide text + owner 2026-11-28)'),
        `"etupelaajat hakevat pienet". Front-row short-ball defender, not a blocker. ${NO_BLOCK_24} Drawn near the net in the centre, between the two front ellipses, with no ellipse of its own; the area is from the slide text and the owner, sized like the other front players' ellipses.`),
      at(2, 7.33, 2.71, ellipse(6.93, 2.35, 2.06, 2.36, 0, 'blue ellipse'),
        '"etupelaajat hakevat pienet"'),
      at(5, 1.76, 6.71, ellipse(1.49, 6.30, 1.46, 2.62, 0, 'blue ellipse'),
        '"takapelaajat puolustavat samassa linjassa"'),
      at(6, 4.5, 6.71, ellipse(4.42, 6.36, 1.46, 2.69, 0, 'blue ellipse'),
        '"takapelaajat puolustavat samassa linjassa"'),
      at(1, 7.39, 6.58, ellipse(7.41, 6.67, 1.70, 2.42, 0, 'blue ellipse'),
        '"takapelaajat puolustavat samassa linjassa"'),
    ],
  }),
};

// ---------------------------------------------------------------------------
// Alternatives.

// Slide 23, green spots, one set: 4 and 2 off the net, 5 and 1 deeper on the
// angle lines; 3 blocks, 6 as in the main (red) diagram. Owner 2026-11-28.
situations['hyokkays-3'].alternatives.push(alternative({
  id: 'hyokkays-3-irti-verkolta',
  alternativeTo: 'hyokkays-3',
  name: 'Vihreät paikat (dia 23)',
  source: { slide: 23, diagram: 'green' },
  block: [3],
  notes: situations['hyokkays-3'].notes,
  reason: 'Owner 2026-11-28: "the green is the alternative where the outsides don\'t have time to block the middle attack, i.e. they back up to defend. then the back court also moves to different spots". Green 4, 2, 5 and 1 go together as one set; 3 blocks, 6 as in the main diagram.',
  opponents: situations['hyokkays-3'].opponents,
  places: [
    at(3, 4.48, 0.89, null, '"torjutaan pallo". Blocks; same spot as the red diagram.'),
    at(4, 2.19, 1.62, situations['hyokkays-3'].places[4].area,
      '"hyökkäyksen nopeuden mukaan etukentän pelaajat yrittävät päästä irti verkolta…"; "kakkos- ja nelospaikka hakee peipit". Green 4, off the net.'),
    at(2, 6.83, 1.62, situations['hyokkays-3'].places[2].area,
      '"hyökkäyksen nopeuden mukaan etukentän pelaajat yrittävät päästä irti verkolta…"; "kakkos- ja nelospaikka hakee peipit". Green 2, off the net.'),
    at(5, 1.68, 5.92, situations['hyokkays-3'].places[5].area,
      '"viitos- ja ykköspaikka puolustaa viistolyönnit". Green 5, deeper, on the angle line drawn from the attacker.'),
    at(1, 7.31, 5.92, situations['hyokkays-3'].places[1].area,
      '"viitos- ja ykköspaikka puolustaa viistolyönnit". Green 1, deeper, on the angle line drawn from the attacker.'),
    at(6, 4.59, 7.89, situations['hyokkays-3'].places[6].area, '"kuutospaikka hakee torjunnan kosketukset". Same as the red diagram.'),
  ],
}));


// ---------------------------------------------------------------------------
// D9 alternatives A and B: opponent-dependent, never replacing the playbook.
// PENDING OWNER CHECK: every spot and area below is DERIVED from the playbook's
// own drawn spots and areas (slides 21–22, mirrored where the call is the
// mirror), as playbook/research/defence-systems.md §4 describes. Nothing is
// drawn on a slide for them and no spot is invented: each place names the
// playbook place it is taken from. The UI shows them as equal tabs (D10).

const PENDING = 'pending owner check (D9): derived from the playbook areas, not drawn on a slide';

/** A place of another situation, mirrored left–right (x → 9 − x; places 4 ↔ 2, 5 ↔ 1). */
function mirroredFrom(situationId, place) {
  const p = situations[situationId].places[place];
  return at(MIRROR_PLACE[place], 9 - p.x, p.y, mirrorArea(p.area),
    `Derived: slide ${situations[situationId].source.slide} place ${place}, mirrored.`);
}
/** A place of another situation, as it is. */
function copiedFrom(situationId, place) {
  const p = situations[situationId].places[place];
  return at(place, p.x, p.y, p.area, `Derived: slide ${situations[situationId].source.slide} place ${place}, as drawn.`);
}
const mirrorOpponent = (o) => ({ ...o, place: { 1: 5, 2: 4, 3: 3, 4: 2, 5: 1, 6: 6 }[o.place], x: r1(9 - o.x) });

// A, against their 4: the other block call, line open. The mirror of slide 22
// (Team Alberta 15U–18U, cross-court block, mirrored; defence-systems.md §1a, §4 A):
// 1 digs the line deep, off-blocker 4 takes tips behind the block, 5 the cross, 6 deep.
situations['hyokkays-4'].alternatives.push(alternative({
  id: 'hyokkays-4-raja-auki',
  alternativeTo: 'hyokkays-4',
  kind: 'A',
  name: 'Raja auki',
  source: { slide: 22, diagram: 'mirrored' },
  derived: true,
  pending: PENDING,
  research: 'defence-systems.md §4 A: "Their 4 with the line open: 1 digs the line deep, off-blocker 4 takes tips behind the block, 5 cross, 6 deep." Team Alberta 15U–18U (2024), pp. 33–39.',
  block: [3, 2],
  notes: [],
  opponents: situations['hyokkays-2'].opponents.map(mirrorOpponent),
  places: [2, 3, 4, 5, 6, 1].map((pl) => mirroredFrom('hyokkays-2', pl)),
}));

// A, against their 2: the other block call, line closed. The mirror of slide 21
// (defence-systems.md §4 A): 5 comes up for tips, off-blocker 2 takes the sharp
// cross and tips, 1 the cross, 6 deep behind the block.
situations['hyokkays-2'].alternatives.push(alternative({
  id: 'hyokkays-2-raja-kiinni',
  alternativeTo: 'hyokkays-2',
  kind: 'A',
  name: 'Raja kiinni',
  source: { slide: 21, diagram: 'mirrored' },
  derived: true,
  pending: PENDING,
  research: 'defence-systems.md §4 A: "Their 2 with the line closed: 5 comes up for tips, off-blocker 2 takes sharp cross and tips, 1 cross, 6 deep behind the block." Team Alberta 15U–18U (2024), pp. 33–39.',
  block: [4, 3],
  notes: [],
  opponents: situations['hyokkays-4'].opponents.map(mirrorOpponent),
  places: [2, 3, 4, 5, 6, 1].map((pl) => mirroredFrom('hyokkays-4', pl)),
}));

// B, against their 4: pure perimeter. Slide 21's block (line closed) and its 4
// and 5; 1 stays deep on the line and 6 deep in the middle, both taken from the
// line-open call (A above, the mirror of slide 22's 5 and 6).
// defence-systems.md §4 B (Forman, Gibboney/AVCA).
{
  const a = situations['hyokkays-4'].alternatives.find((x) => x.id === 'hyokkays-4-raja-auki');
  const fromA = (pl) => ({ ...a.places[pl], note: `Derived: as in the line-open alternative, ${a.places[pl].note.replace(/^Derived: /, '')}` });
  situations['hyokkays-4'].alternatives.push(alternative({
    id: 'hyokkays-4-perimetri',
    alternativeTo: 'hyokkays-4',
    kind: 'B',
    name: 'Perimetripuolustus',
    source: { slide: 21, diagram: 'with 1 and 6 deep' },
    derived: true,
    pending: PENDING,
    research: 'defence-systems.md §4 B: "1 stays deep on the line instead of coming up; off-blocker 4 takes the tips; 6 stays deep in the middle." Forman (coachingvb); Gibboney (AVCA 2014).',
    block: [3, 2],
    notes: [],
    opponents: situations['hyokkays-4'].opponents,
    places: [copiedFrom('hyokkays-4', 3), copiedFrom('hyokkays-4', 2), copiedFrom('hyokkays-4', 4),
      copiedFrom('hyokkays-4', 5), fromA(1), fromA(6)],
  }));
}

// ---------------------------------------------------------------------------
// D13: the fast sets with no playbook slide, satanen (slide) and the fast set to their 4
// (shoot). PENDING OWNER CHECK. Not drawn on any slide: derived from the jobs and the
// rules, and from slide 24, the broken block, because a fast set to the side is
// played so that the middle blocker cannot get there (Yoshida et al. 2017: against
// side attacks with about 1 s from set to hit, a double block is hard to form).
// Satanen: their middle hits from behind their setter, at their 2: our 4 blocks
// alone, as on slide 24 top-right. The fast set to their 4: our 2 blocks alone, as
// on slide 24 top-left. Spots and areas are the slide's own, unchanged.
// playbook/research/quick-sets-defence.md.

// The middle's rule (owner, 12 Dec: "in general the mb blocks if they can, only if not they drop
// off"; research: playbook/research/middle-blocker-block-or-release.md): 3 is in the block in every situation, except where the
// middle can't make it. That is slide 24's broken block as drawn (rikkonainen-4, -2: "Keskitorjuja
// hakee pienet kun ei ehdi torjumaan") and the broken block against their 1, marked `cantMakeIt`;
// the fast sets keep slide 24's drop-off spot only as data (`cantMakeIt` on their 3), never as
// the answer. Close or release: a middle who can't seal the seam leaves the net.
for (const id of ['rikkonainen-4', 'rikkonainen-2']) situations[id].places[3].cantMakeIt = true;
// takakentta-1 (below) marks its own 3
const PENDING_FAST = 'pending owner check (D13) and research (D19): derived from slide 24, not drawn on a slide';
// The middle never gives up the net (owner, 12 Dec: "I would challenge this notion that the mb
// drops off the net on a fast set to four"; "there can be an ok double block for a faster outside
// attack"): on the fast set to their 4, 3 is in a normal double block in front of the attack point, shoulder
// to shoulder with the outside blocker on the ball (D17, D19). Slide 24 stays the base for
// everyone else. Research pending.
const MIDDLE_BLOCKS = 'Derived: 3 stays at the net and blocks with the outside blocker, shoulder to shoulder in front of the attack point (D17, D19; owner 12 Dec: "there can be an ok double block for a faster outside attack"). Not slide 24\'s 3, who takes the short balls. Research pending.';
const FREE_FAST_Y = 1.7, FREE_BACK_ROW_Y = 1.5;
function fastFrom(id, base, name, opponents, middleBlocks) {
  const b = situations[base];
  situations[id] = situation({
    id, name, source: { ...b.source }, derived: true, pending: PENDING_FAST,
    research: 'playbook/research/quick-sets-defence.md; Yoshida, Nishi, Fukuda & Endo (2017), Journal of Volleyball Sciences 19(1)',
    attack: { ...b.attack, fast: true }, block: middleBlocks ? [...b.block, 3] : [...b.block], notes: [], opponents,
    places: [1, 2, 3, 4, 5, 6].map((pl) => (pl === 3 && middleBlocks
      ? at(3, b.places[3].x, BLOCK_Y, null, MIDDLE_BLOCKS, { cantMakeIt: { x: b.places[3].x, y: b.places[3].y, area: b.places[3].area } })
      : copiedFrom(base, pl))),
  });
}
// D13, D19: on the slide our 4 blocks on the ball and 3 closes inside (playbook/research/
// middle-blocker-block-or-release.md §4: Afonso, Mesquita & Marcelino 2008; Team Alberta 15U–18U).
fastFrom('satanen', 'rikkonainen-2', 'Puolustuspaikat: satanen', [{ place: 3, x: 1.6, y: -1.2, attacker: true }], true);
fastFrom('nopea-4', 'rikkonainen-4', 'Puolustuspaikat: nopea passi vastustajan nelospaikalle', [{ place: 4, x: 7.9, y: -1.3, attacker: true }], true);
// The free front player on a fast set has no time to drop far: example spot 1.7 m off the net, in
// slide 24's area (defence-tool-audit.md row 40: Yoshida et al. 2017, 1.72 m; USAV VSS, ~1.5 m).
// Derived.
for (const v of [situations['nopea-4']]) Object.assign(v.places[4], { y: FREE_FAST_Y, sketch: { x: v.places[4].x, y: v.places[4].y }, derived: 'defence-tool-audit.md row 40' });

// D15, D16: a back-row attack from their 6 or 1. PENDING OWNER CHECK. The middle always
// blocks it: it is a high set from behind 3 m (owner 12 Dec: "How would middle block ever
// drop to defend in a pipe attack like this?"). Slides 19–20 block it: "3-paikan pelaaja
// vastaa keskihyökkäyksestä ja 6-paikan hyökkäyksestä" (dia 20), 4 "auttamaan …
// mahdollisessa kolmen metrin hyökkäyksessä 6- ja 1-paikoilta" (dia 19), "4-paikan pelaaja …
// avustaa … 6-paikan hyökkäyksessä" (dia 20). A broken block is one blocker instead of two,
// as on slide 24's top diagrams (owner 12 Dec: "rikkonainen torjunta doesn't mean
// non-existent"). Slide 24's bottom diagrams (nobody blocks) are kept as data, the base of
// the spots below, and are never a playable situation; their ids now name the broken block,
// so shared links open it.
//   Rikkonainen: 3 blocks alone; the helper plays off the net for short balls.
//   Ehjä: 3 and 4 block together, as slide 22's two-player block (4 beside 3).
// Everyone else keeps slide 24's spot, area and job (front players take the short balls,
// the back row in line).
export const SLIDE_24_BACK_ROW = { 'takakentta-1': situations['takakentta-1'], 'takakentta-6': situations['takakentta-6'] };
const PENDING_BACK = 'pending owner check (D15, D16): derived from slides 19–20, 22 and 24, not drawn on a slide';
const SLIDES_19_20 = 'Slides 19–20: "3-paikan pelaaja vastaa keskihyökkäyksestä ja 6-paikan hyökkäyksestä"; "on valmiina kolmen metrin hyökkäykseen".';
function backRow(id, from, block, own) {
  const b = SLIDE_24_BACK_ROW[`takakentta-${from}`];
  situations[id] = situation({
    id, name: `Puolustuspaikat: hyökkäys vastustajan ${from}-paikalta${block.length > 1 ? '' : ', rikkonainen torjunta'}`,
    source: { ...b.source }, derived: true, pending: PENDING_BACK,
    attack: { ...b.attack }, block, notes: [], opponents: b.opponents.map((o) => ({ ...o })),
    places: [1, 2, 3, 4, 5, 6].map((pl) => own[pl] || copiedFrom(`takakentta-${from}`, pl)),
  });
}
{
  const s22 = situations['hyokkays-2'].places, s23 = situations['hyokkays-3'].places;
  const s24six = SLIDE_24_BACK_ROW['takakentta-6'].places[3];
  const free4 = situations['rikkonainen-4'].places[4];
  // slide 24 draws 3 off the net against their 6 (owner 12 Dec: "quite far from the net here, so it
  // doesn't look like blocking to me"): centred where slide 24 draws 3, at slide 23's block distance
  const three6 = at(3, s24six.x, s23[3].y, null, `Derived: blocks at the net in the centre: x from slide 24, net distance from slide 23's block. ${SLIDES_19_20}`);
  const three1 = at(3, s22[3].x, s22[3].y, null, `Derived: blocks shifted toward our left, at slide 22's 3. ${SLIDES_19_20}`);
  const gap = s22[3].x - s22[4].x;
  // D16 amended, D19 (owner 12 Dec: "the OH and MB are mixed up"): against their 1 our 4 is already
  // on that side and blocks alone on the ball; 3 is the one who can't make it and drops off for
  // the short balls, at the spot of slide 24's free front player. Research pending.
  backRow('takakentta-1', 1, [4], {
    4: at(4, three1.x, three1.y, null, 'Derived: blocks alone on the ball; the outside is already on that side (D16 amended, D19; owner 12 Dec: "the OH and MB are mixed up as well"). Research pending.'),
    3: at(3, free4.x, free4.y, free4.area, 'Derived: the middle can\'t make it (D19) and plays off the net for short balls, at slide 24\'s free front player\'s spot ("Vapaa verkkopelaaja aina irti puolustamaan"). Research pending.', { cantMakeIt: true }),
  });
  backRow('takakentta-6', 6, [3], { 3: three6 });
  backRow('takakentta-1-ehja', 1, [4, 3], {
    3: three1,
    4: at(4, s22[4].x, s22[4].y, null, 'Derived: blocks beside 3, as slide 22\'s two-player block. Slide 19: 4 "auttamaan … mahdollisessa kolmen metrin hyökkäyksessä 6- ja 1-paikoilta".'),
  });
  backRow('takakentta-6-ehja', 6, [4, 3], {
    3: three6,
    4: at(4, three6.x - gap, s22[4].y, null, 'Derived: blocks beside 3 at slide 22\'s two-player spacing. Slides 19–20: 4 helps on the attack from 6 ("avustaa … 6-paikan hyökkäyksessä").'),
  });
  // Against a back-row attack the front players who don't block take the short balls about 1.5 m
  // off the net, in slide 24's areas (defence-tool-audit.md row 47: Yoshida et al. 2017, the front
  // players within 1 m at the hit on the pipe). Derived.
  for (const id of ['takakentta-1', 'takakentta-6', 'takakentta-1-ehja', 'takakentta-6-ehja']) {
    for (const p of Object.values(situations[id].places)) {
      if (p.place > 4 || p.place === 1 || p.blocker) continue;
      Object.assign(p, { sketch: { x: p.x, y: p.y }, y: FREE_BACK_ROW_Y, derived: 'defence-tool-audit.md row 47' });
    }
  }
}

// D9 alternative C: the libero at 6 and the outside hitter at 5 (back row only).
// Accepted as right in place by role in every version (M13); shown as its own
// version with the playbook's spots. defence-systems.md §1c, §4 C (Forman, GMS).
export const DEFENCE_PLACE_BY_ROLE_LIBERO_6 = {
  backRow: { ...DEFENCE_PLACE_BY_ROLE.backRow, libero: 6, keskipelaaja: 6, yleispelaaja: 5 },
  frontRow: DEFENCE_PLACE_BY_ROLE.frontRow,
  pending: 'D9 C, owner-chosen; research: defence-systems.md §1c, §4 C',
};

// D20: in defence the rotations differ only by our setter's row (owner, 13 Dec: "the only
// difference in general is whether the setter is front or backrow"). The table above goes by
// role and row, and in a 5-1 every rotation with the setter in the same row puts the same
// roles in each row, so its three rotations give the same places and spots (defence-draft.test.js).
// The first rotation of each row is the one drawn: the setter at 2 (front row) or at 1 (back row).
export const SETTER_ROWS = { front: ['P2', 'P3', 'P4'], back: ['P1', 'P6', 'P5'] };
/** The setter's row ('front' | 'back') in a rotation id 'P1'–'P6'. */
export const setterRowOf = (rid) => (SETTER_ROWS.front.includes(rid) ? 'front' : 'back');

// ---------------------------------------------------------------------------
// Versions (D9, D10): the playbook situation first, then its alternatives in
// the order above (the slide 23 green set, A, B), then C, the libero at 6 with
// the playbook's spots. Each version carries the role table it is judged by.

const KIND = (a) => a.kind || (a.id === 'hyokkays-3-irti-verkolta' ? 'green' : 'alt');

/** The versions of a situation a team can play, each { id, kind, table, places, block, opponents, source, … }. */
export function versionsOf(s) {
  return [
    { ...s, kind: 'playbook', table: DEFENCE_PLACE_BY_ROLE },
    ...s.alternatives.map((a) => ({ ...a, kind: KIND(a), table: DEFENCE_PLACE_BY_ROLE, attack: s.attack })),
    { ...s, id: `${s.id}-libero-6`, kind: 'C', alternativeTo: s.id, table: DEFENCE_PLACE_BY_ROLE_LIBERO_6, pending: DEFENCE_PLACE_BY_ROLE_LIBERO_6.pending },
  ];
}

// ---------------------------------------------------------------------------
// D17, D18: the attack point, where their attacker hits the ball (owner, 12 Dec: "the ball
// also needs to be in the realistic position. now it would hit the antenna"). Derived, not
// drawn on a slide: an outside set (to their 4 or 2) is hit about 1 m inside the sideline,
// inside the antenna; a front-row attack about 0.7 m off the net on their side; the fast
// sets (satanen, the fast set to 4) and the middle at the attacker's own x, 0.6 m off the
// net; a back-row attack (their 6, their 1) takes off behind the 3 m line and is hit in
// front of it, 2 m from the net, at the attacker's x. One source: the ball flies here, the
// block lines up on it (below) and the attacker is drawn on its x (the sketch x stays in
// `sketch`). y < 0 is their side.
export const ATTACK_POINT_RULE = {
  // the slide is hit about 1 m from the sideline (Lajilinjaukset 2025, 100 hyökkääminen;
  // defence-tool-audit.md row 41)
  slideSidelineIn: 1, sidelineIn: 1, frontOffNet: 0.7, fastOffNet: 0.6, backRowOffNet: 2 };
function attackPointOf(s) {
  const att = (s.opponents || []).find((o) => o.attacker);
  if (!att || !s.attack) return null;
  const R = ATTACK_POINT_RULE, x = att.sketch ? att.sketch.x : att.x;
  if (s.attack.backRow) return { x, y: -R.backRowOffNet, derived: 'back-row attack: hit in front of the 3 m line, at the attacker\'s x' };
  if (s.id === 'satanen') return { x: R.slideSidelineIn, y: -R.fastOffNet, derived: 'the slide: hit about 1 m from the sideline (Lajilinjaukset 2025)' };
  if (s.attack.fast || s.attack.from === 3) return { x, y: -R.fastOffNet, derived: 'fast or middle attack: at the attacker\'s x, close to the net' };
  return { x: s.attack.from === 4 ? 9 - R.sidelineIn : R.sidelineIn, y: -R.frontOffNet, derived: 'outside set: hit 1 m inside the sideline, inside the antenna' };
}
for (const s of Object.values(situations)) {
  const ap = attackPointOf(s);
  for (const v of [s, ...s.alternatives]) {
    v.attackPoint = ap;
    if (!ap) continue;
    v.opponents = v.opponents.map((o) => (o.attacker && o.x !== ap.x ? { ...o, sketch: o.sketch || { x: o.x, y: o.y }, x: ap.x } : o));
  }
}

// ---------------------------------------------------------------------------
// D17: every block is set in front of the attacker (owner, 12 Dec). PENDING OWNER CHECK
// for the lateral moves from the sketches (each blocker keeps its sketch spot in `sketch`).
// One blocker: on the attacker's x ("laitatorjuja ottaa pallon kohdan", slide 24).
// Two blockers, by the block call: line closed puts the outside blocker on the ball, line
// open puts them one disc inside the ball; the second blocker closes inside, shoulder to
// shoulder. Against their 6 the pair is centred on the attacker. No attacker (slides
// 18–20, before the set): only the net distance changes.
const BLOCK_CALL = {
  'hyokkays-4': 'closed', 'hyokkays-4-perimetri': 'closed', 'hyokkays-4-raja-auki': 'open',
  'hyokkays-2': 'open', 'hyokkays-2-raja-kiinni': 'closed',
  'takakentta-1-ehja': 'closed', 'takakentta-6-ehja': 'centre',
  'nopea-4': 'closed', satanen: 'closed',
};
const RADIUS = BLOCK_Y;
const clampX = (x) => Math.min(9 - RADIUS, Math.max(RADIUS, x));
function lineUp(v) {
  const bl = Object.values(v.places).filter((p) => p.blocker);
  if (!bl.length) return;
  for (const p of bl) if (!p.sketch) p.sketch = { x: p.x, y: p.y };
  // the block lines up on the attack point (D18), the attacker's x
  const att = v.attackPoint;
  const xs = new Map();
  if (att && bl.length === 1) xs.set(bl[0], clampX(att.x));
  else if (att && bl.length === 2) {
    const call = BLOCK_CALL[v.id];
    if (!call) throw new Error(`${v.id}: a two-player block needs its block call`);
    const [left, right] = [...bl].sort((a, b) => a.x - b.x);
    if (call === 'centre') { xs.set(left, att.x - RADIUS); xs.set(right, att.x + RADIUS); } else {
      const inward = att.x < 4.5 ? 1 : -1;
      const [outside, inside] = inward > 0 ? [left, right] : [right, left];
      // line closed: the inside hand on the ball, so the body sits one disc radius outside it;
      // line open: the outside hand on the ball, one radius inside (USAV VSS; defence-tool-audit.md row 17)
      const out = clampX(att.x + (call === 'closed' ? -inward : inward) * RADIUS);
      xs.set(outside, out);
      xs.set(inside, out + inward * 2 * RADIUS);
    }
  }
  for (const p of bl) { if (xs.has(p)) p.x = xs.get(p); p.y = BLOCK_Y; }
}
for (const s of Object.values(situations)) for (const v of [s, ...s.alternatives]) lineUp(v);
