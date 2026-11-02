# coachinglab overlap engine

Plain JavaScript (ES modules, no dependencies, no build). It implements the
learning centre's rule core from `docs/design/model.md`: M3 (rotation), M4
(overlap check), M5's static part (one snapshot), M6 (every formation passes),
and M9/D4 (judging an answer). The 5-1 receive formations from
`playbook/pelikirja.md` §4 are in `data/5-1.js`.

```sh
npm test                                   # node --test
node --test --experimental-test-coverage   # 100 % lines, branches, functions
```

Test names carry the model ids (`M4 7.4.3.1 …`, `M9 D4 …`).

## Coordinates

One 9 × 9 m court half, in metres, as the receiving team sees it facing the net:

- `x`: from the left side line (0) to the right side line (9). Places 4/5 are on the left, 2/1 on the right.
- `y`: distance from the centre line (0 at the net, 9 at the end line). Attack line `y = 3`.

## API

```js
import { check, judge, rotate, rotatePlace, stance, centreOf } from './src/index.js';
import { formations, ROTATION_ORDER } from './data/5-1.js';
```

### Data shapes

```js
foot      = { heel: {x, y}, toe: {x, y}, r?: number }   // r = half-width, default 0.05
player    = { id, role, place, feet: [foot, foot], ...anything }
formation = { players: [six players, places 1–6 once each], ...anything }
role      = 'passari' | 'hakkuri' | 'keskipelaaja' | 'yleispelaaja' | 'libero'
```

### `check(formation)` (M4, M5)

```js
{
  legal: boolean,
  moment: 'before-service-action',      // M5: the single moment judged
  violations: [{ rule, players: [idA, idB], deciding: { featureA, featureB }, text }],
  comparisons: [ /* all nine, each also with legal, level, margin (metres) */ ],
}
feature = { playerId, foot: 0 | 1, edge: 'front'|'back'|'left'|'right', point: {x, y} }
```

- `'7.4.3.1'`: `players = [frontId, backId]` for pairs 4–5, 3–6, 2–1 only. `featureA`
  is the front-row player's front-foot point nearest the centre line, `featureB` the
  back-row player's footprint point furthest from it.
- `'7.4.3.2'`: `players = [leftId, rightId]` for 4–3, 3–2, 4–2 and 5–6, 6–1, 5–1.
  `featureA` is the left player's leftmost footprint point, `featureB` the right
  player's rightmost.
- No other pairs are compared, so there are no diagonal checks. Only the receiving team is checked.
- `margin ≥ 0` means legal. `level` is `margin = 0`, which is legal. The UI can draw
  the two `deciding` points (M1) and use `level` for the "level is legal" moment.
- `text` is an English developer sentence. Finnish UI copy is built from the structured fields.
- Throws on a malformed formation (not six players, a place missing or repeated, not two feet, non-finite coordinates).

### `judge(formation, hiddenPlayerId, tap)` (M9, D4)

```js
{ verdict: 'illegal' | 'legal', violations, example: {x, y}, distance }
```

The tap is read as the hidden player standing in the default `stance` centred on
the tap: two parallel feet, 30 cm apart, facing the net. That stance is checked
against the other five players' stored feet. Any violation makes the verdict
`illegal` and names the broken pair or row; otherwise it is `legal`. Every legal
answer is accepted (D4): there is no "correct" spot and no tolerance. `example` is
the centre of the 2018 spot (`centreOf` the stored feet) and `distance` the tap's
distance from it, for the UI to show afterwards as one example. They never change
the verdict. The formation is never changed (M8).

### `rotate(players, steps = 1)`, `rotatePlace(place, steps = 1)` (M3)

Forward is the sideout rotation (2→1, 1→6, 6→5, 5→4, 4→3, 3→2). Negative steps
rotate back, and six steps return to the start. `rotate` changes only `place`. Feet
are not moved, because the next receive formation is its own data. Swapping
the libero and the middle (M2) is a data matter, and a test checks it on the six
formations.

### Helpers

`stance(x, y, {width, length, halfWidth})`, `centreOf(player)`,
`footExtreme(foot, side)`, `playerExtreme(player, side)`, and the constants
`FOOT_LENGTH` (0.26), `FOOT_HALF_WIDTH` (0.05), `STANCE_WIDTH` (0.30), `PAIRS`,
`ROWS`, `ROLES`, `CHECK_MOMENT`, `EPSILON` (1e-9; floating-point noise only).

## Foot model and why

**A foot is a footprint: a capsule (a segment from heel to toe with half-width
`r`), recorded where that foot last touched the floor.**

- The rule compares feet, not players. A back-row player passes when some
  part of one foot is level with or behind the front-row player's front foot
  (7.4.3.1), and a row passes when some part of one foot is level with or beyond
  the other player's foot (7.4.3.2). Both are comparisons between the *edges* of
  footprints. A point per player (VolleyHQ) or per foot cannot express "level" or
  "a part of one foot": a dot can be wrong by half a foot length (≈13 cm) in depth
  and half a foot width sideways. That is how a level 4–5 placement gets flagged.
- A heel–toe segment alone has no width, so it would get the side-to-side
  comparisons of 7.4.3.2 wrong by the shoe's half-width (5 cm). The capsule adds
  that width, and its extreme point in any direction is exact and cheap to find.
- Last contact (7.4.3): each foot record is where that foot last touched the floor.
  A lifted foot is still judged at that last contact, so no "lifted" state is needed.
  The tests show that only the recorded footprints decide, and that a stale
  centre point on the player object is ignored.
- Mutation check: replacing the capsule with zero-width segments fails 11 tests.
  Each other wrong reading tried (strict front-foot heel, level as illegal,
  neighbours only, diagonals added) fails between 2 and 6 tests.

## How the rule is read

Rule text: FIVB Official Volleyball Rules 2025–2028, 7.4.3 (English corpus); the
official Finnish text is in Lentopallon säännöt, 7.4.3.1–7.4.3.2 ("samassa linjassa
tai jommankumman jalan jonkin osan on oltava kauempana keskirajasta kuin vastaavan
etupelaajan etummainen jalka").

- **7.4.3.1 is fixed by FIVB Diagram 4, example A** (rulebook p. 66). There, the dashed line
  runs through the point of the front-row player's front foot that is **nearest the
  centre line** (the toe end). The middle panel, marked "Correct", has the
  back-row player's heel exactly on that line. So the test is:
  `max y over the back-row player's footprints ≥ min y over the front-row player's footprints`.
  "Level" means equal, and equal is legal. The front-row player's rear foot never counts.
  A stricter reading (the back-row player must be behind the whole front foot)
  contradicts the "Correct" panel. A mutant that compares with the front-row player's
  rearmost point fails 6 tests.
- **7.4.3.2 is read the same way** (see the confirm list): the right player's
  rightmost footprint point must be level with or right of the left player's leftmost
  point. Mirrored for the left player, it is the same pair test. Diagram 4 example B's
  four panels all agree with this reading.
- **Both other row players.** 7.4.3.2 says "the other players in that row", so the side
  players 4 and 2 (5 and 1) are also compared with each other, not only with the
  centre player. This matters only with a wide stance, and there is a test for it.
- **No tolerance.** The refereeing guidelines (2024, Rule 24 §4) say "No 'tolerance' is
  permitted", so 1 mm in front of level is a fault (there is a test for it).
- **Moment (M5).** The check is a single snapshot: the moment just before the server starts the
  service action (Sarjamääräykset 2026–27 §16.5.3). Being inside the court at the
  service hit is not part of the check (that is the UI's drag snap-back).

## Data: 2018 slides 11–16 (`data/5-1.js`)

The six base formations ("perusmuodostelma") of `pelikirja.md` §4. Ids are line-up
slots that stay the same across rotations: `P` passari, `H` hakkuri, `Y1`/`Y2`
yleispelaajat, `K1`/`K2` keskipelaajat. The libero takes the back-row K slot
(role `libero`). `ROTATION_ORDER = ['P1','P6','P5','P4','P3','P2']`, and a test checks
that rotating each formation forward gives the next one, including the K↔libero swap.
Each player has `receiver` (in reception on the slide), `reason: null` (M7, the owner
writes these), and `spot` (the current playbook's words). The alternative diagrams
(right-hand diagrams, "Vaihtoehto" columns) are not encoded, because alternatives are
a later slice (model.md non-goals).

**Every position is measured from the left diagram of the 2018 slide** (D4: the
positions are examples, never the answer, as long as they are legal). Nothing is
chosen by hand.

### How it was measured

- Slides 11–16 of *LP Kangasala – Junioreiden pelikirja* (2018) rendered at 300 dpi
  (`pdftoppm -r 300`). Colour key and zones as in `playbook/pelikirja-2018.md`.
- The drawing is not to scale, so each diagram is calibrated on its own, x and y
  separately:
  - x: the centres of the court's two side lines = 0 and 9 m.
  - y: the net (the red line that crosses past both side lines) = 0, our end line
    (the bottom edge of the court) = 9 m.
- Each marker's centre is found by fitting the marker's ellipse (104 × 93 px at
  300 dpi, about 1.5 m wide on the x scale) to its visible outline, so the centre is
  right even where one marker is drawn over another (slides 11 and 12). The centre is
  converted to metres and rounded to 0.1 m. The player stands in the default
  `stance` centred on it.

Calibration check: where our attack line lands, given the net and the end line.

| Slide | x scale (px/m) | y scale (px/m) | Attack line | Residual | Opponent half as drawn |
|---|---|---|---|---|---|
| 11 | 69.9 | 45.9 | 3.08 m | +0.08 m | 9.0 m |
| 12 | 70.0 | 51.7 | 2.74 m | −0.26 m | 7.0 m |
| 13 | 70.0 | 51.7 | 2.74 m | −0.26 m | 7.0 m |
| 14 | 70.0 | 51.7 | 2.74 m | −0.26 m | 7.0 m |
| 15 | 69.9 | 51.6 | 2.75 m | −0.25 m | 7.0 m |
| 16 | 69.9 | 51.6 | 2.74 m | −0.26 m | 7.0 m |

On slides 12–16 the net is drawn above the middle of the court (the opponent's half
is drawn 7 m deep), and our attack line sits 0.26 m short of 3 m on the net–end-line
scale. Positions near the attack line are therefore uncertain by about ±0.25 m,
depending on whether one reads them against the attack line or against the end
line. The data uses the net–end-line scale throughout.

### Provenance

Measured = marker centre in metres, 2 decimals. Stored = the measured value rounded
to 0.1 m, the only change made. No player was moved to make a formation legal: all
six measured formations pass `check()` as measured (unrounded) and as stored.

| Rotation (slide) | Player | Place, role | Measured x, y (m) | Stored x, y (m) |
|---|---|---|---|---|
| P1 (11) | H | 4 hakkuri | 0.54, 3.17 | 0.5, 3.2 |
| | K1 | 3 keskipelaaja | 5.47, 2.62 | 5.5, 2.6 |
| | Y1 | 2 yleispelaaja, receiver | 7.81, 5.76 | 7.8, 5.8 |
| | P | 1 passari | 8.66, 6.41 | 8.7, 6.4 |
| | Y2 | 5 yleispelaaja, receiver | 1.94, 5.79 | 1.9, 5.8 |
| | K2 | 6 libero, receiver | 5.04, 5.79 | 5.0, 5.8 |
| P6 (12) | Y2 | 4 yleispelaaja, receiver | 1.55, 6.03 | 1.5, 6.0 |
| | H | 3 hakkuri | 7.89, 2.01 | 7.9, 2.0 |
| | K1 | 2 keskipelaaja | 8.38, 3.49 | 8.4, 3.5 |
| | K2 | 5 libero, receiver | 4.23, 6.28 | 4.2, 6.3 |
| | P | 6 passari | 6.34, 2.63 | 6.3, 2.6 |
| | Y1 | 1 yleispelaaja, receiver | 7.12, 6.28 | 7.1, 6.3 |
| P5 (13) | K2 | 4 keskipelaaja | 0.77, 2.43 | 0.8, 2.4 |
| | Y2 | 3 yleispelaaja, receiver | 1.65, 5.91 | 1.6, 5.9 |
| | H | 2 hakkuri | 8.35, 2.49 | 8.3, 2.5 |
| | P | 5 passari | 3.51, 3.09 | 3.5, 3.1 |
| | Y1 | 6 yleispelaaja, receiver | 4.26, 6.09 | 4.3, 6.1 |
| | K1 | 1 libero, receiver | 7.25, 6.17 | 7.2, 6.2 |
| P4 (14) | P | 4 passari | 0.51, 0.73 | 0.5, 0.7 |
| | K2 | 3 keskipelaaja | 1.09, 2.84 | 1.1, 2.8 |
| | Y2 | 2 yleispelaaja, receiver | 1.54, 6.03 | 1.5, 6.0 |
| | Y1 | 5 yleispelaaja, receiver | 4.19, 6.11 | 4.2, 6.1 |
| | K1 | 6 libero, receiver | 6.89, 6.19 | 6.9, 6.2 |
| | H | 1 hakkuri | 8.28, 8.10 | 8.3, 8.1 |
| P3 (15) | Y1 | 4 yleispelaaja, receiver | 1.61, 5.71 | 1.6, 5.7 |
| | P | 3 passari | 5.53, 1.23 | 5.5, 1.2 |
| | K2 | 2 keskipelaaja | 7.98, 2.76 | 8.0, 2.8 |
| | K1 | 5 libero, receiver | 4.48, 5.86 | 4.5, 5.9 |
| | H | 6 hakkuri | 5.60, 8.03 | 5.6, 8.0 |
| | Y2 | 1 yleispelaaja, receiver | 7.11, 5.87 | 7.1, 5.9 |
| P2 (16) | K1 | 4 keskipelaaja | 0.76, 2.82 | 0.8, 2.8 |
| | Y1 | 3 yleispelaaja, receiver | 1.67, 5.59 | 1.7, 5.6 |
| | P | 2 passari | 5.79, 1.37 | 5.8, 1.4 |
| | H | 5 hakkuri | 2.83, 8.09 | 2.8, 8.1 |
| | Y2 | 6 yleispelaaja, receiver | 4.30, 5.98 | 4.3, 6.0 |
| | K2 | 1 libero, receiver | 7.06, 6.09 | 7.1, 6.1 |

Markers drawn across a line are taken at their centre as drawn: P1 setter and P4
setter overlap a side line, P4 setter overlaps the net line. Their stored feet are
inside the court.

### Room to spare (all six pass `check`)

`margin` of the tightest comparisons in the stored data (level = 0 is legal).

| Rotation | Tightest comparisons (margin) |
|---|---|
| P1 | 2–1 (0.86 m) |
| P6 | 4–5 (0.56 m); 3–6 (0.86 m) |
| P5 | 3–6 (0.46 m) |
| P4 ⚠ | 3–2 row (0.80 m); 4–3 row (1.00 m) |
| P3 | 4–5 (0.46 m) |
| P2 | 3–6 (0.66 m) |

In P4, the place-2 receiver may move up to 0.80 m left of the 2018 spot and still be
legal (level with 3 at x = 0.7). One millimetre more and `judge` returns `illegal`
(there is a test for it).

## For Jarkko to confirm

1. **7.4.3.2 reading.** Diagram 4 settles 7.4.3.1 (the heel just reaching the
   front-foot toe line is "Correct"). For 7.4.3.2 I used the same reading: in a row, players
   are in order if their footprints touch or overlap side to side. Example B's panels
   agree with this, but none of them tests the borderline. If you want certainty, the
   tuomarijaosto could confirm one sentence: "is 2 in order when only the side of 2's
   foot touches the side of 3's foot?"
2. **Odd stances.** "The foot further from the side line" / "the front foot" are taken as
   the foot that reaches furthest in that direction. This only matters if a foot is
   turned sideways or the legs are crossed. I found nothing in the rulebook or the
   casebook on it.
3. **Slides 12–16 calibration.** The net is drawn above the middle of the court, and
   our attack line lands at 2.74 m on the net–end-line scale (−0.26 m). The data uses
   that scale. Read against the attack line instead, players drawn near it would move
   by up to about 0.25 m. Which reading do you want? None of the six formations comes
   near illegal either way (tightest margin 0.46 m).
4. **Playbook words vs. the 2018 diagram.** `spot` keeps the current playbook's words,
   and some disagree with the measured 2018 spot: P6 middle in 2 "verkolla oikealla"
   (drawn at 3.5 m, behind the attack line), P6 opposite in 3 "verkolla" (2.0 m), P3 and
   P2 setter "verkolla" (1.2 m and 1.4 m), P5 setter "etukenttä" (3.1 m, just behind the
   drawn attack line). The coordinates follow the diagram. Should the words change?
5. **The ⚠ on P4** is not tight under the rule as modelled: 0.80 m to spare between 3
   and 2, and over 2 m between 2 and 1. Keep the ⚠ as a teaching flag, or drop it?
6. **Answer stance.** A tap means "feet 30 cm apart, facing the net, centred on the tap".
   Real receivers face the server at an angle, which moves the footprint edges by a few
   centimetres.
7. **Foot size** is 26 × 10 cm (adult shoe, U15 and older). It is a constant. Smaller feet
   only reduce the room to spare.
