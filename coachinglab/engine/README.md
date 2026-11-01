# coachinglab overlap engine

Plain JavaScript (ES modules, no dependencies, no build). It implements the
learning centre's rule core from `docs/design/model.md`: M3 (rotation), M4
(overlap check), M5's static part (one snapshot), M6 (every formation passes),
and M9/D3 (judging an answer). The 5-1 receive formations from
`playbook/pelikirja.md` §4 are in `data/5-1.js`.

```sh
npm test                                   # node --test
node --test --experimental-test-coverage   # 100 % lines, branches, functions
```

Test names carry the model ids (`M4 7.4.3.1 …`, `M9 D3 …`).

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

### `judge(formation, hiddenPlayerId, tap, tolerance)` (M9, D3)

```js
{ verdict: 'illegal' | 'legal-not-planned' | 'correct', violations, planned: {x, y}, distance }
```

The tap is read as the hidden player standing in the default `stance` centred on
the tap: two parallel feet, 30 cm apart, facing the net. Legality comes first: that
stance is checked against the other five players' stored feet, and any violation
makes the verdict `illegal`, even right next to the plan. If it is legal,
`correct` means the tap is within `tolerance` metres of the centre of the planned
feet (`centreOf`), inclusive. Anything else is `legal-not-planned`. The formation
is never changed (M8).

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

## Data (`data/5-1.js`)

The six base formations ("perusmuodostelma") of `pelikirja.md` §4. Ids are line-up
slots that stay the same across rotations: `P` passari, `H` hakkuri, `Y1`/`Y2`
yleispelaajat, `K1`/`K2` keskipelaajat. The libero takes the back-row K slot
(role `libero`). `ROTATION_ORDER = ['P1','P6','P5','P4','P3','P2']`, and a test checks
that rotating each formation forward gives the next one, including the K↔libero swap.
Each player has `receiver` (bold in the playbook), `reason: null` (M7, the owner
writes these), and `spot` (the playbook's words). The "Vaihtoehto" columns are not
encoded, because alternatives are a later slice (model.md non-goals).

### Mapping table

Each player stands in the default stance (feet 30 cm apart, 26 × 10 cm
footprints, facing the net), centred on:

| Playbook word | Meaning | Coordinate |
|---|---|---|
| vasen | left | x = 1.5 |
| vasen-keski | left-centre | x = 3.0 |
| keskellä | centre | x = 4.5 |
| oikea-keski | right-centre | x = 6.0 |
| oikea | right | x = 7.5 |
| verkolla | at the net | y = 0.5 |
| etukenttä | front court (0–3 m) | y = 1.5 |
| hyökkäysrajan tuntumassa | near the attack line | y = 2.7 |
| keskikenttä | mid court (receive line "noin 5 metrissä", club line) | y = 5.0 |
| takakenttä | back court | y = 7.0 |

The x lanes are the centres of three equal thirds (1.5 / 4.5 / 7.5), with the
in-between words halfway. The pelikirja-2018 transcription gives depths as mid court ≈ 4–6 m and back
court ≈ 6–9 m. Deviations from the table (both flagged below):

- P1, setter: "2:n takana keskikentällä oikealla" is placed at (7.5, **5.6**), 0.6 m deeper than 2, so that it really is behind 2.
- P4, setter: "verkolla vasemmalla" is placed at x = **1.0**, so that 3 ("4:n oikealla") can be to its right in the 1.5 lane.

### Room to spare (all six pass `check`)

| Rotation | Tightest comparisons (margin) |
|---|---|
| P1 | none under 0.45 m |
| P6 | 4–5 same depth (0.26 m); 6–1 same lane (0.40 m) |
| P5 | 4–5 and 3–6 same depth (0.26 m); 4–3 same lane (0.40 m) |
| P4 ⚠ | 3–2 same lane (0.40 m) |
| P3 | 4–5 same depth (0.26 m) |
| P2 | 3–6 same depth (0.26 m); 4–3 same lane (0.40 m) |

"Same depth" leaves one foot length (0.26 m) to spare and "same lane" one stance width
(0.40 m), because level is legal. In P4, the place-2 receiver may move up to 0.40 m
left of the plan and still be legal. One centimetre more and the player is left of 3, and
`judge` returns `illegal` (there is a test for it).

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
3. **Receive-line width.** Taken literally, the lane words put the three receivers at
   x = 3.0 / 4.5 / 6.0 in P1, 1.5 / 4.5 / 6.0 in P6, 1.5 / 3.0 / 6.0 in P4 and P3, and
   1.5 / 4.5 / 7.5 in P5 and P2. So in P1 all three receivers are within the middle
   3 m, and in P4 and P3 two of them are 1.5 m apart and the third is 3 m away.
   Is that the intent (shaded receive), or should the receive line be spread wider?
   I did not change the positions, because the playbook doesn't say.
4. **P1 setter depth** at 5.6 m ("2:n takana", 0.6 m deeper than 2). The playbook gives no depth.
5. **P4 setter** at x = 1.0 instead of the 1.5 lane, so that 3 is "4:n oikealla" as written.
   With all three at x = 1.5 the formation is also legal (level).
6. **2018 detail dropped in the current edition.** I followed `pelikirja.md`, not the 2018
   diagrams: P6 setter "etukenttä" (2018: just ahead of the attack line); P5 middle in 4
   "etukenttä vasen" (2018: near the attack line); P3 middle in 2 "etukenttä oikea"
   (2018: on the attack line). All of these are legal either way.
7. **The ⚠ on P4** is not tight under the rule as modelled: 0.40 m to spare between 3 and 2,
   and over 2 m between 2 and 1. Keep the ⚠ as a teaching flag, or drop it?
8. **Answer stance.** A tap means "feet 30 cm apart, facing the net, centred on the tap".
   Real receivers face the server at an angle, which moves the footprint edges by a few
   centimetres. The UI tolerance for `correct` is a parameter, and no value is chosen yet.
9. **Foot size** is 26 × 10 cm (adult shoe, U15 and older). It is a constant. Smaller feet
   only reduce the room to spare.
