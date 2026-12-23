// The long corridor (missions/m11-m15.md, M14, part 2): drops all down the middle, and the hound ahead of him and running. He can't catch it. So he shuts his
// left hand round his own blade: fresh blood, and nearer. Its head turns, and he takes it out through a window, on to the ledge that runs round the ring, where
// there is nobody asleep. The hound there is the city's own hound (src/foes/kinds/hound.ts). First the rules (Chase, no renderer), then the place, then the beat.
//
// Metres, y up. He comes from +z and runs to -z; the windows and the ledge are at +x, and past the ledge there is nothing for sixty floors.
import * as THREE from 'three/webgpu';
import type { Beat, BuildPlace, Mark, Playing } from '../../../pages/one/types';
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { Crowd } from '../../kit/crowd';
import type { Offer } from '../../kit/room';
import { openWhiteWards } from '../../look/catalogue/white-wards';
import { Green } from '../../look/green/green';
import { M } from '../../metrics';
import { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import { bound } from './grip';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), DT = M.tick;
export const LONG = {
  /** half the corridor's width, its two ends, its height; the ledge outside, from the wall to the edge */ hx: 1.8, near: 10, far: -66, high: 3.4, ledge: [2.1, 7.1] as const,
  /** every so far a window as high as a door (m), and half how wide it is */ every: 6, half: 1.25,
  /** the hound: where it is as he comes in, how fast it runs (m/s; less after each time it got there first), and never nearer ahead of him than this (m) */ from: -9, runs: [5.2, 4.4, 3.6] as const, ahead: 7,
  /** he has seen that he can't catch it (s); so long his hand is shut (s); so long it takes to turn round (s) */ sees: 1.6, shuts: 0.7, turns: 0.9,
  /** health of the one hound, as a share of its kind's */ level: 13,
} as const;
/** where the windows are */
export const WINDOWS: readonly number[] = Array.from({ length: 11 }, (_, i) => -2 - i * LONG.every);
export type LongEvent = { type: 'cut' | 'turns' | 'comes' | 'beaten' };
interface Held { isHeld(a: 'attack'): boolean }

export class Chase {
  /** it runs; he has cut himself and it turns; it is after him; it is beaten; it got there first */ state: 'runs' | 'turns' | 'comes' | 'beaten' | 'lost' = 'runs';
  /** the hound for as long as it only runs */ readonly hound = { pos: V(0, 0, LONG.from), facing: Math.PI }; foe: Foe | null = null; private t = 0; private shut = 0;
  constructor(private readonly fight: Fight, private readonly o: { tries?: number; on?: (e: LongEvent) => void } = {}) {}
  /** he is out on the ledge, where he may draw */
  get out(): boolean { return this.fight.hero.pos.x > LONG.ledge[0] - 0.1; }
  get offer(): Offer | null { return this.state === 'runs' && this.t > LONG.sees ? { press: 'attack', text: 'Shut your hand round the blade', hold: LONG.shuts, far: Math.min(1, this.shut / LONG.shuts) } : null; }
  tick(c: Held): void {
    const { hound: h, fight } = this, him = fight.hero.pos; this.t += DT;
    if (this.state === 'runs') {
      const pace = LONG.runs[Math.min(this.o.tries ?? 0, LONG.runs.length - 1)], gap = him.z - h.pos.z; h.pos.z -= Math.max(pace, gap < LONG.ahead ? 9.5 : 0) * DT;
      this.shut = this.offer && c.isHeld('attack') ? this.shut + DT : 0; if (this.shut >= LONG.shuts) { this.state = 'turns'; this.t = 0; this.o.on?.({ type: 'cut' }); return; }
      if (h.pos.z < LONG.far + 1.5) this.state = 'lost'; return;
    }
    if (this.state === 'turns') {
      h.facing = Math.PI * (1 - Math.min(1, Math.max(0, this.t / LONG.turns - 0.35) / 0.65)); if (this.t < LONG.turns) return; this.state = 'comes'; this.o.on?.({ type: 'turns' });
      this.foe = fight.spawn('cleaver_boy', LONG.level, h.pos, { own: OWN.hound, facing: 0, committed: true }); this.foe.wake(); this.o.on?.({ type: 'comes' }); return;
    }
    // (over the edge is as good as beaten: it cannot turn short, and it cannot stop)
    const f = this.foe; if (this.state === 'comes' && f && (!f.alive || f.gone || f.pos.y < -4)) { this.state = 'beaten'; this.o.on?.({ type: 'beaten' }); }
  }
  stop(): void { if (this.foe && !this.foe.gone) this.fight.remove(this.foe); }
}

const mark = (x: number, z: number, facing = Math.PI): Mark => ({ at: V(x, 0, z), facing });
const TILE: Paint = { scan: 'tile-white', tint: [0.95, 1, 0.97], wet: 0.5, grime: 0.35 }, JADE: Paint = { scan: 'tile-white', tint: [0.42, 0.72, 0.6], wet: 0.5, grime: 0.4 }, STEEL: Paint = { scan: 'plain', tint: [0.5, 0.54, 0.56], metal: 1, wet: 0.55 }, CREAM: Paint = { scan: 'plain', tint: [0.72, 0.74, 0.68], wet: 0.4, grime: 0.4 };
const noise = (i: number, k = 0): number => { const a = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return a - Math.floor(a); };
export const long: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, { hx, near, far, high, ledge, half } = LONG, [e0, e1] = ledge;
  s.floor(-hx, hx, 0, far, near, { ...TILE, tint: [0.55, 0.62, 0.6], wet: 0.8, grime: 0.5 }); s.box(-hx - 0.3, e0, high, high + 0.4, far - 0.3, near + 0.3, P.plaster, { clear: true });
  const wall = (x0: number, x1: number, z0: number, z1: number): void => { s.box(x0, x1, 0, 1.35, z0, z1, JADE); s.box(x0, x1, 1.35, 1.41, z0, z1, { ...JADE, tint: [0.1, 0.2, 0.17] }); s.box(x0, x1, 1.41, high, z0, z1, TILE); };
  wall(-hx - 0.3, -hx, far, near); wall(-hx, hx, near, near + 0.3); wall(-hx, hx, far - 0.3, far);
  // the outer wall: a window as high as a door every six metres, its two leaves folded back against the outside, and moonlight in it
  const edges = [near, ...WINDOWS.flatMap((z) => [z + half, z - half]), far]; for (let i = 0; i < edges.length; i += 2) wall(hx, e0, edges[i + 1], edges[i]);
  for (const z of WINDOWS) { s.box(hx, e0, 2.6, high, z - half, z + half, TILE); for (const k of [-1, 1]) { shape.box([hx - 0.02, 0, z + k * half - 0.04], [e0 + 0.02, 2.62, z + k * half + 0.04], CREAM, { bevel: 0.01 }); for (const y of [0.05, 0.9, 1.75, 2.5]) shape.box([e0 + 0.03, y, z + k * (half + 0.62) - 0.58], [e0 + 0.07, y + 0.06, z + k * (half + 0.62) + 0.58], CREAM); for (const q of [-0.55, 0, 0.55]) shape.box([e0 + 0.03, 0.05, z + k * (half + 0.62) + q - 0.025], [e0 + 0.07, 2.56, z + k * (half + 0.62) + q + 0.025], CREAM); } shape.box([hx - 0.02, 2.56, z - half], [e0 + 0.02, 2.64, z + half], CREAM); shape.lamp({ at: [e0 + 0.6, 2.7, z], colour: [0.5, 0.72, 1], power: 10, reach: 8, kind: 'lamp' }); }
  // the ledge: wet concrete, a kerb too low to hold anybody
  for (const z of WINDOWS) s.floor(hx, e0, 0, z - half, z + half, { ...TILE, tint: [0.62, 0.68, 0.66], wet: 0.8 }); // (the sill: without it the hound has no way out)
  s.floor(e0, e1, 0, far - 4, near + 4, { ...P.plaster, tint: [0.5, 0.55, 0.58], wet: 0.85, grime: 0.6 }, 0.5, { wet: true }); shape.box([e1 - 0.22, 0, far - 4], [e1, 0.14, near + 4], { ...P.plaster, tint: [0.62, 0.66, 0.66], wet: 0.7 }, { bevel: 0.02 }); for (const z of [far - 4.3, near + 4]) s.box(e0, e1, 0, 3, z, z + 0.3, STEEL); s.box(e0 - 0.3, e0, high, 14, far - 4, near + 4, TILE);
  // over the hollow the other side of the ring: homes, and the signs of three trades
  for (let i = 0; i < 260; i++) { const y = -30 + Math.floor(noise(i, 1) * 26) * 3, z = -130 + Math.floor(noise(i, 2) * 96) * 2, warm = noise(i, 3) < 0.6; shape.box([33.7, y, z], [33.9, y + 1.3, z + 1.1], { scan: 'plain', tint: warm ? [1, 0.62, 0.33] : [0.7, 0.92, 1], glow: 0.12 + 0.2 * noise(i, 4) }); } shape.box([34, -60, -150], [36, 90, 90], { ...P.plaster, tint: [0.3, 0.36, 0.4] }); for (let y = -30; y < 50; y += 3) shape.box([33.4, y - 0.35, -150], [34, y - 0.2, 90], { ...P.plaster, tint: [0.42, 0.48, 0.5] }); for (const z of [-100, -64, -28, 8, 44]) shape.lamp({ at: [31, 2, z], colour: [0.55, 0.75, 1], power: 60, reach: 26, kind: 'sign' });
  for (const [y, z, c] of [[3, -14, [1, 0.36, 0.42]], [7, -34, [0.25, 0.66, 1]], [-4, -52, [0.3, 1, 0.55]], [-9, -4, [0.25, 0.66, 1]]] as const) shape.tube(Array.from({ length: 25 }, (_, i): [number, number, number] => { const a = (i / 24) * Math.PI * 2; return [33.5, y + Math.sin(a) * 1.5, z + Math.cos(a) * 2.2]; }), 0.09, { scan: 'plain', tint: c, glow: 0.8 }, 8);
  // tubes under the ceiling, every second one out, and at the far end the light under a door
  for (let i = 0; i < 12; i++) { const z = 1.5 - i * 5.8, on = i % 2 === 0; shape.box([-0.08, high - 0.09, z - 0.7], [0.08, high, z + 0.7], CREAM); shape.tube([[0, high - 0.115, z - 0.62], [0, high - 0.115, z + 0.62]], 0.02, { scan: 'plain', tint: [0.8, 0.96, 0.9], glow: on ? 0.55 : 0.03 }, 10, true); if (on) shape.lamp({ at: [0, high - 0.4, z], colour: [0.72, 0.95, 0.9], power: 13, reach: 8, kind: 'lamp' }); }
  shape.box([-0.9, 0, far + 0.02], [0.9, 2.3, far + 0.07], CREAM); shape.box([-0.86, 0.005, far + 0.07], [0.86, 0.03, far + 0.1], { scan: 'plain', tint: [1, 0.97, 0.86], glow: 0.9 }); shape.lamp({ at: [0, 0.3, far + 0.6], colour: [1, 0.96, 0.84], power: 9, reach: 5, kind: 'lamp' });
  const red: Paint = { scan: 'plain', tint: [0.34, 0.012, 0.012], wet: 1 }; for (let i = 0, z = near - 1; z > far + 1.2; z -= 0.95, i++) { const x = 0.16 * Math.sin(i * 1.9), r = 0.05 + 0.03 * noise(i, 5); shape.tube([[x, 0.001, z], [x, 0.006, z]], r, red, 16, true); shape.tube([[x + 0.1, 0.001, z + 0.08], [x + 0.1, 0.006, z + 0.08]], r * 0.35, red, 10, true); }
  const things: THREE.Object3D[] = [];
  if (typeof document !== 'undefined') { const props = await openWhiteWards(), g = new Green(), put = (name: Parameters<typeof props.put>[1], x: number, z: number, turn: number): void => g.at([x, 0, z], turn, () => props.put(g, name)); put('wheelchair', -1.4, -5, 70); put('laundry-bin', -1.45, -17, 90); put('drip-stand', -1.5, -24, 0); put('laundry-bin', -1.45, -36, 90); put('wheelchair', -1.35, -43, 110); put('queue-bench', -1.5, -54, 90); const m = props.mesh(g); m.frustumCulled = false; things.push(m); }
  return { look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, things, gone: -9, lights: { clock: 1, faces: 0.55 }, marks: { start: mark(0, 3.6), door: mark(0, far + 2.4) }, box: { min: V(-hx, -0.5, far - 4), max: V(e1, 2, near + 4) } };
};

const HEARD: Record<LongEvent['type'], string> = { cut: 'hit_metal', turns: 'step_stone', comes: 'land_heavy', beaten: 'block' };
/** He runs after it, cuts his hand, and fights it on the ledge. In the corridor the sword stays where it is: behind these walls lie people */
export const hound: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('start'); game.light.reset(); const crowd = new Crowd(['hound']), drops = new THREE.InstancedMesh(new THREE.CircleGeometry(0.06, 18).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x7c0707, roughness: 0.14 }), 60), m = new THREE.Matrix4(); drops.count = 0; drops.frustumCulled = false; game.scene.add(crowd.group, drops); void game.readies?.({ hound: 1 }).catch(() => { /* then it is made when it comes */ });
  let bare = (): void => { /* his hand is whole yet */ };
  const run = new Chase(game.fight, { tries, on: (e) => { if (e.type === 'cut') bare = bound(game, { weak: true, fresh: true }); game.sound(HEARD[e.type], e.type === 'cut' ? game.hero.pos : run.foe?.pos ?? run.hound.pos); } }); let end = 0, last = 0;
  const playing: Playing = {
    get hands() { return run.state === 'comes' && run.out ? 'all' as const : 'walk' as const; },
    get prompt() { return run.offer ?? (run.state === 'turns' || (run.state === 'comes' && !run.out) ? { press: 'walk' as const, text: 'Out through a window, on to the ledge' } : null); },
    tick(dt) {
      run.tick(game.hand); if (run.state === 'lost') return 'lost'; const { pos, grounded } = game.hero;
      // (his own blood now, a drop every second step)
      if (run.state !== 'runs' && grounded && drops.count < 60 && (last += Math.hypot(game.hero.vel.x, game.hero.vel.z) * dt) > 1.6) { last = 0; drops.setMatrixAt(drops.count++, m.makeScale(0.7 + 0.5 * noise(drops.count), 1, 1).setPosition(pos.x, pos.y + 0.012, pos.z)); drops.instanceMatrix.needsUpdate = true; }
      return run.state === 'beaten' && (end += dt) > 1.6 ? 'done' : 'on';
    },
    draw(dt) { const h = run.hound; crowd.draw(run.state === 'runs' || run.state === 'turns' ? [{ x: h.pos.x, y: 0, z: h.pos.z, facing: h.facing, stance: 'run' }] : [], dt); },
    stop() { bare(); run.stop(); game.scene.remove(crowd.group, drops); },
  };
  return Object.assign(playing, { chase: run });
};
