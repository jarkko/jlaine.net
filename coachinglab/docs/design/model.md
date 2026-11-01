# Coachinglab learning centre model

<!-- The product model, stated once. Plans, stories, specs and checklists reference M, W and D ids and never restate it. A change here is discussed with the owner first and recorded as a D that supersedes the old text. -->

Status: draft · 2026-11-01. Scope: the first slice (D2 in `brief.md`). Rules are cited to `playbook/research/rules-2026-27.md`; formation data comes from `playbook/pelikirja.md` §4. UI copy is written in Finnish later from `voice.md`; this file names concepts, not strings.

## Mental model

<!-- How the user thinks about the product, in their words. Vocabulary is derived from this paragraph. -->

A team is six players in a fixed order. Each player has a role. Every time the team wins the serve back, everyone moves one place on. In serve receive each player stands where their role needs them, but only inside what the overlap rule allows: each front-row player is in front of their back-row pair, and each row keeps its left-to-right order, judged by the feet. A receive chart is the result of those rules plus the team's goals; it is never something to learn by heart on its own. (Built from the owner's words in `brief.md`, Problem.)

## Objects

<!-- One ### section per object the user sees and names. Each lists relationships, actions and attributes, then its lifecycle as numbered M rules: create, edit, finish, close, reopen, archive, delete, and what is never lost. -->

### Court

- Relationships: has six places (paikka 1–6); one half is shown, net at the top.
- Attributes: centre line, side lines, attack line, end line; places 4-3-2 front, 5-6-1 back.

### Player

- Relationships: holds one role; stands in one place in each rotation; has two feet on the court.
- Actions: (coach) tap for the reason; drag a foot to test the rule; (player) be the one asked "where do I stand?".
- Attributes: role (passari, hakkuri, keskipelaaja, yleispelaaja, libero), place in the rotation (1–6), feet (two floor points), receiver or not.
- **M1** A player is drawn with the feet the overlap check reads, never only as a dot whose centre decides. The foot that decides a comparison is the one shown when the comparison is explained. (Owner, 2026-11-01: "it's the footprints that matter"; FIVB 7.4.3.)
- **M2** Every player in a formation carries a role. The libero replaces the back-row middle in back-row places, as in `pelikirja.md` §4.

### Rotation

- Relationships: one of six per system; named by the setter's place (P1–P6); holds the six players' places in order.
- Actions: rotate forward or back by one place.
- **M3** Rotating moves every player one place on, together, keeping the order (1 → 6 → 5 → 4 → 3 → 2 → 1). The order is never broken to make a formation work.

### Overlap check

- Relationships: judges one receive formation at the moment it applies.
- **M4** Only the receiving team is checked. Front/back is checked only between the pairs 4–5, 3–6 and 2–1; left/right only within each row; there are no diagonal checks. Positions are judged by the feet in contact with the floor, and the last floor contact fixes the position. A back-row player must be "level with or have at least a part of one foot further from the centre line than the front foot of the corresponding front-row player"; within a row, the same "level with or … a part of one foot closer" test applies towards each side line. Level is legal. (FIVB 7.4.3, 7.4.3.1, 7.4.3.2.)
- **M5** The check applies from the referee's whistle until the server starts the service action. After that the receivers may move; at the hit everyone except the server must be inside their own court. (Sarjamääräykset 2026–27 §16.5.3, in force in all Finnish series from 1.11.2026.) The tool checks the moment just before the server starts and says so when it explains the rule.
- **M6** Every rule in M4 and M5 has a unit test named after it, and every formation in the data passes the check before it ships. A formation that fails goes back to `pelikirja.md`, never into the app.

### Receive formation (chart)

- Relationships: one per rotation per system; places the six players; marks the receivers.
- Actions: view; (coach) tap any player for the reason; drag a player to break it.
- Attributes: system (5-1 in this slice), rotation, players' feet, receivers, a reason per player.
- **M7** Every player in a formation has a reason: one line that names what decides the spot (the pair, the order, the overlap check, the role, or the team's goal). A chart without reasons is never shown to players. (Brief, no-go.)
- **M8** Dragging a player in "why here" never changes the stored formation. Releasing shows whether the new spot is legal (M4) and, if it is, what the role or goal loses there; reset returns to the formation.

### Question ("where do I stand?")

- Relationships: one rotation, one role, the formation with that player hidden.
- Actions: the player taps a spot; sees the answer and the reason; goes on.
- **M9** An answer is judged in two steps: first legality against the other five (M4), then whether it is the spot the role needs in this formation, within a tolerance. An illegal answer names the pair or row it breaks. A legal answer away from the planned spot is told as legal, then why the plan puts the player elsewhere. Only the planned spot counts as correct.
- **M10** The answer and its reason appear immediately after the tap, without any reading needed to go on; the next question is one tap away.

### Practice run

- Relationships: a short series of questions in random rotations, optionally for one role.
- **M11** No account and no personal data. Nothing about a player leaves the device; in this slice nothing is stored at all. (Most players are minors; brief.)

## Vocabulary

<!-- One term per concept, per language, lives in termbase.tsv. List here only the core terms and the concept each names; superseded terms become forbid patterns there. -->

Terms: [termbase.tsv](termbase.tsv), generated from `sanasto.tsv` (`tools/termbase-from-sanasto.py`). Core: paikka (place 1–6), etupelaaja, takapelaaja, kierto (rotation; "rotaatio" is superseded), P1–P6, passari, hakkuri, keskipelaaja, yleispelaaja, libero, vastaanottoryhmitys (receive formation), sijoittumisvirhe (positional fault).

The front/back pair is "vastaava etupelaaja / vastaava takapelaaja" and level is "samassa linjassa" (official rulebook terms, Lentopallon säännöt 2025, 7.4.2.1 and 7.4.3). Missing, for the owner to name: the court question "are you legal here?".

## Places and navigation

<!-- A breadboard: places, what is on each, and how you move between them. Per place: primary, secondary and rare tasks with frequency, and a density stance. -->

| Place | Primary task (frequency) | Secondary | Rare | Density |
|---|---|---|---|---|
| Start | Choose "why here" or "where do I stand" (every visit) | — | About the rules and sources | Two doors, nothing else |
| Why here (coach) | Tap a player for the reason (many per visit) | Rotate; drag to break it | Reset | One court fills the phone; the reason sits under it |
| Where do I stand (player) | Tap your spot (every few seconds) | Choose your role | Leave the run | The court only; no text needed to play |

Breadboard: Start → Why here ⇄ rotate; Start → Where do I stand → answer → next → … → done → Start. A link can open either place directly (for the coaches' WhatsApp group and the boys).

## Errors, recovery, interruption and resume

<!-- For each lifecycle step: what can fail, what the user sees, and how they recover. Then what happens when the app is interrupted mid-task and how it resumes. -->

- A drag that ends off the court snaps back, and the reason says why (inside the court at the hit, M5).
- A tap between two possible spots is judged as tapped; the answer shows where the tap landed.
- Interrupted run: reopening the link starts a new run. Nothing is lost because nothing is stored (M11).
- Offline: once loaded, both places work without a connection.

## Trust moments

<!-- Where the user needs proof that something worked, and what that proof is. -->

- A coach doubts a verdict: every verdict can be opened to the rule text it applies and its source (FIVB 7.4.3, SM §16.5.3).
- A level placement is accepted: the explanation shows the two feet that are level and the "level with" wording.

## Walkthroughs

<!-- Numbered end-to-end paths a reviewer walks in the running app. Each has a Pass when line. Mark a walkthrough that only a real device can test with device: and say why. Tests are named after these ids. -->

### W0 First run and empty states

<!-- Mandatory. The first launch, every empty state, and the path to the first useful result. -->

Open the link from WhatsApp on a phone, choose either door, reach the first useful result: a reason (why here) or a judged answer (where do I stand).

Pass when: a first-time user reaches their first reason or judged answer within two taps and 20 seconds, without help, and no screen in the path is empty or needs scrolling to find the next action.

### W1 Why here, one rotation

Open P1. Tap all six players and read each reason. Drag the hakkuri to a spot that breaks the pair with the back-row player, release, read the verdict, reset. Rotate to P6 and tap the setter.

Pass when: every reason names a principle from M7, the broken pair is shown at the deciding feet (M1), reset restores the formation (M8), and rotating moves all six together (M3).

### W2 Where do I stand, a short run

device: thumb taps at practice, in a gym, need a real phone.

Choose a role, answer six questions in random rotations, getting at least one illegal, one legal-but-not-planned and one correct.

Pass when: each answer is judged as in M9 and shown at once (M10), the illegal answer names the broken pair or row, and the run can be finished without reading.

## Signature moments

<!-- The 1–2 interactions this product should own, each with a written quality bar. -->

- Breaking the rule by dragging a foot: as the deciding foot crosses its partner's line, the pair lights up at the two feet that decide, and the reason appears; moving back clears it. No lag on a mid-range phone; the verdict is never wrong against M4.
- Tapping your spot: the answer lands under the thumb before the finger lifts away, with the reason in one short line or a picture.

## Non-goals

<!-- What the product model deliberately leaves out. -->

- In this slice: streaks, levels, alternatives, goals, two- and four-receiver variants, the systems ladder, English (all in `story-map.md` later slices).
- Adult hobby players (brief).
- Accounts, team rosters, player names.

## Decisions

<!-- Product-model decisions only; design decisions live in brief.md, and D ids are one sequence across both files. Every model change is first put to the owner as a choice in the format below, then recorded verbatim as a D line in this exact format. Evidence is a grade (research, practitioner consensus, anecdote or opinion) with its basis, never the owner-only provenance label; when the owner decides against the evidence, Dissent records it. In the same change: search docs, plans, UI strings and identifiers for the superseded concept; rewrite or remove every hit and list each changed passage under Changed; quote the superseded wording under Supersedes and add a forbid pattern for it to termbase.tsv; then play back the updated model to the owner as an experience ("You tick the eggs… tomorrow you open the list and…") before moving on. -->

- **D3** (2026-11-01) In "where do I stand", a legal answer away from the planned spot is told as legal, then why the plan puts the player elsewhere; only the planned spot counts as correct (M9). Supersedes: none. Changed: model.md M9. Evidence: research: feedback that names the reason beats right/wrong alone (playbook/research/pedagogy-rotation-teaching.md); counter-argument: a two-part message may be too much for non-readers (A1), B would be the cleaner signal. Dissent: none.
