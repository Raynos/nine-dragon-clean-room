// The long corridor (missions/m11-m15.md, M14, part 2): drops all down the middle, and the hound ahead of him and running. He can't catch it. So he shuts his
// left hand round his own blade: fresh blood, and nearer. Its head turns, and he takes it out through a window, on to the ledge that runs round the ring, where
// there is nobody asleep. The hound there is the city's own hound (src/foes/kinds/hound.ts). First the rules (Chase, no renderer), then the place, then the beat.
//
// It goes round the outside of the clinic tower (where.ts): `s` metres on from its first wall, `x` metres out from its middle; the windows and the ledge are outside, and past
// the ledge there is the city, for sixty floors. Chase and the beat reckon in the city's metres, what is drawn hangs round the tower's middle.
import * as THREE from 'three/webgpu';
import type { Beat, Mark, Playing } from '../../../pages/one/types';
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import { AT } from '../../districts/white-wards/where';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { GridNav, type Nav } from '../../foes/nav';
import { Crowd } from '../../kit/crowd';
import type { Offer } from '../../kit/room';
import { openWhiteWards } from '../../look/catalogue/white-wards';
import { Green } from '../../look/green/green';
import { M } from '../../metrics';
import { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import { bound } from './grip';
import { BEND, facesOn, inPiece, LEVEL, ofBend, onBend, PIECE, WHOLE, yawOf } from './where';

const DT = M.tick, RAD = Math.PI / 180;
export const LONG = {
  /** half the corridor's width, its height; the ledge outside, from the wall to the edge */ hx: 1.8, high: 3.4, ledge: [2.1, 7.1] as const,
  /** two windows a piece, as high as a door: so far from the piece's middle, and half how wide (m) */ aside: PIECE / 4, half: 1.15,
  /** where he comes in, and the door at the other end (m on) */ start: 6.4, door: WHOLE - 2.4,
  /** the hound: where it is as he comes in, how fast it runs (m/s; less after each time it got there first), and never nearer ahead of him than this (m) */ from: 19, runs: [5.2, 4.4, 3.6] as const, ahead: 7,
  /** he has seen that he can't catch it (s); so long his hand is shut (s); so long it takes to turn round (s) */ sees: 1.6, shuts: 0.7, turns: 0.9,
  /** its level */ level: 13,
} as const;
/** where the windows are (m on) */
export const WINDOWS: readonly number[] = Array.from({ length: BEND.many }, (_, i) => [(i + 0.5) * PIECE - LONG.aside, (i + 0.5) * PIECE + LONG.aside]).flat();
export type LongEvent = { type: 'cut' | 'turns' | 'comes' | 'beaten' };
interface Held { isHeld(a: 'attack'): boolean }

export class Chase {
  /** it runs; he has cut himself and it turns; it is after him; it is beaten; it got there first */ state: 'runs' | 'turns' | 'comes' | 'beaten' | 'lost' = 'runs';
  /** how far on it is (m), and the hound for as long as it only runs */ on: number = LONG.from; readonly hound = { pos: onBend(LONG.from, 0), facing: facesOn(LONG.from) }; foe: Foe | null = null; private t = 0; private shut = 0;
  constructor(private readonly fight: Fight, private readonly o: { nav?: Nav; tries?: number; on?: (e: LongEvent) => void } = {}) {}
  /** he is out on the ledge, where he may draw */
  get out(): boolean { return ofBend(this.fight.hero.pos).x > LONG.ledge[0] - 0.1; }
  get offer(): Offer | null { return this.state === 'runs' && this.t > LONG.sees ? { press: 'attack', text: 'Shut your hand round the blade', hold: LONG.shuts, far: Math.min(1, this.shut / LONG.shuts) } : null; }
  tick(c: Held): void {
    const { hound: h, fight } = this; this.t += DT;
    if (this.state === 'runs') {
      const pace = LONG.runs[Math.min(this.o.tries ?? 0, LONG.runs.length - 1)]!, gap = this.on - ofBend(fight.hero.pos).s; this.on += Math.max(pace, gap < LONG.ahead ? 9.5 : 0) * DT; Object.assign(h.pos, onBend(this.on, 0)); h.facing = facesOn(this.on);
      this.shut = this.offer && c.isHeld('attack') ? this.shut + DT : 0; if (this.shut >= LONG.shuts) { this.state = 'turns'; this.t = 0; this.o.on?.({ type: 'cut' }); return; }
      if (this.on > WHOLE - 1.5) this.state = 'lost'; return;
    }
    if (this.state === 'turns') {
      h.facing = facesOn(this.on) + Math.PI * Math.min(1, Math.max(0, this.t / LONG.turns - 0.35) / 0.65); if (this.t < LONG.turns) return; this.state = 'comes'; this.o.on?.({ type: 'turns' });
      this.foe = fight.spawn('cleaver_boy', LONG.level, h.pos, { own: OWN.hound, facing: h.facing, committed: true, ...(this.o.nav ? { nav: this.o.nav } : {}) }); this.foe.wake(); this.o.on?.({ type: 'comes' }); return;
    }
    // (over the edge is as good as beaten: it cannot turn short, and it cannot stop)
    const f = this.foe; if (this.state === 'comes' && f && (!f.alive || f.gone || f.pos.y < LEVEL - 4)) { this.state = 'beaten'; this.o.on?.({ type: 'beaten' }); }
  }
  stop(): void { if (this.foe && !this.foe.gone) this.fight.remove(this.foe); }
}

export const MARKS: Readonly<Record<string, Mark>> = { start: { at: onBend(LONG.start, 0, 0.05), facing: facesOn(LONG.start) } };
const TILE: Paint = { scan: 'tile-white', tint: [0.95, 1, 0.97], wet: 0.5, grime: 0.35 }, JADE: Paint = { scan: 'tile-white', tint: [0.42, 0.72, 0.6], wet: 0.5, grime: 0.4 }, STEEL: Paint = { scan: 'plain', tint: [0.5, 0.54, 0.56], metal: 1, wet: 0.55 }, CREAM: Paint = { scan: 'plain', tint: [0.72, 0.74, 0.68], wet: 0.4, grime: 0.4 };
const noise = (i: number, k = 0): number => { const a = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return a - Math.floor(a); };
/** the tubes that burn, under the ceiling: every second one is out */
export const TUBES: readonly Vec[] = Array.from({ length: BEND.many }, (_, i) => inPiece(i, -LONG.aside, 0, LONG.high - 0.5));
/** What stands still in it, round the tower's middle, and what of it is solid, in the city */
export function still(s: Set4): BoxCol[] {
  const { shape } = s, { hx, high: H, ledge: [e0, e1], half, aside } = LONG, R = BEND.r, k = Math.tan((BEND.turn / 2) * RAD), out: BoxCol[] = [], hz = PIECE / 2, FLOOR: Paint = { ...TILE, tint: [0.55, 0.62, 0.6], wet: 0.8, grime: 0.5 }, LEDGE: Paint = { ...P.plaster, tint: [0.5, 0.55, 0.58], wet: 0.85, grime: 0.6 };
  const wall = (x0: number, x1: number, z0: number, z1: number): void => { s.box(R + x0, R + x1, 0, 1.35, z0, z1, JADE); s.box(R + x0, R + x1, 1.35, 1.41, z0, z1, { ...JADE, tint: [0.1, 0.2, 0.17] }); s.box(R + x0, R + x1, 1.41, H, z0, z1, TILE); };
  // (a floor as wide as its piece is out there: the pieces meet in a line and don't lie over one another)
  const lies = (x0: number, x1: number, y: number, paint: Paint, up: boolean): void => { const a = R + x0, b = R + x1, p = a * k, q = b * k; if (up) shape.quad([a, y, p], [b, y, q], [b, y, -q], [a, y, -p], paint, { uv: [[a, -p], [b, -q], [b, q], [a, p]] }); else shape.quad([a, y, -p], [b, y, -q], [b, y, q], [a, y, p], paint, { uv: [[a, -p], [b, -q], [b, q], [a, p]] }); };
  for (let i = 0; i < BEND.many; i++) {
    const n = s.solids.length, wide = (R + e1) * k, in_ = (R + hx) * k;
    shape.at([0, 0, 0], yawOf(i) / RAD, () => {
      lies(-hx, e0, 0, FLOOR, true); lies(e0, e1, 0, LEDGE, true); lies(-hx, hx, H, P.plaster, false); s.box(R - hx - 0.3, R + e1, -0.5, 0, -wide, wide, LEDGE, { tone: 'floor', unseen: true, clear: true }); s.box(R - hx - 0.3, R + e0, H + 0.02, H + 0.4, -in_, in_, P.plaster, { clear: true });
      wall(-hx - 0.3, -hx, -(R - hx) * k, (R - hx) * k); const edges = [-(R + e0) * k, -aside - half, -aside + half, aside - half, aside + half, (R + e0) * k]; for (let j = 0; j < edges.length; j += 2) wall(hx, e0, edges[j]!, edges[j + 1]!);
      for (const z of [-aside, aside]) {
        s.box(R + hx, R + e0, 2.6, H, z - half, z + half, TILE); shape.box([R + hx - 0.02, 2.56, z - half], [R + e0 + 0.02, 2.64, z + half], CREAM);
        // (its two leaves, folded back against the outside)
        for (const w of [-1, 1]) { const m = z + w * (half + 0.58); shape.box([R + hx - 0.02, 0, z + w * half - 0.04], [R + e0 + 0.02, 2.62, z + w * half + 0.04], CREAM, { bevel: 0.01 }); for (const y of [0.05, 0.9, 1.75, 2.5]) shape.box([R + e0 + 0.03, y, m - 0.54], [R + e0 + 0.07, y + 0.06, m + 0.54], CREAM); for (const q of [-0.51, 0, 0.51]) shape.box([R + e0 + 0.03, 0.05, m + q - 0.025], [R + e0 + 0.07, 2.56, m + q + 0.025], CREAM); }
      }
      // wet concrete, and a kerb too low to hold anybody; over the windows a gutter, so that the wall has an end
      shape.box([R + e1 - 0.22, -0.5, -wide], [R + e1, 0.14, wide], { ...P.plaster, tint: [0.62, 0.66, 0.66], wet: 0.7 }, { bevel: 0.02 }); shape.box([R + e0, H + 0.1, -(R + e0) * k], [R + e0 + 0.22, H + 0.45, (R + e0) * k], STEEL, { bevel: 0.02 });
      for (const [z, on] of [[aside, true], [-aside, false]] as const) { shape.box([R - 0.08, H - 0.09, z - 0.7], [R + 0.08, H, z + 0.7], CREAM); shape.tube([[R, H - 0.115, z - 0.62], [R, H - 0.115, z + 0.62]], 0.02, { scan: 'plain', tint: [0.8, 0.96, 0.9], glow: on ? 0.55 : 0.03 }, 10, true); }
      // the two ends; and under the far door there is light
      if (i === 0) { wall(-hx, hx, hz, hz + 0.3); s.box(R + e0, R + e1, 0, 3, hz + 0.6, hz + 0.9, STEEL); }
      if (i === BEND.many - 1) { wall(-hx, hx, -hz - 0.3, -hz); s.box(R + e0, R + e1, 0, 3, -hz - 0.9, -hz - 0.6, STEEL); shape.box([R - 0.9, 0, -hz + 0.02], [R + 0.9, 2.3, -hz + 0.07], CREAM); shape.box([R - 0.86, 0.005, -hz + 0.07], [R + 0.86, 0.03, -hz + 0.1], { scan: 'plain', tint: [1, 0.97, 0.86], glow: 0.9 }); }
    });
    for (const b of s.solids.slice(n)) out.push({ ...b, ...inPiece(i, -b.z, b.x - R, b.y), rot: { x: 0, y: Math.sin(yawOf(i) / 2), z: 0, w: Math.cos(yawOf(i) / 2) } });
  }
  const red: Paint = { scan: 'plain', tint: [0.34, 0.012, 0.012], wet: 1 }, own = (at: Vec, y: number): [number, number, number] => [at.x - AT.x, y, at.z - AT.z]; for (let i = 0, q = 1; q < WHOLE - 1.2; q += 0.95, i++) { const p = onBend(q, 0.16 * Math.sin(i * 1.9)), r = 0.05 + 0.03 * noise(i, 5), small = { ...p, x: p.x + 0.1, z: p.z + 0.08 }; shape.tube([own(p, 0.001), own(p, 0.006)], r, red, 16, true); shape.tube([own(small, 0.001), own(small, 0.006)], r * 0.35, red, 10, true); }
  return out;
}
/** what stands about along the inner wall */
export async function things(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return []; const props = await openWhiteWards(), g = new Green(), put = (name: Parameters<typeof props.put>[1], x: number, s: number, turn: number): void => { const p = onBend(s, x); g.at([p.x - AT.x, 0, p.z - AT.z], turn + yawOf(Math.floor(s / PIECE)) / RAD, () => props.put(g, name)); };
  put('wheelchair', -1.4, 15, 70); put('laundry-bin', -1.45, 27, 90); put('drip-stand', -1.5, 34, 0); put('laundry-bin', -1.45, 46, 90); put('wheelchair', -1.35, 53, 110); put('queue-bench', -1.5, 64, 90); const m = props.mesh(g); m.frustumCulled = false; return [m];
}

/** The ways on its floor and out on the ledge: the city's own know nothing of it, and whoever has no floor under him counts as lost there, and goes */
export function ways(fight: Fight): GridNav {
  const all = Array.from({ length: BEND.many * 2 + 1 }, (_, i) => [-LONG.hx, LONG.ledge[1]].map((x) => onBend(Math.min(WHOLE - 0.01, (i * PIECE) / 2), x))).flat(), of = (k: 'x' | 'z', f: (...n: number[]) => number): number => f(...all.map((p) => p[k]));
  fight.phys.refreshQueries(); return new GridNav(fight.phys, { min: { x: of('x', Math.min), y: LEVEL - 0.5, z: of('z', Math.min) }, max: { x: of('x', Math.max), y: LEVEL + 2, z: of('z', Math.max) } });
}

const HEARD: Record<LongEvent['type'], string> = { cut: 'hit_metal', turns: 'step_stone', comes: 'land_heavy', beaten: 'block' };
/** He runs after it, cuts his hand, and fights it on the ledge. In the corridor the sword stays where it is: behind these walls lie people */
export const hound: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('start'); const crowd = new Crowd(['hound']), drops = new THREE.InstancedMesh(new THREE.CircleGeometry(0.06, 18).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x7c0707, roughness: 0.14 }), 60), m = new THREE.Matrix4(); drops.count = 0; drops.frustumCulled = false; game.scene.add(crowd.group, drops); void game.readies?.({ hound: 1 }).catch(() => { /* then it is made when it comes */ });
  let bare = (): void => { /* his hand is whole yet */ };
  const run = new Chase(game.fight, { nav: ways(game.fight), tries, on: (e) => { if (e.type === 'cut') bare = bound(game, { weak: true, fresh: true }); game.sound(HEARD[e.type], e.type === 'cut' ? game.hero.pos : run.foe?.pos ?? run.hound.pos); } }); let end = 0, last = 0;
  const playing: Playing = {
    get hands() { return run.state === 'comes' && run.out ? 'all' as const : 'walk' as const; },
    get prompt() { return run.offer ?? (run.state === 'turns' || (run.state === 'comes' && !run.out) ? { press: 'walk' as const, text: 'Out through a window, on to the ledge' } : null); },
    tick(dt) {
      run.tick(game.hand); if (run.state === 'lost') return 'lost'; const { pos, grounded } = game.hero;
      // (his own blood now, a drop every second step)
      if (run.state !== 'runs' && grounded && drops.count < 60 && (last += Math.hypot(game.hero.vel.x, game.hero.vel.z) * dt) > 1.6) { last = 0; drops.setMatrixAt(drops.count++, m.makeScale(0.7 + 0.5 * noise(drops.count), 1, 1).setPosition(pos.x, pos.y + 0.012, pos.z)); drops.instanceMatrix.needsUpdate = true; }
      return run.state === 'beaten' && (end += dt) > 1.6 ? 'done' : 'on';
    },
    draw(dt) { const h = run.hound; crowd.draw(run.state === 'runs' || run.state === 'turns' ? [{ ...h.pos, facing: h.facing, stance: 'run' }] : [], dt); },
    stop() { bare(); run.stop(); game.scene.remove(crowd.group, drops); },
  };
  return Object.assign(playing, { fight: { chase: run } });
};
