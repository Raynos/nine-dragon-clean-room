// A stand for the light of a deep street: 45 m of canyon 10 m wide between two masses some 60 m high, with decks over
// it and slots cut through the mass along the sun's own line. It is no place of the game: boxes on the kit's bay grid,
// their street faces dressed by the kit, so that the light can be judged by itself.
//   ?stand=canyon         this stand, in place of the proof corner
//   ?sun=0..1             how much day: 0 the night of the paintings, 1 noon (default 1)
//   ?dress=0              boxes only: no bays, no signs, no lamps
// The floor is y = 0 and the street runs along z; the eye looks along -z. That way is the city's west: the stand is
// a street that runs east and west, so the city's one sun (south-west, 60 degrees up) stands ahead and to the left,
// over the left-hand mass, and its shafts fall towards the eye. Here that is a bearing of 315.
import * as THREE from 'three/webgpu';
import { Look, BAY_W, ST, Geo, S, V3, xform, dressStack, type KitChunk } from '../../src/look/index';
import { dressFacade } from '../../src/look/facade';
import { cableSpan, lanternString, slab } from '../../src/look/sets';
import { applyLight, DAY, sunDirection, type LightRig } from '../../src/look/day';
import { rng } from '../../src/look/rng';

/** half the street's width, its two ends, how deep the mass is behind each wall, and how many bays that is along the street */
/** (`far`: bays of plain city the street goes on through beyond the stand) */
export const CANYON = { half: 4.8, z0: -22.4, z1: 22.4, deep: 16, bays: 14, far: 16, sun: 315 } as const;
export const CANYON_FIELD = { min: new THREE.Vector3(-26, -2, -44), max: new THREE.Vector3(26, 86, 30) };
export const CANYON_WALK = { start: [0.6, 17] as [number, number], floors: [[-4.8, -22.4, 4.8, 22.4]] as [number, number, number, number][], solids: [] as [number, number, number, number][], marks: [[0.4, 14, 0]] as [number, number, number][] };

/**
 * Where the sun comes in. No house is lowered or thinned for it: the walls that are seen stand whole, and the
 * shadow on the street is thrown by a plain mass of its own, never drawn, which has slots through it along the
 * sun's line. Each slot is given by its mouth on the sun-side wall's line, from z to z.
 */
const SLOTS: [number, number][] = [[13.5, 21], [2.5, 10], [-9.5, -2], [-22, -14.5], [-35, -27.5], [-49, -41.5], [-63, -56]];

export interface Canyon {
  group: THREE.Group;
  /** every box of it, for whoever needs the plan: x0 y0 z0 x1 y1 z1 */
  boxes: number[][];
  slots: readonly [number, number][];
  rig: LightRig;
  /** once a frame: the light for where the eye is */
  update(time: number, eye: THREE.Vector3): void;
}

const SHADOW = 4, MIRROR = 3;
/** how far behind the street's line the mass's own face stands, and how much more than the city's the stand's sun is */
const INSET = 1.3, SUN = 2;

export function buildCanyon(look: Look, o: { sun: number; dress: boolean; shadowMap: number }): Canyon {
  const { scene, tier } = look, phone = tier.name === 'phone';
  // three lots: the masses (never a shadow of their own), the sun-side wall's flats (the same), and all the rest
  const chunk = look.kit.chunk(), mass = look.kit.chunk(), west = look.kit.chunk(), group = new THREE.Group(), boxes: number[][] = [], r = rng(77);
  look.day.setSun(CANYON.sun, DAY.sun.height);
  const sun = sunDirection(CANYON.sun, DAY.sun.height), ax = sun.x / Math.hypot(sun.x, sun.z), az = sun.z / Math.hypot(sun.x, sun.z);
  // a point of the sun-side mass, carried along the sun's line to that wall's line: is it in a slot's mouth?
  const mouth = (x: number, z: number): number => z - ((x + CANYON.half) * az) / ax;
  const inSlot = (x: number, z: number): boolean => { const m = mouth(x, z); return SLOTS.some(([a, b]) => m > a && m < b); };
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, hex = 0x3f3d3a, surf: number = S.concrete, to: KitChunk = mass, solid = true): void => {
    if (y1 - y0 < 0.3) return;
    slab(to, x0, y0, z0, x1, y1, z1, hex, surf);
    if (solid) look.lamps.occlude(x0, y0, z0, x1, y1, z1);
    boxes.push([x0, y0, z0, x1, y1, z1]);
  };

  // ---- the floor, and the wet stone on it ----
  const zFar = CANYON.z0 - CANYON.far * BAY_W;
  box(-CANYON.half - CANYON.deep, -2, zFar - 80, CANYON.half + CANYON.deep, -0.02, CANYON.z1 + 12);
  const gg = new THREE.BufferGeometry(), H = CANYON.half;
  gg.setAttribute('position', new THREE.Float32BufferAttribute([-H, 0, CANYON.z1 + 12, H, 0, CANYON.z1 + 12, H, 0, zFar - 80, -H, 0, zFar - 80], 3));
  gg.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  gg.setIndex([0, 1, 2, 0, 2, 3]);
  const ground = new THREE.Mesh(gg, look.materials.ground);
  ground.name = 'ground'; ground.receiveShadow = true;
  group.add(ground);
  look.air.setOpenGround(-H, H, zFar - 80, CANYON.z1 + 12, 0);

  // ---- the two masses: columns a bay square, each as high as its house, whole ----
  const dx = BAY_W, cols = Math.round(CANYON.deep / dx);
  interface Col { side: 1 | -1; bay: number; row: number; top: number }
  const colsAll: Col[] = [];
  for (const side of [-1, 1] as const) {
    // houses: runs of bays of one height
    let house = 0, left = 0;
    for (let b = -CANYON.far; b < CANYON.bays; b++) {
      // (the further on, the higher: the street's end is a slit)
      if (left-- <= 0) { house = Math.round(r.range(17, 24) + Math.max(0, -b) * 0.45) * ST; left = r.int(1, 3); }
      const z0 = CANYON.z0 + b * BAY_W, z1 = z0 + BAY_W;
      for (let c = 0; c < cols; c++) {
        // (the front column's own face stands back behind its flats: they are boxes let into it)
        const x0 = side * (CANYON.half + (c === 0 ? INSET : c * dx)), x1 = side * (CANYON.half + (c + 1) * dx), xa = Math.min(x0, x1), xb = Math.max(x0, x1);
        const top = house + (c > 1 ? Math.round(r.range(0, 4)) * ST : 0);
        // (for the light's bake, a column of the sun-side mass that stands in a slot is air)
        box(xa, 0, z0, xb, top, z1, c === 0 ? 0x403e3b : 0x383634, S.concrete, mass, !(side < 0 && inSlot((xa + xb) / 2, (z0 + z1) / 2)));
        colsAll.push({ side, bay: b, row: c, top });
      }
    }
  }
  // the street's two ends: more city, with the street going on through a gate in it
  // behind the eye more city, with the street going on through a gate in it; far ahead two towers past the street's end
  box(-CANYON.half - CANYON.deep, 0, CANYON.z1, -CANYON.half, 20 * ST, CANYON.z1 + 12, 0x5c5a55);
  box(CANYON.half, 0, CANYON.z1, CANYON.half + CANYON.deep, 18 * ST, CANYON.z1 + 12, 0x5c5a55);
  box(-CANYON.half, 9.6, CANYON.z1 + 6, CANYON.half, 16 * ST, CANYON.z1 + 12, 0x5c5a55);
  // the far end: not sky, but more of the same city, wall behind wall, each a little higher and paler in the haze
  const ENDS: [number, number, number, number, number][] = [[-21, -1.6, zFar - 4, 15, 1], [2.6, 21, zFar - 9, 12, 2], [-9, 14, zFar - 30, 22, 3], [-30, 6, zFar - 58, 29, 4], [1, 34, zFar - 74, 34, 5]];
  for (const [xa, xb, z, st] of ENDS) box(xa, 0, z - 14, xb, st * ST, z - INSET, 0x383634);
  // decks over the street, at their heights: a floor of grating between two beams, so the sun falls through in slats
  const decks: [number, number, number][] = [[-12, 7.4, 3], [-20, 13.6, 2.6], [-27, 20, 2.4], [-36, 27.2, 2.4], [-45, 16.8, 2.4], [-56, 23, 2.4], [-64, 10.5, 2.6], [-70, 31, 2.4]];
  for (const [z, y, w] of decks) {
    for (const s of [-1, 1]) {
      box(-CANYON.half, y - 0.45, z + s * (w / 2) - 0.14, CANYON.half, y, z + s * (w / 2) + 0.14, 0x64170f, S.paintedMetal, chunk);
      box(-CANYON.half, y + 1.0, z + s * (w / 2) - 0.04, CANYON.half, y + 1.06, z + s * (w / 2) + 0.04, 0x8c2118, S.paintedMetal, chunk, false);
      for (let x = -CANYON.half + 0.3; x < CANYON.half; x += 0.6) slab(chunk, x, y, z + s * (w / 2) - 0.02, x + 0.03, y + 1.0, z + s * (w / 2) + 0.02, 0x4a3b31, S.bareMetal);
    }
    for (let x = -CANYON.half + 0.2; x < CANYON.half; x += 0.44) slab(chunk, x, y - 0.12, z - w / 2, x + 0.26, y, z + w / 2, 0x4a4640, S.bareMetal);
    look.lamps.occlude(-CANYON.half, y - 0.3, z - w / 2, CANYON.half, y, z + w / 2);
  }
  // gratings and rails over the near street, in the sun's way: what cuts its patches into slats
  const grate = (x0: number, x1: number, y: number, z0: number, z1: number, step = 0.5, bar = 0.2): void => {
    for (const z of [z0, z1]) slab(chunk, x0, y - 0.2, z - 0.07, x1, y, z + 0.07, 0x64170f, S.paintedMetal);
    for (let x = x0; x < x1; x += step) slab(chunk, x, y - 0.1, z0, x + bar, y, z1, 0x4a4640, S.bareMetal);
  };
  grate(-CANYON.half, -0.4, 10.6, 1.5, 5.5);
  grate(-CANYON.half, 1.2, 14.2, 7.5, 10.5, 0.62, 0.22);
  grate(-CANYON.half, -1.6, 7.6, -3.2, 0.4, 0.5, 0.2);

  // ---- the street's faces: runs of bays that stand alike, dressed as one wall each ----
  if (o.dress) {
    // every wall to its top in flats of the stacked city (look/stack.ts): the full ones near and low, stand-ins beyond
    const detail = (p: THREE.Vector3): number => (p.z > -30 && p.y < 44 ? 2 : 1);
    const paints: [number, number, number][] = [[0.36, 0.34, 0.31], [0.3, 0.31, 0.3], [0.38, 0.32, 0.27], [0.29, 0.3, 0.33], [0.34, 0.3, 0.26]];
    let flats = 0;
    for (const side of [-1, 1] as const) {
      const front = colsAll.filter((c) => c.row === 0 && c.side === side).sort((p, q) => p.bay - q.bay);
      for (let i = 0; i < front.length;) {
        let n = 1;
        while (i + n < front.length && front[i + n].top === front[i].top) n++;
        const c = front[i], zA = CANYON.z0 + c.bay * BAY_W, zB = zA + n * BAY_W, floors = Math.round(c.top / ST), to = side < 0 ? west : chunk;
        // (the west wall faces +x and is given from its south end; the east one faces -x, from its north end)
        const wall = side < 0 ? { x: -CANYON.half, z: zB, yaw: Math.PI / 2 } : { x: CANYON.half, z: zA, yaw: -Math.PI / 2 };
        // the street's storey: shops on the line; over them the flats
        dressFacade(look, to, { ...wall, y: 0, bays: n, floors: 1, seed: (side < 0 ? 300 : 500) + c.bay, shops: true, detail: () => 3, signs: 0, paints });
        flats += dressStack(look, to, { ...wall, y: ST, bays: n, floors: floors - 1, seed: (side < 0 ? 700 : 900) + c.bay, detail });
        i += n;
      }
    }
    // what the lit rooms throw on the wall about them: a warm lamp for every few flats, in the field (and the nearest in the pool)
    const rl = rng(1213);
    for (const side of [-1, 1]) for (let z = CANYON.z1 - 2; z > -40; z -= rl.range(2.5, 5)) for (let y = ST * 1.5; y < 40; y += ST * rl.int(1, 2)) {
      if (rl.chance(0.55)) continue;
      const warm = rl.chance(0.8);
      look.lamp({ x: side * (CANYON.half - 0.9), y: y + rl.range(-0.6, 0.6), z: z + rl.range(-1, 1), r: 1, g: warm ? 0.66 : 0.95, b: warm ? 0.34 : 0.9, power: rl.range(7, 13), radius: 6.5 });
    }
    for (const [xa, xb, z, st, sd] of ENDS) flats += dressStack(look, chunk, { x: xa, y: 0, z: z, yaw: 0, bays: Math.floor((xb - xa) / BAY_W), floors: st, seed: 40 + sd, detail: () => 1, ragged: 0.6 });
    void flats;
    // signs up the street, layer on layer: boards over the shops, blades out from the wall above them, the bigger the higher
    const BLADES = ['wonton', 'pharmacy', 'mahjong', 'restaurant', 'inn', 'electric', 'dentist', 'goldsmith', 'clinic', 'herbal', 'watch', 'bonesetter', 'incense', 'kowloon-red', 'kowloon-cyan'];
    const BOARDS = ['roast', 'congee', 'cafe', 'barber', 'store', 'seafood', 'laundry', 'hardware', 'pawn', 'noodle', 'wine', 'tea'];
    const rs = rng(911);
    for (const side of [-1, 1]) {
      for (let z = 5; z > CANYON.z0 - CANYON.far * BAY_W + 4; z -= rs.range(2.6, 4.4)) {
        const yaw = side < 0 ? Math.PI / 2 : -Math.PI / 2;
        if (rs.chance(0.55)) {
          const id = rs.pick(BOARDS), h = Math.min(0.75, 2.5 / look.atlas.rect(id).aspect);
          look.sign(chunk, id, xform(side * (CANYON.half - 0.2), 3.05, z, yaw), h, { depth: 0.14 });
        }
        if (rs.chance(0.75)) {
          const id = rs.pick(BLADES), h = rs.range(1.5, 3.4), w = h * look.atlas.rect(id).aspect, y = rs.range(4.6, 13) + (z < -20 ? rs.range(0, 9) : 0);
          look.sign(chunk, id, xform(side * (CANYON.half - 0.35 - w / 2), y, z + rs.range(-0.6, 0.6), 0), h, { depth: 0.18 });
          chunk.add('sign.bracket', xform(side * CANYON.half, y + h / 2 + 0.05, z, side < 0 ? Math.PI / 2 : -Math.PI / 2), 0);
        }
      }
    }
    // what hangs across: cables low and many over the near street, where their shadows fall into the sun's patches
    for (let i = 0; i < 6; i++) cableSpan(chunk, V3(-CANYON.half, r.range(6, 13), r.range(2, 19)), V3(CANYON.half, r.range(6, 13), r.range(0, 17)), 40 + i);
    for (let i = 0; i < 8; i++) cableSpan(chunk, V3(-CANYON.half, r.range(9, 32), r.range(CANYON.z0 - 20, 2)), V3(CANYON.half, r.range(9, 32), r.range(CANYON.z0 - 20, 2)), 60 + i);
    // washing on lines from wall to wall
    const CLOTH = [0xbfb9a8, 0x7a3530, 0x3a4d66, 0xa89a6a, 0x4a5f58, 0xc9c4b6, 0x5a5560, 0x8a8f96];
    const wash = (y: number, z: number, seed: number): void => {
      const g = new Geo(), q = rng(seed);
      g.hex(0x2a2a2a).surf(S.rubber);
      g.box(CANYON.half * 2, 0.02, 0.02, 0, y, z);
      g.surf(S.cloth);
      for (let x = -CANYON.half + 0.7; x < CANYON.half - 0.9;) {
        const w = q.range(0.4, 0.85), h = q.range(0.45, 0.95);
        if (q.chance(0.6)) { g.hex(q.pick(CLOTH)); g.box(w, h, 0.02, x + w / 2, y - h / 2 - 0.02, z + q.range(-0.04, 0.04)); }
        x += w + q.range(0.08, 0.5);
      }
      chunk.addGeo(g);
    };
    wash(6.6, 9.4, 3); wash(8.4, 3.2, 4); wash(10.2, 13.2, 6);
    lanternString(look, chunk, V3(-CANYON.half, 5.2, -4), V3(CANYON.half, 5.6, -13), 8, 1.0, 5, 'bulb');
    // lamps of the street itself: one under each deck
    for (const [z, y] of decks) look.lamp({ x: 0, y: y - 0.7, z, r: 1, g: 0.8, b: 0.55, power: 16, radius: 11 });

    // ---- the painting's own things, where it has them ----
    const g0 = new Geo().hex(0x3a2a22).surf(S.bareMetal);
    const W = Math.PI / 2, E = -Math.PI / 2, rust: [number, number, number] = [0.5, 0.16, 0.1];
    // left: the tea restaurant, its board over its open front, a red awning beside it, the city's name over both
    look.sign(chunk, 'canteen', xform(-CANYON.half + 1.45, 3.9, 15.7, W), 1.25);
    look.sign(chunk, 'kowloon-wide', xform(-CANYON.half + 1.7, 8.4, 14.4, W), 1.9);
    for (const z of [12.2, 16.6]) { g0.box(1.7, 0.08, 0.08, -CANYON.half + 0.85, 9.2, z); g0.box(1.7, 0.08, 0.08, -CANYON.half + 0.85, 7.6, z); }
    for (const z of [8, 11.2]) chunk.add('attach.awning', xform(-CANYON.half, 3.1, z, W, 1.23, 1.2, 1.5), 0.3, { variant: 2, tint: [0.82, 0.14, 0.1] });
    for (const [x, z] of [[-3.5, 14.2], [-2.9, 15.1], [-3.6, 16.6], [-2.7, 17.4], [-3.3, 18.6], [-2.4, 13.1]]) chunk.add('stool', xform(x, 0, z, x * 3), 0.2, { tint: [0.8, 0.12, 0.1] });
    for (let i = 0; i < 5; i++) chunk.add('crate', xform(-4.3, (i % 3) * 0.32, 20.2 + Math.floor(i / 3) * 0.7, W), i * 0.2, { tint: [0.75, 0.12, 0.1] });
    chunk.add('stall', xform(-2.9, 0, 6.6, W), 0.4, { variant: 0 });
    // right: the stair up along the wall to a landing, a stall under a green sheet at its foot, the teahouse's sign,
    // two tanks on a ledge, soil stacks gone to rust
    chunk.add('stairs', xform(3.5, 0, 4, Math.PI), 0.3);
    box(2.3, ST - 0.3, -7.6, CANYON.half, ST, -1.6, 0x464440, S.concrete, chunk);
    chunk.add('stall', xform(2.9, 0, 7.4, E), 0.7, { variant: 1 });
    look.sign(chunk, 'teahouse-neon', xform(CANYON.half - 1.0, 7.4, 6.2, 0), 4.2);
    box(3.3, 6.9, 7.2, CANYON.half, 7.2, 13.4, 0x464440, S.concrete, chunk);
    chunk.add('tank', xform(4.0, 7.2, 8.6, 0, 0.62, 0.62, 0.62), 0.2);
    chunk.add('tank', xform(4.05, 7.2, 11.6, 0.3, 0.62, 0.62, 0.62), 0.7, { variant: 1 });
    for (const z of [14.6, 15.2, 19.6]) for (let f = 0; f < 7; f++) chunk.add('attach.pipe.big', xform(CANYON.half, f * ST, z, E), f * 0.137, { tint: rust });
    for (let i = 0; i < 6; i++) chunk.add('crate', xform(4.2, (i % 3) * 0.32, 16.6 + Math.floor(i / 3) * 0.7, E), i * 0.3, { tint: [0.75, 0.12, 0.1] });
    chunk.add('planter', xform(4.1, 0, 18.4, 0), 0.4);
    chunk.add('planter', xform(3.9, 0.96, 17.0, 0, 0.7, 0.7, 0.7), 0.8, { variant: 1 });
    chunk.addGeo(g0);
  }
  void Geo; void xform;

  const quiet = new THREE.Group();
  quiet.add(mass.build(), west.build());
  group.add(chunk.build(), quiet);
  scene.add(group);

  // ---- what throws the sun's shadow in the masses' place: the sun-side mass in slabs between its slots ----
  // (seen by the shadow's camera alone; a slab is a prism on a slanted footprint, its long sides along the sun's line)
  const cg = new Geo();
  const far0 = CANYON.z0 - CANYON.far * BAY_W - 90, D = CANYON.deep + 30, q = az / ax, edges = [CANYON.z1 + 40, ...SLOTS.flatMap(([a, b]) => [b, a]), far0];
  for (let i = 0; i < edges.length; i += 2) {
    const b = edges[i], a = edges[i + 1], x0 = -CANYON.half, x1 = -CANYON.half - D, top = 30 * ST;
    const foot = [V3(x0, 0, a), V3(x0, 0, b), V3(x1, 0, b - D * q), V3(x1, 0, a - D * q)];
    const up = foot.map((v) => V3(v.x, top, v.z));
    // (both ways round: whichever side a shadow's camera takes, it is closed)
    for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; cg.quad(foot[k], foot[m], up[m], up[k]); cg.quad(foot[m], foot[k], up[k], up[m]); }
    cg.quad(up[0], up[1], up[2], up[3]); cg.quad(up[3], up[2], up[1], up[0]);
  }
  cg.box(CANYON.deep, 18 * ST, 12, -CANYON.half - CANYON.deep / 2, 9 * ST, CANYON.z1 + 6);
  for (const [xa, xb, z, st] of ENDS) cg.box(xb - xa, st * ST, 14, (xa + xb) / 2, (st * ST) / 2, z - 7);
  const caster = new THREE.Mesh(cg.build(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  caster.name = 'sun-mass'; caster.castShadow = true; caster.layers.set(SHADOW);
  scene.add(caster);

  // ---- the day: a sun with a shadow, the sky's fill; the far shadow drawn once over the whole stand ----
  const sunLight = new THREE.DirectionalLight(0xfff0dd, 3), fill = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.setScalar(o.shadowMap);
  Object.assign(sunLight.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 330 });
  sunLight.shadow.camera.updateProjectionMatrix();
  sunLight.shadow.bias = -0.0003; sunLight.shadow.normalBias = 0.06;
  scene.add(sunLight, sunLight.target, fill);
  // the far shadow, drawn once, is the slabs' alone (it is all the phone has: the same stripes, without the fine cuts)
  const blocks: THREE.Mesh[] = [caster];
  quiet.traverse((ob) => { (ob as THREE.Mesh).castShadow = false; });
  group.traverse((ob) => {
    const m = ob as THREE.Mesh;
    if (!m.isMesh) return;
    m.receiveShadow = true;
    if (m.castShadow) { if (phone) m.castShadow = false; else m.layers.enable(SHADOW); }
    // puddles hold the masses, the signs and the lit windows; not every flat's bars
    if (m.name === 'kit:glass' || m.name === 'kit:sign' || m.name.startsWith('static:')) m.layers.enable(MIRROR);
  });
  if (!phone) sunLight.shadow.camera.layers.set(SHADOW);
  scene.fog = null; scene.background = null;
  // (the air of a deep street is thick: each deck and each sign stands a shade paler than the one before it)
  (look.day.haze as { value: number }).value = 0.013;
  look.lamps.daylight = { dir: sun.clone(), color: [DAY.sunPower * DAY.ground[0], DAY.sunPower * DAY.ground[1], DAY.sunPower * DAY.ground[2]].map((v) => v / DAY.sunPower) as [number, number, number], k: o.sun, left: 0.1 };
  // (the old night's own sky opening has no part here: the sky is the field's)
  look.lamps.opening.gain.value = 0;
  // (the field's own share: the sun must stand well over what is thrown back, or its patches are lost)
  look.lamps.gain.value = phone ? 1.0 : 0.75;
  const sunFrom = new THREE.Vector3(), rig: LightRig = { day: look.day, sun: sunLight, fill, sunFrom, scene, post: null, envIntensity: look.envIntensity, phone };
  const mid = new THREE.Vector3(0, 36, -8);
  // (the far shadow is drawn only once there is a day to draw it for)
  applyLight(rig, 1.6, 0, 1, o.sun);
  look.day.hold(mid, 72, -2);
  look.day.far(look.renderer, mid, blocks);
  let eased = -1, lit = false;
  return {
    group, boxes, slots: SLOTS, rig,
    update(_time, eye) {
      rig.post = look.post ?? null;
      // (the mirror sees by the same lights as the eye)
      if (!lit) { lit = true; scene.traverse((ob) => { if ((ob as THREE.Light).isLight) ob.layers.enable(MIRROR); }); }
      applyLight(rig, eye.y, 0, 1, o.sun);
      // (a deep street's sun: the same sun, but the eye is open for the shade, so it stands far over all else)
      sunLight.intensity *= SUN;
      // (and warm: it has come down through the city's own air)
      sunLight.color.setRGB(1.0, 0.8, 0.55);
      sunLight.target.position.set(eye.x, Math.max(0, eye.y - 1.6), eye.z);
      sunLight.position.copy(sunLight.target.position).add(sunFrom);
      sunLight.target.updateMatrixWorld();
      // the exposure by how much sky the eye stands under: wide in the deep, shut down in the open
      const open = look.lamps.skyAtPoint(eye.x, eye.y, eye.z), want = Math.min(1, Math.max(0, (open - 0.03) / 0.5));
      eased = eased < 0 ? want : eased + (want - eased) * 0.05;
      if (look.post) (look.post.exposure as { value: number }).value = 1.18 + (1.25 + (DAY.exposure * 0.8 - 1.25) * eased - 1.18) * o.sun;
    },
  };
}

export type { KitChunk };
