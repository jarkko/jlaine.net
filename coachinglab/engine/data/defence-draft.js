// DRAFT; all owner questions answered 2026-11-28. Defence spots and areas for the 5-1 system,
// from LP Kangasalan pelikirja (Outi Schutskoff, 2018), slides 17–25
// (playbook/pelikirja-2018.md "Dia 17"–"Dia 25"; pelikirja.md §5).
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
// line, 6 is 1 m from the end line; slide 21: 4 rises to the 3 m line; slide 25:
// 6 at 3–4 m, the free net player at 3 m). Everything else is the drawing.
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

export const SOURCE = 'LP Kangasalan pelikirja (Outi Schutskoff, 2018), diat 17–25';
export const STATUS = 'draft: estimated from the slide images, not measured; all owner questions answered 2026-11-28';

/** A blocker's spot is at most this far from the net (metres); see the header. */
export const BLOCKER_MAX_Y = 1.3;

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
  source: { backRow: { slide: 17 }, frontRow: 'omistaja 2026-11-28' },
  notes: {
    backRow: [
      'libero/keskipelaaja puolustaa aina vitospaikalla',
      'tilanteen mukaan tietysti vaihtelua myös pelaajien vahvuuksien mukaan ja vastustajasta riippuen',
      'yleispelaaja puolustaa kuutospaikalla ja on sieltä valmiina hyökkäämään',
      'hakkuri ja passari pelaavat aina ykköspaikalla ja hakkuri on valmiina hyökkäämään sieltä',
    ],
    frontRow: 'Not on the slide. Standard 5-1 blocking positions (setter/opposite right = 2, middle = 3, outside = 4), confirmed by the owner 2026-11-28.',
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

/** Mirror an area left–right (x → 9 − x). */
function mirrorArea(area) {
  if (!area) return null;
  if (area.shape === 'rect') {
    return { ...area, x0: r1(9 - area.x1), x1: r1(9 - area.x0) };
  }
  return { ...area, points: area.points.map(([x, y]) => [r2(9 - x), y]).reverse() };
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
      at(6, 4.59, 7.89, ellipse(4.51, 7.30, 4.46, 1.73, 0, 'blue ellipse'),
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

const SLIDE25 = [
  'Kuutospaikka menee torjujien taakse 3-4 metriin',
  'Vapaa verkkopelaaja nousee kolmeen metriin siten, että on viistossa torjunnan takaa pois – näkee hyökkääjän ja pallon',
  'Sama peilikuvana nelospaikan hyökkäystä vastaan',
];
const SIX_UP = '"Kuutospaikka menee torjujien taakse 3-4 metriin"';
const FREE = '"Vapaa verkkopelaaja nousee kolmeen metriin siten, että on viistossa torjunnan takaa pois – näkee hyökkääjän ja pallon"';
// The measured marker centre is shallower (y 1.9–2.3), but a marker spans about
// 1.8 m of depth on these slides; the owner reads the drawing as about 2.5 m.
const FREE_OWNER = 'Owner 2026-11-28 on the drawing: "it\'s more like 2,5 m in the drawing", so text and drawing roughly agree. The area covers 2.5–3 m from the net.';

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

// Slide 25, left: 6-up against the opponent's 2.
const sixUp2 = alternative({
  id: 'hyokkays-2-kuutonen-ylhaalla',
  alternativeTo: 'hyokkays-2',
  name: 'Kuutospaikan puolustus vaihtoehtona',
  source: { slide: 25, diagram: 'left' },
  block: [4, 3],
  notes: SLIDE25,
  opponents: [{ place: 2, x: 0.4, y: -0.9, attacker: true }],
  places: [
    at(4, 0.64, 0.75, null, 'Blocks with 3 at the net; no box. The slide gives the blockers no line of their own.'),
    at(3, 1.91, 0.85, null, 'Blocks with 4 at the net; no box.'),
    at(6, 2.24, 3.5, rect(0.0, 1.5, 4.0, 4.9, 'purple box'),
      `${SIX_UP}. Drawn at y 3.5, inside the 3–4 m the text gives; directly behind the block.`, { drawn: { x: 2.2, y: 3.5 } }),
    at(2, 6.19, 3.0, rect(4.2, 0.1, 8.9, 4.3, 'green box'),
      `${FREE}. y = 3 m from the text. ${FREE_OWNER}`, { drawn: { x: 6.2, y: 2.3 } }),
    at(5, 2.34, 6.82, rect(0.0, 5.1, 4.7, 9.0, 'blue box'), 'Drawn back left. No job line on the slide for 5.'),
    at(1, 6.38, 6.76, rect(4.4, 4.5, 8.9, 9.0, 'red box'), 'Drawn back right. No job line on the slide for 1.'),
  ],
});
situations['hyokkays-2'].alternatives.push(sixUp2);

// Slide 25, right: 6-up against the opponent's 3.
situations['hyokkays-3'].alternatives.push(alternative({
  id: 'hyokkays-3-kuutonen-ylhaalla',
  alternativeTo: 'hyokkays-3',
  name: 'Kuutospaikan puolustus vaihtoehtona',
  source: { slide: 25, diagram: 'right' },
  block: [3],
  notes: SLIDE25,
  opponents: [{ place: 3, x: 4.6, y: -0.8, attacker: true }],
  places: [
    at(3, 4.60, 0.93, null, 'Blocks alone at the net; no box.'),
    at(4, 1.87, 3.0, rect(0.0, 0.1, 3.7, 4.4, 'purple box'),
      `${FREE}. y = 3 m from the text. ${FREE_OWNER}`, { drawn: { x: 1.9, y: 1.9 } }),
    at(2, 6.99, 3.0, rect(5.4, 0.3, 9.0, 4.6, 'green box'),
      `${FREE}. y = 3 m from the text. ${FREE_OWNER}`, { drawn: { x: 7.0, y: 2.0 } }),
    at(6, 4.55, 3.88, rect(2.8, 1.9, 6.2, 6.2, 'yellow box'),
      `${SIX_UP}. Drawn at y 3.9, inside the 3–4 m the text gives; behind the block.`),
    at(5, 1.61, 7.2, rect(0.0, 4.8, 4.3, 9.0, 'blue box'), 'Drawn back left. No job line on the slide for 5.'),
    at(1, 7.35, 7.13, rect(4.5, 4.8, 8.9, 9.0, 'red box'), 'Drawn back right. No job line on the slide for 1.'),
  ],
}));

// Slide 25, "Sama peilikuvana nelospaikan hyökkäystä vastaan": the left diagram
// mirrored (x → 9 − x; places 4 ↔ 2, 5 ↔ 1). DERIVED: not drawn on the slide.
situations['hyokkays-4'].alternatives.push(alternative({
  id: 'hyokkays-4-kuutonen-ylhaalla',
  alternativeTo: 'hyokkays-4',
  name: 'Kuutospaikan puolustus vaihtoehtona (peilikuva)',
  source: { slide: 25, diagram: 'left, mirrored' },
  derived: true,
  block: [3, 2],
  notes: SLIDE25,
  unclear: 'Derived, not drawn: slide 25 says only "Sama peilikuvana nelospaikan hyökkäystä vastaan". This is the left diagram mirrored left–right.',
  opponents: [{ place: 4, x: r1(9 - 0.4), y: -0.9, attacker: true }],
  places: Object.values(sixUp2.places).map((p) => {
    const { source, drawn, ...rest } = p;
    return {
      ...rest,
      place: MIRROR_PLACE[p.place],
      x: r1(9 - p.x),
      area: mirrorArea(p.area),
      note: `Mirrored from slide 25 left, place ${p.place}: ${p.note}`,
    };
  }),
}));
