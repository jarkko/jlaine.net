# Coachinglab learning centre brief

<!-- One page. Decides what is worth building and for whom; UX quality comes later. Replace every example line; delete these comments when done. -->

Status: draft · 2026-11-01 · owner: Jarkko Laine. Evidence and hypotheses are kept apart: every claim below is either backed by a source in the Assumptions table or marked as an assumption there.

## Problem (in the user's words)

<!-- Quote or paraphrase a real moment the user described. No product language, no solution. -->

## Who and when

<!-- The person and the moment they reach for the product. One line per person; no invented personas. -->

## What changes for them

<!-- Written as the user would describe it after a month of use, in their words. -->

## Success measures

<!-- Observable signals, each with how it is measured and the target. -->

## Appetite

<!-- How much this is worth building before it is reshaped or stopped (Shape Up). Time, not scope. -->

## Non-goals and no-gos

<!-- What this product will not do, and what it must never do. A no-go is a line that is never crossed. -->

## Jobs

<!-- Job stories from real moments: "When…, I want…, so I can…". One per line; the user's situation, not a feature. -->

## Scenes

<!-- Per scene: where, device, hurry, conditions, frequency. These replace personas and drive layout, type size and input. -->

| Scene | Where | Device | Hurry | Conditions | Frequency |
|---|---|---|---|---|---|

## Assumptions

<!-- Every belief the design rests on. Risk = what breaks if it is wrong. Evidence is provenance: owner-only (only the owner backs it), user-tested or data. An owner-only row stays unvalidated until a test or data changes its evidence; say how it will be tested. -->

| id | assumption | risk | evidence (owner-only/user-tested/data) | status and next test |
|---|---|---|---|---|

## Decisions

<!-- Design decisions only: layout, interaction, visual and scope choices. Product-model decisions (objects, relationships, lifecycle, vocabulary, navigation) live in model.md and are referenced here by id. D ids are one sequence across brief.md and model.md, so D7 means one thing. Each owner choice is presented in the format below, then recorded verbatim as a D line. Evidence is a grade (research, practitioner consensus, anecdote or opinion) with its basis; it is not the owner-only provenance label. When the owner decides against the evidence, the agent says so once and the D line records the dissent. -->

- **D1** (2026-11-01) The design kit runs every module except imagery; imagery is switched on, with the owner's camera list, before any card, video or page uses a photo. Supersedes: none. Changed: docs/design/kit.toml. Evidence: anecdote or opinion: phase 1 ships drawn SVG only; counter-argument: the termbase scans all coachinglab prose and the kit cannot yet baseline existing findings. Dissent: none.
