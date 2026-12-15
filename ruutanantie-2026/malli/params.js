// Every number the scene uses lives here, with where it comes from.
// src: 'kertomus' = driver's account, 'kuva' = damage photos, 'data' = public data / spec sheet, 'arvio' = estimate
export const P = {
  road: {
    lane: { v: 3.25, src: 'data', note: 'kaistan leveys 3,25 m, ajorata 6,50 m (tierekisteri)' },
    shoulder: { v: 0.75, src: 'data', note: 'päällystetty piennar 0,55 m + sorapiennar 0,20 m (tierekisteri)' },
    headingDeg: { v: 352, src: 'data', note: 'tie 3400 kulkee kohdalla lähes pohjoiseen (Väyläviraston avoin data)' },
    pavedShoulder: { v: 0.55, src: 'data', note: 'päällystetty piennar (tierekisteri)' },
    gravel: { v: 0.20, src: 'data', note: 'sorapiennar (tierekisteri)' },
    sepStrip: { v: 2.1, src: 'ilmakuva', note: 'välikaista ajoradan ja pyörätien välissä, ±1 m' },
    path: { v: 2.5, src: 'data', note: 'yhdistetty pyörätie ja jalkakäytävä tien vasemmalla puolella (tierekisteri; leveys Digiroad 250 cm)' },
    eastTrees: { v: 7.0, src: 'ilmakuva', note: 'puurivi oikealla puolella n. 7 m keskiviivasta, ±1 m' },
    ditchDepth: { v: 0.9, src: 'arvio', note: 'tienvarsioja' },
    lightSpacing: { v: 45, src: 'arvio', note: 'tievalaistus (valtion tievalaisimet, tierekisteri); pylväsväli ja -paikka arvio' },
    junctionSouth: { v: 118, src: 'ilmakuva', note: 'liittymä oikealle n. 118 m törmäyskohdasta etelään' },
  },
  car: {
    // BMW i4 (G26); defaults until research.md confirms
    L: { v: 4.783, src: 'data' }, W: { v: 1.852, src: 'data' }, H: { v: 1.448, src: 'data' },
    wheelbase: { v: 2.856, src: 'data' }, frontOverhang: { v: 0.862, src: 'data' },
    clearance: { v: 0.125, src: 'data' }, track: { v: 1.60, src: 'data' },
    color: '#2c4597',
    laneOffset: { v: 0.5, src: 'kertomus', note: 'keskellä kaistaa (0 = keskiviiva, 1 = reunaviiva)' },
  },
  machine: {
    trackLen: { v: 4.5, src: 'arvio' }, width: { v: 3.0, src: 'arvio' }, trackH: { v: 0.9, src: 'arvio' },
    shoe: { v: 0.6, src: 'arvio' }, upperW: { v: 2.95, src: 'arvio' }, tailR: { v: 2.0, src: 'arvio' },
    bladeH: { v: 0.7, src: 'arvio' }, bladeBottom: { v: 0.05, src: 'arvio', note: 'vauriot ulottuvat puskurin alareunasta n. 55–60 cm korkeudelle; terä lähellä maata' },
    bladeOffset: { v: 0.35, src: 'arvio' },
    color: '#e3b20e',
    swingStartDeg: { v: -90, src: 'kertomus', note: 'puomi pientareelle päin, telat tien suuntaisesti' },
    swingSec: { v: 3, src: 'arvio' }, speedKmh: { v: 4, src: 'arvio' },
  },
  event: {
    gap: { v: 20, src: 'kertomus', note: 'n. 20 m' },
    overlap: { v: 0.36, src: 'kuva', note: 'vaurion pystysuora taite n. 36 cm (±5 cm) auton oikeasta kyljestä, mitattu etukuvasta rekisterikilven (442 mm) mittakaavalla' },
    hornSec: { v: 15, src: 'kertomus' },
    tailOverCentre: { v: 0.2, src: 'kertomus', note: 'yläosan kulma yli keskiviivan' },
    signBeforeCar: { v: 252, src: 'arvio', note: 'tietyömerkin sijainti karkea arvio' },
  },
  sun: { altDeg: -0.1, azDeg: 226.5, src: 'data', note: 'laskettu 18.11.2026 klo 15.30' },
};
export const v = (o) => (o && typeof o === 'object' && 'v' in o ? o.v : o);
