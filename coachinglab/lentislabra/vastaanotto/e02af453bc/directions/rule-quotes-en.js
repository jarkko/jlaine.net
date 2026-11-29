// English rule quotes for direction B, the same keys as rule-quotes.js (Finnish).
//
// Every text is a VERBATIM quote, copied exactly (including lower-case starts, the source's
// "sideline" / "side line" and final punctuation), as listed in
// ~/Sites/jlaine.net/coachinglab/playbook/research/rules-en-sv.md; scripts/test-i18n.mjs checks
// them against that file. Never paraphrased or translated by us.
//
// - feet, 7.4.3.1, 7.4.3.2, inCourt: FIVB Official Volleyball Rules 2025–2028 (EN v05, p. 25)
//   https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf
// - moment: FIVB news 27 Feb 2026, "Out of rotation error – free positioning of the receiving team"
//   (the 2026 rule test; in Finland SM 2026–27 §16.5.3), the only official English wording
//   https://www.fivb.com/fivb-board-of-administration-approves-rule-tests-for-2026-competitions/

export const RULE = {
  feet: {
    text: 'The positions of players are determined and controlled according to the positions of their feet contacting the ground (the last contact with the floor fixes the player\'s position), as follows:',
    cite: 'Official Volleyball Rules 2025–2028, 7.4.3',
  },
  '7.4.3.1': {
    text: 'each back-row player must be level with or have at least a part of one foot further from the centre line than the front foot of the corresponding front-row player;',
    cite: 'Official Volleyball Rules 2025–2028, 7.4.3.1',
  },
  '7.4.3.2': {
    text: 'each right (left) side player must be level with or have at least a part of one foot closer to the right (left) sideline than the foot further from the right (left) side line of the other players in that row.',
    cite: 'Official Volleyball Rules 2025–2028, 7.4.3.2',
  },
  moment: {
    text: 'The receiving team must be in correct rotational order at the referee\'s whistle but may move once the serving action is initiated. Players may leave their correct rotation position at the moment the server\'s motion begins, including a step or movement of the arms or legs in the first motion to serve.',
    cite: 'FIVB rule test 2026 (FIVB, 27 Feb 2026)',
  },
  inCourt: {
    text: 'At the moment the ball is hit by the server, each team must be positioned within its own court (except the server).',
    cite: 'Official Volleyball Rules 2025–2028, 7.4',
  },
};
