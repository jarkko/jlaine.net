# Coachinglab learning centre model

Status: draft · 2026-11-01. Scope: the first slice (D2 in `brief.md`). Rules are cited to `playbook/research/rules-2026-27.md`; formation data comes from `playbook/pelikirja.md` §4. UI copy is written in Finnish later from `voice.md`; this file names concepts, not strings.

## Mental model

A team is six players in a fixed order. Each player has a role. Every time the team wins the serve back, everyone moves one place on. In serve receive each player stands where their role needs them, but only inside what the overlap rule allows: each front-row player is in front of their back-row pair, and each row keeps its left-to-right order, judged by the feet. A receive chart is the result of those rules plus the team's goals; it is never something to learn by heart on its own. (Built from the owner's words in `brief.md`, Problem.)

## Objects

### Court

- Relationships: has six places (paikka 1–6); one half is shown, net at the top.
- Attributes: centre line, side lines, attack line, end line; places 4-3-2 front, 5-6-1 back.

### Player

- Relationships: holds one role; stands in one place in each rotation; has two feet on the court.
- Actions: (coach) tap for the reason; drag a foot to test the rule; (player) be the one asked "where do I stand?".
- Attributes: role (passari, hakkuri, keskipelaaja, yleispelaaja, libero), place in the rotation (1–6), feet (two floor points), receiver or not.
- **M1** A player is drawn as one circle, 0.68 m across, centred on where the player stands; feet are not drawn (D5). The circle is the player: the engine's stance spans exactly the circle, so two circles that overlap front-to-back or side-to-side are level, which is legal (D6). When a comparison is explained, the two players it compares are highlighted, not feet.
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
- **M7** Every player in a formation has a reason: one line that names what decides the spot (the pair, the order, the overlap check, the role, or the team's goal). A chart without reasons is never shown to players. (Brief, no-go.) Every player has at least the overlap reason for their place, computed from the place (owner, 2026-11-02: "there's always at least the basic reason 'position 4 needs to be in front of (or parallel to) position 5 and left (or parallel) from pos 3'"); a playbook quote follows where one exists. A sentence that describes an alternative formation is never a reason for the base formation.
- **M8** Dragging a player in "why here" never changes the stored formation. Releasing shows whether the new spot is legal (M4) and, if it is, what the role or goal loses there; reset returns to the formation.

### Question ("where do I stand?")

- Relationships: one rotation, one role, the formation with that player hidden.
- Actions: the player taps a spot; sees the answer and the reason; goes on.
- **M9** An answer is judged against the other five by the overlap rule (M4) only. An illegal answer names the pair or row it breaks. Every legal answer is accepted. The 2018 playbook spot is shown afterwards as one example, never as the answer: where the receivers stand depends on many things (owner), and from 2026 the check applies only until the server starts the service action (M5), which gives players more time to move. (D4)
- **M12** The tool never comments on a legal spot by distance: there are no clear-cut distances (owner, 2026-11-02: "it is all so context dependent"). A legal drag or answer gets the engine verdict and the 2018 example, nothing else. Principles about where a role starts belong in that player's reason (M7), in the owner's words, e.g. the keskipelaaja: why not start from about the middle (owner: "they still would make it (they make it even in S4 and S3), but why not start from the more or less best position in the middle?"); not depth (moving the middle from 2 m to 3 m off the net is no reason for a comment, owner: "nonsense").
- **M10** The answer and its reason appear immediately after the tap, without any reading needed to go on; the next question is one tap away.

### Practice run

- Relationships: a short series of questions in random rotations, optionally for one role.
- **M11** No account and no personal data. Nothing about a player leaves the device; in this slice nothing is stored at all. (Most players are minors; brief.)

### Defence situation (D7, D8)

- Relationships: one per playbook diagram, slides 17–24 (`engine/data/defence-draft.js`; slide 25 is out, D9); has the opponent's attack (their 4, 2, 3, or a back-row attack from their 1 or 6, or none for the base spots), the blockers, and the six defensive places (4, 3, 2 at the front; 5, 6, 1 at the back), each with a spot and, where the slide draws one, an area. Alternatives: the slide 23 green set, and the opponent-dependent alternatives of D9 (the other block call, pure perimeter against their 4).
- Actions: view; (coach) tap a player for the reason; switch to the alternative and back; (player) be asked "where do I stand?" in it.
- **M13** Which defensive place a player takes is decided by role and row (slide 17; the front row confirmed by the owner, 2026-11-28) and is judged right or wrong, with one accepted variation: the libero at 6 and the outside hitter at 5 is also right (D9). The player's role and row come from a rotation of the 5-1 data (M2, M3), so the same role defends at the net in one rotation and at the back in another.
- **M14** A blocker stands at the net (`BLOCKER_MAX_Y`) and has no area. A player away from the net is not blocking (owner, 2026-11-28). Being at the net does not make a player a blocker (slide 23 red, slide 24). In each situation every player has one job: torjuja (blocks: at the net, no area) or puolustaja (digs and covers tips: a spot and an area). Every word about a player follows that job: a blocker torjuu, a defender puolustaa; a blocker is never said to puolustaa, and a blocker's verdict is about where they block (place by role, at the net), not a defence area. A question asked before the answer names no job, so it does not give the answer away ("Missä pelaat?", "Mihin liikut?"). Slide quotes stay verbatim (M16). (D14)
- **M15** The exact spot is judged only against the situation's area: inside or outside the playbook's area for that place. There is never a verdict by distance (M12), and no overlap verdict (the overlap rule ends when the serve starts, M5). Every defence screen says in one line that the areas are one club's example, not the only answer (D7). Where the slide draws no areas (slides 18–20), only M13 is judged and the drawn spot is shown as an example.
- **M16** Every reason quotes the slide text for that place, verbatim, with the source (LP Kangasalan pelikirja (Outi Schutskoff, 2018), slide number). No reason is invented; a place the slide gives no line keeps only its place-by-role reason (M13). A sentence about an alternative is never a reason in the base situation (as M7).
- **M17** An alternative moves as one set: switching shows all its changed players together, and switching back restores the base situation.

### Defence question ("where do I stand?")

- Relationships: one situation, one version (the playbook or a D9 alternative), one rotation, one role; the other five shown in their spots in that version (D10).
- **M18** One tap, two verdicts, shown at once (M10): first the place by role (M13; for a blocker, at the net or not), then, if the place is right, inside that version's area or not (M15, D10), with the playbook spot and area shown afterwards as the example.

## Vocabulary

Terms: [termbase.tsv](termbase.tsv), generated from `sanasto.tsv` (`tools/termbase-from-sanasto.py`). Core: paikka (place 1–6), etupelaaja, takapelaaja, rotaatio (rotation; owner 2026-11-02: "just use Rotaatio instead of Kierto"), P1–P6, passari, hakkuri, keskipelaaja, yleispelaaja, libero, vastaanottoryhmitys (receive formation), sijoittumisvirhe (positional fault).

The front/back pair is "vastaava etupelaaja / vastaava takapelaaja" and level is "samassa linjassa" (official rulebook terms, Lentopallon säännöt 2025, 7.4.2.1 and 7.4.3). Missing, for the owner to name: the court question "are you legal here?".

## Places and navigation

| Place | Primary task (frequency) | Secondary | Rare | Density |
|---|---|---|---|---|
| Start | Choose "why here" or "where do I stand" (every visit) | — | About the rules and sources | Two doors, nothing else |
| Why here (coach) | Tap a player for the reason (many per visit) | Rotate; drag to break it | Reset | One court fills the phone; the reason sits under it |
| Where do I stand (player) | Tap your spot (every few seconds) | Choose your role | Leave the run | The court only; no text needed to play |

Breadboard: Start → Why here ⇄ rotate; Start → Where do I stand → answer → next → … → done → Start. A link can open either place directly (for the coaches' WhatsApp group and the players).

## Errors, recovery, interruption and resume

- A drag that ends off the court snaps back, and the reason says why (inside the court at the hit, M5).
- A tap between two possible spots is judged as tapped; the answer shows where the tap landed.
- Interrupted run: reopening the link starts a new run. Nothing is lost because nothing is stored (M11).
- Offline: once loaded, both places work without a connection.

## Trust moments

- A coach doubts a verdict: every verdict can be opened to the rule text it applies and its source (FIVB 7.4.3, SM §16.5.3).
- A level placement is accepted: the explanation shows the two feet that are level and the "level with" wording.

## Walkthroughs

### W0 First run and empty states

Open the link from WhatsApp on a phone, choose either door, reach the first useful result: a reason (why here) or a judged answer (where do I stand).

Pass when: a first-time user reaches their first reason or judged answer within two taps and 20 seconds, without help, and no screen in the path is empty or needs scrolling to find the next action.

### W1 Why here, one rotation

Open P1. Tap all six players and read each reason. Drag the hakkuri to a spot that breaks the pair with the back-row player, release, read the verdict, reset. Rotate to P6 and tap the setter.

Pass when: every reason names a principle from M7, the broken pair is highlighted (M1), reset restores the formation (M8), and rotating moves all six together (M3).

### W2 Where do I stand, a short run

device: thumb taps at practice, in a gym, need a real phone.

Choose a role, answer six questions in random rotations, getting at least one illegal, one legal-but-not-planned and one correct.

Pass when: each answer is judged as in M9 and shown at once (M10), the illegal answer names the broken pair or row, and the run can be finished without reading.

### W3 Why here, defence

Open the base reading-block situation. Tap all six players and read each reason. Switch to the attack from their 4, then to the attack from their 3 and its green alternative, and back. Open the broken block from their 6.

Pass when: every reason quotes the slide and cites it (M16), blockers are at the net with no area (M14), every other player's area is drawn where the slide has one (M15), the green set moves together and switching back restores the base (M17), and the "one club's example" line is on every situation screen (M15).

### W4 Where do I stand, defence, a short run

device: thumb taps at practice, in a gym, need a real phone.

Choose a role, answer six questions in random situations and rotations, getting at least one wrong place, one right place outside the area and one inside the area.

Pass when: each answer gets both verdicts in order at once (M18), a wrong place names the right one by role (M13), and the run can be finished without reading.

## Signature moments

- Breaking the rule by dragging a player: as the player crosses the partner's line, the pair lights up, and the verdict appears; moving back clears it. No lag on a mid-range phone; the verdict is never wrong against M4.
- Tapping your spot: the answer lands under the thumb before the finger lifts away, with the reason in one short line or a picture.

## Non-goals

- In this slice: streaks, levels, alternatives, goals, two- and four-receiver variants, the systems ladder, English (all in `story-map.md` later slices).
- Adult hobby players (brief).
- Accounts, team rosters, player names.

## Decisions

- **D10** (2026-12-09) Alternatives are shown as equals, and a player's spot is judged against the version the team is playing. In "why here" the playbook version and the D9 alternatives are tabs of equal weight, each with one sourced line on when a team picks it, and one line that there is no single best defence, even for one team. In "where do I stand" each question names the version the team is playing and shows the other five in it; the answer is judged only against that version's area (M18), never against another version's. Supersedes: none. Changed: model.md M18. Evidence: owner: "I think it's important to present alternatives and the idea that there's no one best solution, even for a single team"; on accepting any alternative's area: "this is nuts, the positioning has to be anchored to however the team is playing then". Counter-argument: naming the version in every question adds reading for players. Dissent: none.
- **D11** (2026-12-12) The alternatives are switchable, named by what the team plays and organised by the game, not by the playbook's slides. In "why here" each situation with alternatives has tabs named by the version (the playbook's own first), never by source or slide; the source stays in the attribution line. Switching a tab is a compare moment: only the players who change move, they are marked, their old spots stay as faint outlines, and only then one sourced line of at most 12 words says when a team picks it. The "no single best" line is merged into the "one club's example" line. The libero at 6 is a team setting (a switch), not a tab. The coach's choices go into the link, and "Pelaajien linkki" carries them to "where do I stand", where the version comes from the link alone: it is named only when it is not the playbook, the answer is judged against it alone (D10), and a wrong answer never names another version. With no link the run is the playbook, the libero at 5. Supersedes: D10 (the "no single best" line and the version named in every question). Changed: model.md M17, M18. Evidence: owner, 12 Dec: build the switchable alternatives from plan-defence-alternatives.md; "We don't want to mimic a paper book here"; labels use the version's name, never its source. Research: comparing worked alternatives side by side beats studying them one after the other (Rittle-Johnson, Star & Durkin 2009, 2012), once the base is known; explicit comparison prompts and a short "when" principle after the comparison improve transfer (Alfieri, Nokes-Malach & Schunn 2013); see playbook/research/presenting-alternatives.md. Counter-argument: a switch and a link add controls for the coach. Dissent: none.
- **D12** (2026-12-12) Players start from the base spot (reading block, slide 18) and move to the defence spot depending on where the set goes, and the learner predicts the move before seeing it. "Why here" is chosen by the game: where the opponent sets (before the set, 4, 3, 2, back row 1 or 6), then what the block does or where their setter is. After a set the six stand at their base spots; the coach taps a player and the spot they move to, or "Näytä liike"; then the move animates with the base spot as a faint outline, and with reduced motion it jumps and the outline stays. In "where do I stand", after a set the player sees all six at the base spots, the set named, and is asked where they move; the answer is judged as before, then the others move to the version's spots. Versions apply to the destination spots. Supersedes: none. Changed: model.md W3. Evidence: owner, 12 Dec: "players start from the base position and move to the defence spot depending on where the set goes"; "the learner predicts first"; "remember the pedagogic and interactive nature, all the time". Research: answering before being shown improves learning (prequestions, g = 0.58, St. Hilaire 2022, R22) and animation helps where the content is movement (Ploetzner, Berney & Bétrancourt 2020, R17); see playbook/research/pedagogy-rotation-teaching.md. Counter-argument: predicting first makes the coach screen one step longer. Dissent: none.
- **D13** (2026-12-12) The fast sets with no playbook slide, satanen (their middle's slide behind their setter) and the fast set to their 4, are game situations of their own, chosen in "why here" by how the set comes ("Passi": Korkea / Nopea for a set to 4, Korkea / Satanen for a set to 2), with the same predict-then-show (D12) and the same questions in "where do I stand". Their spots and areas are derived, not drawn: slide 24's broken block unchanged (satanen from top-right, our 4 blocking alone; the fast set to 4 from top-left, our 2 blocking alone), because a fast set to the side is played so that the middle blocker cannot close the block. The source line says what they are derived from and never cites a slide of their own. Pending the owner's check, with the labels "Nopea" and "Nopea passi nelospaikalle" (no Finnish term for the shoot was found). Supersedes: none. Changed: model.md W3. Evidence: owner, 12 Dec: add back-row 6 and 1, slide and shoot; derive their spots from the jobs and rules plus existing situations. Research: playbook/research/quick-sets-defence.md (Yoshida et al. 2017: against fast side attacks a double block is hard to form; no Finnish federation material on defending them). Counter-argument: two more situations make the set choice longer, and the base is one club's broken-block drawing. Dissent: none.
- **D14** (2026-12-12) Blocking is not defending. In each defence situation every player's job is torjuja (blocks) or puolustaja (defends), from the situation's block list, and the words about a player follow the job: the front-row line by role says "Keskipelaaja torjuu kolmospaikalla." for a blocker and "… puolustaa etukentällä nelospaikalla." for a defender; the card says "torjuu" or "puolustaa"; a blocker's feedback is about where they block. Questions asked before the answer are job-neutral ("Missä pelaat?", "Napauta kohtaa, jossa pelaat.", "miksi hän on siinä"), because naming the job would give the answer away. The player view's title is "Missä pelaan?" for the same reason (owner, 12 Dec; it was "Missä puolustan?"). Supersedes: none. Changed: model.md M14; termbase torjuja, puolustaja. Evidence: owner, 12 Dec, on "Paikka 3 · torjuu" followed by "Keskipelaaja puolustaa etukentällä kolmospaikalla.": "you need to separate blocking and defending. Blocking is not defending in this sense." Counter-argument: Finnish coaches also call the whole block-and-dig phase "puolustus"; the tool keeps that name (Puolustus). Dissent: none.
- **D15** (2026-12-12) A back-row attack is blocked when the block is whole. A set to their 6 or 1 has the same "Torjunta" choice as 4 and 2: Ehjä (default) and Rikkonainen, which is slide 24's bottom diagram as drawn. Ehjä is derived, not drawn: 3 blocks (a torjuja: no area, judged at the net, D14); against their 6 at the net in the centre (x as slide 24 draws 3, at slide 23's block distance from the net, because slide 24's 3 is off the net: owner 12 Dec, "quite far from the net here, so it doesn't look like blocking to me"); every blocker against an attack stands as close to the net as the blocks drawn on slides 21–24, against their 1 shifted toward our left to slide 22's 3; everyone else keeps slide 24's spot, area and job. The source line says it is derived ("Pohja: … diat 19–20 ja 24"). In "where do I stand" the broken block is said ("Keskitorjuja ei ehdi torjumaan.") for the back-row attack too. Pending the owner's check (playbook/research/quick-sets-defence.md). Supersedes: the back-row attack as slide 24 only. Changed: model.md W3, M14. Evidence: owner, 12 Dec, on a set to 1 with K3 not blocking: "middle blocker not blocking at all here?"; slides 19–20: "3-paikan pelaaja vastaa keskihyökkäyksestä ja 6-paikan hyökkäyksestä"; owner 2026-11-28 on slide 24: "the whole theme of this slide is a broken block". Counter-argument: no slide draws it, and slide 20 has 4 and 2 helping, so a double block may be what the club plays. Dissent: none.
- **D16** (2026-12-12) Against a back-row attack the middle always blocks: it is a high set from behind 3 m. A set to their 6 or 1 keeps the "Torjunta" choice, with the playbook's own meaning of a broken block (slide 24 top: one blocker instead of two). Ehjä: 3 and 4 block together (4 is named for the attack from 6 and 1 on slide 19 and helps on slide 20). Rikkonainen: 3 blocks alone and the helper plays off the net for short balls. No situation for a set to 6 or 1 has nobody at the net; slide 24's bottom diagrams (no block) are kept as data, the base of the other players' spots, and are never shown. Their ids now name Rikkonainen, so old links open it. All derived and labelled so; pending the owner's check (playbook/research/quick-sets-defence.md). In "where do I stand" the broken back-row block says "Vain keskipelaaja ehtii torjumaan.". Supersedes: D15's Rikkonainen as slide 24 drawn. Changed: model.md W3, M14; defence-systems.md §5. Evidence: owner, 12 Dec, on miksi/takakentta-6/: "How would middle block ever drop to defend in a pipe attack like this?"; then "rikkonainen torjunta doesn't mean non-existent". Counter-argument: the playbook draws slide 24's back-row diagrams with no block, so the tool departs from the club's drawing. Dissent: none.
- **D17** (2026-12-12) Blocks look like blocks. Every blocker in every version is drawn with the disc touching the net (`BLOCK_Y`, one disc radius), not at the 0.8–1.2 m read off the sketches, and every block is set in front of the attacker: one blocker on the attacker's x; two blockers shoulder to shoulder, the outside blocker on the ball (line closed) or one disc inside it (line open), the middle closing inside; against their 6 the pair is centred on the attacker. The slide sketch spot stays in the data (`sketch`) and the lateral moves are listed for the owner's check. Supersedes: M14's "y ≤ BLOCKER_MAX_Y" as the drawing rule (it stays the judging band). Changed: model.md M14. Evidence: owner, 12 Dec: "this still doesn't look like a good block to me". Counter-argument: the slides are the club's own drawing, and moving the blockers makes the tool differ from them. Dissent: none.
- **D18** (2026-12-12) The set is the cue. The ball (a Mikasa V200W, as in Jumbo volley) rests in their setter's hands before the set; when the coach picks where they set, it flies from the setter to the attack point and stays there: the attacker's x (where the block lines up, D17), just above the net, or near the 3 m line for a back-row attack. A high set flies higher and longer than a fast one (the fast set to 4, satanen). The flight comes before the prediction: in "why here" taps wait until the ball lands, and in "where do I stand" "Mihin liikut?" appears when it lands. With reduced motion the ball is at the attack point at once. Supersedes: the yellow dot on the setter or attacker. Changed: model.md D12 (the prediction starts after the flight). Evidence: owner, 12 Dec: "having a ball move there with the set marking the attack point would help". Counter-argument: the flight adds about a second before every set question, which a player answering six in a row may find slow. Dissent: none.

- **D9** (2026-12-09) Defence is slides 17–24; the slide 25 6-up is out. Three alternatives from playbook/research/defence-systems.md are shown, each clearly labelled as an alternative that depends on the opponent, never replacing the playbook: (A) the other block call on each side (line open against their 4, line closed against their 2, mirroring slides 21–22); (B) pure perimeter against their 4 (1 stays deep on the line, the off-blocker takes tips); (C) the libero at 6 and the outside hitter at 5, which is also accepted as right in place by role (M13). Bunched blockers are not shown. Alternatives A and B are switches like the slide 23 green set (M17); their spots and areas are derived from the cited sources and the playbook's own areas, never invented, and need the owner's check before they ship. Supersedes: D8's slide 25 and D7's 6-up switch. Changed: model.md Defence situation, M13; story-map.md. Evidence: owner: "six in the middle is probably not a legit alternative in this scope"; choosing "Other block call", "Pure perimeter vs 4" and "Libero 6, outside 5"; "these seem mostly fine tuning depending on the opponent". Counter-argument: more switches make the coach view busier and the area judging less certain. Dissent: none.

- **D8** (2026-12-09) The defence slice has both views, as in D2: "why here" for coaches and "where do I stand" for players, on all of slides 17–25 at once (base reading block, attacks from their 4, 2 and 3, the broken block, the back-row attacks, the slide 23 green set and the slide 25 6-up). It is its own tool in Lentislabra, next to the receive tool, with its own start screen; the owner names it. A player answers with one tap and gets two verdicts: place by role, then area (M18). Supersedes: none. Changed: model.md M13–M18, W3, W4; story-map.md Release slices. Evidence: owner, choosing "Both, like receive", "All of 17–25 at once", "Own tool in Lentislabra" and "One tap, two verdicts". Counter-argument: all nine slides in one slice is thicker than a walking skeleton, and slides 24–25 add the alternative switch and back-row attacks before the base has been tried at practice. Dissent: none.

- **D7** (2026-11-28) Defence is the next feature, from the LP Kangasala playbook by Outi Schutskoff (2018), slides 17–25: base reading-block spots, defence against the opponent's attack from their 4, 2 and 3, the broken block (24) and the 6-up alternative (25) as a formation switch. Two layers, judged differently: (1) **which defensive position each player takes by role** is standardised (slide 17: libero or middle at 5, outside at 6, setter and opposite at 1; the front row blocks) and is judged right or wrong; (2) **the exact spot** varies with the opponent, the attack, the block and the players, so it is judged against the playbook's area for that situation (the slide boxes, estimated from the images), and the screen says plainly that it is one club's example, not the only answer. No rule verdict: the overlap rule ends when the serve starts. Supersedes: none. Changed: model.md (new objects pending); engine data (defence areas, pending owner correction). Evidence: owner, choosing "Playbook areas" and "Slides 17–25"; "we also have to ack that defensive position is much more varied and dependent on many factors"; "but where every player is by role is more or less standardized". Counter-argument: area boxes still suggest more precision than the game has; the acknowledgement line and the role layer carry the main lesson. Dissent: none.

- **D6** (2026-11-02) Players are circles, and the check reads the circle: the default stance spans the 0.68 m circle front-to-back and side-to-side, so overlapping circles are level (legal). Every direction draws players as that circle. Supersedes: D5's stance of real-size shoes under the marker. Changed: model.md M1; engine `stance` defaults (`PLAYER_SIZE`); rule tests keep real shoes. Evidence: owner, on a P1 passari drag judged a fault while the circles still overlapped: "the circles are still clearly overlapping", "even in our logic here the overlapping is allowed, but now we need to use circles as the players". Counter-argument: a real player's two feet span less than 0.68 m, so the tool accepts some placements a referee would call; the picture and the verdict now agree, which D5 named as the risk. Dissent: none.

- **D5** (2026-11-02) Feet are not drawn; each player is one role marker. The engine still judges by the feet of a standard stance under the marker. Supersedes: M1's feet drawing (2026-11-01). Changed: model.md M1; signature moment "dragging a foot" becomes dragging a player. Evidence: owner, after trying the prototypes: "let's just take off the feet altogether, they just confuse everything". Counter-argument: with markers only, a level placement can look like an overlap, which was the owner's objection to VolleyHQ's circles; the verdict stays correct because the engine reads the stance. Dissent: none.

- **D4** (2026-11-02) Receive positions come from the 2018 playbook diagrams (`playbook/pelikirja-2018.md`, slides 11–16) as examples only; they are never absolute as long as they are legal. "Where do I stand" accepts every legal answer and shows the 2018 spot as an example. Supersedes: D3. Changed: model.md M9; engine data. Evidence: owner ("they are never absolute as long as they are legal", "the position of the passers depends on many, many things"); the 2026 timing rule (SM §16.5.3). Dissent: none.

- **D3** (2026-11-01) In "where do I stand", a legal answer away from the planned spot is told as legal, then why the plan puts the player elsewhere; only the planned spot counts as correct (M9). Supersedes: none. Changed: model.md M9. Evidence: research: feedback that names the reason beats right/wrong alone (playbook/research/pedagogy-rotation-teaching.md); counter-argument: a two-part message may be too much for non-readers (A1), B would be the cleaner signal. Dissent: none.
