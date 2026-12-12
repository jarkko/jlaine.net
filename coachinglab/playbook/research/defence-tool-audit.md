# Defence tool audit: every claim against the best available source

Research date: 2026-12-12. Scope: what Puolustus tells a learner, in
`engine/data/defence-draft.js` (as of ab96403a: attack points and D19 in) and the
copy in `source/coachinglab/lentislabra/puolustus/ae7abb96a8/` (`copy.js`,
`versions.js`, `lib/data/defence-reasons.js`). The owner's rule: neither the
club playbook nor the owner's word closes a question, so each claim is checked
against outside sources. Builds on `defence-systems.md`, `quick-sets-defence.md`,
`indoor-mechanics-check.md` and `fi-federation-coaching.md`. It does not repeat
their findings.

**Not audited here:** whether the middle blocker blocks or releases. That covers
D16 ("the middle always blocks a back-row attack"), D19 (the middle closes on the
fast set to 4), satanen ("our 4 alone, 3 takes the short balls"), slide 24's
"Keskitorjuja hakee pienet kun ei ehdi torjumaan" and "Vain keskipelaaja ehtii
torjumaan". See `middle-blocker-block-or-release.md`.

**Labels.** **VERIFIED:** I read the source text myself (pdftotext or the
rendered page). **(fetch):** a research agent in this pass read the page and
relayed the quote. I re-checked the Team Alberta, FIVB Top Volley, Liskevych,
USAV fast-tempo, Forman (setter out) and Yoshida quotes against the saved text.
**ABSTRACT:** only the abstract was read.
**Tiers**, as in `defence-systems.md`: FED = Lentopalloliitto or its districts;
ACAD = peer-reviewed; NAT = national or international federation; PROV =
provincial; COACH = named coach.

**Verdicts.** *supported*: the best source found says the same. *contested*:
sources disagree, or the claim is one choice among several. *contradicted*: the
best source says otherwise. *no source found*: searched, nothing found.
*derived-unchecked*: the tool derives it; no source checks the derivation.

## Verdict

1. **Most of what the tool teaches holds up.** Place by role on both rows matches a
   Lentopalloliitto district diagram. The jobs on slides 21–23 match Team Alberta
   15U–18U and FIVB Top Volley almost job for job. The reading-block basics are
   federation policy. Of 51 claims, 35 are supported.
2. **Three claims are contradicted, all in what a learner sees:**
   - **Slide 23 tabs.** "Mukaan torjumaan" and its line "nopeaa vastaan mennään
     mukaan torjumaan" teach the opposite of the match data. Against a quick, the
     side blockers almost never join the block (Yoshida et al. 2017: 0.93 blockers
     on average, 2 doubles in 30 quicks). The tab is also wrong about its own data:
     in that version 4 and 2 are not blockers (`block: [3]`).
   - **Drawn "raja kiinni" block.** The outside blocker's body is centred on the
     ball. USA Volleyball calls that the neutral head-on alignment. The slide's
     own cue, "vasen käsi pallon kohdalla" (the inside hand for our 2), puts the
     body outside the ball.
3. **Eight claims are contested.** The ones that matter:
   - **Back-row attack defaults to a whole block (Ehjä).** Against a fast pipe the
     elite data show one blocker as the norm.
   - **Short-ball defenders stand too deep.** On the fast set to 4 and against the
     back-row attack the tool puts them 2.6–3.2 m off the net. The data put them
     at 1–1.7 m.
   - **6 too deep against the quick.**
   - **"aina" in slide 17's role lines** with no caveat beside it.
4. **Finnish federation material is thin but useful:**
   - Lajilinjaukset 2025 confirms the blocker's distance from the net, the eye
     sequence, the off-blocker taking tips, the middle attack's targets (5, 1 and
     the front corners) and where the slide is hit.
   - The Pohjois-Suomi district deck confirms the front-row switch. The tool
     credits that switch to the owner alone.
   - Nothing Finnish names a defence system or gives distances.

## Sources read

| Source | Tier | What it gives | Status |
|---|---|---|---|
| Lentopalloliitto, [Lajilinjaukset 2025](https://www.lentopallo.fi/wp-content/uploads/2025/01/Lentopallo-Lajilinjaukset.pdf) | FED | Torjuminen, Puolustaminen, transition after the block, 100-hyökkäys | VERIFIED |
| Pohjois-Suomi, [6v6 pelisysteemit (2025)](https://sivustot.lentopallo.fi/pohjois-suomi/files/2025/02/6v6-3-passari-2-passari-6-2-edesta-ja-takaa-5-1-1.pdf), p. 16 | FED | 5-1 receive and block-defence diagram, both rows | VERIFIED (rendered) |
| KIHU, [Lentopallon lajianalyysiä 2023](https://www.lentopallo.fi/wp-content/uploads/2025/10/Lentopallo-lajianalyysia-2023.pdf) | FED | Role profiles (middle, libero) | VERIFIED |
| Yoshida, Nishi, Fukuda & Endo (2017), [J Volleyball Sci 19(1)](https://www.jstage.jst.go.jp/article/jsvr/19/1/19_8/_pdf/-char/en) | ACAD | Blockers and every defender's position at the hit, by attack type (elite men) | VERIFIED |
| Castro & Mesquita (2008), [RPCD 8(1)](https://rpcd.fade.up.pt/_arquivo/artigos_soltos/vol.8_nr.1/1.11.pdf) | ACAD | Blockers by tempo and zone; attack zone widths (men) | (fetch) |
| Afonso, Mesquita & Marcelino (2008), [RPCD 8(1)](https://rpcd.fade.up.pt/_arquivo/artigos_soltos/vol.8_nr.1/1.13.pdf) | ACAD | Cohesive, broken and open doubles (women) | (fetch) |
| Afonso, Mesquita, Marcelino & Silva (2010), [Kinesiology 42(1)](https://hrcak.srce.hr/file/82647) | ACAD | Quick attacks and a weakened block (women) | (fetch) |
| Afonso, Mesquita & Palao (2007), [J Volleyball Sci 9(1)](https://www.jstage.jst.go.jp/article/jsvr/9/1/9_59/_pdf/-char/en) | ACAD | Tempo vs number of blockers | (fetch) |
| Araújo, Castro, Marcelino & Mesquita (2010), [JQAS 6(4)](https://ideas.repec.org/a/bpj/jqsprt/v6y2010i4n3.html) | ACAD | Block faced by middles and side hitters | ABSTRACT (fetch) |
| Costa et al. (2014), [Kinesiology 46(2)](https://hrcak.srce.hr/file/194845) | ACAD | Block types, placed attacks (women) | (fetch) |
| Gkreka, Barzouka, Drikos & Sotiropoulos (2021), [Inquiries in Sport & PE 19(1)](https://journals.lib.uth.gr/index.php/inquiries/article/download/1557/1488/1602) | ACAD | Kill rate by block type, 2018 World Championships | (fetch); the Greek block term needs checking |
| Echeverria, Ortega & Palao (2024), [J Sport Hum Perf 12(1)](https://jhp-ojs-tamucc.tdl.org/JHP/article/download/193/190) | ACAD | Tips and landing zones, Spanish women U14–international | (fetch) |
| Sánchez et al. (2019), [RIMCAFD 19(73)](https://idus.us.es/bitstreams/4133dd40-f9f8-4eba-b8d5-d5fc46d9fc3a/download) | ACAD | Libero dig lanes, U19 men | (fetch) |
| Conti et al. (2018), [Kinesiology 50(1)](https://hrcak.srce.hr/file/294828) | ACAD | Opposites from 2: line vs diagonal (men) | (fetch) |
| FIVB, [Coaches Manual Level I](https://www.fivb.com/wp-content/uploads/2024/03/FIVB_Coach_Manual_EN.pdf) | NAT | Tip coverage, systems adapted to the team | (fetch), quotes re-checked |
| FIVB, [Top Volley technical booklet](https://www.vq.org.au/wp-content/uploads/2018/03/FIVB_DEV_Top_Volley_Manual_eng.pdf), pp. 21–25 | NAT | Base depth, defence vs quick, fast sets, pipe | VERIFIED (saved text) |
| Volleyball Canada, [LTD 3.0](https://volleyball.ca/uploads/About/LTAD/LTD3.0_240111.pdf), [VDM 2025](https://volleyball.ca/uploads/About/LTAD/VDM_Nov_5_2025_EN.pdf) | NAT | Systems by stage | (fetch) |
| Volleyball Ireland, [LTPD 6v6](https://www.volleyballireland.com/wp-content/uploads/2021/06/LTPD-6v6-Volley-Resource.pdf) | NAT | Off-blockers drop off with one blocker | (fetch), quote re-checked |
| USA Volleyball, *VSS*: ["Block Inside and Dig the Line"](https://coachesinsider.com/volleyball/block-inside-and-dig-the-line-strategy-article/), ["Fast Tempo Strategy"](https://coachesinsider.com/volleyball/fast-tempo-strategy-article/) | NAT | Block alignment; the 13 set | (fetch), fast-tempo quotes re-checked |
| Volleyball Alberta, [Team Alberta 15U–18U (2024)](https://www.volleyballalberta.ca/wp-content/uploads/2024/02/Team-AB-Womens-Curriculum.pdf), pp. 29–39 | PROV | Jobs per attack and block call; setter dump; quick attacks | (fetch), quotes re-checked |
| Liskevych, ["Defensive systems"](https://coachesinsider.com/volleyball/defensive-systems-article/) | COACH | Moving in from the perimeter; diagrams are not distances | (fetch), quotes re-checked |
| Beal & Crabb (AVCA), ["Building blocks"](https://coachesinsider.com/volleyball/building-blocks-principles-of-effective-blocking-article) | COACH | Where the block lines up | (fetch) |
| Gibboney (AVCA), ["Defense of Choice"](https://coachesinsider.com/volleyball/defense-of-choice-choosing-the-defense-thats-best-for-your-team-article); Reynaud, ["Positioning defensively as a team"](https://coachesinsider.com/volleyball/positioning-defensively-as-a-team-article) | COACH | Perimeter trade-offs, depths | (fetch) |
| Forman, coachingvb: [libero 5 or 6](https://coachingvb.com/libero-5-6), [defence type](https://coachingvb.com/what-type-of-defense-do-you-run), [setter out](https://coachingvb.com/thoughts-second-contact-setter-out/), [blocking the back-row attack](https://coachingvb.com/blocking-the-back-row-attack/) | COACH | Libero, rotation, second ball, back-row block | (fetch), setter-out quote re-checked |

Not retrieved: The Art of Coaching Volleyball (HTTP 403 on every page), Volleyball
England and Volleyball Australia manuals (none found), eLentis Taso 1–3 (login;
the public eLentis files are beach only), Palao, Santos & Ureña (2004/2005).

## Claims

Places: 4, 3, 2 front; 5, 6, 1 back. "Their 4" attacks at our right. Depth y is
metres from the net.

| # | Claim | Where | Verdict | Strongest source, quote | Change |
|---|---|---|---|---|---|
| 1 | Back row: the libero (or back-row middle) defends at 5 | `DEFENCE_PLACE_BY_ROLE.backRow`; `ROLE_LINES` "libero/keskipelaaja puolustaa aina vitospaikalla" | supported | Pohjois-Suomi p. 16 (FED): back-row KP moves to 5, "Libero voidaan vaihtaa takakentän KP paikalle". KIHU: middles "Vaihdetaan lähes aina takakentältä liberovaihtoon". | None |
| 2 | Outside hitter at 6, "valmiina hyökkäämään" | same, slide 17 | supported | Pohjois-Suomi p. 16: YP moves to 6. Forman: "if you want your back row OH as an attacking option then you probably want them in Position 6" | None |
| 3 | Setter and opposite at 1; the opposite ready to attack from 1 | same | supported | Pohjois-Suomi p. 16: P (or P/H) moves to 1 | None |
| 4 | Front row: opposite/setter 2, middle 3, outside 4 | `frontRow`, "omistaja 2026-11-28"; `copy.why.frontRole` | supported | Pohjois-Suomi p. 16: switch arrow H ↔ YP in front, KP at 3 | Cite the district deck in `source.frontRow`, not only the owner |
| 5 | "aina" (always) in the role lines | `ROLE_LINES.back` (slide 17) | contested | FIVB L1 p. 135: "The systems used should be adapted to the team." Forman: "put your players in the positions they are best suited to play". Slide 17 has its own caveat ("tilanteen mukaan tietysti vaihtelua…"). | Show `ROLE_LINES.variation` wherever an "aina" line is shown |
| 6 | Libero at 6 / outside at 5 is a legitimate team setting; "Kun libero lukee pelin parhaiten eikä yleispelaaja hyökkää takakentältä." | `DEFENCE_PLACE_BY_ROLE_LIBERO_6`; `copy.libero` | supported | Forman (libero 5 or 6): "go with what maximizes the effectiveness of the personnel". Echeverria 2024 (ACAD): zone 6 is the most common landing zone at every level (computed from Table 6: U14 36.9%, U18 33.8%, international 36.3%), the usual argument for the best digger at 6. Sánchez 2019: the libero dug 53% of balls in lane 5 (U19 men, a team playing libero at 5). | None; the line may stay |
| 7 | Spread read base: side blockers in the middle of their own zone, middle centred | slide 18, `lukeva-perus` 4/3/2 | supported (for youth) | VC VDM p. 34 (Train to Train): "Spread Block System / Bunch Read System". Team Alberta p. 34: pins 1.5 m from the sidelines. VDM p. 36 (Learn to Compete, ≈16+): "Bunch Read System" only. | None for U14–U16. For older teams, alternative D (bunch) stays a later option |
| 8 | Eyes: "pallo – PASSARI – pallo – hyökkääjä" | slides 18–23 `KATSE` | supported | Lajilinjaukset, Torjuminen: "pallo (vastaanotto) – passari – pallo (passi) – hyökkääjä" | None |
| 9 | Blockers stand at the net, disc touching it (D17, `BLOCK_Y` 0.34 m) | every blocker | supported | Lajilinjaukset: "etäisyys verkosta on kyynärvarren mitta" | None |
| 10 | Base: 5 and 1 1 m from the sideline and 2.5 m from the end line (6.5 m from the net) | slide 18 `BACK_18` | contested | FIVB Top Volley p. 21: "Both back outside players stand 6-7 metres away from the net". Team Alberta p. 34 (diagram): 0.5 m behind the 3 m line (3.5 m). Reynaud: 4.6 m. Liskevych warns against "Our players should be 12 feet away from the net just as the diagram shows." | Keep. Slides 18–20 already judge place only, never the spot (M15) |
| 11 | Base: 6 1 m from the end line | slide 18 | supported | Team Alberta p. 34: about 0.5 m from the end line. FIVB Top Volley p. 21: 6 "between them" | None |
| 12 | After the set, defenders move from the base to their spot and are set by the hit (D12) | `predict`, D12 | supported | Lajilinjaukset: "Liikkuminen sivuaskelin puolustuspaikalle"; "Pysähtyneenä lyöntihetkellä rintamasuunta kohti hyökkääjää". Liskevych: "Starting from the perimeter – it is easier and much more efficient to move toward the center of the court". Team Alberta moves its wings back and out instead. | None |
| 13 | Opponent setter in front: our 4 stands in front of their setter for the dump | slide 19, `lukeva-etupassari` 4 | supported | Team Alberta p. 29: the dump puts "pressure on the opponents left side blocker who is normally given the responsibility to block the setter dump" | None |
| 14 | Each side blocker is responsible for the attacker opposite (2 vs their 4, 4 vs their 2); the middle for the middle and 6 | slides 19–20 lines | supported | FIVB Top Volley p. 24: "the blocker responsible for his direct opponent closes the outside and the middle blocker comes to help him". Lajilinjaukset: the middle's transition "4-paikan hyökkäyksen torjunnan jälkeen" and "2-, 1-paikan tai keskihyökkäyksen torjunnan jälkeen". | None |
| 15 | The block follows the set and lines up on the ball; the set is the cue (D18) | slide 18 `LAITA_PASSI`; D17/D18 | supported | Lajilinjaukset: "hyökkääjä hyökkää pallon sinne, minne passi pakottaa hänet hyökkäämään". Beal & Crabb: "Position your block in front of the extension of the spiker's arm." | None |
| 16 | "raja kiinni, laitatorjujan vasen käsi pallon kohdalla" against their 4 | slide 21 text, `hyokkays-4` 2 | supported | USAV VSS: inside arm "at the point where the ball will cross over the net" protects the line. For our 2 the left hand is the inside hand (`indoor-mechanics-check.md` item 6). | None |
| 17 | The drawn line-closed block: our 2 centred on the ball, 3 closing inside | D17 `lineUp`, `BLOCK_CALL` 'closed' (`hyokkays-4`, `-perimetri`, `hyokkays-2-raja-kiinni`, `nopea-4`, `takakentta-1-ehja`) | **contradicted** | USAV VSS: "lining up with his or her head on the point of contact … If unsure of hitter tendencies or if blocking one on one, sometimes this is the smart alignment to start with." Head-on is the neutral setting, not the line block. The slide's own cue is the inside hand on the ball, so the body sits outside the ball. | Line closed: outside blocker's centre one disc radius (0.34 m) **outside** the attack point (our 2 at x ≈ 8.34 against their 4), middle shoulder to shoulder inside. Then "Raja kiinni" and "Raja auki" differ by a full disc width, mirrored, as the hands do |
| 18 | "raja auki, … vasen käsi pallon kohdalla" against their 2; drawn one disc inside the ball | slide 22, D17 'open' | supported | USAV VSS: "place the outside hand where the ball will cross the net … completely giving up the line". For our 4 the left hand is the outside hand. | None |
| 19 | Line closed against their 4: 1 comes up for tips and balls off the hands (a rotation defence) | slide 21 `hyokkays-4` 1 | supported | Team Alberta p. 34: "Position 1 with the block closed has the primary responsibility of tip coverage behind the block". Forman: rotation "can be used to defend against teams that play a lot of shots". (Elite men play 1 deep: Yoshida, right-back 6.11 m at the hit on high left-side sets.) | None; B shows the other choice |
| 20 | Their 4: off-blocker 4 rises to the 3 m line, takes the sharp cross and tips | slide 21 4 | supported | Team Alberta p. 34: "Position 4 as the offside blocker is responsible for the sharp cross court attacks and tips into the front middle part of the court". FIVB Top Volley p. 24: "The other front player will move backward to defend the narrow diagonal". Lajilinjaukset: "jos 4-paikan pelaaja on hakemassa peippiä" | None |
| 21 | Their 4: 5 the cross and the long corner | slide 21 5 | supported | Team Alberta p. 34: "Position 5 … responsible for the hard cross court shots". FIVB Top Volley p. 24: "the player on the opposite side will defend the wide diagonal" | None |
| 22 | Their 4: 6 the block touches, shots down the line, the seam | slide 21 6 | supported | Team Alberta p. 34: "Position 6 is situated in the shadow of the block and is responsible for balls hit high off the top of the block deep and off speed shots down the line" | None |
| 23 | Their 2, line open: 5 the line, 2 tips, 1 the cross and "tsekit", 6 block touches and the seam | slide 22 | supported | Team Alberta p. 35 (cross block, mirrored): 1 "digging line shots"; the off-blocker "taking tips behind the block"; 6 deep "all along the end line" | None |
| 24 | "Joukkue sopii etukäteen, jättääkö torjunta rajan auki vai kiinni." | `copy.when.raja` | supported | Slide 18 "mitä on sovittu"; Team Alberta pp. 34–35 use both calls on both sides; Liskevych: scout "where did the attack come from and what was the result" | None |
| 25 | The playbook default is asymmetric: line closed against their 4, open against their 2 | slides 21–22 as the first tab | no source found | No source sets a default call by side. Conti 2018 (elite men's opposites from 2): "Strong attack in parallel 42.2% / Strong attack in diagonal 50.3%". | Leave as the club's call. The "when" line already says the team decides |
| 26 | Alternative A: the other call on each side, mirror of slides 21–22 | `hyokkays-4-raja-auki`, `hyokkays-2-raja-kiinni` | supported | Team Alberta pp. 34–35: line block and cross-court block, both described | None |
| 27 | Alternative B "Ykkönen jää taakse"; "Kun vastustaja lyö enemmän kuin pelaa peippejä." | `hyokkays-4-perimetri`; `copy.when` | supported | Gibboney: perimeter "is vulnerable to tips" and "the most widely used defense". Forman: "my starting point is the perimeter defense". Echeverria 2024: tips are about 10% of attacks at every age ("similar through the different stages (10%)"). | Keep. Coaches should know the condition is true of most opponents (tips ≈ 10%) |
| 28 | Alternative B spots: 1 deep on the line, 6 deep, both from the mirrored slide 22 | `fromA(1)`, `fromA(6)` | derived-unchecked | Consistent with Gibboney's perimeter wings "20 feet from the net" (mirrored 1 at 6.3 m) | Owner check, as already pending |
| 29 | Their 3 (quick): 3 blocks alone | slide 23 `block: [3]` | supported | Yoshida 2017: quick attacks drew "0.93 ± 0.45" blockers (2 doubles in 30). Castro & Mesquita 2008: "quanto mais rápido é o ataque menos blocadores efectivam o bloco". Araújo 2010: "middle hitters show a high tendency to attack facing individual block" | None |
| 30 | "sen puolen pelaaja missä pallo enemmän on tai pääasiassa nelospaikka avustaa torjunnassa" | slide 23 `AVUSTAA_23` | supported | Team Alberta p. 38 (31 attack): 2 covers tips "or can help block"; p. 37 (51, setter front row): "Position 4 helps the middle blocker". Who helps depends on where the quick is, as the slide says. | None |
| 31 | Tab "Mukaan torjumaan" for slide 23's red set | `copy.versions['hyokkays-3']` | **contradicted** | Own data: red `block: [3]`, so 4 and 2 are defenders at the net (M14). Yoshida 2017: against the quick "前衛ブロッカーは3人ともサイドライン方向に平均で1m以内" (all three front players within 1 m of the net), one blocker. FIVB Top Volley p. 22: "His partners at the sides will cover the ground in the front." | Name the red set for what it shows: side players stay at the net and take tips (e.g. "Laidat verkolla"; Finnish through the skill). If the club means the ball-side player helps block, make that player a blocker in the data |
| 32 | "Hyökkäyksen nopeus ratkaisee: nopeaa vastaan mennään mukaan torjumaan." | `copy.when['hyokkays-3']` | **contradicted** | Afonso et al. 2010: quick attacks "stimulate a debilitated block opposition", slow ones "cohesive block opposition". Afonso, Mesquita & Palao 2007: "as the tempo of the spike slows, the number of blockers in opposition increases". Yoshida: 2 doubles in 30 quicks. The owner's own reading of green (2026-11-28, "the outsides don't have time to block the middle attack") also contradicts this line. | Red: no time against the quick, so the side players stay at the net and take tips. Green: when there is time, they get off the net. The help on the block comes from the ball-side player when the attack is slower or toward them (row 30). The owner to reconcile with his 2026-11-28 reading |
| 33 | "… kun ehtii, lähdetään irti verkolta." | `copy.when['hyokkays-3-irti-verkolta']` | supported | Yoshida: on fast attacks the free front player mostly stays "between the attack line and the centre line" because there is no time to retreat. FIVB L1 p. 115: "When all blockers stay near the net, there are no receivers for tip-ball and quick spike (wrong position)." | Keep. Square it with the owner's reading (row 32) |
| 34 | Their 3: 4 and 2 take tips, 5 and 1 the cut shots | slide 23 | supported | Team Alberta p. 37: 2 and 4 "tip coverage behind the right/left side of the middle blocker". FIVB L1 p. 138: "This zone should be covered by the front-row players." Lajilinjaukset (middle hitters): "torjunnan ohitus 5- tai 1-paikalle (jyrkkään/pitkälle)", "peippi etukulmaan" | None |
| 35 | Their 3: 6 deep, 1.1 m off the end line (red y 7.9) | slide 23 6 | contested | FIVB Top Volley p. 22: "The player in position 6 will move forward to defend, anticipating the absence of a block". Yoshida: middle-back 6.54 m at the hit on quicks. Team Alberta p. 38: 6 takes "deep shots … and tips and roll shots deep". | Move the example spot to about 6.5–7 m; the drawn ellipse (5.6–9 m) already covers it |
| 36 | A broken block is a real, costly case worth its own situation | slide 24; "Rikkonainen" | supported | Afonso, Mesquita & Marcelino 2008 (women): "cohesive 47.2%, broken 12.3%, open 10.8%" of blocks. Costa 2014 (women): "Broken double block 25.7%". Gkreka 2021 (women): kill rate against an open block 72.2% vs 31.1% against a double | None |
| 37 | Lone side blocker "ottaa pallon kohdan" (head on the ball), on the attack point | slide 24; D17 one blocker | supported | USAV VSS: head on the contact point "if blocking one on one" | None |
| 38 | "Vapaa verkkopelaaja aina irti puolustamaan" | slide 24 | supported | Volleyball Ireland p. 49: "if using 1 blocker drop the other front court players off the net to defend". FIVB Top Volley p. 22: "the other outside player will fall back in order to cover the front of the court" | None |
| 39 | Slide 24 back-row areas (ellipses, no text) | `rikkonainen-4/-2` 5, 6, 1 | no source found | Nothing found on back-row spots against a single block at youth level. FIVB Top Volley p. 23 (one-man block): "the back players defend by moving away from each other, if they have sufficient time" | None; judged by area |
| 40 | Fast set to their 4: off-blocker 4 at slide 24's spot (y 3.15) | `nopea-4` 4 | contested | Yoshida 2017 (fast left-side attack): the non-blocking front-left player stood "1.72m" from the net, in most plays between the attack line and the net, without time to drop further. USAV VSS (13 set): the off-blocker "pulls into the court close to the net to defend tips … (roughly 5 feet [1.5 meters] from the net)" | Example spot to about 1.7 m; the area already includes it |
| 41 | Satanen hit at the attacker's x (1.6 m from their right sideline) | `satanen` opponent, `attackPointOf` | contested | Lajilinjaukset, 100 hyökkääminen: "hyökkäyspaikka noin metri sivurajasta" | Attack point x 1.0; the lone blocker follows (D17) |
| 42 | High outside sets are hit 1 m inside the sideline | `ATTACK_POINT_RULE.sidelineIn` | supported | Castro & Mesquita 2008: the end zones "Zona 4a e 2 – 1,4 metros" wide take most attacks (4a 41.5%). The 0.7 m off the net has no source. | None |
| 43 | A back-row attack is hit 2 m from the net | `ATTACK_POINT_RULE.backRowOffNet` | no source found | Searched biomechanics and coaching sources; nothing measured | Keep, label derived |
| 44 | Against a back-row attack the whole block (3 + 4) is the default | `takakentta-*-ehja` first; `Torjunta: Ehjä` | contested | Yoshida 2017: pipe in a combination "1.00 ± 0.85" blockers (6 of 23 got two or more). A right back-row attack in a combination got 1.47, but off a high set 2.31. Forman: "Or maybe you normally just block with your middle". FIVB Top Volley p. 25: on the pipe "The middle blocker will often be outrun" | Tie the default to the set's tempo, as on 4: a high back-row set → Ehjä; a fast pipe → one blocker. Otherwise drop "default" and show both as equals |
| 45 | 4 is the helper against their 1 and their 6 | `takakentta-*-ehja` 4 | derived-unchecked | Slide 19 names 4 for "kolmen metrin hyökkäyksessä 6- ja 1-paikoilta"; slide 20 has both 4 and 2 helping on 6. No outside source names the helper. | Owner check (already pending) |
| 46 | Against a back-row attack the back row defends in a line (all about 6.4 m) | slide 24 bottom, `TAKA` | supported | Yoshida (pipe): the three back players at "5.28m ～ 6.63m", sides 5.28–5.52 m, middle 6.63 m. FIVB Top Volley p. 25: "The back players are positioned in the same way as for the attack of the first time" | None |
| 47 | Against a back-row attack the front players off the net (about 2.6 m) take the short balls | slide 24 bottom `ETU`; `takakentta-*` 2, 4 | contested | Yoshida (pipe): all three front players "1m以内" (within 1 m) of the net at the hit | Example spots closer to the net (about 1–1.5 m); the area already reaches it |
| 48 | "passari nostaa puolustuspallot liberolle tai keskipelaajalle, joka passaa" | slides 21–23 `NOSTAA` | supported | Forman: "It is now definitely the preferred approach by most coaches to use the libero, playing in left back, to take the second ball". KIHU: libero "VASTAANOTTO – PUOLUSTUS – PASSAAMINEN" | None |
| 49 | "Alueet ovat yhden seuran esimerkki, eikä yhtä parasta puolustusta ole." | `copy.example` | supported | FIVB L1 p. 135: "The systems used should be adapted to the team." Gibboney: "It is up to the coach to decide what is best for his or her team." Volleyball Ireland p. 48: systems "can be selected from depending on the level of the players and also depending on the type of attack" | None |
| 50 | The spot is judged against an area, never a distance (M15) | `judgeDefence` | supported | Liskevych: "The worst thing that a coach can do is look at a diagram in a book and say, 'Our players should be 12 feet away from the net just as the diagram shows.'" | None |
| 51 | Their setter, where the set starts, about 1 m off the net | slides 19–20 opponents; D18 ball start | contested | Lajilinjaukset: the setter's home "1,5m irti verkosta vähän 2-puolella" | y −1.5 for the ball's start; minor |

**Counts:** supported 35 · contested 8 · contradicted 3 · no source found 3 ·
derived-unchecked 2 (51 claims). Not counted: the middle-blocker claims listed at
the top.

## What a learner would take away wrong, ranked

1. **Slide 23, the quick: the tabs teach tempo backwards (rows 31–33).**
   "Mukaan torjumaan" with "nopeaa vastaan mennään mukaan torjumaan" says the side
   players join the block against a fast quick. Every tempo study found says the
   opposite. The tab is also wrong about its own version, where 4 and 2 are
   defenders. Rename the red set to what it shows (side players at the net,
   taking tips) and rewrite both "when" lines around time. The owner needs to
   square this with his 2026-11-28 reading of the green set.
2. **The line-closed block is drawn as the neutral block (row 17).** Every
   "Raja kiinni" picture centres the outside blocker on the ball. That is USAV's
   head-on alignment, not the inside hand on the ball that the slide's own cue
   asks for. A learner who compares the tabs sees line closed and line open
   differ by only half a disc, and the line-closed blocker is never outside the
   ball. Shift the line-closed blocker one disc radius outside the ball.
3. **A back-row attack defaults to a double block (row 44).** Elite data show one
   blocker against a fast pipe, and two or more mainly when the back-row set is
   high. Tie Ehjä/Rikkonainen to the set's tempo, as the tool already does for
   sets to 4.
4. **Short-ball defenders stand too deep on fast attacks (rows 40, 47).** On the
   fast set to 4 and against the back-row attack, the example spots put the free
   front player at 2.6–3.2 m. Measured play puts them at 1–1.7 m, because there is
   no time to drop further. The areas already accept the right spot; the dashed
   example teaches the wrong one.
5. **"aina" with no caveat (row 5).** The role lines say the libero "always"
   defends at 5 and the setter and opposite "always" at 1. Slide 17's own
   variation line and FIVB's "adapted to the team" should appear beside them,
   because the tool also offers the libero at 6.
6. **6 too deep against the quick (row 35).** FIVB and the match data move 6
   forward against a quick (about 6.5 m). The red example has 6 at 7.9 m.
7. **Front-row switch credited to the owner alone (row 4).** A Lentopalloliitto
   district deck draws it. Citing it makes the most basic lesson rest on
   federation material, not one person.
8. **Satanen's attack point (row 41).** Lajilinjaukset puts it about 1 m from the
   sideline, not 1.6 m. The ball and the lone blocker should follow.
9. **The perimeter "when" line (row 27) fits almost every opponent.** Tips are
   about 10% of attacks at every age. The line is right, but a coach may read it
   as a rare case. Worth a note in the coach copy, not a change.
10. **Where the set starts (row 51).** The federation's setter target is 1.5 m off
    the net; the ball starts at 1 m. Cosmetic, but it is the first thing the
    learner watches.

## Not found, open

- No Finnish federation source on defence systems, base distances, back-row
  attack defence or the fast sets (as in `fi-federation-coaching.md`). The public
  eLentis files are beach only. Taso 1–3 is behind a login.
- No youth or women's line-vs-cross split for attacks from 4. No study compares a
  libero at 5 with a libero at 6.
- No measured contact distance from the net for back-row attacks.
- Gkreka et al. 2021 use the Greek term "ημίκλειστο" ("half-closed"). It was read
  as a block with a gap; a Greek reader should confirm it before the figure is
  quoted to learners.
