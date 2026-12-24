// The ward at night (missions/m11-m15.md, M14, part 2): twenty beds in two rows with their lamps turned down, a breathing machine between every two, and a door
// at the far end. The room and its going-without-a-sound are trail.ts; here it is built, and drawn. The beds stand on blocks of wood, as they do where floors
// are washed with a hose: that is why a man fits under them.
//
// What one plays by is in the picture and in the ear at once: every machine has a lamp that is green on the click, the air's glass pipe along both walls swells
// with the breath, and every noise he makes is a ring on the floor, grey when the click was over it, red when somebody may hear it.
//
// Metres, y up. He comes from +z, by a high window on to the linen gallery, and goes to -z.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Place } from '../../core/place';
import { CREW } from '../../foes/clips/crew';
import type { GangRole } from '../../hero/gang';
import type { HeroState } from '../../hero/state';
import { swell } from '../../kit/breath';
import { Crowd } from '../../kit/crowd';
import { Many } from '../../kit/hazard-view';
import { HUSH } from '../../kit/hush';
import { BELLOWS, openWhiteWards } from '../../look/catalogue/white-wards';
import { Green } from '../../look/green/green';
import { M } from '../../metrics';
import type { Lamp } from '../../zone/stories/inside';
import { once } from '../m2/talks';
import { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import { Standing, shot } from '../standing';
import { DROPS, Trail, WARD } from './trail';
import { cityOf, WARD_AT } from './where';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, y: number, z: number, facing = Math.PI): Mark => ({ at: V(x, y, z), facing });
/** the ceiling; how high the beds are blocked up; a mattress' top; where a head lies, from the middle of its bed towards the wall; where the machines stand */
const NIGHT = { high: 4.7, block: 0.3, top: 0.98, head: 0.72, machine: 4.12, pipe: 1.52 } as const, noise = (i: number, k = 0): number => { const a = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return a - Math.floor(a); };
const TILE: Paint = { scan: 'tile-white', tint: [0.95, 1, 0.97], wet: 0.5, grime: 0.35 }, JADE: Paint = { scan: 'tile-white', tint: [0.42, 0.72, 0.6], wet: 0.5, grime: 0.4 }, STEEL: Paint = { scan: 'plain', tint: [0.5, 0.54, 0.56], metal: 1, wet: 0.55 }, CREAM: Paint = { scan: 'plain', tint: [0.72, 0.74, 0.68], wet: 0.4, grime: 0.4 };
/** one machine in every second gap between two beds, and at both ends: between the rows' beds, front to the aisle */
const MACHINES: readonly Vec[] = WARD.beds.map((b) => V(Math.sign(b.x) * NIGHT.machine, 0, b.z - 1.075));

/** the five tubes over the aisle (z), how high their light hangs, and how strong each is: turned down, and with the power back */
const TUBES = { z: [0, 1, 2, 3, 4].map((i) => -2.6 - i * 5.2), y: NIGHT.high - 0.9, night: { colour: [0.56, 0.84, 0.86], power: 8 }, lit: { colour: [0.86, 1, 0.94], power: 90 } } as const;
export const MARKS: Readonly<Record<string, Mark>> = { start: mark(-3, WARD.sill, 2.8) };
/** what stands still in it; what gives light, whoever breathes and whoever lies there comes with `ward` */
export function still(s: Set4): void {
  const { shape } = s, { hx, near, far, sill } = WARD, H = NIGHT.high;
  s.floor(-hx, hx, 0, far - 2.4, near, { ...TILE, tint: [0.55, 0.62, 0.6], wet: 0.75, grime: 0.5 }); s.box(-hx, hx, H, H + 0.3, far - 2.6, near, P.plaster, { clear: true });
  const wall = (x0: number, x1: number, z0: number, z1: number): void => { s.box(x0, x1, 0, 1.35, z0, z1, JADE); s.box(x0, x1, 1.35, 1.41, z0, z1, { ...JADE, tint: [0.1, 0.2, 0.17] }); s.box(x0, x1, 1.41, H, z0, z1, TILE); };
  wall(-hx - 0.3, -hx, far - 0.3, near + 0.3); wall(hx, hx + 0.3, far - 0.3, near + 0.3); wall(-hx, -1.05, far - 0.3, far); wall(1.05, hx, far - 0.3, far); s.box(-1.05, 1.05, 2.3, H, far - 0.3, far, TILE); wall(-hx, hx, near, near + 0.3);
  // the way out: a piece of the corridor, with its own cold light. Nobody goes that way before the hound has gone
  for (const k of [-1, 1]) s.box(k * 1.05 - 0.1, k * 1.05 + 0.1, 0, H, far - 2.4, far - 0.3, JADE); s.box(-1.05, 1.05, 0, H, far - 2.6, far - 2.4, TILE); shape.tube([[-0.5, 3.1, far - 1.5], [0.5, 3.1, far - 1.5]], 0.022, { scan: 'plain', tint: [0.8, 0.96, 0.9], glow: 0.8 }, 10, true);
  // the linen gallery he comes in on: a floor on a tiled wall, open to the ward; shelves of sheets, and the window
  s.box(-hx, -1.6, 0, sill, 1.6, near, JADE, { tone: 'floor', top: { ...TILE, tint: [0.55, 0.62, 0.6], grime: 0.5 } }); shape.box([-hx, sill - 0.1, 1.54], [-1.54, sill + 0.02, 1.6], STEEL, { bevel: 0.01 }); shape.box([-1.6, sill - 0.1, 1.54], [-1.54, sill + 0.02, near], STEEL, { bevel: 0.01 });
  shape.box([-4.1, sill + 0.55, near - 0.04], [-2.3, 4.2, near], { scan: 'plain', tint: [0.2, 0.34, 0.5], glow: 0.16 }); for (const x of [-4.13, -3.2, -2.27]) shape.box([x - 0.035, sill + 0.5, near - 0.09], [x + 0.035, 4.25, near - 0.02], CREAM); for (const y of [sill + 0.52, 3.3, 4.22]) shape.box([-4.16, y - 0.03, near - 0.09], [-2.24, y + 0.03, near - 0.02], CREAM);
  // the air: two pipes along the ward are drawn by whoever breathes; the brass that holds them is here. Between the beds hooks for charts
  for (const side of [-1, 1]) for (let z = 0; z > far + 0.5; z -= 1.5) shape.tube([[side * (hx - 0.05) - 0.02, NIGHT.pipe, z], [side * (hx - 0.05) + 0.02, NIGHT.pipe, z]], 0.026, P.brass, 10, true);
  // the lamps are turned down: one weak bulb over the aisle every five metres, and the tubes under the ceiling are out
  for (const z of TUBES.z) shape.box([-0.7, H - 0.09, z - 0.08], [0.7, H, z + 0.08], CREAM);
  // the blocks under the beds' feet
  for (const b of WARD.beds) for (const x of [-0.98, 0.98]) for (const z of [-0.4, 0.4]) shape.box([b.x + x - 0.07, 0, b.z + z - 0.07], [b.x + x + 0.07, NIGHT.block + 0.01, b.z + z + 0.07], { ...P.wood, tint: [0.8, 0.62, 0.45] }, { bevel: 0.012 });
  for (const m of MACHINES) s.box(m.x - 0.34, m.x + 0.34, 0, 1.2, m.z - 0.36, m.z + 0.36, STEEL, { unseen: true, clear: true });
  s.box(1.2, 4.5, 0, 1, 4.4, 5.4, STEEL, { unseen: true, clear: true });
}
export async function things(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  const { sill } = WARD, props = await openWhiteWards(), g = new Green(), put = (name: Parameters<typeof props.put>[1], x: number, y: number, z: number, turn: number): void => g.at([x, y, z], turn, () => props.put(g, name));
  for (const b of WARD.beds) put('ward-bed', b.x, NIGHT.block, b.z, b.x < 0 ? 0 : 180); for (const m of MACHINES) put('breath-machine', m.x, 0, m.z, m.x < 0 ? 90 : -90);
  for (const i of [1, 6, 11, 16]) put('drip-stand', WARD.beds[i].x * 1.22, 0, WARD.beds[i].z + 0.72, i * 50);
  put('laundry-bin', 1.7, 0, 4.9, 8); put('laundry-bin', 2.4, 0, 4.95, -12); put('ward-trolley', 3.4, 0, 6.6, 84); put('wheelchair', 0.6, 0, 7.6, 160); put('laundry-bin', -4.2, sill, 6.2, 90); put('folded-sheets', -4.25, sill, 4.7, 90); put('folded-sheets', -4.2, sill + 0.26, 4.72, 84); put('folded-sheets', -4.25, sill, 4.2, 95); put('cloth-screen', 3.4, 0, 2.1, 8);
  const all = props.mesh(g); all.frustumCulled = false; const b = new Green(); for (const m of MACHINES) b.at([m.x, 0, m.z], m.x < 0 ? 90 : -90, () => b.at([BELLOWS[0], 0, BELLOWS[2]], 0, () => props.put(b, 'breath-bellows')));
  const bellows = props.mesh(b); bellows.name = 'the bellows of the ward'; bellows.position.y = BELLOWS[1]; bellows.frustumCulled = false; return [all, bellows];
}

/** the drop beside the last bed that her slipper goes on */ const LAST = DROPS.reduce((a, b) => (Math.hypot(b.x - WARD.drop.x, b.z - WARD.drop.z) < Math.hypot(a.x - WARD.drop.x, a.z - WARD.drop.z) ? b : a));
const HAIR = [0.014, 0.012, 0.012] as const, GOWN = [0.42, 0.5, 0.5] as const;
/** the old woman in the last bed: she lies the other way round from everybody, so as to see who comes */
const OLD: GangRole = { seed: 1477, params: { sex: 1, age: 81, height: 1.5, build: -0.4, muscle: 0.05, skin: 0.44 }, outfit: { coat: { col: [...GOWN], trim: [...GOWN], hem: 0.7, flare: 0, sleeve: 0.7, sash: null, belt: null }, trousers: [...GOWN], boots: { col: [0.4, 0.26, 0.18], top: 1.96, sole: 0.002 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: [0.42, 0.42, 0.4], style: 'bun' }, held: null } };
const LINEN = [0x5f8f83, 0x8fa39b, 0x54786f, 0xa9b0a4], SKINS = [0xb98a68, 0xa87a58, 0xc39a7a, 0x9a6c4c];

/** Everybody in the ward and everything that breathes. Made once, before anybody sees it; the trail that is being played is hung in */
class Ward implements Extra {
  trail: Trail | null = null; private readonly guards: Standing[]; private readonly old: Standing; private readonly bed = new THREE.Group(); private readonly back = new THREE.Matrix4(); private readonly hound = new Crowd(['hound']);
  private readonly beams: { cone: THREE.Mesh; lamp: THREE.Mesh }[]; /** the power is back, and every tube is on */ lit = false; private readonly tubes = new THREE.MeshBasicNodeMaterial(); private readonly lamps: Many; private readonly rings: Many; private readonly live: { at: Vec; far: number; covered: boolean; t: number }[] = []; private readonly air: THREE.MeshStandardNodeMaterial; private readonly covers: THREE.Object3D[] = []; private readonly shoe: THREE.Group; private readonly group = new THREE.Group(); private readonly bellows: THREE.Object3D | null;
  /** what the green lamps of the machines throw on the floor there, a little more than they would: the one free lamp of the city (Inside.lamp) */ readonly low = { at: { x: WARD.drop.x + 0.75, y: 0.85, z: WARD.drop.z + 0.75 }, power: 0, reach: 3.4 }; /** s since the last click, of whatever breathes here */ t = 0; /** a talk: the same small light stands there, beside the lens, for a face under lamps that only hang over it */ lights: Vec | null = null; private readonly m = new THREE.Matrix4(); private readonly c = new THREE.Color(); private readonly laid: number[] = [];
  constructor(private readonly game: Game) {
    const { group } = this, std = (color: number, roughness: number, more: object = {}): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color, roughness, ...more }); game.scene.add(group); this.bellows = game.scene.getObjectByName('the bellows of the ward') ?? null;
    // ---- who lies here: a cover over each, a head on the pillow, and a hand that lies open on top, waiting to be looked at
    const cover = covered(), head = new THREE.SphereGeometry(0.098, 20, 14).scale(1.12, 0.92, 0.86), hair = new THREE.SphereGeometry(0.106, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.62).rotateZ(Math.PI / 2.6).scale(1.08, 0.94, 0.9), arm = new THREE.CapsuleGeometry(0.034, 0.24, 5, 10).rotateZ(Math.PI / 2), palm = new THREE.SphereGeometry(0.05, 12, 8).scale(1.2, 0.36, 0.8), finger = new THREE.CapsuleGeometry(0.0095, 0.052, 3, 6).rotateZ(Math.PI / 2 - 0.35);
    const beds = WARD.beds.filter((b) => !(b.x === WARD.last.x && b.z === WARD.last.z)), many = (g: THREE.BufferGeometry, mat: THREE.Material, per = 1): Many => { const o = new Many(g, mat, (beds.length + 1) * per, true); group.add(o.mesh); o.begin(); return o; };
    const covers = many(cover, std(0xffffff, 0.95, { side: THREE.DoubleSide })), skin = std(0xffffff, 0.62), heads = many(head, skin), hairs = many(hair, std(0xffffff, 0.8)), arms = many(arm, skin), palms = many(palm, skin), fingers = many(finger, skin, 4), at = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), c = this.c;
    const put = (to: Many, base: THREE.Matrix4, x: number, y: number, z: number, turn: number, colour: THREE.Color): void => to.add(at.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, turn, 0)), one).premultiply(base), colour);
    beds.forEach((b, i) => {
      // (each from its own bed's middle, head to the wall at -x)
      const base = new THREE.Matrix4().makeRotationY(b.x < 0 ? 0 : Math.PI).setPosition(b.x, NIGHT.top, b.z), dz = (noise(i, 1) - 0.5) * 0.12, tone = new THREE.Color(SKINS[i % 4]), side = i % 3 ? 1 : -1; put(covers, base, 0.24, 0, 0, 0, c.set(LINEN[Math.floor(noise(i, 2) * 4)]));
      put(heads, base, -NIGHT.head, 0.155, dz, 0, tone); put(hairs, base, -NIGHT.head - 0.02, 0.165, dz, 0, c.setScalar(noise(i, 3) < 0.4 ? 0.36 : 0.02)); put(arms, base, -0.1, 0.24, side * 0.2, side * 0.3, tone); const hx = 0.1, hz = side * 0.14, y = 0.268; put(palms, base, hx, y, hz, 0, tone); for (let k = 0; k < 4; k++) put(fingers, base, hx + 0.078 - Math.abs(k - 1.5) * 0.006, y + 0.012, hz + (k - 1.5) * 0.021, (k - 1.5) * -0.1, tone);
    }); for (const m of [covers, heads, hairs, arms, palms, fingers]) m.end();
    // ---- she herself, laid down whole, with her cover up to her chest
    const { last } = WARD; this.bed.matrixAutoUpdate = false; this.bed.matrix.makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)).setPosition(last.x - 0.62, NIGHT.top + 0.12, last.z - 0.06); this.back.copy(this.bed.matrix).invert(); group.add(this.bed); this.old = new Standing(this.bed, OLD, { x: 0, z: 0, facing: 0 });
    const hers = new THREE.Mesh(cover, std(0x7d5f63, 0.95, { side: THREE.DoubleSide })); hers.position.set(last.x - 0.3, NIGHT.top, last.z); hers.rotation.y = Math.PI; hers.castShadow = hers.receiveShadow = true; group.add(hers); this.covers.push(hers);
    // ---- the drops, each with a smaller one beside it, and her slipper
    const red = std(0x7c0707, 0.14, { emissive: 0x3a0202, emissiveIntensity: 0.55 }), drop = new THREE.InstancedMesh(new THREE.CircleGeometry(0.055, 22).rotateX(-Math.PI / 2), red, DROPS.length * 2); DROPS.forEach((d, i) => { const k = 0.8 + 0.5 * noise(i, 5); drop.setMatrixAt(i * 2, at.makeScale(k, 1, k * (0.8 + 0.3 * noise(i, 6))).setPosition(d.x, 0.006, d.z)); const a = noise(i, 7) * 6; drop.setMatrixAt(i * 2 + 1, at.makeScale(0.32, 1, 0.32).setPosition(d.x + Math.cos(a) * 0.115, 0.006, d.z + Math.sin(a) * 0.115)); }); drop.receiveShadow = true; drop.frustumCulled = false; group.add(drop);
    this.shoe = slipper(); group.add(this.shoe);
    // ---- somebody has let a tray of glasses fall, right across the aisle and under the beds
    { const n = 90, { x, z, hx, hz } = WARD.glass, shard = new THREE.TetrahedronGeometry(0.045).scale(1, 0.12, 0.6), bits = new THREE.InstancedMesh(shard, std(0xdff3f0, 0.04, { metalness: 0.1, emissive: 0x9fd8d0, emissiveIntensity: 0.1 }), n); for (let i = 0; i < n; i++) { const k = 0.45 + noise(i, 11) * 1.1; bits.setMatrixAt(i, at.compose(new THREE.Vector3(x + (noise(i, 8) * 2 - 1) * hx * 0.96, 0.008, z + (noise(i, 9) * 2 - 1) * hz), q.setFromEuler(e.set(0.12 * noise(i, 12), noise(i, 10) * 6.3, 0)), one.clone().multiplyScalar(k))); } bits.frustumCulled = false; bits.receiveShadow = true; group.add(bits); const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.022, 32), std(0x8c9698, 0.35, { metalness: 0.9 })); tray.position.set(0.55, 0.013, z + 0.2); tray.receiveShadow = true; group.add(tray); }
    for (const z of TUBES.z) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.24, 10).rotateZ(Math.PI / 2), this.tubes); o.position.set(0, NIGHT.high - 0.115, z); group.add(o); }
    // ---- the air's pipe along both walls, and the small lamps of the machines
    this.air = std(0x0f3a2c, 0.2, { emissive: 0x3dffa6, emissiveIntensity: 0.1 }); for (const k of [-1, 1]) { const long = -WARD.far, p = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, long, 10).rotateX(Math.PI / 2), this.air); p.position.set(k * (WARD.hx - 0.05), NIGHT.pipe, WARD.far + long / 2); group.add(p); }
    this.lamps = new Many(new THREE.SphereGeometry(0.028, 12, 8), new THREE.MeshBasicNodeMaterial(), MACHINES.length); this.rings = new Many(new THREE.RingGeometry(0.965, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 24); group.add(this.lamps.mesh, this.rings.mesh, this.hound.group);
    // ---- two guards and the hound's man, in the company's own clothes, each with a lamp
    this.guards = [CREW[0], CREW[3] ?? CREW[1], CREW[2]].map((r, i) => new Standing(game.scene, { ...r, seed: r.seed + 900 + i }, { x: 0, z: WARD.far - 1.5, facing: 0 }, { holds: false })); for (const g of this.guards) game.light.edge?.on(g.body.group);
    this.beams = this.guards.map(() => { const cone = beam(), lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.027, 0.19, 14).rotateX(Math.PI / 2), std(0x1b1d1f, 0.4, { metalness: 0.7 })); group.add(cone, lamp); return { cone, lamp }; });
    game.extras.add(this);
  }
  /** The four lamps that burn in here, seen from there (Inside.burns): the tubes nearest to whoever looks, and by night, instead of two of them, what the guards' lamps throw before them */
  burns(eye: Vec): Lamp[] {
    const { lit, trail: w } = this, by = lit ? TUBES.lit : TUBES.night, near = (q: { z: number }): number => Math.abs(q.z - eye.z), carried = lit || !w ? [] : w.hush.watches.filter((o) => o.up && (o !== w.man || w.hound.st !== 'away')).sort((a, b) => near(a.pos) - near(b.pos)).slice(0, 2);
    const { lights: f } = this, face = f ? [{ at: [f.x, f.y, f.z] as const, colour: [1, 0.95, 0.88] as const, power: 9 }] : [];
    return [...face, ...TUBES.z.map((z) => ({ z })).sort((a, b) => near(a) - near(b)).slice(0, 4 - carried.length - face.length).map(({ z }) => ({ at: [0, TUBES.y, z] as const, ...by })), ...carried.map(({ pos: p, facing: f }) => ({ at: [p.x + Math.sin(f) * 2.4, p.y + 0.95, p.z + Math.cos(f) * 2.4] as const, colour: [1, 0.86, 0.66] as const, power: 7 }))];
  }
  /** a new night: everybody is where he begins */
  plays(trail: Trail | null): void { this.trail = trail; this.live.length = 0; this.laid.length = 0; if (trail) trail.hush.onEvent((e) => { if (e.type === 'noise') this.live.push({ at: e.at, far: e.far, covered: e.covered, t: 0 }); }); }
  /** (in the game's time, not the picture's: the squeezes are counted by it) */ tick(dt: number): void { const { trail: w } = this; this.t = w ? w.hush.t : (this.t + dt) % HUSH.every; }
  draw(dt: number): void {
    const { trail: w, m, c } = this; const k = swell(this.t), click = w ? w.hush.click : this.t < 0.2;
    if (this.lit) this.tubes.color.setRGB(1.5, 1.75, 1.65); else this.tubes.color.setRGB(0.32, 0.5, 0.47);
    if (this.bellows) this.bellows.scale.y = 0.35 + 0.65 * k; this.air.emissiveIntensity = 0.05 + 0.75 * k * k;
    this.lamps.begin(); for (const a of MACHINES) this.lamps.add(m.makeScale(click ? 1.35 : 1, click ? 1.35 : 1, click ? 1.35 : 1).setPosition(a.x - Math.sign(a.x) * 0.31, 1.06, a.z + 0.2), click ? c.setRGB(0.15, 2.6, 0.8) : c.setRGB(0.03, 0.12, 0.2)); this.lamps.end();
    this.rings.begin(); for (let i = this.live.length - 1; i >= 0; i--) { const r = this.live[i]; if ((r.t += dt) > 0.8) { this.live.splice(i, 1); continue; } const u = r.t / 0.8, size = r.far * (1 - (1 - u) ** 2.2); this.rings.add(m.makeScale(size, 1, size).setPosition(r.at.x, Math.max(0, r.at.y) + 0.03, r.at.z), (r.covered || r.far < HUSH.walk ? c.setRGB(0.16, 0.22, 0.24) : c.setRGB(1.5, 0.22, 0.08)).multiplyScalar((1 - u) * (r.covered ? 0.6 : 1))); } this.rings.end();
    // her hand, down over the side of the bed, and the slipper under it: from beside the bed's foot on to the drop
    const s = w?.slipper ?? 0, ease = s * s * (3 - 2 * s), d = LAST, sx = d.x + 0.01, sz = d.z + 0.03 + 0.34 * (1 - ease); this.shoe.position.set(sx, 0.005, sz); this.shoe.rotation.y = 1.35 + 0.5 * (1 - ease); const st = this.old.st, on = w && w.hound.st !== 'away' ? 1 : 0, p = new THREE.Vector3(sx - 0.06, 0.24 + 0.16 * (1 - on), sz + 0.02).applyMatrix4(this.back);
    st.contact = { weight: Math.min(1, (st.contact?.weight ?? 0) + (on ? dt * 2.2 : -dt * 2.2)) }; if (st.contact.weight < 0) st.contact.weight = 0; if (st.contact.weight > 0) st.contact.right = { x: p.x, y: p.y, z: p.z, curl: 0.4 }; this.old.draw(dt);
    const { low } = this; Object.assign(low.at, this.lights ?? { x: WARD.drop.x + 0.75, y: 0.85, z: WARD.drop.z + 0.75 }); low.power += ((on && !this.lights ? 3.2 : 0) - low.power) * Math.min(1, dt * 3);
    if (!w) { this.hound.draw([], dt); for (const b of this.beams) b.cone.visible = b.lamp.visible = false; for (const g of this.guards) g.body.group.visible = false; return; }
    const h = w.hound, away = h.st === 'away'; this.hound.draw([{ x: h.pos.x, y: 0, z: h.pos.z, facing: h.facing, stance: h.st === 'stands' ? 'crouch' : 'ready', hidden: away }], dt);
    w.hush.watches.forEach((o, i) => {
      const g = this.guards[i], b = this.beams[i], hs = g.st, sn = Math.sin(o.facing), cs = Math.cos(o.facing), out = o === w.man && away; g.body.group.visible = true; g.pos.x = o.pos.x; g.pos.y = out ? -40 : o.pos.y; g.pos.z = o.pos.z; g.facing = o.facing; hs.vel.x = sn * o.speed; hs.vel.z = cs * o.speed;
      const right = { x: o.pos.x - cs * 0.24 + sn * 0.42, y: o.pos.y + 1.28, z: o.pos.z + sn * 0.24 + cs * 0.42, curl: 0.95 }; hs.mode = 'move'; hs.down = undefined; hs.contact = o.up ? { weight: 1, right } : { weight: 0 }; if (o.st === 'held') { hs.contact = { weight: 0 }; hs.dips = 0.55; } else hs.dips = 0;
      if (o.st === 'down' && !out) { this.laid[i] = (this.laid[i] ?? 0) + dt; hs.mode = 'down'; hs.down = { t: this.laid[i], crumples: true, lies: i % 3 } as HeroState['down']; } g.draw(dt);
      const lit = o.up; b.cone.visible = b.lamp.visible = lit; const y = right.y + 0.02; b.cone.position.set(right.x + sn * 0.12, y, right.z + cs * 0.12); b.cone.rotation.set(0.17, o.facing, 0, 'YXZ'); b.lamp.position.set(right.x, y, right.z); b.lamp.rotation.set(0.17, o.facing, 0, 'YXZ'); ((b.cone.material as THREE.MeshBasicNodeMaterial).color).setRGB(1, 0.85 - 0.6 * o.sure, 0.6 - 0.5 * o.sure);
    });
  }
  stop(): void { this.group.removeFromParent(); this.old.stop(); for (const g of this.guards) g.stop(); }
}
export const ward = once((game: Game) => new Ward(game));

/** A cover over somebody who lies on his back: 1.5 m along the bed (head at -x), over both edges, higher where the feet are */
function covered(): THREE.BufferGeometry {
  const nx = 30, nz = 20, g = new THREE.PlaneGeometry(1.5, 1.26, nx, nz).rotateX(-Math.PI / 2), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), side = Math.max(0, Math.abs(z) - 0.44), body = Math.max(0, 1 - (z / 0.27) ** 2), high = 0.2 - 0.05 * Math.min(1, Math.max(0, x + 0.1)) + 0.07 * Math.exp(-(((x - 0.6) / 0.1) ** 2)); p.setXYZ(i, x, 0.02 + (side ? -side * 1.5 : 0) + high * Math.sqrt(body) + 0.007 * Math.sin(x * 21 + z * 8) * Math.sin(z * 27), side ? Math.sign(z) * (0.445 + side * 0.14 + 0.01 * Math.sin(x * 17)) : z); }
  g.computeVertexNormals(); return g;
}
/** cloth, a rubber sole, a red flower on the toe: it is all she needs to hide a man. A low cap over the toes with a pale edge, an inner sole one sees down to the heel, and a rim round it: closed and high it was a cap */
function slipper(): THREE.Group {
  const g = new THREE.Group(), std = (color: number, more: object = {}): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color, roughness: 0.9, ...more }), cloth = std(0x6d1f2c, { side: THREE.DoubleSide }), rubber = std(0xb9ac8c), felt = std(0x8a7d68), sole = new THREE.Shape(); sole.moveTo(-0.125, 0).bezierCurveTo(-0.125, -0.05, -0.02, -0.032, 0.05, -0.048).bezierCurveTo(0.14, -0.048, 0.14, 0.048, 0.05, 0.048).bezierCurveTo(-0.02, 0.032, -0.125, 0.05, -0.125, 0);
  const flat = (k: number, deep: number, y: number, mat: THREE.Material): THREE.Mesh => { const o = new THREE.Mesh(new THREE.ExtrudeGeometry(sole, { depth: deep, bevelEnabled: false, curveSegments: 16 }).rotateX(-Math.PI / 2).scale(k, 1, k), mat); o.position.y = y; return o; };
  // the cap: half a dome, cut off slantwise behind the toes
  const cap = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), p = cap.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = Math.max(-0.12 + 0.5 * y, x); p.setXYZ(i, 0.034 + 0.082 * u, 0.012 + 0.036 * y * (1 - 0.25 * Math.max(0, u)), 0.047 * z); } cap.computeVertexNormals();
  const edge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-1, -0.75, -0.4, 0, 0.4, 0.75, 1].map((z) => { const y = Math.sqrt(Math.max(0, 1 - z * z)); return new THREE.Vector3(0.034 + 0.082 * (-0.12 + 0.5 * y), 0.013 + 0.036 * y, 0.047 * z); })), 24, 0.0032, 8), std(0xd9cba6)), rose = new THREE.Mesh(new THREE.TorusKnotGeometry(0.0095, 0.0045, 40, 6), std(0xe2b33c, { roughness: 0.7 })); rose.position.set(0.082, 0.047, 0); rose.rotation.x = Math.PI / 2;
  g.add(flat(1, 0.012, 0, rubber), flat(0.9, 0.003, 0.012, felt), new THREE.Mesh(cap, cloth), edge, rose); for (const o of g.children) o.castShadow = o.receiveShadow = true; return g;
}
/** light in the air: brightest at the lamp, and nothing a few metres on */
function beam(): THREE.Mesh {
  const far = HUSH.lamp * 0.6, g = new THREE.ConeGeometry(Math.tan(HUSH.half * 0.8) * far, far, 28, 8, true).translate(0, -far / 2, 0).rotateX(-Math.PI / 2), p = g.getAttribute('position'), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(0.1 * (1 - Math.min(1, Math.abs(p.getZ(i)) / far)) ** 2, i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return new THREE.Mesh(g, new THREE.MeshBasicNodeMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
}

/** who sees whom, asked in here and answered by the city's solids */
const seen = (game: Game): Place => { const { phys } = cityOf(game).fight.place, { at } = WARD_AT; return { phys: { cast: (x: number, y: number, z: number, ...way: [number, number, number, number]) => phys.cast(x + at.x, y + at.y, z + at.z, ...way) } } as unknown as Place; };
/** From the gallery to the last bed, on the click; found by a lamp or by the hound he begins again */
export const trail: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('start'); const w = ward(game), { hero } = game; w.lit = false;
  const t = new Trail(hero, seen(game), { on: (e) => { if (e.type === 'click') game.sound('xp_tick', { x: hero.pos.x, y: 1.4, z: hero.pos.z - 1 }); else if (e.type === 'noise' && e.what !== 'step') game.sound(e.what === 'glass' ? 'step_stone' : 'land', e.at); else if (e.type === 'slipper') game.sound('rustle', WARD.drop); else if (e.type === 'turns') game.sound('step_stone', e.watch.pos); } }); w.plays(t);
  let low = 0;
  return Object.assign({
    // (at the last bed the lens lies on the floor beside him, as he does: the drop, her slipper, and the hound's nose over it)
    lens(dt: number) { low = t.there && t.hound.st !== 'away' ? low + dt : 0; if (!low) return null; const { last, drop } = WARD, k = Math.min(1, low / 6); void last; return shot({ x: drop.x + 0.42 - 0.1 * k, y: 0.3, z: drop.z + 1.4 - 0.16 * k }, { x: drop.x + 0.02, y: 0.27, z: drop.z - 0.25 }, 50, game.camera.aspect); },
    hands: 'walk' as const, get prompt() { return t.offer; }, get shot() { return t.hush.under ? { boom: 0.8, rise: -0.35, most: { rise: 0 } } : { boom: 0.85 }; },
    tick(): 'on' | 'done' | 'lost' { t.tick(game.hand); return t.ended === 'done' ? 'done' : t.ended === 'failed' ? 'lost' : 'on'; },
    body(): HeroState | null {
      const { held, under } = t.hush; if (!held && !under) return null; const p = hero.pos, s = Math.sin(hero.facing), k = Math.cos(hero.facing), at = (side: number, on: number, y: number) => ({ x: held!.pos.x + side * k + on * s, y: held!.pos.y + y, z: held!.pos.z - side * s + on * k, curl: 0.7 });
      return { pos: { x: p.x, y: p.y - M.bodySkin, z: p.z }, facing: hero.facing, vel: { ...hero.vel }, grounded: true, mode: held ? 'move' : 'cower', armed: false, action: null, clip: null, blow: null, contact: held ? { weight: 1, left: at(0.16, -0.12, 1.12), right: at(-0.04, 0.12, 1.5), lean: 0.4 } : { weight: 0, stance: { x: p.x, z: p.z } } };
    },
    stop() { w.plays(null); hero.soft = null; hero.rooted = false; },
  }, { fight: { trail: t } });
};
