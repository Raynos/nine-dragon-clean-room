// The way up and the roof as mission 6 needs them, on the real theatre in the city (where.ts, ROOF_AT): a bamboo scaffold before its front, from the terrace to the roof, whose washing
// poles his hook takes hold of; and on the roof the brick doorway over the only stair, the tank house, the huts, and the platform the theatre lowers its gods on. What the plain
// city has in the middle of that roof is out meanwhile (CityGround.clears), and all of it is as it was as soon as the mission is over or he is far away.
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { Anchor } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import type { Solid } from '../../core/place';
import { block } from '../../kit/grey';
import { Ways } from '../../kit/ways';
import { type Paint, type Shape, type V3 } from '../../look/parts/shape';
import { roofThings } from '../../look/terrace/furnish';
import { cityNow } from '../../zone/city/now';
import type { Tools } from '../../zone/stories/story';
import { BLOCK, CLIMB, DECK, HOIST, POLE } from './ground';
import { waysOf } from './roof';
import { FLOORS, type Sign, signs } from './signs';
import { CLEARED, ROOF_AT } from './where';

const { down, front, side, back } = BLOCK, NAME = 'One More Cut';
const FLAT: Paint = { scan: 'concrete-plain', grime: 0.7 }, DARK: Paint = { scan: 'concrete-dark', grime: 0.9 }, IRON: Paint = { scan: 'metal-flaking', grime: 0.8 }, BRICK: Paint = { scan: 'tile-brown', tint: [1.1, 0.72, 0.58], grime: 0.8 }, WOOD: Paint = { scan: 'wood-planks', tint: [0.8, 0.6, 0.45], grime: 0.6 }, TIN: Paint = { scan: 'metal-sheet', tint: [0.9, 0.85, 0.75], grime: 0.9 }, TAR: Paint = { scan: 'concrete-stained', tint: [0.6, 0.58, 0.56], wet: 0.7, grime: 0.9 }, CANE: Paint = { scan: 'wood-planks', tint: [0.98, 0.78, 0.42], grime: 0.45 };
/** its uprights, along the wall; the last one stands on a beam over the red door's steps, for they are walked on. And how far out both rows are */
const POSTS = [[-5.25, down], [-1.55, down], [1.35, down], [5.05, -44]] as const, ROWS = [front + DECK.from + 0.05, front + DECK.to - 0.05] as const;
const lo = (b: Solid): V3 => [b.x - b.hx, b.y - b.hy, b.z - b.hz], hi = (b: Solid): V3 => [b.x + b.hx, b.y + b.hy, b.z + b.hz];
const dice = (a: number, b: number): number => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };

/** what is solid of it, in the roof's metres, and what it is made of */
export function pieces(): [Solid, Paint][] {
  const all: [Solid, Paint][] = [], put = (b: Solid, p: Paint): void => { all.push([b, p]); };
  // a low wall along the front with a gap where he comes over, and along the west side; the brick house over the stair with its doorway, the tank house, and the huts
  put(block(-side, -0.9, 0, 0.55, front - 0.25, front), FLAT); put(block(2.1, side, 0, 0.55, front - 0.25, front), FLAT); put(block(-side, -side + 0.25, 0, 0.55, back, front), FLAT);
  for (const [x0, x1] of [[-2.4, -0.75], [0.75, 2.4]] as const) put(block(x0, x1, 0, 2.9, -0.8, -0.3), BRICK); put(block(-0.75, 0.75, 2.3, 2.9, -0.8, -0.3), BRICK);
  put(block(-2.4, -2, 0, 2.9, -5, -0.8), BRICK); put(block(2, 2.4, 0, 2.9, -5, -0.8), BRICK); put(block(-2.4, 2.4, 0, 2.9, -5.4, -5), BRICK); put(block(-2.6, 2.6, 2.9, 3.1, -5.6, -0.1), FLAT);
  put(block(-7.6, -4.2, 0, 4.4, -5.6, -2.6), BRICK); for (const [x0, x1, z0, z1] of [[-11.6, -9.6, -3, 1], [10.2, 11.7, -4, 0.8], [5.2, 8.4, -5.6, -3]] as const) put(block(x0, x1, 0, 2.3, z0, z1), TIN);
  // the hoist's beam over the platform
  for (const x of [-1, 1]) put(block(HOIST.x + x * 1.25 - 0.08, HOIST.x + x * 1.25 + 0.08, 0, 2.9, HOIST.z - 0.08, HOIST.z + 0.08), WOOD); put(block(HOIST.x - 1.4, HOIST.x + 1.4, 2.9, 3.1, HOIST.z - 0.1, HOIST.z + 0.1), WOOD); put(block(HOIST.x - HOIST.half, HOIST.x + HOIST.half, 0, 0.12, HOIST.z - HOIST.half, HOIST.z + HOIST.half, 'floor'), WOOD);
  // the scaffold's boards, and the feet of its uprights
  for (const { x, y } of CLIMB.slice(0, -1)) put(block(x - 1.7, x + 1.7, y - 0.12, y, front + DECK.from, front + DECK.to, 'floor'), WOOD);
  for (const [x, foot] of POSTS) if (foot === down) for (const z of ROWS) put(block(x - 0.06, x + 0.06, down, down + 2.6, z - 0.06, z + 0.06), CANE);
  return all;
}
/** what his hook takes hold of, in the roof's metres */
export function irons(): Anchor[] {
  const out: Anchor[] = CLIMB.slice(0, -1).map(({ x, y }) => ({ id: `pole ${y}`, x, y: y + 1.5, z: front + POLE, land: { x, y, z: front + (DECK.from + DECK.to) / 2 } })), top = CLIMB.at(-1)!;
  return [...out, { id: 'roof edge', x: top.x, y: 1.1, z: front + 0.1, land: { x: top.x, y: 0, z: front - 1.1 } }];
}
/** all that is drawn of it in the street's own surfaces */
export function draws(s: Shape): void {
  for (const [b, p] of pieces()) if (p !== CANE) s.box(lo(b), hi(b), p);
  // tar over the whole roof: under the city's own hut nothing is drawn, and he saw the city far below between his feet
  s.box([-side, -0.4, back], [side, 0.008, front], TAR, { skip: 'y' });
  // bamboo: uprights in two rows, a rail every storey and a half, short ones across, and a long one aslant; bound where they meet
  const top = -0.35, x0 = POSTS[0][0] - 0.35, x1 = POSTS[3][0] + 0.35;
  for (const [i, [x, foot]] of POSTS.entries()) for (const [k, z] of ROWS.entries()) s.tube([[x, foot, z], [x + 0.05 * (dice(i, k) - 0.5), (foot + top) / 2, z + 0.03], [x, top, z]], 0.055, CANE, 7, true);
  for (let n = 0, y = down + 2.9; y < top; n++, y += 4.17) for (const [k, z] of ROWS.entries()) {
    const from = y < -44 ? x0 : x0, to = y < -44 ? POSTS[2][0] + 0.35 : x1, dz = k ? 0.09 : -0.09; s.tube([[from, y, z + dz], [to, y + 0.05 * (dice(n, k) - 0.5), z + dz]], 0.045, CANE, 6, true);
    for (const [x, foot] of POSTS) if (y >= foot) { s.box([x - 0.075, y - 0.05, z - 0.11], [x + 0.075, y + 0.05, z + 0.11], { scan: 'plain', tint: [0.06, 0.05, 0.045] }, { bevel: 0.02 }); if (!k) s.tube([[x + 0.1, y + 0.1, ROWS[0] - 0.4], [x + 0.1, y + 0.1, ROWS[1] + 0.35]], 0.04, CANE, 6, true); if (!k && n % 2) s.tube([[x + 0.1, y + 0.16, ROWS[0]], [x + 0.1, y + 0.16, front - 0.05]], 0.04, CANE, 6, true); }
  }
  for (const [a, b, y0, y1] of [[-5.25, 1.35, down + 0.4, -34], [1.35, -5.25, -34, -17.5], [-5.25, 5.05, -17.5, -1.2]] as const) s.tube([[a, y0, ROWS[1] + 0.16], [b, y1, ROWS[1] + 0.16]], 0.042, CANE, 6, true);
  // the washing poles, so that he sees where the hook goes
  for (const { x, y } of CLIMB.slice(0, -1)) {
    s.tube([[x - 1.6, y + 1.5, front + POLE], [x + 1.6, y + 1.5, front + POLE]], 0.035, WOOD, 7, true); for (const k of [-1.55, 1.55]) { s.box([x + k - 0.03, y, front + DECK.to - 0.15], [x + k + 0.03, y + 1.55, front + DECK.to - 0.05], IRON); s.box([x + k - 0.03, y + 1.47, front + DECK.to - 0.15], [x + k + 0.03, y + 1.53, front + POLE + 0.05], IRON); }
    s.box([x - 1.3, y + 0.75, front + POLE - 0.02], [x - 0.6, y + 1.48, front + POLE + 0.02], { scan: 'plain', tint: dice(x, y) > 0.5 ? [0.6, 0.12, 0.08] : [0.1, 0.22, 0.4] });
  }
  s.tube([[-0.8, 0.95, front - 0.1], [2, 0.95, front - 0.1]], 0.035, IRON, 7, true); for (const x of [-0.8, 2]) s.tube([[x, 0, front - 0.1], [x, 0.98, front - 0.1]], 0.035, IRON, 7, true);
  // the east side of the roof is gone: a broken edge behind a chain
  for (let i = 0; i < 9; i++) s.box([side - 0.5 - 0.7 * dice(i, 5), -0.3 - 0.3 * dice(i, 2), back + 1.55 * i], [side + 0.02, 0.012, back + 1.55 * i + 1.4], DARK); s.tube([[10.4, 1, 0.9], [11, 0.8, 2.4], [11.6, 1, 4]], 0.02, IRON, 5);
}
/** the numbers of the floors on boards at the scaffold, the notice by the doorway, and the paper over the crack at the seventh, torn all along */
function hangs(): Sign[] {
  const all: Sign[] = [{ name: 'notice', at: [1.5, 1.55, -0.285], size: [0.4, 0.6] }], seam = down + 6 * BLOCK.floor; for (const f of [7, 9, 12] as const) all.push({ name: 'floors', cell: FLOORS.indexOf(f), at: [-0.1, down + (f - 1) * BLOCK.floor + 1.45, ROWS[1] + 0.2], size: [0.67, 0.9] });
  for (let i = 0; i < 30; i++) all.push({ name: 'strips', cell: 1 + Math.floor(dice(i, 6) * 3), at: [-11.6 + i * 0.8 + 0.3 * dice(i, 1), seam + 0.05 * (dice(i, 2) - 0.5), front + 0.045], size: [0.22, 0.67] }); return all;
}
const half = ROOF_AT.out / 2, ROT = { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
/** and all that is solid of it, in the city */
export const solids = (): BoxCol[] => pieces().map(([b]) => ({ ...b, ...ROOF_AT.to(b.x, b.y, b.z), rot: ROT }));

/** `stands(true)`: it is there, seen and solid. `aboard`: he plays up there, and the city's border does not fetch him */
export class Top {
  private readonly own: THREE.Group; private readonly things = new THREE.Group(); private body: ReturnType<Game['fight']['phys']['addStatic']> | null = null; private was: Game['hero']['moreHooks'] | null = null; private readonly irons: Anchor[]; private readonly ways: Ways; private over = false; private made: Promise<void> | null = null;
  constructor(private readonly t: Tools, private readonly city: Game, /** the roof as the beats know it */ private readonly roof: Game) {
    this.own = t.props.add(draws, ROOF_AT.at, ROOF_AT.out); this.things.visible = false; this.things.position.copy(this.own.position); this.things.rotation.copy(this.own.rotation); city.scene.add(this.things);
    this.irons = irons().map((a) => ({ ...a, ...ROOF_AT.to(a.x, a.y, a.z), land: ROOF_AT.to(a.land.x, a.land.y, a.land.z) })); this.ways = new Ways(city.fight.phys); waysOf(roof, this.ways);
  }
  readies(): Promise<void> { return (this.made ??= (async () => { const all = [...await roofThings(), ...await signs(hangs())]; if (this.over) return; this.things.add(...all); })()); }
  get on(): boolean { return this.body !== null; }
  stands(yes: boolean): void {
    const { city: { hero, fight: { phys } }, irons: all } = this; if (yes === this.on || (yes && this.over)) return; this.own.visible = this.things.visible = yes; cityNow()?.clears(NAME, yes ? CLEARED : null);
    if (yes) { this.body = phys.addStatic(solids()); phys.refreshQueries(); const more = (this.was = hero.moreHooks); hero.moreHooks = (eye) => [...more(eye), ...all.filter((a) => Math.hypot(a.x - eye.x, a.y - eye.y, a.z - eye.z) < hero.hookReach)]; this.looks(); return; }
    phys.removeBody(this.body!); this.body = null; phys.refreshQueries(); hero.moreHooks = this.was!; this.was = null;
  }
  /** which ways there are on it for whoever fights up there: felt as it stands now, with him there */
  looks(): void { const all = [[-side, back], [side, back], [-side, front], [side, front]].map(([x, z]) => ROOF_AT.to(x! * 0.98, 0, z!)), of = (f: typeof Math.min, k: 'x' | 'z'): number => f(...all.map((p) => p[k])); this.ways.look({ min: { x: of(Math.min, 'x'), y: ROOF_AT.at.y - 0.6, z: of(Math.min, 'z') }, max: { x: of(Math.max, 'x'), y: ROOF_AT.at.y + 2.4, z: of(Math.max, 'z') } }); }
  stop(): void { this.over = true; this.stands(false); this.things.removeFromParent(); }
}
