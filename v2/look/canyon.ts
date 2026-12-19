// A stand for the light of a deep street: 45 m of canyon 10 m wide between two masses some 60 m high, with decks over
// it and slots cut through the mass along the sun's own line. It is no place of the game: boxes on the kit's bay grid,
// their street faces dressed by the kit, so that the light can be judged by itself.
//   ?stand=canyon         this stand, in place of the proof corner
//   ?sun=0..1             how much day: 0 the night of the paintings, 1 noon (default 1)
//   ?dress=0              boxes only: no bays, no signs, no lamps
// The floor is y = 0, the street runs along z (north is -z), the sun stands in the south-west, 60 degrees up.
import * as THREE from 'three/webgpu';
import { Look, BAY_W, ST, Geo, S, V3, xform, type KitChunk } from '../src/look/index';
import { dressFacade } from '../src/look/facade';
import { cableSpan, lanternString, slab } from '../src/look/sets';
import { applyLight, DAY, sunDirection, type LightRig } from '../src/look/day';
import { rng } from '../src/look/rng';

/** half the street's width, its two ends, how deep the mass is behind each wall, and how many bays that is along the street */
export const CANYON = { half: 4.8, z0: -22.4, z1: 22.4, deep: 16, bays: 14 } as const;
export const CANYON_FIELD = { min: new THREE.Vector3(-26, -2, -40), max: new THREE.Vector3(26, 76, 40) };
export const CANYON_WALK = { start: [0.6, 17] as [number, number], floors: [[-4.8, -22.4, 4.8, 22.4]] as [number, number, number, number][], solids: [] as [number, number, number, number][] };

/**
 * Where the sun is to land: a patch of floor (or of the east wall's foot), and whether the mass over its beam is
 * left standing (a hole through the houses) or taken away to the sky (a slot between them).
 */
interface Shaft { x: [number, number]; z: [number, number]; roofed: boolean }
const SHAFTS: Shaft[] = [
  { x: [-2.6, 2.2], z: [8.5, 12.5], roofed: false },   // the near one: on the paving before the first stall
  { x: [-0.5, 4.6], z: [-9.5, -6], roofed: true },     // through a hole in the houses, on to the foot of the east wall
  { x: [-4.4, -1], z: [-19, -15.5], roofed: false },   // far up the street
];

export interface Canyon {
  group: THREE.Group;
  /** every box of it, for whoever needs the plan: x0 y0 z0 x1 y1 z1 */
  boxes: number[][];
  shafts: readonly Shaft[];
  rig: LightRig;
  /** once a frame: the light for where the eye is */
  update(time: number, eye: THREE.Vector3): void;
}

const SHADOW = 4;

export function buildCanyon(look: Look, o: { sun: number; dress: boolean; shadowMap: number }): Canyon {
  const { scene, tier } = look, phone = tier.name === 'phone';
  const chunk = look.kit.chunk(), group = new THREE.Group(), boxes: number[][] = [], r = rng(77);
  const sun = sunDirection(DAY.sun.bearing, DAY.sun.height), slope = sun.y / Math.hypot(sun.x, sun.z), ax = sun.x / Math.hypot(sun.x, sun.z), az = sun.z / Math.hypot(sun.x, sun.z);
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, hex = 0x67645c, surf: number = S.concrete): void => {
    if (y1 - y0 < 0.3) return;
    slab(chunk, x0, y0, z0, x1, y1, z1, hex, surf);
    look.lamps.occlude(x0, y0, z0, x1, y1, z1);
    boxes.push([x0, y0, z0, x1, y1, z1]);
  };

  // ---- the floor, and the wet stone on it ----
  box(-CANYON.half - CANYON.deep, -2, CANYON.z0 - 16, CANYON.half + CANYON.deep, -0.02, CANYON.z1 + 12);
  const gg = new THREE.BufferGeometry(), H = CANYON.half;
  gg.setAttribute('position', new THREE.Float32BufferAttribute([-H, 0, CANYON.z1 + 12, H, 0, CANYON.z1 + 12, H, 0, CANYON.z0 - 16, -H, 0, CANYON.z0 - 16], 3));
  gg.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  gg.setIndex([0, 1, 2, 0, 2, 3]);
  const ground = new THREE.Mesh(gg, look.materials.ground);
  ground.name = 'ground'; ground.receiveShadow = true;
  group.add(ground);
  look.air.setOpenGround(-H, H, CANYON.z0 - 16, CANYON.z1 + 12, 0);

  // ---- the two masses: columns a bay square, each as high as its house; the sun's beams cut out of them ----
  // The beam of a shaft over a column: from how far along the sun's line the column lies from the patch.
  const beam = (s: Shaft, x0: number, x1: number, z0: number, z1: number): [number, number] | null => {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
      const px = s.x[0] + ((s.x[1] - s.x[0]) * i) / 4, pz = s.z[0] + ((s.z[1] - s.z[0]) * j) / 4;
      // along the sun's line on the ground from the patch's point, where is the column?
      for (const [cx, cz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]]) {
        const t = (cx - px) * ax + (cz - pz) * az, off = Math.abs((cx - px) * az - (cz - pz) * ax);
        if (t > 0 && off < 1.7) { lo = Math.min(lo, t * slope); hi = Math.max(hi, t * slope); }
      }
    }
    return hi > 0 ? [Math.max(0, lo - 1.2), hi + 1.6] : null;
  };
  const dx = BAY_W, cols = Math.round(CANYON.deep / dx);
  interface Col { side: 1 | -1; bay: number; row: number; spans: [number, number][]; top: number }
  const colsAll: Col[] = [];
  for (const side of [-1, 1] as const) {
    // houses: runs of bays of one height
    let house = 0, left = 0;
    for (let b = 0; b < CANYON.bays; b++) {
      if (left-- <= 0) { house = Math.round(r.range(15, 21)) * ST; left = r.int(1, 3); }
      const z0 = CANYON.z0 + b * BAY_W, z1 = z0 + BAY_W;
      for (let c = 0; c < cols; c++) {
        const x0 = side * (CANYON.half + c * dx), x1 = side * (CANYON.half + (c + 1) * dx), xa = Math.min(x0, x1), xb = Math.max(x0, x1);
        const top = house + (c > 1 ? Math.round(r.range(0, 4)) * ST : 0);
        let spans: [number, number][] = [[0, top]];
        for (const s of SHAFTS) {
          const cut = beam(s, xa, xb, z0, z1);
          if (!cut) continue;
          const lo = Math.floor(cut[0] / ST) * ST, hi = s.roofed ? Math.ceil(cut[1] / ST) * ST : Infinity;
          spans = spans.flatMap(([a, e]): [number, number][] => [[a, Math.min(e, lo)], [Math.max(a, hi), e]]).filter(([a, e]) => e - a > 0.5) as [number, number][];
        }
        for (const [a, e] of spans) box(xa, a, z0, xb, e, z1, c === 0 ? 0x6f6c66 : 0x5c5a55);
        colsAll.push({ side, bay: b, row: c, spans, top });
      }
    }
  }
  // the street's two ends: more city, with the street going on through a gate in it
  for (const [z0, z1] of [[CANYON.z0 - 16, CANYON.z0], [CANYON.z1 + 6, CANYON.z1 + 12]]) {
    box(-CANYON.half, 9.6, z0, CANYON.half, 16 * ST, z1, 0x5c5a55);
  }
  box(-CANYON.half - CANYON.deep, 0, CANYON.z0 - 16, -CANYON.half, 19 * ST, CANYON.z0, 0x5c5a55);
  box(CANYON.half, 0, CANYON.z0 - 16, CANYON.half + CANYON.deep, 17 * ST, CANYON.z0, 0x5c5a55);
  // decks over the street, at three heights
  const decks: [number, number, number][] = [[2.4, 3 * ST, 3.2], [-10.4, 6 * ST, 2.6], [12.6, 9 * ST, 2.2], [-3.6, 12 * ST, 2.4]];
  for (const [z, y, w] of decks) {
    box(-CANYON.half, y - 0.45, z - w / 2, CANYON.half, y, z + w / 2, 0x77746c);
    for (const s of [-1, 1]) box(-CANYON.half, y, z + s * (w / 2) - 0.06, CANYON.half, y + 1.05, z + s * (w / 2) + 0.06, 0x4a2a20, S.paintedMetal);
  }

  // ---- the street's faces, a bay column at a time: what stands of each ----
  if (o.dress) {
    const detail = (): number => 3;
    for (const c of colsAll) {
      if (c.row !== 0) continue;
      for (const [a, e] of c.spans) {
        const floors = Math.round((e - a) / ST);
        if (floors < 1) continue;
        const z0 = CANYON.z0 + c.bay * BAY_W;
        // (the west wall faces +x and is given from its south end; the east one faces -x, from its north end)
        dressFacade(look, chunk, c.side < 0
          ? { x: -CANYON.half, y: a, z: z0 + BAY_W, yaw: Math.PI / 2, bays: 1, floors, seed: 300 + c.bay, shops: a === 0, detail, signs: a === 0 ? 2 : 0 }
          : { x: CANYON.half, y: a, z: z0, yaw: -Math.PI / 2, bays: 1, floors, seed: 500 + c.bay, shops: a === 0, detail, signs: a === 0 ? 2 : 0 });
      }
    }
    // what hangs across
    for (let i = 0; i < 7; i++) cableSpan(chunk, V3(-CANYON.half, r.range(7, 30), r.range(CANYON.z0, CANYON.z1)), V3(CANYON.half, r.range(7, 30), r.range(CANYON.z0, CANYON.z1)), 40 + i);
    lanternString(look, chunk, V3(-CANYON.half, 5.4, 15), V3(CANYON.half, 5.8, 9), 7, 0.9, 3);
    lanternString(look, chunk, V3(-CANYON.half, 5.2, -4), V3(CANYON.half, 5.6, -13), 8, 1.0, 5, 'bulb');
    // lamps of the street itself: one under each deck, a strip at each gate
    for (const [z, y] of decks) look.lamp({ x: 0, y: y - 0.7, z, r: 1, g: 0.8, b: 0.55, power: 16, radius: 11 });
    for (const z of [CANYON.z0 + 0.6, CANYON.z1 + 5.4]) look.lamp({ x: 0, y: 8.6, z, r: 0.7, g: 0.9, b: 1, power: 22, radius: 13 });
  }
  void Geo; void xform;

  const built = chunk.build();
  group.add(built);
  scene.add(group);

  // ---- the day: a sun with a shadow, the sky's fill; the far shadow drawn once over the whole stand ----
  const sunLight = new THREE.DirectionalLight(0xfff0dd, 3), fill = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.setScalar(o.shadowMap);
  Object.assign(sunLight.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 330 });
  sunLight.shadow.camera.updateProjectionMatrix();
  sunLight.shadow.bias = -0.0003; sunLight.shadow.normalBias = 0.06;
  scene.add(sunLight, sunLight.target, fill);
  const blocks: THREE.Mesh[] = [];
  group.traverse((ob) => {
    const m = ob as THREE.Mesh;
    if (!m.isMesh) return;
    m.receiveShadow = true;
    if (m.castShadow) { blocks.push(m); if (phone) m.castShadow = false; else m.layers.enable(SHADOW); }
  });
  if (!phone) sunLight.shadow.camera.layers.set(SHADOW);
  scene.fog = null; scene.background = null;
  look.lamps.daylight = { dir: sun.clone(), color: [DAY.sunPower * DAY.ground[0], DAY.sunPower * DAY.ground[1], DAY.sunPower * DAY.ground[2]].map((v) => v / DAY.sunPower) as [number, number, number], k: o.sun, left: DAY.lampsLeft };
  // (the old night's own sky opening has no part here: the sky is the field's)
  look.lamps.opening.gain.value = 0;
  const sunFrom = new THREE.Vector3(), rig: LightRig = { day: look.day, sun: sunLight, fill, sunFrom, scene, post: null, envIntensity: look.envIntensity, phone };
  const mid = new THREE.Vector3(0, 30, 0);
  look.day.hold(mid, 60, -2);
  look.day.far(look.renderer, mid, blocks);
  let eased = -1;
  return {
    group, boxes, shafts: SHAFTS, rig,
    update(_time, eye) {
      rig.post = look.post ?? null;
      applyLight(rig, eye.y, 0, 1, o.sun);
      sunLight.target.position.set(eye.x, Math.max(0, eye.y - 1.6), eye.z);
      sunLight.position.copy(sunLight.target.position).add(sunFrom);
      sunLight.target.updateMatrixWorld();
      // the exposure by how much sky the eye stands under: wide in the deep, shut down in the open
      const open = look.lamps.skyAtPoint(eye.x, eye.y, eye.z), want = Math.min(1, Math.max(0, (open - 0.03) / 0.5));
      eased = eased < 0 ? want : eased + (want - eased) * 0.05;
      if (look.post) (look.post.exposure as { value: number }).value = 1.18 + (1.18 * (1 - eased) * 0 + (1.05 + (DAY.exposure - 1.05) * eased) - 1.18) * o.sun;
    },
  };
}

export type { KitChunk };
