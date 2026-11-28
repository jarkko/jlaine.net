// The basic reason every player has (owner, 2026-11-02): "there's always at least the basic
// reason 'position 4 needs to be in front of (or parallel to) position 5 and left (or parallel)
// from pos 3'". Computed from the place alone (FIVB 7.4.3.1–2, M4). Finnish wording: interface
// copy by Claude, placeholder for Jarkko to rewrite; terms per termbase ("samassa linjassa").
// Used for formation players in "Miksi tässä?"; a playbook quote, where one exists, comes after it.

export const RULE_SOURCE = 'Sääntö 7.4.3';

const TEXT = {
  4: 'Nelospaikan pelaaja on vitosta lähempänä verkkoa tai samassa linjassa. Lisäksi hän on kolmosen vasemmalla puolella tai samassa linjassa.',
  3: 'Kolmospaikan pelaaja on kuutosta lähempänä verkkoa tai samassa linjassa. Lisäksi hän on nelosen oikealla puolella tai samassa linjassa ja kakkosen vasemmalla puolella tai samassa linjassa.',
  2: 'Kakkospaikan pelaaja on ykköstä lähempänä verkkoa tai samassa linjassa. Lisäksi hän on kolmosen oikealla puolella tai samassa linjassa.',
  5: 'Vitospaikan pelaaja on nelosta kauempana verkosta tai samassa linjassa. Lisäksi hän on kuutosen vasemmalla puolella tai samassa linjassa.',
  6: 'Kuutospaikan pelaaja on kolmosta kauempana verkosta tai samassa linjassa. Lisäksi hän on vitosen oikealla puolella tai samassa linjassa ja ykkösen vasemmalla puolella tai samassa linjassa.',
  1: 'Ykköspaikan pelaaja on kakkosta kauempana verkosta tai samassa linjassa. Lisäksi hän on kuutosen oikealla puolella tai samassa linjassa.',
};

// The places this place is compared with (pairs 4–5, 3–6, 2–1; rows 4–3–2, 5–6–1).
const PAIR = { 4: 5, 5: 4, 3: 6, 6: 3, 2: 1, 1: 2 };
const ROW = { 4: [3], 3: [4, 2], 2: [3], 5: [6], 6: [5, 1], 1: [6] };

/** { text, pair, row } for the player in this place. */
export const placeRule = (place) => ({ text: TEXT[place], pair: PAIR[place], row: ROW[place] });
