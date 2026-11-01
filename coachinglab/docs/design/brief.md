# Coachinglab learning centre brief

<!-- One page. Decides what is worth building and for whom; UX quality comes later. Replace every example line; delete these comments when done. -->

Status: draft · 2026-11-01 · owner: Jarkko Laine. Evidence and hypotheses are kept apart: every claim below is either backed by a source in the Assumptions table or marked as an assumption there.

## Problem (in the user's words)

<!-- Quote or paraphrase a real moment the user described. No product language, no solution. -->

Today, when a player is in the wrong spot in serve receive, the coach "just basically verbally or physically guided them to the right spot" (owner, interview 2026-11-01). The moment was in a match, with U13 and U15 boys who had just started playing 6v6. Guiding them in the moment does not make it stick: "they need to practice it for it to stick, but practice needs supporting tools, especially in cases where the coaches don't have long volleyball experience themselves" (owner, interview 2026-11-01). Experienced coaches have the same gap: "it's different to know it by heart than to be able to teach it to novices" (owner, interview 2026-11-01).

The common workaround makes it worse: coaches "print out these charts and then look at and show them to players as such". The owner wants the principles taught first: the couple-positions, who goes before and after you in the rotation, the general rules. "The serve receive charts are just a function of that and potential goals (like do you want the opposite to attack from p2 in s1, or is it ok they attack from 4 and the OH from 2 in that rotation)" (owner, interview 2026-11-01). Charts still matter: "they can be very important for the coaches to consult" (owner, interview 2026-11-01). The spot is not only a function of rotation: "it's also your role (if playing with roles. if not, much of this is overengineered anyway)" (owner, 2026-11-01). It is not only juniors: in an adult hobby group the owner plays in, trying roles or even just a back-row setter (position 1 sets) "has always been a disaster. adults are basically going on strike cause it's too hard for them (they think) even though they have played volleyball all their lives" (owner, 2026-11-01). Roles give the receive formation its reason: without them there is no "why" ("Why would you move players to any given position in the receive?"). A role-free tool is "mainly useful for pre-roles 6on6", and that stage is short in Finland: "we play small court so long that juniors mostly go very fast to roles" (owner, 2026-11-01).

## Who and when

<!-- The person and the moment they reach for the product. One line per person; no invented personas. -->

Three uses (owner, interview 2026-11-01; moments still to be filled in):

- A coach learning the systems for themselves, or learning how to teach them to novices (experienced coaches included).
- A coach using it as teaching material with the team.
- A player using it on their own as a self-help tool.

## What changes for them

<!-- Written as the user would describe it after a month of use, in their words. -->

## Success measures

<!-- Observable signals, each with how it is measured and the target. -->

Proposed by the agent from `playbook/research/pedagogy-rotation-teaching.md`; not yet agreed with the owner:

- Transfer: a player finds their own receive spot, on court, in a rotation they were not drilled on, and explains it with a principle (pairs, order, overlap) rather than a remembered picture. Measured with the at-practice check in `interviews.md`, before and after a few weeks of use.
- Coaches: a coach who used the coach mode can teach a rotation back to a novice (teach-back), judged by the owner.
- Use: players come back for several short sessions; a single session is known to do almost nothing (Clark et al. 2016, in `youth-media-use.md`).

## Appetite

<!-- How much this is worth building before it is reshaped or stopped (Shape Up). Time, not scope. -->

No hard deadline (owner, interview 2026-11-01). Scope follows the research. Work agile: get thin slices in front of real coaches and players early, and reassess after each round of real use. The product is "cheap and easy to tweak", so being wrong early costs little (owner, 2026-11-01).

## Non-goals and no-gos

<!-- What this product will not do, and what it must never do. A no-go is a line that is never crossed. -->

- Non-goal: adult hobby players. The hobby-group anecdote is evidence only; the audience is juniors and their coaches (owner, 2026-11-01).

- No-go: charts are never the only way the tool teaches players. Every chart can be traced back to the principles and the goal that produce it; charts are derived from the rules and the team's goals, not stored as the source.

## Jobs

<!-- Job stories from real moments: "When…, I want…, so I can…". One per line; the user's situation, not a feature. -->

Draft from the interview of 2026-11-01; scenes still to come from the coach and player interviews.

- J1. When I have to coach a system I don't know well (or know but have never taught), I want to understand why each player stands where they stand, so I can explain it to novices instead of handing out charts.
- J2. When I'm teaching the team a rotation, I want material that makes players work out their spot from the principles, so it sticks after practice.
- J3. When I'm a player on my own (before practice, at home), I want to practise finding my spot and my role's job in each rotation, in short sessions without reading, so I know it in the match.
- J4. When I'm planning a line-up or a goal for a rotation (e.g. opposite attacks from 2 in S1), I want to see the serve-receive chart that follows, so I can consult it and check it is legal.

## Scenes

<!-- Per scene: where, device, hurry, conditions, frequency. These replace personas and drive layout, type size and input. -->

| Scene | Where | Device | Hurry | Conditions | Frequency |
|---|---|---|---|---|---|

## Assumptions

<!-- Every belief the design rests on. Risk = what breaks if it is wrong. Evidence is provenance: owner-only (only the owner backs it), user-tested or data. An owner-only row stays unvalidated until a test or data changes its evidence; say how it will be tested. -->

| id | assumption | risk | evidence (owner-only/user-tested/data) | status and next test |
|---|---|---|---|---|
| A1 | Most junior boys will not read anything that takes deep thought, so the player-facing part cannot rely on reading. | High: a text-led player tool goes unused. | owner-only (interview 2026-11-01); population data agrees: PISA 2018, 63 % of Finnish boys read "vain, jos on pakko" (playbook/research/youth-media-use.md) | Unvalidated for the club's boys. Test in the first tester round. |
| A2 | Rotations stick only through practice, and coaches need supporting tools to run that practice: inexperienced coaches because they don't know the systems, experienced ones because knowing a system is not the same as teaching it to novices. | High: if they don't, the coach-facing practice tools are not worth building. | owner-only (interview 2026-11-01) | Unvalidated. Ask 3–5 club coaches. |
| A3 | The moment a coach reaches for the tool (planning at home, the bench during practice, a huddle with players) is not known yet. | High: it decides device, layout and input. | owner-only: the owner doesn't know (interview 2026-11-01) | Unvalidated. Ask 3–5 club coaches in step 2. |
| A4 | Rotation with roles feels too hard mainly because nobody has been taught the principles, not because it is beyond the players; experienced adult hobby players have the same problem as juniors. | Medium: if it really is too hard, the ladder must start lower and the tool must say so. | owner-only (anecdote from one hobby group, 2026-11-01) | Unvalidated. Watch whether players who used the tool still resist a back-row setter. |

## Decisions

<!-- Design decisions only: layout, interaction, visual and scope choices. Product-model decisions (objects, relationships, lifecycle, vocabulary, navigation) live in model.md and are referenced here by id. D ids are one sequence across brief.md and model.md, so D7 means one thing. Each owner choice is presented in the format below, then recorded verbatim as a D line. Evidence is a grade (research, practitioner consensus, anecdote or opinion) with its basis; it is not the owner-only provenance label. When the owner decides against the evidence, the agent says so once and the D line records the dissent. -->

- **D1** (2026-11-01) The design kit runs every module except imagery; imagery is switched on, with the owner's camera list, before any card, video or page uses a photo. Supersedes: none. Changed: docs/design/kit.toml. Evidence: anecdote or opinion: phase 1 ships drawn SVG only; counter-argument: the termbase scans all coachinglab prose and the kit cannot yet baseline existing findings. Dissent: none.
- **D2** (2026-11-01) The first slice is option C in story-map.md: "why here" for coaches and "where do I stand" for players on the same six 5-1 rotations, on the shared overlap engine, Finnish only, phone web; no streaks, levels, alternatives or goals yet. Tested with the coaches' WhatsApp group and the boys at practice. Supersedes: none. Changed: story-map.md Release slices. Evidence: practitioner consensus: thin end-to-end slices in real use (Patton, Shape Up); research: prediction with immediate feedback (playbook/research/pedagogy-rotation-teaching.md). Counter-argument: two views make it thicker than a true walking skeleton; A alone would reach the boys sooner. Dissent: none.
