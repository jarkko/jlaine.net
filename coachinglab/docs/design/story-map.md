# Coachinglab learning centre story map

Status: draft · 2026-11-01. Stories reference model ids (M, W) once model.md exists; they never restate the model. Jobs J1–J4 are in `brief.md`; formation data comes from `playbook/pelikirja.md` §4 (5-1, six rotations, roles and alternatives).

## Activities

1. Learn the foundations · 2. Understand the roles and the system · 3. Set goals and consult the charts · 4. Teach it at practice · 5. Practise alone · 6. Take it to the court

## Steps and stories

### 1. Learn the foundations (J1, J3)

- **Where am I in the order:** see who is before and after me in the rotation · rotate everyone with one press
- **The pairs and rows:** see the front/back pairs (4-5, 3-6, 2-1) and the left/right rows light up · see that there are no diagonal checks
- **The feet decide:** drag a player's feet and see the rule hold or break at the foot that counts · see that level is legal
- **When it applies:** see that only the receiving team is checked, from the whistle until the server starts the service action

### 2. Understand the roles and the system (J1)

- **Who's who:** see each player's role (passari, hakkuri, keskipelaaja, yleispelaaja, libero) in every rotation
- **Why here:** tap any player in any rotation and get the reason in one line (pair, order, overlap, role, goal)
- **Break it:** move a player to a tempting wrong spot and see which rule or which goal it breaks
- **The ladder:** see where 5-1 sits on the systems ladder (rotating setter → 4-2 → 6-2 → 5-1)

### 3. Set goals and consult the charts (J4)

- **The chart for each rotation:** see the receive formation for all six rotations, with roles, for the system chosen
- **Alternatives:** switch between the playbook's alternatives for a rotation (e.g. hakkuri nostamaan) and see that each is legal
- **Goals:** state a goal (opposite attacks from 2 in S1) and get the formation that follows, or why it can't be met legally
  - What moves the receivers (owner, 2026-11-02, his list, not exhaustive): what kind of server the opponent has; who our best passer is; whether they serve at our front-row outside hitter, so we want that player's area as small as possible. "The position of the passers depends on many, many things."
- **Moving passers** (owner, 2026-11-02; later slice, not slice C): "where do I stand" moves the receivers between questions, without saying why ("the reason is often not communicated in the real situation either, the system needs to organically adjust"); the asked player adjusts to them. Range, in the owner's words: depth from the "finger receive floats in men's game" distance to the "huge spin server monster" distance; slightly sideways "to mimic the different areas of a star libero vs weak passer front row OH situation". Metre values: "just keep them realistic"; Claude looks them up (receive depth by serve type, area by passer) and cites the sources before this is built.
- **Number of receivers:** switch between two, three and four receivers

### 4. Teach it at practice (J2)

- **Guess first:** hide a player and let the team say where they stand before revealing it and the reason
- **Teach-back:** a coach mode with the why, common errors and a question bank for each rotation
- **Court task:** each topic ends with a task to do on court

### 5. Practise alone (J3)

- **Where do I stand:** tap my spot for my role in a random rotation and get instant feedback that names the principle
- **My role only:** practise only my own role
- **Come back:** short runs, a streak, harder items as I improve, guidance that fades

### 6. Take it to the court (J2, J3)

- **Check on court:** the at-practice check from `interviews.md` (find your spot in an undrilled rotation, say why)

## Release slices

Every option shares the same core: the overlap engine (feet, pairs and rows, level is legal, receiving team only) with a unit test for every rule, the 5-1 data from the playbook (one formation per rotation, all six rotations, roles), Finnish only, phone web.

- **Option A (player first):** activity 5 "where do I stand", on that core. Tested with the players at practice.
- **Option B (coach first):** activities 1–2 "why here" and "break it", on that core. Tested with the coaches' WhatsApp group.
- **Option C (both, thin) ← walking skeleton, chosen (D2):** "why here" for coaches and "where do I stand" for players on the same six rotations; no streaks, levels, alternatives or goals yet. Tested with both groups.
- **Later slices:** the foundations explorer (activity 1), charts with alternatives and receiver counts, goals, guess-first and coach mode, the streak and fading guidance, the systems ladder, English.

Decided: C (owner, 2026-11-01). Recorded as D2 in `brief.md`. Shipped as the receive tool.

- **Defence slice (D8 in `model.md`):** "why here" and "where do I stand" for defence, on the 2018 playbook's slides 17–24 (6-up out, D9), as its own tool in Lentislabra. Model: M13–M18, W3, W4. Data: `engine/data/defence-draft.js`.

## Backlog

- **3v3 (and 4v4) rotation models towards 6v6** (federation coaching-education colleague, WhatsApp 2026-11-29; owner: "very good idea"). Interactive models of how to practise the different rotations in the 3v3 series as a step towards 6v6.
  - Use: linkable from the level-1 coach course (1-taso), and embeddable directly, e.g. in eLentis, the federation's learning platform.
  - Source material: the federation's recorded 3v3 systems session, on the coach-education YouTube channel (https://www.youtube.com/watch?v=R9eWnR83aYM). The colleague offered the video; it may not cover everything that can be practised. eLentis also has older, hidden 4v4 development videos (an earlier online course existed when 4v4 was played).
  - Needs: an embeddable mode (iframe-friendly: no app chrome, no external navigation); 3v3/4v4 court and rotation data from that source, never invented; related research in `playbook/research/3v3-tactics.md`.
