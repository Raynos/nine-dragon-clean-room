// The people of the sunny street high up (row L14g asks for them): an old man with his bird, a woman under a sunshade, a man behind a cart,
// two children who run, sellers and buyers at the stalls in twos and threes, and a few on their way to the palace and back. Light clothes, hard shadows; no rain, no dark.
// Where they are comes from the street's own measures (src/look/stand/sunny.ts); this file draws nothing of the street.
import * as THREE from 'three/webgpu';
import { Rng } from '../core/rng';
import type { RGB } from '../town/clothes';
import type { StreetVoiceId } from '../town/lines';
import { mirrored } from '../town/figures';
import { setWet } from '../hero/materials';
import { length, Standing, Walking, type GorgePeople, type Lane, type Place } from './gorge';
import { Things } from './things';
import { CrowdView, type Live } from './view';
import { SunShade, type Sunlit } from './sun-shade';
import { CARTER, COOK, OLD_MAN, sunDye, sunRoster } from './wardrobe';

const hex = (h: number): RGB => new THREE.Color(h).toArray() as RGB;
/** sunshades and bags */
const PALE = [0xd9c4dc, 0xe6dfcf, 0xd98f86, 0x9fc0c4, 0xe2c26a].map(hex), WOVEN = [0xa07c48, 0x8a6a3c, 0xb99a62].map(hex);
const PLACES: readonly Place[] = [
  // behind the cart, which stands there
  { at: [-0.72, -9.72], face: 180, who: 'porter', pose: 'push', body: CARTER, wears: [0xc6c2b8, 0xc6c2b8, 0x5c5346] },
  // cooks and sellers, each bent over their own
  { at: [3.45, 1.05], face: 86, who: 'shop', body: COOK, pose: 'pot', wears: [0x93a08f, 0xb4b0a4, 0x4a4e54], look: [4.4, 0.9, 1.1] },
  { at: [4.3, -9.9], face: -96, who: 'bun', pose: 'pot', wears: [0xbcb8ae, 0x6a8f9a, 0x6a6458], look: [3.9, 0.9, -9.9] },
  { at: [-4.3, -3.6], face: 92, who: 'skewer', pose: 'pot' }, { at: [-4.3, -8], face: 88, who: 'bun', pose: 'fold' }, { at: [-4.3, -12.4], face: 95, who: 'skewer', pose: 'talk' }, { at: [4.3, -14.6], face: -90, who: 'bun', pose: 'pot' }, { at: [4.3, -19], face: -88, who: 'skewer', pose: 'fold' }, { at: [-4.3, -17], face: 90, who: 'bun', pose: 'pot' },
  { at: [1.2, -39.5], face: 150, who: 'shop', pose: 'talk' }, { at: [0.3, -40.2], face: -20, who: 'tiles', pose: 'listen' },
];
/** the stalls: which side, how far up the street */
const STALLS: readonly (readonly [-1 | 1, number])[] = [[-1, -3.6], [1, -9.9], [-1, -8], [-1, -12.4], [1, -14.6], [-1, -17], [1, -19], [-1, -21.4], [1, -23.4], [-1, -26], [1, -27.8], [-1, -31], [1, -32.4]];
const BUYERS: readonly StreetVoiceId[] = ['shop', 'granny', 'tiles', 'porter', 'shop', 'granny', 'shop', 'tiles'];
/** who buys: two or three to a stall, close together. One bends over what lies there, one has a word with the next, and now and then a third waits with a bag */
function buyers(rng: Rng): Place[] {
  return STALLS.flatMap(([side, z], i) => {
    const x = side * (2.38 - rng.range(0, 0.1)), to = side * 90, who = (k: number): StreetVoiceId => BUYERS[(i * 3 + k) % BUYERS.length], own = [0xa07c48, 0x8a6a3c, 0xb99a62][i % 3];
    const bends: Place = { at: [x, z + 0.45], face: to + rng.range(-10, 10), who: who(0), pose: 'pot' };
    const says: Place = { at: [x - side * 0.15, z - 0.4], face: to + side * -38, who: who(1), pose: i % 2 ? 'talk' : 'bag', ...(i % 2 ? {} : { holds: ['bag'] as const, own }) };
    const waits: Place = { at: [x - side * 0.2, z + 1.2], face: to + rng.range(-25, 25), who: who(2), pose: i % 3 ? 'listen' : 'fold' };
    return i % 3 === 1 ? [bends, says] : [bends, says, waits];
  });
}
/** up one side of the cart and down the other */
const LANES: readonly Lane[] = [{ x: 0.75, way: -1, pace: 1.12, out: 0, share: 0.6, r: 0.42, near: -7.6, far: -37.5 }, { x: -0.85, way: -1, pace: 1.04, out: 0, share: 0.4, r: 0.36, near: -13.5, far: -37.5 }];

export interface SunnyOptions { /** only the three who stand near the lens */ near?: boolean; bodies?: number; walkers?: number; seed?: string; /** the sun: without it nobody throws a shadow */ sun?: Omit<Sunlit, 'area'> }
/** for a scene that has a sun of its own, which throws shadows */
export async function sunnyPeople(scene: THREE.Scene, camera: THREE.Camera, o: SunnyOptions = {}): Promise<GorgePeople> {
  const rng = new Rng(o.seed ?? 'sunny'), things = new Things(), bodies = o.bodies ?? 24;
  // (from the rail to the houses, and as far as anybody walks)
  const shade = o.sun ? new SunShade({ ...o.sun, area: [-5, 5.2, -42, 5.5] }) : undefined;
  mirrored.value = -1e6; setWet(0);
  const view = new CrowdView(scene, camera, { bodies, roster: sunRoster(24), most: 40, dye: sunDye, things, sun: shade });
  const people: Live[] = [...PLACES, ...buyers(rng)].map((p, i) => new Standing(p, 700 + i * 13, 0)), walkers: Walking[] = [];
  const walk = (lane: Lane, seed: number, at: number, set: (w: Walking) => void): void => { const w = new Walking(rng, seed, lane, at); w.who.kind = undefined; w.pose = null; w.holds = []; set(w); walkers.push(w); };
  // the old man and his bird come towards the lens on the sunny side; she keeps to the left under her sunshade; the children chase each other between them.
  // Each has a lane of their own, so nobody passes anybody nearer than 0.7 m. Where they start is where the picture wants them four seconds later: in the sun
  const his: Lane = { x: 2.2, way: 1, pace: 0.74, out: 0, share: 0, r: 0.35, near: 2, far: -4.6 }, hers: Lane = { ...his, x: -0.98, near: 2.6, far: -8 }, run: Lane = { x: 0.45, way: -1, pace: 2.15, out: 0, share: 0, r: 0.35, near: -1.5, far: -6 };
  walk(his, 7001, length(his) * 0.585, (w) => { w.who.voice = 'porter'; w.body = OLD_MAN; w.pose = 'cage'; w.holds = ['cage']; w.wears = { coat: hex(0xc0b8a6), trim: hex(0xa39a86), legs: hex(0x505254) }; });
  walk(hers, 7002, length(hers) * 0.474, (w) => { w.who.voice = 'granny'; w.pose = 'umbrella'; w.holds = ['umbrella']; w.own = PALE[0]; w.wears = { coat: hex(0xb6b4b4), trim: hex(0x8d95a0), legs: hex(0x55565c) }; });
  for (const [i, at] of [[0, 0.41], [1, 0.3]] as const) walk(run, 7010 + i, length(run) * at, (w) => { w.who.voice = 'shop'; w.who.kind = 'child'; w.wears = i ? { coat: hex(0x9fb2c4), trim: hex(0xc6c2b8), legs: hex(0x5c6470) } : { coat: hex(0xc6c2b8), trim: hex(0x8a9a86), legs: hex(0x6a6e58) }; });
  LANES.forEach((lane, l) => {
    const n = Math.round((o.walkers ?? 12) * lane.share), long = length(lane), gap = long / n;
    for (let i = 0; i < n; i++) walk(lane, 7100 + l * 100 + i, ((i + rng.range(-0.3, 0.3)) * gap + long) % long, (w) => {
      const k = rng.next(); w.own = k < 0.16 ? PALE[rng.int(0, PALE.length - 1)] : WOVEN[rng.int(0, WOVEN.length - 1)];
      if (k < 0.16) { w.pose = 'umbrella'; w.holds = ['umbrella']; } else if (k < 0.5) { w.pose = 'bag'; w.holds = ['bag']; } else if (k < 0.58) { w.pose = 'crate'; w.holds = ['crate']; } else if (k < 0.66) { w.pose = 'strap'; w.holds = ['pack']; }
      if (i % 8 === 5) { w.who.kind = 'child'; w.pose = null; w.holds = []; }
    });
  });
  if (o.near) { people.splice(0, people.length, ...people.filter((p) => p.pos.x === 3.45)); walkers.length = 2; }
  people.push(...walkers);
  for (const w of walkers) w.step(0, 0);
  await view.make();
  return { view, people, clear: shade ? [shade.material] : [], frame(dt, seconds) { for (const w of walkers) w.step(dt, seconds); view.draw(dt, seconds, camera.position, people, null); } };
}
