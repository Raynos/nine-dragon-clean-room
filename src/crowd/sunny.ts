// The people of the sunny street high up (row L14g asks for them): an old man with his bird, a woman under a sunshade, a man behind a cart,
// two children who run, sellers and buyers at the stalls in twos and threes, and a few on their way to the palace and back. Light clothes, hard shadows; no rain, no dark.
// Where they are comes from the street's own measures (src/look/stand/sunny.ts); this file draws nothing of the street.
import * as THREE from 'three/webgpu';
import { Rng } from '../core/rng';
import type { RGB } from '../town/clothes';
import type { StreetVoiceId } from '../town/lines';
import { mirrored } from '../town/figures';
import { setWet } from '../hero/materials';
import { length, Standing, stepping, Walking, type GorgePeople, type Lane, type Place } from './gorge';
import { Things } from './things';
import { CrowdView, type Live } from './view';
import { SUNNY_CART, SUNNY_COOK, SUNNY_FREE, SUNNY_HALF, SUNNY_STALLS } from '../look/stand/sunny';
import { SunShade, type Sunlit } from './sun-shade';
import { CARTER, COOK, OLD_MAN, sunDye, sunRoster } from './wardrobe';

const hex = (h: number): RGB => new THREE.Color(h).toArray() as RGB;
/** sunshades and bags */
const PALE = [0x9c7688, 0xb8b0a0, 0xb0706a, 0x7f9fa2, 0xb89a58].map(hex), WOVEN = [0xa07c48, 0x8a6a3c, 0xb99a62].map(hex);
const [CART_X, CART_Z] = SUNNY_CART.at, [COOK_X, COOK_Z] = SUNNY_COOK.at;
const SELLS = ['skewer', 'bun', 'skewer', 'bun', 'granny', 'skewer'] as const, WORKS = ['pot', 'fold', 'pot', 'talk', 'pot', 'listen'] as const;
const PLACES: readonly Place[] = [
  // behind the cart, which stands there
  { at: [CART_X + 0.08, CART_Z + 1.78], face: 180, who: 'porter', pose: 'push', body: CARTER, wears: [0xc6c2b8, 0xc6c2b8, 0x5c5346] },
  // the cook at her pots, and a seller behind each stall
  { at: [COOK_X, COOK_Z], face: 86, who: 'shop', body: COOK, pose: 'pot', wears: [0x93a08f, 0xb4b0a4, 0x4a4e54], look: SUNNY_COOK.pot },
  ...SUNNY_STALLS.map(([side, z], i): Place => ({ at: [side * (SUNNY_FREE + 1.1), z + (i % 3) * 0.2 - 0.2], face: -side * (88 + (i % 4) * 3), who: SELLS[i % SELLS.length], pose: WORKS[i % WORKS.length], ...(i === 1 && { wears: [0xbcb8ae, 0x6a8f9a, 0x6a6458] as const, look: [side * (SUNNY_FREE + 0.7), 0.9, z] as const }) })),
  { at: [1.75, -38.6], face: 150, who: 'shop', pose: 'talk' }, { at: [2.0, -39.3], face: -20, who: 'tiles', pose: 'listen' },
];
const BUYERS: readonly StreetVoiceId[] = ['shop', 'granny', 'tiles', 'porter', 'shop', 'granny', 'shop', 'tiles'];
/** who buys: two or three to a stall, shoulder to shoulder. One bends over what lies there, one has a word with them, and now and then a third looks on over their shoulders */
function buyers(rng: Rng): Place[] {
  return SUNNY_STALLS.flatMap(([side, z], i) => {
    const x = side * (SUNNY_FREE - 0.22 - rng.range(0, 0.06)), to = side * 90, who = (k: number): StreetVoiceId => BUYERS[(i * 3 + k) % BUYERS.length], own = [0xa07c48, 0x8a6a3c, 0xb99a62][i % 3];
    const bends: Place = { at: [x, z + 0.24], face: to + rng.range(-10, 10), who: who(0), pose: 'pot' };
    const says: Place = { at: [x - side * 0.12, z - 0.3], face: to + side * -38, who: who(1), pose: i % 2 ? 'talk' : 'bag', ...(i % 2 ? {} : { holds: ['bag'] as const, own }) };
    const waits: Place = { at: [x - side * 0.1, z + 0.76], face: to + rng.range(-5, 30) * side, who: who(2), pose: i % 3 ? 'listen' : 'fold' };
    // (beside the cart there is room for one)
    return i === 0 ? [{ ...bends, at: [side * (SUNNY_FREE - 0.12), z + 0.24] }] : i % 3 === 1 ? [bends, says] : [bends, says, waits];
  });
}
/** up on the right of the cart, round before the pavilion, and down on its left; all of them at one pace, so nobody walks into another */
const ROUND: Lane = { x: -0.075, way: -1, pace: 0.9, out: 0, share: 1, r: 1.075, near: 10, far: -39.5, slim: [-5.4, -8.4, 0.72] };

export interface SunnyOptions { /** only the three who stand near the lens */ near?: boolean; bodies?: number; walkers?: number; seed?: string; /** the sun: without it nobody throws a shadow */ sun?: Omit<Sunlit, 'area'> }
/** for a scene that has a sun of its own, which throws shadows */
export async function sunnyPeople(scene: THREE.Scene, camera: THREE.Camera, o: SunnyOptions = {}): Promise<GorgePeople> {
  const rng = new Rng(o.seed ?? 'sunny'), things = new Things(), bodies = o.bodies ?? 24;
  // (from the rail to the houses, and as far as anybody walks)
  const shade = o.sun ? new SunShade({ ...o.sun, area: [-SUNNY_HALF - 0.2, SUNNY_HALF + 0.2, -42, 8.5] }) : undefined;
  things.through.value = 0.5; mirrored.value = -1e6; setWet(0);
  const view = new CrowdView(scene, camera, { bodies, roster: sunRoster(24), most: 40, dye: sunDye, things, sun: shade });
  const { people, walkers } = sunnyCrowd(rng, o);
  await view.make();
  const step = stepping(people, walkers, SUNNY_FREE - 0.6);
  return { view, people, clear: shade ? [shade.material] : [], step, frame(dt, seconds, him) { step(dt, seconds, him); view.draw(dt, seconds, camera.position, people, null); } };
}
/** who is in the street, and nothing to see of them yet */
export function sunnyCrowd(rng: Rng, o: Pick<SunnyOptions, 'near' | 'walkers'> = {}): { people: Live[]; walkers: Walking[] } {
  const people: Live[] = [...PLACES, ...buyers(rng)].map((p, i) => new Standing(p, 700 + i * 13, 0)), walkers: Walking[] = [];
  const walk = (lane: Lane, seed: number, at: number, set: (w: Walking) => void): void => { const w = new Walking(rng, seed, lane, at); w.who.kind = undefined; w.pose = null; w.holds = []; set(w); walkers.push(w); };
  // The nearest, where the painted street has them (docs/look/noon/c-from-the-roof-walk.jpg), four seconds after the start (frame 240, the moment that is judged): the old man and his bird
  // come towards the lens on the left, and behind him she under her sunshade; a boy, a woman and a girl go up on the right
  const all = length(ROUND), by = 4 * ROUND.pace, up = (z: number): number => (ROUND.near! - z - by + all) % all, down = (z: number): number => all - Math.PI * ROUND.r! - ROUND.near! + z - by;
  walk(ROUND, 7001, down(4.8), (w) => { w.who.voice = 'porter'; w.body = OLD_MAN; w.pose = 'cage'; w.holds = ['cage']; w.wears = { coat: hex(0x8c8478), trim: hex(0x787064), legs: hex(0x454547) }; });
  walk(ROUND, 7002, down(1.5), (w) => { w.who.voice = 'granny'; w.pose = 'umbrella'; w.holds = ['umbrella']; w.own = PALE[0]; w.wears = { coat: hex(0x9a92a0), trim: hex(0x8d95a0), legs: hex(0x55565c) }; });
  for (const [i, z, beside, who, coat, trim, legs] of [[0, 0.1, -0.1, 'child', 0xc6c2b8, 0x8a9a86, 0x6a6e58], [1, 0.9, 0, undefined, 0xa89ca8, 0xc6c2b8, 0x55565c], [2, 1.46, -0.44, 'child', 0xc4a0a4, 0xc6c2b8, 0xb89a9e]] as const)
    walk(ROUND, 7010 + i, up(z), (w) => { w.who.voice = 'shop'; w.who.kind = who; w.beside = beside; w.wears = { coat: hex(coat), trim: hex(trim), legs: hex(legs) }; });
  // everybody else, from beyond the cart to beyond the cart; every other one has somebody at their side, half a step behind. Here and there a sunshade or a
  // white shirt: from afar the heads are one grey row without them
  const n = o.walkers ?? 14, first = up(-2.5), gap = (down(-3) - first) / n;
  for (let i = 0; i < n; i++) {
    const at = first + (i + 0.5 + rng.range(-0.2, 0.2)) * gap, k = rng.next(), shaded = i % 4 === 1, white = i % 4 === 3;
    walk(ROUND, 7100 + i, at, (w) => {
      w.own = shaded ? PALE[(i >> 2) % PALE.length] : WOVEN[rng.int(0, WOVEN.length - 1)];
      if (shaded) { w.pose = 'umbrella'; w.holds = ['umbrella']; } else if (k < 0.45) { w.pose = 'bag'; w.holds = ['bag']; } else if (k < 0.55) { w.pose = 'crate'; w.holds = ['crate']; } else if (k < 0.65) { w.pose = 'strap'; w.holds = ['pack']; }
      if (white) w.wears = { coat: hex(0xd6d2c6), trim: hex(0xb4b0a4), legs: hex(0x3c4048) };
    });
    if (i % 2 === 0) walk(ROUND, 7150 + i, at - 0.56, (w) => { w.beside = -0.44; if (i % 4 === 2) w.who.kind = 'child'; });
  }
  if (o.near) { people.splice(0, people.length, ...people.filter((p) => p.body === COOK)); walkers.length = 2; }
  people.push(...walkers);
  for (const w of walkers) w.step(0, 0);
  return { people, walkers };
}
