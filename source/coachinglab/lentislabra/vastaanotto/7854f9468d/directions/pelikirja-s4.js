// Player reasons ("Miksi tässä?"), shared by directions A, B and C.
//
// Every string is a VERBATIM quote from ~/Sites/jlaine.net/coachinglab/playbook/pelikirja.md
// §4 ("Vastaanotto: yksi passari takaa"), taken from the bullets or notes under that
// rotation's heading that name the player (role and place). Markdown line wraps are joined
// with a space; nothing else is changed. Not paraphrased, summarised or extended.
// A player the playbook says nothing about in that rotation has an empty list; the
// speech bubble (directions/bubbles.js) still gives every player the overlap-rule line.
// Do not fill the gaps here: quotes only.
//
// Keys: rotation id (engine-data/5-1.js), then player id. Values: list of quotes.

export const SOURCE = 'LP Kangasalan pelikirja (Outi Schutskoff), luku 4';

// Only quotes that say why the player stands where they do in the BASE formation.
// The playbook's "tarvittaessa voi vaihtaa…" sentences describe the alternative
// formation; they are its name (engine-data alternatives[].name), never a base reason
// (owner, 2026-11-02). Attack-arrow and rule notes are not reasons either.

export const reasons = {
  P1: {},
  P6: {
    Y2: ['nelospaikan pelaaja nostossa'],
    H: ['hakkuri kolmospaikalla, peruuttaa vauhdin suoraan kakkospaikalle'],
    K1: ['kakkospaikalta tuleva keskipelaaja ottaa tarvittaessa lyhyen keskelle tulevan syötön'],
  },
  P5: {},
  P4: {},
  P3: {},
  P2: {},
};

/** The quotes for one player in one rotation; [] when the playbook says nothing. */
export const reasonsFor = (rotation, playerId) => reasons[rotation]?.[playerId] ?? [];
