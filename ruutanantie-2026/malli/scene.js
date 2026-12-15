import * as THREE from './three.module.min.js';
import { OrbitControls } from './OrbitControls.js';
import { P, v } from './params.js';

// Axes: x = driving direction (north, toward Ruutana), z = right (east, her lane side), y = up.
// Centre line at z = 0; her lane is 0 < z < lane. Car front at x = 0 at all times (it never moved).

const LANE = v(P.road.lane), SH = v(P.road.shoulder);
const C = Object.fromEntries(Object.entries(P.car).map(([k, o]) => [k, v(o)]));
const M = Object.fromEntries(Object.entries(P.machine).map(([k, o]) => [k, v(o)]));
const E = Object.fromEntries(Object.entries(P.event).map(([k, o]) => [k, v(o)]));

const carZ = LANE * C.laneOffset;                 // car centre line
const carRight = carZ + C.W / 2;                  // car's right side
const FRONT_SET = 0.30, FRONT_POW = 2.5;          // plan-view rounding of the nose
const frontSetback = (u) => FRONT_SET * Math.pow(Math.min(1, Math.abs(u)), FRONT_POW);

// Machine lateral position: at impact fixed by the damage (blade end OVERLAP inside the car's right side);
// at the start fixed by the account (tail corner over the centre line while the upper was turned to the ditch).
// Straight reverse along the lane (witness: the paths matched, not corner to corner).
// Lateral position from the account: both the machine and the car were roughly in the middle of the lane.
// Check: with the upper facing the ditch, the tail (radius tailR) then reaches over the centre line, as she said.
const zStart = LANE / 2;
const zImpact = zStart;
const contactX = 0;                               // blade meets the front of the car; the photos put the damage on the right front
const xImpact = contactX + (M.trackLen / 2 + M.bladeOffset + 0.12);
const xStart = xImpact + E.gap;                   // blade 20 m from the car

const speed = M.speedKmh / 3.6;
const T = {
  hold: 2,
  swingEnd: 2 + M.swingSec,
  moveStart: 2 + M.swingSec + 1,
};
T.impact = T.moveStart + E.gap / speed;
T.end = T.impact + 3;
T.hornStart = T.impact - E.hornSec;

export const timeline = T;
export const geometry = { zStart, zImpact, xStart, xImpact, carRight, contactX, carZ };

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const sky = new THREE.Color('#9aa3ad');            // full overcast, just after sunset
scene.background = sky;
scene.fog = new THREE.Fog(sky, 60, 260);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.05, 800);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// Overcast: mostly soft sky light, a weak diffuse key from the SW where the sun has just set.
scene.add(new THREE.HemisphereLight('#c7cfd8', '#4a4a40', 1.9));
const key = new THREE.DirectionalLight('#ffe9d0', 0.9);
{
  const az = THREE.MathUtils.degToRad(P.sun.azDeg - v(P.road.headingDeg)); // relative to road
  // azimuth measured clockwise from north; scene x = road heading, z = right of it
  key.position.set(Math.cos(az) * 60, 25, Math.sin(az) * 60);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 150 });
  key.shadow.radius = 6;
  key.target.position.set(10, 0, 2);
  scene.add(key, key.target);
}

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o });
const box = (w, h, d, m) => { const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); g.castShadow = g.receiveShadow = true; return g; };

// ---------- road and surroundings (cross-section from the road register and the aerial photo) ----------
const ROAD_LEN = 600;
const R = P.road;
const PAVED = v(R.pavedShoulder), GRAVEL = v(R.gravel);
const EDGE = LANE + PAVED;                 // edge of asphalt
const PATH_IN = EDGE + GRAVEL + v(R.sepStrip), PATH_OUT = PATH_IN + v(R.path);
// deterministic pseudo-random for trees
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
{
  const strip = (w, z, color, y = -0.005, rough = 1) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_LEN, w), mat(color, { roughness: rough }));
    m.rotation.x = -Math.PI / 2; m.position.set(0, y, z); m.receiveShadow = true; scene.add(m); return m;
  };
  // ground on both sides; the east ground starts beyond the ditch so the ditch can be cut below it
  const D0 = EDGE + GRAVEL, D1 = D0 + 2.8;          // ditch from the gravel edge to its far rim
  const groundM = mat('#5f5d4a', { roughness: 1 });
  const gw = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_LEN, 200), groundM);
  gw.rotation.x = -Math.PI / 2; gw.position.set(0, -0.03, -100); gw.receiveShadow = true; scene.add(gw);
  const ge = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_LEN, 200), groundM);
  ge.rotation.x = -Math.PI / 2; ge.position.set(0, -0.03, D1 + 100); ge.receiveShadow = true; scene.add(ge);
  // swept cross-section along x: prof = [[z, y], ...]
  function sweep(prof, x0, x1, m) {
    const pos = [];
    for (let i = 0; i < prof.length - 1; i++) {
      const [za, ya] = prof[i], [zb, yb] = prof[i + 1];
      pos.push(x0, ya, za, x1, ya, za, x0, yb, zb,  x1, ya, za, x1, yb, zb, x0, yb, zb);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const mm = m.clone(); mm.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(g, mm); mesh.receiveShadow = true; scene.add(mesh); return mesh;
  }
  const DD = v(R.ditchDepth);
  const ditchProf = [[D0, -0.01], [D0 + 1.2, -DD], [D0 + 1.6, -DD], [D1, -0.03]];
  const grassM = mat('#5b5c44', { roughness: 1 });
  sweep(ditchProf, -ROAD_LEN / 2, ROAD_LEN / 2, grassM);

  const asphaltM = mat('#3b3d40', { roughness: 0.55, metalness: 0.05 }); // damp, not icy
  const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_LEN, EDGE * 2), asphaltM);
  asphalt.rotation.x = -Math.PI / 2; asphalt.receiveShadow = true; scene.add(asphalt);
  const lineM = mat('#e8e8e2', { roughness: 0.6 });
  for (const side of [-1, 1]) {
    strip(GRAVEL, side * (EDGE + GRAVEL / 2), '#8a8070');
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_LEN, 0.1), lineM);
    edge.rotation.x = -Math.PI / 2; edge.position.set(0, 0.003, side * (LANE + 0.05)); scene.add(edge);
  }
  // west (left): grass separating strip, then the walking and cycling path
  strip(v(R.sepStrip), -(EDGE + GRAVEL + v(R.sepStrip) / 2), '#5e6048', -0.02);
  strip(v(R.path), -(PATH_IN + v(R.path) / 2), '#45474a', 0.0, 0.7);
  // dashed centre line (dashed here in the aerial photo)
  for (let x = -ROAD_LEN / 2; x < ROAD_LEN / 2; x += 12) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.1), lineM);
    d.rotation.x = -Math.PI / 2; d.position.set(x, 0.003, 0); scene.add(d);
  }
  // side road to the east, south of the crash point
  const js = -v(R.junctionSouth);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(5, 120), asphaltM);
  side.rotation.x = -Math.PI / 2; side.position.set(js, -0.004, EDGE + 60); side.receiveShadow = true; scene.add(side);
  // ditch interruption at the junction: cover with a flat strip
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(5, 3), asphaltM);
  fill.rotation.x = -Math.PI / 2; fill.position.set(js, 0.001, EDGE + 1.5); scene.add(fill);

  // trees: in November the deciduous ones are bare; spruces stay dark green
  const trunkM = mat('#4a4038'), twigM = new THREE.MeshStandardMaterial({ color: '#5a5048', roughness: 1, transparent: true, opacity: 0.28, depthWrite: false });
  const spruceM = mat('#1f2b22');
  const trunkG = new THREE.CylinderGeometry(0.12, 0.18, 1, 6), crownG = new THREE.SphereGeometry(1, 8, 6), coneG = new THREE.ConeGeometry(1, 1, 8);
  function bare(x, z, h) {
    const t = new THREE.Mesh(trunkG, trunkM); t.scale.set(1, h * 0.6, 1); t.position.set(x, h * 0.3, z); t.castShadow = true; scene.add(t);
    const c = new THREE.Mesh(crownG, twigM); c.scale.set(h * 0.2, h * 0.3, h * 0.2); c.position.set(x, h * 0.66, z); scene.add(c);
  }
  function spruce(x, z, h) {
    const t = new THREE.Mesh(trunkG, trunkM); t.scale.set(1, h * 0.2, 1); t.position.set(x, h * 0.1, z); scene.add(t);
    const c = new THREE.Mesh(coneG, spruceM); c.scale.set(h * 0.22, h * 0.9, h * 0.22); c.position.set(x, h * 0.55, z); c.castShadow = true; scene.add(c);
  }
  // west: tree row in the separating strip along the whole stretch
  for (let x = -260; x < 260; x += 7 + rnd() * 6) bare(x, -(EDGE + GRAVEL + v(R.sepStrip) / 2) + (rnd() - 0.5) * 0.8, 7 + rnd() * 5);
  // east: a row along the field edge, dense mixed trees from ~17 m north of the point down to the junction
  const ET = v(R.eastTrees);
  for (let x = -260; x < 260; x += 6 + rnd() * 6) {
    if (x > js - 3 && x < js + 3) continue;
    const dense = x < 17 && x > js;
    bare(x, ET + rnd() * 1.5, 6 + rnd() * 5);
    if (dense) for (let k = 0; k < 3; k++) {
      const z = ET + 2 + rnd() * 14, h = 9 + rnd() * 9;
      (rnd() < 0.55 ? spruce : bare)(x + rnd() * 4, z, h);
    }
  }
  // farm buildings east of the road (positions from the aerial photo, heights estimated)
  const roofM = mat('#a9adb0'), wallM = mat('#6d5a4c');
  for (const [x, z, l, w, h] of [[-18, 61, 28, 11, 5], [-24, 112, 40, 22, 7], [-55, 27, 15, 8, 4], [-18, 24, 10, 7, 4]]) {
    const b = box(l, h, w, wallM); b.position.set(x, h / 2, z); scene.add(b);
    const r = box(l + 0.4, 0.3, w + 0.4, roofM); r.position.set(x, h + 0.15, z); scene.add(r);
  }

  // road lighting: state-owned road luminaires on this section; poles in the separating strip (spacing estimated)
  const poleM = mat('#8c9096', { metalness: 0.6, roughness: 0.4 });
  const lampM = new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffd89a', emissiveIntensity: 2.2 });
  const poleZ = -(EDGE + GRAVEL + 0.9);
  for (let x = -270, i = 0; x < 270; x += v(R.lightSpacing), i++) {
    const p = box(0.16, 10, 0.16, poleM); p.position.set(x, 5, poleZ); scene.add(p);
    const arm = box(0.1, 0.1, 2.0, poleM); arm.position.set(x, 10, poleZ + 1.0); scene.add(arm);
    const head = box(0.6, 0.14, 0.3, lampM); head.position.set(x, 9.92, poleZ + 2.0); scene.add(head);
    if (Math.abs(x) < 60) {
      const l = new THREE.SpotLight('#ffd9a0', 60, 30, 1.0, 0.6, 1.6);
      l.position.set(x, 9.8, poleZ + 2.0); l.target.position.set(x, 0, 1.0); scene.add(l, l.target);
    }
  }
}

// ---------- car (BMW i4 approximation built from its main dimensions) ----------
function profileH(x) {
  // side profile, x from car front (0) backwards (negative), heights in metres
  const pts = [
    [0.00, 0.62], [-0.10, 0.74], [-0.45, 0.83], [-1.25, 0.95], [-1.70, 1.38], [-2.40, C.H], [-2.75, C.H - 0.02],
    [-3.55, 1.20], [-4.20, 1.04], [-4.62, 1.00], [-C.L, 0.86],
  ];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    if (x <= x0 && x >= x1) { const t = (x - x0) / (x1 - x0); const s = t * t * (3 - 2 * t); return y0 + (y1 - y0) * s; }
  }
  return pts[pts.length - 1][1];
}
const beltH = (x) => Math.min(profileH(x), 0.98);
function carBody() {
  const NS = 220, NU = 90, half = C.W / 2, clr = C.clearance;
  const pos = [], col = [], idx = [];
  const body = new THREE.Color(C.color), glass = new THREE.Color('#1b2230');
  const rearSet = (u) => 0.22 * Math.pow(Math.abs(u), 2.2);
  const fa = -C.frontOverhang, ra = fa - C.wheelbase, R = 0.355;
  // lower edge of the body side: wheel arches cut out around both axles
  const bottomAt = (x) => {
    let b = clr + 0.12;
    for (const ax of [fa, ra]) { const d = Math.abs(x - ax); if (d < R + 0.06) b = Math.max(b, R + Math.sqrt((R + 0.06) ** 2 - d * d)); }
    return b;
  };
  const glassAt = (x, a, y, h, hb) => {
    if (y < hb + 0.03) return false;
    if (x <= -1.27 && x >= -1.72 && a < 0.74) return true;           // windscreen
    if (x <= -2.85 && x >= -4.05 && a < 0.70 && y > 1.03) return true; // rear window
    if (x < -1.55 && x > -3.75 && a > 0.52 && y < h - 0.06) return true; // side windows
    return false;
  };
  const hAt = (x, u) => {
    const a = Math.abs(u), hb = beltH(x), h = profileH(x), bot = a > 0.86 ? bottomAt(x) : clr;
    const slab = bot + (hb - bot) * Math.pow(Math.max(0, 1 - Math.pow(a, 10)), 0.1);
    if (h <= hb + 0.005) return [slab, false];
    const g = 0.80;
    if (a >= g) return [slab, false];
    const cab = hb + (h - hb) * Math.pow(1 - Math.pow(a / g, 3), 1 / 3);
    const y = Math.max(slab, cab);
    return [y, glassAt(x, a, y, h, hb)];
  };
  const grid = [];
  for (let i = 0; i <= NS; i++) {
    const s = i / NS; grid.push([]);
    for (let j = 0; j <= NU; j++) {
      const u = -1 + 2 * j / NU;
      const xf = -frontSetback(u), xr = -C.L + rearSet(u);
      const x = xf + s * (xr - xf);
      const [y, isGlass] = hAt(x, u);
      grid[i].push(pos.length / 3);
      pos.push(x, y, u * half);
      const c = isGlass ? glass : body; col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NU; j++) {
    const a = grid[i][j], b = grid[i + 1][j], c = grid[i + 1][j + 1], d = grid[i][j + 1];
    idx.push(a, b, d, b, c, d);
  }
  // front and rear faces down to the ground clearance
  for (const i of [0, NS]) {
    const base = [];
    for (let j = 0; j <= NU; j++) {
      const k = grid[i][j]; base.push(pos.length / 3);
      pos.push(pos[k * 3], clr, pos[k * 3 + 2]); col.push(body.r * 0.6, body.g * 0.6, body.b * 0.6);
    }
    for (let j = 0; j < NU; j++) {
      const a = grid[i][j], b = grid[i][j + 1], c = base[j + 1], d = base[j];
      if (i === 0) idx.push(a, b, d, b, c, d); else idx.push(a, d, b, b, d, c);
    }
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  g = g.toNonIndexed();
  // crisp window edges: colour each triangle by its own vertices, glass only if all three are glass
  const ca = g.getAttribute('color');
  for (let t = 0; t < ca.count; t += 3) {
    let allGlass = true;
    for (let k = 0; k < 3; k++) if (Math.abs(ca.getX(t + k) - glass.r) > 1e-3) allGlass = false;
    const c = allGlass ? glass : body;
    for (let k = 0; k < 3; k++) ca.setXYZ(t + k, c.r, c.g, c.b);
  }
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.15, side: THREE.FrontSide }));
  m.castShadow = m.receiveShadow = true;
  return m;
}
function wheel(r = 0.355, w = 0.245) {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 32), mat('#151515', { roughness: 0.9 }));
  tire.rotation.x = Math.PI / 2; tire.castShadow = true; g.add(tire);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.68, r * 0.68, w + 0.01, 24), mat('#30343a', { roughness: 0.4, metalness: 0.6 }));
  rim.rotation.x = Math.PI / 2; g.add(rim);
  return g;
}
const headM = new THREE.MeshStandardMaterial({ color: '#dfe8ff', emissive: '#e8eeff', emissiveIntensity: 1.8 });
const tailM = new THREE.MeshStandardMaterial({ color: '#7a0a0a', emissive: '#ff1a1a', emissiveIntensity: 1.4 });
function makeCar(color = C.color, simple = false) {
  const g = new THREE.Group();
  if (!simple) {
    g.add(carBody());
    const under = box(C.L - 0.4, 0.04, C.W - 0.3, mat('#111214')); under.position.set(-C.L / 2, C.clearance + 0.1, 0); g.add(under);
    const fa = -C.frontOverhang, ra = fa - C.wheelbase;
    for (const x of [fa, ra]) for (const s of [-1, 1]) {
      const w = wheel(); w.position.set(x, 0.355, s * (C.track / 2)); g.add(w);
    }
    // headlights (driving lights on) and kidney grille
    for (const s of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.36),
        new THREE.MeshStandardMaterial({ color: '#dfe8ff', emissive: '#cfe0ff', emissiveIntensity: 1.6 }));
      hl.position.set(-0.16, 0.70, s * 0.62); hl.rotation.y = s * 0.25; g.add(hl);
      const kid = box(0.04, 0.36, 0.27, mat('#121314', { roughness: 0.5 }));
      kid.position.set(-0.01, 0.52, s * 0.15); g.add(kid);
      const mirror = box(0.12, 0.09, 0.2, mat(C.color, { roughness: 0.6 }));
      mirror.position.set(-1.62, 1.02, s * (C.W / 2 + 0.07)); g.add(mirror);
    }
  } else {
    const b = box(4.5, 0.75, 1.8, mat(color, { roughness: 0.7 })); b.position.set(-2.25, 0.55, 0); g.add(b);
    const t = box(2.3, 0.55, 1.6, mat('#2a2f36', { roughness: 0.3 })); t.position.set(-2.5, 1.2, 0); g.add(t);
    for (const x of [-0.9, -3.6]) for (const s of [-1, 1]) { const w = wheel(0.33, 0.22); w.position.set(x, 0.33, s * 0.78); g.add(w); }
  }
  // lights on, as required in Finland: headlights and tail lights
  const L = simple ? 4.5 : C.L;
  for (const s of [-1, 1]) {
    if (simple) { const hl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.34), headM); hl.position.set(0.005, 0.72, s * 0.62); g.add(hl); }
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.38), tailM);
    tl.position.set(-L - 0.005 + (simple ? 0 : 0.12), simple ? 0.78 : 0.86, s * (simple ? 0.66 : 0.6)); g.add(tl);
  }
  return g;
}
const car = makeCar();
car.position.set(0, 0, carZ);
scene.add(car);
const carBase = car.position.clone();
// bumper damage seen in the photos: torn crease with soil, right front, ~20–55 cm high
const dent = new THREE.Group();
{
  const zc = carRight - E.overlap - carZ;                                   // car-local z of the crease
  const u = zc / (C.W / 2), xf = -0.30 * Math.pow(Math.abs(u), 2.5) + 0.004; // bumper front at that point
  const tear = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.34), new THREE.MeshStandardMaterial({ color: '#151618', roughness: 0.9 }));
  tear.rotation.y = Math.PI / 2; tear.position.set(xf, 0.38, zc); dent.add(tear);
  const soil = new THREE.Mesh(new THREE.PlaneGeometry(0.10, 0.26), new THREE.MeshStandardMaterial({ color: '#5a4636', roughness: 1 }));
  soil.rotation.y = Math.PI / 2; soil.position.set(xf + 0.002, 0.30, zc + 0.07); dent.add(soil);
}
dent.visible = false; car.add(dent);
// interior shown only in the driver's view: dashboard, A-pillars and roof header (simplified)
const cockpit = new THREE.Group();
{
  const dk = mat('#141518', { roughness: 0.9 });
  const dash = box(0.75, 0.42, 1.7, dk); dash.position.set(-1.6, 0.76, 0); cockpit.add(dash);
  const floor = box(3.0, 0.04, 1.7, dk); floor.position.set(-2.4, 0.3, 0); cockpit.add(floor);
  for (const sgn of [-1, 1]) {
    const a = new THREE.Vector3(-1.27, 0.97, sgn * 0.74), b = new THREE.Vector3(-1.76, 1.39, sgn * 0.6);
    const len = a.distanceTo(b), pil = box(len, 0.07, 0.09, dk);
    pil.position.copy(a.clone().add(b).multiplyScalar(0.5));
    pil.lookAt(b); pil.rotateY(Math.PI / 2);
    cockpit.add(pil);
  }
  const header = box(0.12, 0.09, 1.3, dk); header.position.set(-1.78, 1.40, 0); cockpit.add(header);
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 10, 40), dk);
  wheelRim.position.set(-1.8, 0.88, -0.37); wheelRim.rotation.y = Math.PI / 2; wheelRim.rotation.x = 0.0; wheelRim.rotateX(0.35);
  cockpit.add(wheelRim);
}
cockpit.visible = false;
car.add(cockpit);
// the two cars queued behind her (spacing is an estimate)
for (const [i, c] of [[1, '#6f7378'], [2, '#26282b']]) {
  const q = makeCar(c, true); q.position.set(-C.L - i * 2.5 - (i - 1) * 4.5, 0, carZ); scene.add(q);
}

// ---------- oncoming traffic in the other lane (witness: a constant stream; exact count and gaps are illustrative)
const ONC_COLORS = ['#8b8f94', '#5a1f22', '#d8d8d4', '#1d2328', '#6d7b86', '#b9b4aa'];
const ONC_GAPS = [3.1, 2.6, 3.6, 2.9, 3.3, 2.7, 3.8, 3.0];   // seconds between cars, ~40–50 m at 50 km/h
const oncoming = [];
for (let i = 0, t0 = -20; t0 < 30; i++) {
  const o = makeCar(ONC_COLORS[i % ONC_COLORS.length], true); o.rotation.y = Math.PI; scene.add(o);
  oncoming.push({ o, t0 }); t0 += ONC_GAPS[i % ONC_GAPS.length];
}
const ONC_V = 50 / 3.6; // 50 km/h past the works (speed limit 60), estimate
function placeOncoming(t) {
  for (const { o, t0 } of oncoming) {
    const x = 140 - (t - t0) * ONC_V;   // enters from the north, drives south
    o.position.set(x, 0, -LANE / 2);
    o.visible = x > -140 && x < 140;
  }
}

// ---------- excavator (generic large crawler excavator from size-class dimensions) ----------
function makeExcavator() {
  const root = new THREE.Group();
  const Y = mat(M.color, { roughness: 0.55 }), dark = mat('#26272a', { roughness: 0.85 }), steel = mat('#55585c', { roughness: 0.6, metalness: 0.4 });
  // undercarriage
  const tz = M.width / 2 - M.shoe / 2;
  for (const s of [-1, 1]) {
    const t = new THREE.Group();
    const mid = box(M.trackLen - M.trackH, M.trackH, M.shoe, dark); mid.position.y = M.trackH / 2; t.add(mid);
    for (const e of [-1, 1]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(M.trackH / 2, M.trackH / 2, M.shoe, 24), dark);
      c.rotation.x = Math.PI / 2; c.position.set(e * (M.trackLen - M.trackH) / 2, M.trackH / 2, 0); c.castShadow = true; t.add(c);
    }
    const frame = box(M.trackLen - 1.2, 0.35, M.shoe * 0.5, Y); frame.position.set(0, M.trackH / 2, s * -0.32); t.add(frame);
    t.position.z = s * tz; root.add(t);
  }
  const carBody = box(2.2, 0.5, M.width - 2 * M.shoe, Y); carBody.position.y = M.trackH * 0.6; root.add(carBody);
  // dozer blade on the end that faces the car (−x)
  const blade = new THREE.Group();
  const bareM = mat('#a7aaac', { metalness: 0.35, roughness: 0.5 });   // unpainted steel (witness)
  const plate = box(0.12, M.bladeH, M.width, bareM); plate.position.set(0, M.bladeBottom + M.bladeH / 2, 0); blade.add(plate);
  const edge = box(0.14, 0.06, M.width, steel); edge.position.set(0, M.bladeBottom + 0.03, 0); blade.add(edge);
  for (const s of [-1, 1]) {
    const arm = box(M.bladeOffset + 0.4, 0.22, 0.25, bareM); arm.position.set((M.bladeOffset + 0.4) / 2, M.bladeBottom + 0.35, s * (M.width / 2 - 0.5)); blade.add(arm);
  }
  blade.position.x = -M.trackLen / 2 - M.bladeOffset - 0.06;
  root.add(blade);

  // upper structure, rotates about the swing centre
  const upper = new THREE.Group(); upper.position.y = M.trackH + 0.12;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.2, 32), dark); ring.position.y = -0.05; upper.add(ring);
  const houseLen = M.tailR + 1.4;
  const house = box(houseLen - 0.6, 1.15, M.upperW, Y); house.position.set(1.4 - (houseLen - 0.6) / 2 - 0.3, 0.6, 0); upper.add(house);
  // counterweight with rounded tail (tail swing radius)
  const cw = new THREE.Mesh(new THREE.CylinderGeometry(M.tailR, M.tailR, 1.0, 48, 1, false, Math.PI * 0.5 + 0.55, Math.PI - 1.1), Y);
  cw.position.set(0, 0.55, 0); cw.castShadow = true; upper.add(cw);
  const cwBlock = box(0.8, 1.0, M.upperW * 0.92, Y); cwBlock.position.set(-M.tailR + 0.7, 0.55, 0); upper.add(cwBlock);
  // cab on the operator's left (−z when the boom points +x)
  const cab = new THREE.Group();
  const shell = box(1.75, 1.75, 1.0, Y); shell.position.y = 0.88; cab.add(shell);
  const glassM = new THREE.MeshStandardMaterial({ color: '#202833', roughness: 0.15, metalness: 0.3 });
  const front = box(0.02, 1.35, 0.86, glassM); front.position.set(0.88, 1.05, 0); cab.add(front);
  const side = box(1.3, 1.1, 0.02, glassM); side.position.set(0.05, 1.1, -0.51); cab.add(side);
  const rear = box(0.02, 0.9, 0.8, glassM); rear.position.set(-0.88, 1.15, 0); cab.add(rear);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.2), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff4d8', emissiveIntensity: 2 }));
  lamp.position.set(0.9, 1.78, 0); cab.add(lamp);
  cab.position.set(0.55, 1.15, -M.upperW / 2 + 0.5); upper.add(cab);
  // boom, arm, bucket
  const arm = new THREE.Group(); arm.position.set(1.25, 1.0, 0.25);
  const boom1 = box(3.6, 0.55, 0.5, Y); boom1.position.set(1.6, 0, 0); boom1.rotation.z = 0.0;
  const boomA = new THREE.Group(); boomA.rotation.z = 0.75; boomA.add(boom1); arm.add(boomA);
  const boomB = new THREE.Group(); boomB.position.set(3.4 * Math.cos(0.75), 3.4 * Math.sin(0.75), 0); boomB.rotation.z = -0.35;
  const boom2 = box(2.8, 0.5, 0.48, Y); boom2.position.set(1.3, 0, 0); boomB.add(boom2); arm.add(boomB);
  const stick = new THREE.Group(); stick.position.set(2.7 * Math.cos(0.4) + 3.4 * Math.cos(0.75), 3.4 * Math.sin(0.75) + 2.7 * Math.sin(-0.35), 0);
  stick.rotation.z = -1.95;
  const st = box(3.0, 0.4, 0.4, Y); st.position.set(1.45, 0, 0); stick.add(st);
  const bucket = box(0.9, 0.9, 1.4, dark); bucket.position.set(3.1, -0.2, 0); stick.add(bucket);
  arm.add(stick);
  upper.add(arm);
  root.add(upper);
  root.userData = { upper };
  return root;
}
const exc = makeExcavator();
scene.add(exc);

// ---------- road-works sign (warning triangle, estimated position) ----------
{
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#d42020'; g.beginPath(); g.moveTo(128, 8); g.lineTo(250, 236); g.lineTo(6, 236); g.closePath(); g.fill();
  g.fillStyle = '#f2c500'; g.beginPath(); g.moveTo(128, 46); g.lineTo(218, 214); g.lineTo(38, 214); g.closePath(); g.fill();
  // worker-with-shovel pictogram (simplified)
  g.fillStyle = '#111'; g.strokeStyle = '#111'; g.lineCap = 'round';
  g.beginPath(); g.arc(118, 110, 11, 0, Math.PI * 2); g.fill();
  g.lineWidth = 12; g.beginPath(); g.moveTo(116, 124); g.lineTo(108, 165); g.stroke();
  g.beginPath(); g.moveTo(108, 165); g.lineTo(92, 200); g.moveTo(108, 165); g.lineTo(126, 200); g.stroke();
  g.lineWidth = 8; g.beginPath(); g.moveTo(114, 135); g.lineTo(146, 150); g.stroke();
  g.lineWidth = 5; g.beginPath(); g.moveTo(132, 128); g.lineTo(160, 188); g.stroke();
  g.beginPath(); g.moveTo(150, 186); g.lineTo(172, 194); g.lineTo(166, 204); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(140, 204); g.lineTo(196, 204); g.lineTo(178, 186); g.closePath(); g.fill();
  const tex = new THREE.CanvasTexture(cv);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshStandardMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
  sign.position.set(-v(P.event.signBeforeCar), 1.6, EDGE + GRAVEL + 0.4); sign.rotation.y = -Math.PI / 2;
  const post = box(0.06, 1.4, 0.06, mat('#888')); post.position.set(sign.position.x, 0.7, sign.position.z);
  scene.add(sign, post);
}

// ---------- impact marker ----------
const marker = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 12, 48), new THREE.MeshBasicMaterial({ color: '#ff2a2a' }));
marker.position.set(-0.06, (v(P.machine.bladeBottom) + 0.55) / 2 + 0.05, carRight - E.overlap + 0.12);
marker.rotation.y = Math.PI / 2; marker.visible = false;
scene.add(marker);

// ---------- motion ----------
const ease = (t) => t * t * (3 - 2 * t);
export function setTime(t) {
  const swing0 = THREE.MathUtils.degToRad(M.swingStartDeg);
  let ang, x, z;
  if (t < T.hold) { ang = swing0; x = xStart; z = zStart; }
  else if (t < T.swingEnd) { ang = swing0 * (1 - ease((t - T.hold) / M.swingSec)); x = xStart; z = zStart; }
  else if (t < T.moveStart) { ang = 0; x = xStart; z = zStart; }
  else {
    ang = 0;
    const tm = Math.min(t, T.impact);
    const k = (tm - T.moveStart) / (T.impact - T.moveStart);
    // constant speed after a 1 s ramp
    x = xStart - (xStart - xImpact) * k;
    z = zStart + (zImpact - zStart) * k;
  }
  // contact: at very low speed the blade presses a few cm into the bumper and eases back;
  // the braked car is shoved back slightly and rocks on its suspension (magnitudes are estimates)
  const s = t - T.impact;
  let push = 0, shove = 0, pitch = 0, roll = 0;
  if (s > 0) {
    push = 0.05 * (1 - Math.exp(-s / 0.06)) - 0.025 * (1 - Math.exp(-Math.max(0, s - 0.15) / 0.15));
    shove = 0.03 * (1 - Math.exp(-s / 0.07)) - 0.01 * (1 - Math.exp(-Math.max(0, s - 0.2) / 0.2));
    const d = Math.exp(-s / 0.4);
    pitch = THREE.MathUtils.degToRad(0.9) * d * Math.sin(2 * Math.PI * s / 0.6);
    roll = THREE.MathUtils.degToRad(0.5) * d * Math.sin(2 * Math.PI * s / 0.5);
  }
  exc.position.set(x - push, 0, z);
  exc.userData.upper.rotation.y = ang;
  // rotate the car about its centre (x = −L/2, y = 0.55)
  car.rotation.set(roll, 0, pitch);
  const c = new THREE.Vector3(carBase.x - C.L / 2, 0.55, carBase.z);
  const o = carBase.clone().sub(c).applyEuler(car.rotation);
  car.position.copy(c).add(o); car.position.x -= shove;
  dent.visible = s >= 0;
  marker.visible = t >= T.impact;
  // in the driver's seat the camera moves with the car
  if (currentView === 'kuljettaja' && s > -0.05 && s < 2.5) {
    const vw = views.kuljettaja;
    const toWorld = (pt) => new THREE.Vector3(...pt).sub(carBase).applyEuler(car.rotation).add(car.position);
    camera.position.copy(toWorld(vw.pos)); controls.target.copy(toWorld(vw.target));
  }
  placeOncoming(t);
  state.t = t;
  onTime && onTime(t);
}
export const state = { t: 0, playing: false };
let onTime = null;
export const onTimeChange = (f) => { onTime = f; };

// ---------- cameras ----------
const eyeZ = carZ - 0.37; // driver sits left of the centre line of the car
export const views = {
  yleis: { pos: [-16, 11, -14], target: [10, 0.3, 2.5], fov: 40 },
  ylha: { pos: [6, 38, 2.0], target: [6, 0, 2.0], fov: 40 },
  kuljettaja: { pos: [-2.3, 1.14, eyeZ], target: [30, 1.0, eyeZ + 0.5], fov: 62 },
  osuma: { pos: [-2.2, 1.7, carRight + 3.6], target: [0.3, 0.4, carRight - 0.3], fov: 42 },
  sivu: { pos: [34, 5.5, 15], target: [12, 0, 2.5], fov: 50 },
};
let currentView = 'yleis';
export function setView(name) {
  const vw = views[name]; if (!vw) return;
  currentView = name;
  cockpit.visible = name === 'kuljettaja';
  camera.position.set(...vw.pos); controls.target.set(...vw.target); camera.fov = vw.fov; camera.updateProjectionMatrix();
  controls.update();
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (state.playing) { let t = state.t + dt; if (t > T.end) { t = T.end; state.playing = false; } setTime(t); }
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
export function renderOnce() { controls.update(); renderer.render(scene, camera); }
setTime(0); setView('yleis');
requestAnimationFrame(loop);
window.__rk = { THREE, car, camera, scene, setTime, setView, renderOnce, timeline: T, geometry, state };
