# Coachinglab learning centre references

<!-- The bar, per core job: 2–3 best-in-class apps doing the same job, the mechanic to steal or reject, and why. Screenshots or recordings live next to this file and are linked as evidence. -->

Status: draft · 2026-11-01. The owner marks favourites with ★ in the app column.

Shared award reference library: references/awards/ in the design kit. Look there first for craft references outside the product's category.

How this was gathered (2026-11-01). Every row comes from a page or source file retrieved this session: web pages through a text fetch (screenshots captured afterwards with headless Chrome at 390 and 1440 px, 2026-11-01, in `references/`), App Store listings as text, and Lichess and Nicky Case from their public GitHub source. "As seen" means the version or date shown on that page that day. A row marked **Unverified** rests on a search snippet or a page that would not load. The award library (sports-events, saas-product, ios-app-landing, studio-portfolio) compares sites at the same craft level, not the same job; none of its entries teaches rotation or practice, so it is for the visual critique in step 6, not for these rows. The ★ column is left empty for Jarkko.

Research ids in the "why" column: R and P numbers are in `playbook/research/pedagogy-rotation-teaching.md`, S and F numbers in `playbook/research/youth-media-use.md`, A numbers in `brief.md`.

### J1 Understand why each player stands where they stand (coach learning)

<!-- One section per job from brief.md, named by its id and short name. One row per mechanic, not per app; an app can appear on several rows. -->

| ★ | app | mechanic | steal/reject | why | evidence link |
|---|---|---|---|---|---|
| | VolleyHQ Overlap & Alignment Checker (web, footer © 2026, no version) | Drag six players to where they stand at the serve; a live status reads "Legal alignment / No violations / Every adjacent player is on the correct side and depth"; a violation reads "1 overlap violation" with "• Middle front (3) must be in front of middle back (6)" (verified by dragging 3 behind 6); the page lists the adjacent pairs that are compared and says only adjacent players count | steal | The coach learns the rule by breaking it, and the rule is stated as neighbour relations, the same reduction as Forman's "Check your neighbors" (P2) and the district's "oman takapelaaja parin etupuolella" (F5). How a violation is shown was not visible on the page: **unverified** | https://www.volleyhq.com/volleyball-rotation-checker (E1) |
| | VolleyHQ Overlap & Alignment Checker | Players are circles judged by their centres, numbered by zone with only the server marked; no roles. The owner's test: 4 and 5 placed level with each other are flagged "1 overlap violation", although FIVB 7.4.3.1 allows a back-row player to be "level with" the front foot of the corresponding front-row player | **reject** (owner, 2026-11-01) | Wrong rule, and the circle hides what the rule checks: position is "determined … according to the positions of their feet contacting the ground" (7.4.3). Without roles there is no reason to stand anywhere in particular, so the tool can only check legality; useful at most for the short role-free 6v6 stage. Ours shows the feet that count and the role of each player | `references/E1-volleyhq-false-violation-owner.png` (owner's capture); `playbook/research/rules-2026-27.md` |
| | VolleyHQ Overlap & Alignment Checker | "Rotate" moves everyone one spot clockwise, with a "Rotation 1 of 6" counter | steal | Who comes before and after you is the order principle; seeing one press move all six teaches it better than six separate charts (P1: "recognize relationships", not "memorize six diagrams") | https://www.volleyhq.com/volleyball-rotation-checker (E1) |
| | volleyball-rotations.com Viewer (web, no version or date) | A setter start-zone picker; "the rest of the lineup shifts to match". A Serving/Receiving toggle with the note "Only the receiving team has to obey overlap rules at the moment of serve" | steal | One reference player anchors the whole picture, Forman's "Setter in 2" (P1). The note matches FIVB 2025–2028 rule 7.4 (`playbook/research/rules-2026-27.md` A1); note that the common-errors list in `pedagogy-rotation-teaching.md` §5.9 ("forgetting it applies to the serving team too") is out of date against that rule | https://volleyball-rotations.com/ (E2) |
| | volleyball-rotations.com Learn (web) | A text guide ("What are volleyball rotations?", "Overlap rules (FIVB Rule 7.4)") with static zone and system diagrams; the hands-on parts are separate pages | reject | Prose plus a separate tool is the manual R28 criticises; knowing about the rule is not knowing how to teach it (owner, brief). The why has to sit on the court picture, not on another page | https://volleyball-rotations.com/learn (E3) |
| | Bartosz Ciechanowski, "Gears" (web, 2020-02-12) | Every figure adds one idea to the previous one, introduced by one sentence and one control ("In the demonstration below you can control the fan's speed using a slider:") | steal | The build-up order for the coach explainer: one pair, then a row, then the order, then six players, then a role, then a goal. Worked example before problem (R6); static picture for the line-up, animation only for movement (R17) | https://ciechanow.ski/gears/ (E4) |
| | Bret Victor, "Explorable Explanations" (web, 2011-03-10, postscript 2024-02) | Reactive document: the reader drags a number in the text and the following paragraph and figures recompute ("play with the author's assumptions … and see the consequences") | steal | Exactly the owner's model: a chart is a function of rules plus a goal. Change the goal ("opposite attacks from 2") and the reasons update with the picture. Also the bridge from J1 to J4 | https://worrydream.com/ExplorableExplanations/ (E5) |
| | Nicky Case, "Parable of the Polygons" (web, about 2014) | Each shape follows one local rule; the reader drags unhappy shapes, then turns a slider and watches the pattern emerge | steal | Shows that the global pattern follows from a local rule. For us: each player checks only their own neighbours, and the receive formation emerges, so the chart is never the source (brief no-go) | https://ncase.me/polygons/ (E6) |
| | Nicky Case, "The Evolution of Trust" (web, July 2017, "playing time: 30 min", source notes about 3,300 words) | Play the game first, meet the characters after; before the tournament runs the reader must "PLACE YOUR BETS" | steal the bet, reject the length | Predict before reveal is the prequestion effect (R22). 30 minutes and 3,300 words is fine for a coach at home but fails the players (A1, F8) | https://ncase.me/trust/ ; text in https://github.com/ncase/trust/blob/master/words.html (E7) |

<!-- One line per job: the specific thing ours must do better than the best reference, and how it will be judged. -->

Ours must beat VolleyHQ's checker at being right and explaining *why*: the check follows the rulebook exactly (feet, last floor contact, level is legal, pairs and rows only), players carry their roles, and tapping any player in any rotation gives the reason in one line, traced to the pair, the order, the overlap check, the role or the goal. Judged by teach-back: three club coaches, after one session, each explain rotation 4 to a novice in two sentences and the owner rates them against the model answer.

### J2 Teaching the team a rotation (coach with players)

| ★ | app | mechanic | steal/reject | why | evidence link |
|---|---|---|---|---|---|
| | Volleyball Rotations, Refactor Media (iOS/iPadOS, also Mac and visionOS; v3.6.0, updated Sep 25 as seen; 4.7 from 227 ratings) | A "Rotations Key" shared by QR, text or email opens the coach's set-up in a read-only Player Access Mode on players' phones | steal the QR, reject the read-only mirror | The QR hand-off suits a huddle (scene still open, A3). But a read-only copy of the coach's charts is the printed-chart workaround on a phone; players must work the spot out (J2, no-go) | https://apps.apple.com/us/app/volleyball-rotations/id1440107449 (E8) |
| | Volleyball Rotations, Refactor Media | v3.6.0 adds "simulate a set to 25" with your lineup and replay at a chosen speed | reject for now | A whole-set simulation is something to watch. Watching is studying; testing beats studying (R19), and a single long session does almost nothing (S10) | https://apps.apple.com/us/app/volleyball-rotations/id1440107449 (E8) |
| | Coachboard (web, page modified 2026-10-17; $6.99/month, $49.99/year, $29.99 season pass) | One board per rotation; drag the six into zones, draw the setter's release and approaches, "press play"; share a link that opens on any phone with the animation | steal the link and the movement animation | A link that opens in a browser fits a mobile-web product and a club with no app installs. Animation is right for movement after the serve (R17), not for the line-up | https://www.coachboard.app/sports/volleyball (E9) |
| | Coachboard | "Loop it until the overlap rule stops costing you points" | reject | Looping a picture is repetition, not retrieval. In a team session the coach should freeze before the serve and ask "where should everyone be?" (P1) | https://www.coachboard.app/sports/volleyball (E9) |
| | Rotate123 (web, © 2025; $30/yr, Pro $65/yr per a vendor's comparison page) | "Export clean diagrams for your players"; "Print lineup sheets or share digitally" | reject | This is the workaround the brief starts from: coaches print charts and show them (owner, brief). Fine as a coach's consult sheet (J4), wrong as team teaching | https://www.rotate123.com/volleyball-rotations-app.html (E10) |
| | Nicky Case, "The Evolution of Trust" | Group-scale "PLACE YOUR BETS" before the outcome plays | steal | The team version of a prequestion: everyone commits to a spot, then the coach reveals. Make failure cheap and the answer immediate, since prequestions can make weaker learners disengage (R23) | https://github.com/ncase/trust/blob/master/words.html (E7) |

Ours must beat Coachboard at the moment on court: the coach shows a rotation on one phone, the app hides one player and asks the team where he stands (or "who is in front of you?"), then reveals the reason. Judged by the at-practice check in `interviews.md`: players place themselves in a rotation they were not drilled on, in random order (R21), before and after a few weeks.

### J3 Practising alone, without reading (player)

| ★ | app | mechanic | steal/reject | why | evidence link |
|---|---|---|---|---|---|
| | Rotations Coach for Volleyball, Panda Taps LLC (iPhone/iPad; v1.7, 14 Oct as seen; too few ratings to show) | Drag players to their spots and "the real overlap engine scores you instantly and explains any mistake"; also "call it legal or illegal, learn why" | steal | The closest thing to our core loop: one gesture, graded by the same rules engine, immediate (S8, R24). How the mistake is explained (text or picture) is not on the listing: **unverified** | https://apps.apple.com/tt/app/volleyball-rotations-coach/id6787196002 (E11) |
| | Rotations Coach for Volleyball | Quiz all six positions or only your own; streaks; a shared link to practise on own device; 3 free rounds, Pro unlimited | steal the own-position filter, reject the paywall | A player cares where *he* goes (J3). Three rounds then a paywall kills the many short sessions that carry the effect (S10: multiple sessions g = 0.44, single 0.08) | https://apps.apple.com/tt/app/volleyball-rotations-coach/id6787196002 (E11) |
| | volleyball-rotations.com Quiz (web) | Rule questions from FIVB 2025–2028 with "the rule reference"; 10 of 28 rotation questions per round; Bronze 70 %, Silver 80 %, Gold 90 % diploma | reject the content, consider the tiers | Rule-numbered trivia is reading, and rule minutiae is not what changes play. The bronze/silver/gold frame speaks the ranked-play language most of these boys know (F2). Question format not shown: **unverified** | https://volleyball-rotations.com/quiz (E12) |
| | Lichess Learn (web, open source, ui/learn last changed 2026-11-01) | Level 1 shows the arrow to the star ("Click on the rook to bring it to the star!"); later levels drop the arrow; par moves give 3, 2 or 1 stars ("The fewer moves you make, the more points you win!"); text is one or two lines | steal | Worked example, then fading, inside a game with almost no words (R6, A1). Three-star par is the game-style progression the boys know (F2, S10 thin story) | https://lichess.org/learn ; https://github.com/lichess-org/lila/blob/master/ui/learn/src/stage/rook.ts and ui/learn/src/score.ts (E13) |
| | Lichess Puzzle Streak (web) | "Progressively harder puzzles"; "One wrong move, and it's game over!"; one skip per session; "There is no clock" | steal | A run of mixed rotations that gets harder, short by nature, no time pressure while the rule is being learned. Interleave rotations, not 1→6 (R21, P1 dice drill) | https://lichess.org/streak (E14) |
| | Lichess Puzzle Storm (web) | 3 minutes; combo bar; 5/12/20/30 in a row adds 3/5/7/10 s; a wrong move empties the combo and costs 10 s | steal later | The ranked, timed frame of the games they play (F2). Only once placement is known: time pressure on fresh rule knowledge punishes the weaker players (R23) | https://lichess.org/page/storm (E15) |
| | Lichess Puzzles (web) | "Your puzzle rating will not change … Your rating helps select the most appropriate puzzles"; feedback "Best move!" or "That's not the move! Try something else."; a dashboard of "Improvement areas" and "Strengths" | steal | A rating used to pick the next item, not to rank people; a wrong answer leads to a retry, not a dead end; improvement areas tell the coach which rotation to drill | https://lichess.org/training ; https://github.com/lichess-org/lila/blob/master/translation/source/puzzle.xml (E16) |
| | Duolingo (iOS/Android/web; blog posts 2020-10-07 and 2022-01-31) | Streak of days with a lesson ("even if it's just for five minutes"); Streak Freeze, up to two, as "slack"; Birdbrain predicts whether you will get an exercise right and builds lessons at your level | steal the freeze and the prediction, adapt the streak | Brings players back for short spaced sessions (R18–R20, S10). A daily streak suits language; a weekly practice rhythm may suit a team better (to test). Adaptive difficulty mirrors fading (R5, R6) | https://blog.duolingo.com/how-duolingo-streak-builds-habit ; https://blog.duolingo.com/learning-how-to-help-you-learn-introducing-birdbrain (E17) |
| | Brilliant (iOS v10.6.1 as seen; web page updated 2026-08-26) | "Brilliant often asks a question before presenting a procedure"; a wrong answer gets "a chance to revise rather than simply marking the attempt wrong"; starts with "the simplest useful case" | steal | Question first (R22) with a soft fail (R23). Simplest case first: one pair before six players | https://brilliant.org/resources/choosing-brilliant/how-brilliant-teaches-math/ ; https://apps.apple.com/us/app/brilliant-learn-by-doing/id913335252 (E18) |

Ours must beat Rotations Coach at a three-minute session a U13 boy finishes without reading a word: tap his spot, see at once why it is right or which neighbour is wrong, and want another run. Judged by watching five club boys use it unaided on their own phones, and by how many come back for a third session within two weeks.

### J4 Planning a line-up or a goal and getting the chart (coach consulting)

| ★ | app | mechanic | steal/reject | why | evidence link |
|---|---|---|---|---|---|
| | Rotate123 Lineup Generator (web, © 2025) | Choose 5-1, 6-2 or 4-2, drag starting positions; "Automatic warnings when players are positioned incorrectly according to overlap rules"; swapping a player updates all six rotations | steal the live check, reject the missing input | The check while building is the bar. But there is no goal input and no why: the page sends users to a separate guide. Our chart is computed from the goal (brief) | https://www.rotate123.com/lineup-generator.html (E19) |
| | VolleyRoster (web, free, no account, © 2026) | Roster once, pick a system, get six rotation diagrams with base, serve-receive and in-play views and a "Base positions legal" badge; print "One card per player" | steal | A legality badge on every chart, and a per-player card with only his six spots, is the consult artefact coaches already want (owner: charts "can be very important for the coaches to consult") | https://volleyroster.app/ (E20) |
| | Volleyball Rotations, Refactor Media (iOS v3.6.0) | Later rotations auto-fill from the current one, or shift the whole line-up with one tap; a formation per phase (serve receive, attack, serve, defence) | steal | Derive, don't redraw: rotation n+1 follows from rotation n and the order. Separate serve and receive views match where the overlap check applies | https://apps.apple.com/us/app/volleyball-rotations/id1440107449 (E8) |
| | Lichess board editor (web, open source) | An illegal position silently disables "Analysis" and "Continue from here"; the buttons just grey out | reject | Silence teaches nothing. Feedback works by its information content (R24): ours names the pair that overlaps and the goal that caused it | https://lichess.org/editor ; https://github.com/lichess-org/lila/blob/master/ui/editor/src/view.ts (E21) |
| | Bret Victor, "Explorable Explanations" | Change one assumption in the text and every dependent figure recomputes | steal | The goal ("opposite attacks from 2 in rotation 1") is the assumption; the six charts are the figures. Every chart traces back to rules plus goal (brief no-go) | https://worrydream.com/ExplorableExplanations/ (E5) |
| | Rizzler Sports Free Volleyball Rotation Generator (web) | Per search snippet only: 5-1, 6-2, 4-2, 6-3, 5-2, live overlap checking, libero handling, printable sheets, shareable links, no account | **Unverified** | The page returned HTTP 403 to the fetch. Capture by hand before relying on it | https://rizzlersports.com/tools/volleyball/free-rotation-generator (E22) |

Ours must beat Rotate123 at turning a goal into a chart: the coach states the goal, gets a legal receive formation for each rotation with one line of reason per player, and when the goal cannot be met legally, the app says which pair conflicts. Judged by the owner reproducing his own 5-1 receive charts from goals alone, with zero illegal formations against the rules engine's test set.

## Evidence captured

In `references/`, 2026-11-01, headless Chrome 390 (mobile) and 1440 px, first screen only:

- `references/E1-volleyhq-checker-1440.png`
- `references/E1-volleyhq-checker-390.png`
- `references/E1-volleyhq-checker-violation-1440.png`
- `references/E12-vbrotations-quiz-1440.png`
- `references/E12-vbrotations-quiz-390.png`
- `references/E13-lichess-learn-1440.png`
- `references/E13-lichess-learn-390.png`
- `references/E14-lichess-streak-1440.png`
- `references/E14-lichess-streak-390.png`
- `references/E15-lichess-storm-1440.png`
- `references/E15-lichess-storm-390.png`
- `references/E16-lichess-training-1440.png`
- `references/E16-lichess-training-390.png`
- `references/E19-rotate123-generator-1440.png`
- `references/E19-rotate123-generator-390.png`
- `references/E2-vbrotations-viewer-1440.png`
- `references/E2-vbrotations-viewer-390.png`
- `references/E20-volleyroster-1440.png`
- `references/E20-volleyroster-390.png`
- `references/E21-lichess-editor-1440.png`
- `references/E21-lichess-editor-390.png`
- `references/E3-vbrotations-learn-1440.png`
- `references/E3-vbrotations-learn-390.png`
- `references/E4-ciechanowski-gears-1440.png`
- `references/E4-ciechanowski-gears-390.png`
- `references/E5-victor-explorable-1440.png`
- `references/E5-victor-explorable-390.png`
- `references/E6-ncase-polygons-1440.png`
- `references/E6-ncase-polygons-390.png`
- `references/E7-ncase-trust-1440.png`
- `references/E7-ncase-trust-390.png`
- `references/E9-coachboard-1440.png`
- `references/E9-coachboard-390.png`

Not captured: E8, E11 (iOS apps), E17 Duolingo and E18 Brilliant (apps; need a phone), E10 (Rotate123 needs a trial account), E22 (Rizzler returns 403 to automated browsers). Interactive states other than the VolleyHQ violation are still to do.

## Evidence to capture

No screenshots were taken this session. Capture these fresh at phone width (390) and desktop width (1440), and save next to this file as `references/<id>-<slug>.png` (recordings as `.mp4`):

- **E1** VolleyHQ checker: the legal state; then drag player 3 behind player 6 to get a violation and capture the message (this settles whether it names the rule); one press of Rotate.
- **E2** volleyball-rotations.com Viewer: the setter start-zone picker open, and the Serving vs Receiving toggle in both states with the "?" panel open.
- **E3** volleyball-rotations.com/learn: the "Overlap rules (FIVB Rule 7.4)" section.
- **E4** ciechanow.ski/gears: the first slider figure, and one later figure that builds on it (a recording of a slider drag).
- **E5** worrydream.com/ExplorableExplanations: the Proposition 21 reactive-document example mid-drag.
- **E6** ncase.me/polygons: the first drag sandbox and the bias slider.
- **E7** ncase.me/trust: the first one-choice screen, and the "PLACE YOUR BETS" screen.
- **E8** Volleyball Rotations (iOS): App Store page; in the app, Player Access Mode on a phone, the Rotations Key QR, auto-fill of rotations, and the serve-receive formation view.
- **E9** coachboard.app volleyball: a rotation board, the play animation (recording), and the shared link opened on a phone.
- **E10** Rotate123: the overlap warning while building (needs a trial account), and an exported diagram.
- **E11** Rotations Coach for Volleyball (iOS): one drag-to-position quiz item with a wrong answer and its explanation; the legal/illegal question; the "own position only" setting; the paywall after round 3.
- **E12** volleyball-rotations.com/quiz: one Rotations & Positioning question, the answer feedback, and the diploma screen.
- **E13** lichess.org/learn: the stage map; rook level 1 (arrow shown) and level 3 (no arrow); the 3-star result screen.
- **E14** lichess.org/streak: a correct move, a wrong move (game over), and the skip button.
- **E15** lichess.org/storm: the combo bar mid-run and the end screen.
- **E16** lichess.org/training: one puzzle with "That's not the move! Try something else."; the puzzle dashboard's improvement areas.
- **E17** Duolingo (phone): the end of a lesson, the streak screen with a Streak Freeze equipped.
- **E18** Brilliant (phone or web): one problem with a wrong answer and its revise prompt.
- **E19** rotate123.com/lineup-generator: the live overlap warning.
- **E20** volleyroster.app: the demo's serve-receive view with the legality badge, and a printed player card.
- **E21** lichess.org/editor: an illegal position (for example, two white kings) with the greyed buttons.
- **E22** Rizzler generator: the whole page, since nothing on it is verified yet.

## Looked at, not used, or not verified

- Chess.com puzzles and Puzzle Rush: not retrieved this session; Lichess covers the same mechanics and its source is public.
- explorabl.es (Explorable Explanations hub): not fetched; Bret Victor's essay and Nicky Case's pieces are used directly.
- Practice Pro Rotations, Volleyball rotation & customize (Sae Ueno), Vollero, Volleyball Lineup Tracker, Volleyball Planner, Rotation Coach (rotationcoach.com), Volleylete simulator: seen in search results or briefly on their pages; nothing beyond what the rows above already show (rotationcoach.com: animated phases and libero practice, no quiz; Volleylete: drag to explore, no check shown).
- VBRotations (github.com/monkeysppp/VBRotations, last push 2025-04-15): an SVG toolkit with a 5-1 tutorial; the tutorial's steps were not readable from the source fetch.
- MunLentis (iOS, Finnish): search listing only; a review says it lacks rotation features. No Finnish rotation-teaching app found.
- Football and other team-sport "tap where you move" apps for youth: none found; only research tools and blog quizzes.
- The vendor comparison at volleyballrotations.app/best-volleyball-rotation-apps (2026-07-15, by the maker of Volleyball Rotations) was used only for Rotate123's price.
