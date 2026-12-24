// Mission 7 inside the heap (step 2, "Follow the knocking"): the kit's building on its side (src/kit/bouts/heap.ts), played as two beats of the page: down to
// the red door, and at its sill. One heap stands for both. Everything he walks on was a wall once: paper and hooks underfoot, a shop's counter out of the
// wall, theatre seats overhead. The kit's rules are the kit's; here is only how it looks, sounds and begins.
import { Fog, Group, type Object3D, type Scene as Stage } from 'three/webgpu';
import type { Beat, Extra, Game, Mark, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import type { PieceSpec } from '../../kit/apart';
import { ApartView } from '../../kit/apart-view';
import type { Scene } from '../../kit/bout';
import { BACK, DOOR, DRAIN, FORKS, type Fork, Heap, heap, IN, LOW, W, X0, X1, yard } from '../../kit/bouts/heap';
import { block } from '../../kit/grey';
import { type Paint, Shape, type V3 } from '../../look/parts/shape';
import { as } from '../../zone/stories/as';
import { Inside as Closed } from '../../zone/stories/inside';
import type { Tools } from '../../zone/stories/story';
import { AtDoor } from '../m3/where';
import { carries } from '../m6/more';
import { DEEP } from './where';

const lo = (b: BoxCol): V3 => [b.x - b.hx, b.y - b.hy, b.z - b.hz], hi = (b: BoxCol): V3 => [b.x + b.hx, b.y + b.hy, b.z + b.hz];
const RAW: Paint = { scan: 'concrete-stained', tint: [0.9, 0.82, 0.74], grime: 0.9 }, DARK: Paint = { scan: 'concrete-dark', tint: [1.2, 1.1, 1], grime: 0.8 }, WOOD: Paint = { scan: 'wood-dark', tint: [1.2, 0.8, 0.6], grime: 0.6 }, PLANK: Paint = { scan: 'wood-planks', tint: [0.8, 0.56, 0.4], grime: 0.8 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.6, 0.42, 0.34], grime: 0.8 };
const TILES: Paint = { scan: 'tile-white', tint: [1.05, 1.02, 0.85], grime: 0.8 }, GREEN: Paint = { scan: 'plaster-teal', tint: [0.8, 1.3, 1.05], grime: 0.7 }, ROSE: Paint = { scan: 'plaster-pink', tint: [1.25, 0.95, 0.8], grime: 0.6 }, PLUSH: Paint = { scan: 'plain', tint: [0.4, 0.035, 0.03] }, LACQUER: Paint = { scan: 'plaster-pink', tint: [0.8, 0.2, 0.16], grime: 0.6 };
const RED: Paint = { scan: 'plain', tint: [0.5, 0.04, 0.03] }, BRASS: Paint = { scan: 'plain', tint: [0.6, 0.42, 0.16], metal: 1 }, STEEL: Paint = { scan: 'plain', tint: [0.55, 0.57, 0.6], metal: 1 }, BLACK: Paint = { scan: 'plain', tint: [0.012, 0.014, 0.016], metal: 0.4 };
/** dawn through a crack, and the drone's own lamp */
const DAWN = [0.72, 0.82, 1] as const, LAMP = [1, 0.84, 0.6] as const;

/** the heap that is played now: the place is drawn once, and asks it what is gone and what is open */
const now: { heap: Heap | null; scene: Scene | null } = { heap: null, scene: null };
/** a thing in there that comes and goes, or moves: drawn by itself, and set before each picture */
interface Part { draw(s: Shape): void; sets(o: Object3D): void }

/** what a floor was before the house lay down: the shop's tiled wall, the stair's oil paint, the theatre's lacquer */
const was = (p: PieceSpec): Paint => (p.box.z > 2 ? (p.id.startsWith('sill') ? RAW : LACQUER) : p.id.startsWith('shop') ? TILES : p.id.startsWith('stair') ? GREEN : ROSE);
/** a floor with a torn edge at each end; one that will not hold has its boards showing already */
function floor(s: Shape, p: PieceSpec): void {
  const a = lo(p.box), b = hi(p.box), top = was(p), n = Math.max(3, Math.round((b[2] - a[2]) / 0.36)), step = (b[2] - a[2]) / n, seed = Math.round(p.box.x * 7 + p.box.z * 13);
  for (let k = 0; k < n; k++) { const e = 0.05 * hash2(seed, k), f = 0.05 * hash2(seed + 5, k); s.box([a[0] - e, a[1], a[2] + k * step], [b[0] + f, b[1], a[2] + (k + 1) * step], RAW, { top: !p.keeps && k % 2 ? PLANK : top }); }
}

/** over the lower passage, where it begins. (So thick that no hand reaches over it: behind a thin one he had the roof's edge, and hung there for ever) */ export const LID = block(X1 - 6.35, X1 - 3.35, LOW + 2.15, IN + 2.7, W, BACK + W + 0.3);
/** The whole of it, in the kit's own metres: drawn into `s`, its moving parts, and what is solid beside what the kit brings itself */
function drawInside(s: Shape): { movers: Part[]; solids: Solid[] } {
  const [{ pieces, frame = [] }] = heap(), movers: Part[] = [], y = yard();
  // (behind him it is dark, and he does not go back up)
  const shut = block(-0.4, 0, IN - 1, IN + 6, -W, W), solids: Solid[] = [...y.solids, shut]; s.box(lo(shut), hi(shut), BLACK);
  // (at the turn the lower passage's roof lay open: who came down on its side stood on top of it, outside of everything, in the dark)
  const lid = LID; solids.push(lid); s.box(lo(lid), hi(lid), DARK);
  // the passage he has come down, and the sill of the door with what is behind it: rock, and water
  for (const b of y.solids) if (b.y < IN + 4 && b.x > -3 && !b.rot && b.hz < 8) s.box(lo(b), hi(b), b.x < DOOR.x + 1 ? DARK : RAW); for (const b of y.solids) if (b.hz > 8) s.box(lo(b), hi(b), DARK); s.box([DRAIN.x - 2.6, DRAIN.y - 0.4, BACK - 14], [DOOR.x - 0.2, DRAIN.y + 0.3, BACK + 14], BLACK);
  for (const b of frame) {
    const thin = b.hy < 0.2, teeth = b.hx < 0.2 && b.hz < 1, z = b.z < 2; s.box(lo(b), hi(b), thin ? RAW : teeth ? DARK : z ? (b.x < X0 + 6 ? TILES : ROSE) : LACQUER);
  }
  for (const p of pieces) if (p.keeps) floor(s, p); else movers.push({ draw(own) { floor(own, p); }, sets(o) { o.visible = now.heap?.apart.piece(p.id).state !== 'gone'; } });

  // (over and round it all lies the rest of the hill: nowhere is there sky. It is drawn only, and keeps the day out: the lens never gets so far)
  const over = [...solids, ...frame, ...pieces.map((p) => p.box)].filter((b) => b.hx < 60 && b.hz < 60 && !b.rot), least = (f: (b: BoxCol) => number): number => Math.min(...over.map(f)), most = (f: (b: BoxCol) => number): number => Math.max(...over.map(f));
  const x0 = least((b) => b.x - b.hx) - 0.2, x1 = most((b) => b.x + b.hx) + 0.2, z0 = least((b) => b.z - b.hz) - 0.2, z1 = most((b) => b.z + b.hz) + 0.2, y1 = most((b) => b.y + b.hy) + 0.15, y0 = least((b) => b.y - b.hy) - 0.2;
  const hull = [block(x0 - 1, x1 + 1, y1, y1 + 1, z0 - 1, z1 + 1), block(x0 - 1, x0, y0, y1, z0 - 1, z1 + 1), block(x1, x1 + 1, y0, y1, z0 - 1, z1 + 1), block(x0, x1, y0, y1, z0 - 1, z0), block(x0, x1, y0, y1, z1, z1 + 1), block(x0 - 1, x1 + 1, y0 - 1, y0, z0 - 1, z1 + 1)]; for (const b of hull) s.box(lo(b), hi(b), DARK);

  // the noodle shop on its side: stools that stand out of the wall by their feet, bowls in the corner where they slid, its sign underfoot
  for (let i = 0; i < 4; i++) { const x = X0 + 1 + i * 1.3; s.tube([[x, IN + 1.3, -W], [x, IN + 1.3, -W + 0.5]], 0.03, IRON, 6); s.tube([[x, IN + 1.3, -W + 0.5], [x, IN + 1.3, -W + 0.56]], 0.17, i % 2 ? RED : STEEL, 12, true); }
  for (let i = 0; i < 14; i++) { const x = X0 + 0.6 + 1.9 * hash2(i, 3), z = W - 0.25 - 0.5 * hash2(i, 4); s.tube([[x, IN + 0.01, z], [x, IN + 0.06, z]], 0.075, { scan: 'plain', tint: hash2(i, 5) < 0.3 ? [0.2, 0.35, 0.6] : [0.85, 0.83, 0.76] }, 10, true); }
  s.box([X0 + 3.6, IN - 0.69, -1.5], [X0 + 4.2, IN - 0.66, 1.1], RED); for (let i = 0; i < 4; i++) s.box([X0 + 3.72, IN - 0.665, -1.25 + i * 0.6], [X0 + 4.08, IN - 0.65, -0.95 + i * 0.6], BRASS);
  // the stair: its rail runs along the wall at his shoulder, bent, and the steps are teeth (they are walls of the kit's); the numbers of the floors lie on their side
  s.tube([[X0 + 15, IN - 0.7, W - 0.12], [X0 + 17, IN - 0.8, W - 0.16], [X0 + 18.6, IN - 1.5, W - 0.1], [X1 - 0.6, IN - 1.7, W - 0.14]], 0.035, IRON, 6); for (let i = 0; i < 9; i++) { const x = X0 + 15.4 + i * 0.95; s.tube([[x, IN - 0.95 - 0.09 * i, W - 0.12], [x, IN - 1.9 - 0.06 * i, W - 0.02]], 0.016, IRON, 5); }
  // rows of theatre seats, bolted to what was their floor: overhead now
  for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) { if (hash2(i, k + 60) < 0.12) continue; const x = X1 - 5 - i * 1.7, z = BACK - 1.4 + k * 0.94, h = LOW + 2.18; s.box([x - 0.22, h - 0.42, z - 0.29], [x + 0.2, h - 0.3, z + 0.29], PLUSH, { bevel: 0.03 }); s.box([x - 0.29, h - 0.92, z - 0.29], [x - 0.2, h - 0.3, z + 0.29], PLUSH, { bevel: 0.03 }); s.tube([[x, h - 0.3, z], [x, h + 0.02, z]], 0.035, IRON, 6); for (const e of [-0.33, 0.33]) s.box([x - 0.26, h - 0.62, z + e - 0.03], [x + 0.12, h - 0.56, z + e + 0.03], WOOD); }
  // beams that came through, and pipes along the roof
  for (const [x, z0, z1, h] of [[X0 + 7.4, -W, W, IN + 2.45], [X0 + 13.4, -W, W, IN + 2.3], [X0 + 22, -W, W, IN + 2.4]] as const) s.box([x - 0.12, h, z0], [x + 0.12, h + 0.22, z1], WOOD);
  s.tube([[X0 + 0.5, IN + 2.4, -1.7], [X0 + 9, IN + 2.32, -1.62], [X0 + 15, IN + 2.42, -1.7], [X1 - 0.4, IN + 2.4, -1.66]], 0.05, IRON, 8);

  // the red door, shut, in its frame on the brass sill
  s.box([DOOR.x - 0.3, -0.005, DOOR.z - 0.8], [DOOR.x + 0.3, 0.035, DOOR.z + 0.8], BRASS); for (const e of [-0.8, 0.72]) s.box([DOOR.x - 0.14, 0, DOOR.z + e], [DOOR.x + 0.24, 2.24, DOOR.z + e + 0.08], RED); s.box([DOOR.x - 0.14, 2.16, DOOR.z - 0.8], [DOOR.x + 0.24, 2.3, DOOR.z + 0.8], RED);
  const leaf = (d: Shape, open: boolean): void => { d.at([DOOR.x + 0.06, 0.04, DOOR.z - 0.72], open ? 90 : 0, () => { d.box([-0.05, 0, 0], [0.05, 2.12, 1.44], RED, { bevel: 0.01 }); for (const [a, b] of [[0.16, 0.9], [1.1, 1.96]] as const) for (const z of [0.12, 0.78]) d.box([0.04, a, z], [0.075, b, z + 0.54], RED, { bevel: 0.012 }); d.box([0.05, 1, 1.28], [0.13, 1.05, 1.34], BRASS); }); };
  for (const open of [false, true]) movers.push({ draw(d) { leaf(d, open); }, sets(o) { o.visible = !!now.heap?.door === open; } });
  // Kang's counter, on the sill
  const count = (d: Shape): void => { d.at([DOOR.x + 0.36, 0, DOOR.z + 0.34], 20, () => { d.tube([[0, 0.02, 0], [0, 0.07, 0]], 0.045, STEEL, 14, true); d.box([-0.012, 0.07, -0.012], [0.012, 0.095, 0.012], STEEL); d.tube([[0.05, 0.045, 0], [0.085, 0.045, 0.02], [0.085, 0.045, -0.02], [0.05, 0.045, 0]], 0.005, STEEL, 5); }); }; movers.push({ draw: count, sets(o) { o.visible = !now.heap?.counter; } });
  // drone seven, on its back; one blade is broken, and taps the bar
  const at: V3 = [DOOR.x + 1.3, 0, DOOR.z + 1.3], drone = (d: Shape): void => { d.at(at, 24, () => { d.box([-0.13, 0.03, -0.1], [0.13, 0.12, 0.1], STEEL, { bevel: 0.02 }); for (const x of [-1, 1]) for (const z of [-1, 1]) { d.tube([[x * 0.1, 0.08, z * 0.08], [x * 0.24, 0.07, z * 0.22]], 0.014, BLACK, 6); d.tube([[x * 0.24, 0.02, z * 0.22], [x * 0.24, 0.1, z * 0.22]], 0.025, STEEL, 8, true); } d.box([-0.16, 0.05, -0.03], [-0.13, 0.1, 0.03], { scan: 'plain', tint: [1, 0.85, 0.6], glow: 1 }); }); d.box([at[0] + 0.28, 0, at[2] - 0.5], [at[0] + 0.33, 0.05, at[2] + 0.4], IRON); };
  movers.push({ draw: drone, sets(o) { o.visible = now.heap?.part !== 'out'; } }, { draw(d) { d.box([0, -0.004, -0.018], [0.2, 0.004, 0.018], BLACK); }, sets(o) { const hit = now.heap?.taps.some((k) => k.t > 0 && k.t < 0.12) ?? false; o.visible = now.heap?.part !== 'out'; o.position.set(at[0] + 0.1, 0.1, at[2] + 0.02); o.rotation.z = hit ? -0.05 : 0.25; } });

  // Nobody hangs a light in here. What there is comes through cracks: grey, from above, one at each bend; and at the bottom the drone's lamp, on the door
  const crack = (x: number, y0: number, z: number, power: number): void => { s.box([x - 0.5, y0 - 0.02, z - 0.05], [x + 0.4, y0 + 0.02, z + 0.04], { scan: 'plain', tint: [0.7, 0.82, 1], glow: 0.9 }); s.lamp({ at: [x, y0 - 0.25, z], colour: DAWN, power, reach: 7.5, kind: 'lamp' }); };
  crack(X0 + 1.2, IN + 2.58, 0.6, 9); crack(X0 + 7.9, IN + 2.58, -0.9, 8); crack(X0 + 17, IN + 2.58, 0.3, 8); crack(X1 - 1.6, IN + 2.58, 0.8, 8); crack(X1 - 9.6, LOW + 2.18, BACK - 1, 7); crack(X1 - 19, LOW + 2.18, BACK + 1.1, 5);
  s.lamp({ at: [at[0] - 0.25, 0.35, at[2] - 0.2], colour: LAMP, power: 12, reach: 6, kind: 'lamp' });
  return { movers, solids };
}
const mark = (x: number, y0: number, z: number, facing: number): Mark => ({ at: { x, y: y0 + 0.05, z }, facing });
export const DEEP_MARKS: Readonly<Record<string, Mark>> = { start: mark(X0 + 0.3, IN, 0, Math.PI / 2), sill: mark(DOOR.x + 4, 0, BACK, -Math.PI / 2) };

/** That place in the city: closed, and there only while he is in it. The four nearest of its lamps burn */
export class Under {
  readonly at: AtDoor; readonly room: Closed; private readonly parts: { o: Object3D; is: Part }[] = [];
  constructor(t: Tools, city: Game) {
    let is!: ReturnType<typeof drawInside>, shape!: Shape; this.at = new AtDoor(city, DEEP, DEEP_MARKS, { id: 'heap' }); const { group } = this.at, shell = t.props.add((s) => { shape = s; is = drawInside(s); }, DEEP.at, DEEP.out);
    for (const p of is.movers) { const o = t.props.add(p.draw); o.visible = true; group.add(o); this.parts.push({ o, is: p }); } group.visible = false; const lamps = shape.lamps.map((l) => ({ at: DEEP.to(...(l.at as [number, number, number])), colour: l.colour, power: l.power }));
    this.room = new Closed(t, {
      sunless: true, shows: [group, shell], solids: () => is.solids.map((b) => ({ ...b, ...DEEP.to(b.x, b.y, b.z) })), holds: (p) => { const q = DEEP.from(p); return q.x > -6 && q.x < X1 + 2 && q.y > -9 && q.y < IN + 6 && Math.abs(q.z - BACK) < 16; }, lamp: () => ({ at: lamps[0]!.at, power: 2, reach: 6 }),
      burns: () => { const { x, y, z } = city.camera.position, off = (l: (typeof lamps)[number]): number => Math.hypot(l.at.x - x, l.at.y - y, l.at.z - z); return [...lamps].sort((a, b) => off(a) - off(b)).slice(0, 4).map((l) => ({ at: [l.at.x, l.at.y, l.at.z] as const, colour: l.colour, power: l.power })); },
    });
  }
  /** in there, under the dark */ goes(to: string): Promise<void> { const m = DEEP_MARKS[to]!; return new Promise((yes) => { this.room.moves({ at: DEEP.to(m.at.x, m.at.y, m.at.z), facing: m.facing + DEEP.out }, yes); }); }
  draw(): void { if (!this.room.on) return; this.at.follow(); for (const { o, is } of this.parts) is.sets(o); }
  stop(): void { ends(this.at.game); this.room.stop(); this.at.stop(); }
}
/** The kit's room as the city has it. Its own numbers lie round zero: what it asks of the world and of him is moved there and back */
function sceneAt(game: Game): Scene {
  const { fight } = game, { phys } = fight, { x: ox, y: oy, z: oz } = DEEP.at, real = fight.hero, own = <T extends object>(of: T, more: object): T => as(of as unknown as Game, more) as unknown as T;
  const hero = own(game.hero, { hookTo: (a: Parameters<typeof real.hookTo>[0]) => { real.hookTo({ ...a, ...DEEP.to(a.x, a.y, a.z), ...(a.land ? { land: DEEP.to(a.land.x, a.land.y, a.land.z) } : {}) }); }, teleport: (p: Vec, facing?: number) => { real.teleport(DEEP.to(p.x, p.y, p.z), facing); } });
  const world = own(phys, { movePlatform: (b: Parameters<typeof phys.movePlatform>[0], x: number, y: number, z: number, rot?: Parameters<typeof phys.movePlatform>[4]) => { phys.movePlatform(b, x + ox, y + oy, z + oz, rot); }, below: (x: number, y: number, z: number, max: number) => phys.below(x + ox, y + oy, z + oz, max), cast: (x: number, y: number, z: number, ...more: [number, number, number, number]) => phys.cast(x + ox, y + oy, z + oz, ...more) });
  return { fight: own(fight, { phys: world, hero }), hero, place: fight.place };
}

/** The heap in the page's game: it stays from the way down to the sill, and goes with the place */
class Inside implements Extra {
  readonly heap: Heap; private readonly scene: Scene; private readonly free: () => void; private view: ApartView | null = null; private own: Group | null = null; private over = false;
  constructor(readonly game: Game, sill: boolean) {
    const s = (this.scene = sceneAt(game)); this.heap = new Heap(s, 1); this.free = carries(game, s); this.heap.slabs[0] = this.heap.slabs[1] = 1; now.heap = this.heap; now.scene = s; heaps.set(game, this);
    // (the kit's own slabs lie outside, over its passage: here they are the hill's)
    for (const b of (this.heap as unknown as { bodies: Parameters<Game['fight']['phys']['movePlatform']>[0][] }).bodies) game.fight.phys.movePlatform(b, 0, -900, 0);
    this.heap.part = sill ? 'sill' : 'in'; game.put(sill ? 'sill' : 'start'); game.extras.add(this);
    this.heap.heard = (at, clear) => { for (let i = 0; i < 3; i++) this.knocks.push({ t: i * 0.25, at, clear }); };
  }
  static of(game: Game, sill: boolean, fresh: boolean): Inside { const had = heaps.get(game); if (had && !fresh) return had; had?.stop(); return new Inside(game, sill); }
  private readonly knocks: { t: number; at: Vec | null; clear: boolean }[] = [];
  tick(dt: number): void { for (const k of this.knocks) if ((k.t -= dt) <= 0) this.game.sound(k.clear ? 'hit_metal' : 'step_metal', k.at ?? { x: DOOR.x, y: 0, z: DOOR.z }); for (let i = this.knocks.length - 1; i >= 0; i--) if (this.knocks[i].t <= 0) this.knocks.splice(i, 1); }
  draw(dt: number): void {
    const { game, heap: h } = this; if (!this.view) {
// (the view turns a fog when plaster falls. The place has none, and its light is not to be changed: so it gets one of its own that nobody sees)
      const own = (this.own = new Group()); Object.assign(own, { fog: new Fog(0x000000, 60, 260), background: null }); game.scene.add(own);
      this.view = new ApartView(Object.create(h, { lamps: { value: [] }, light: { value: null }, people: { value: [] } }) as Heap, own as unknown as Stage, { bare: true });
    }
    this.view.draw(dt, game.hero.pos, game.camera);
  }
  stop(): void {
    if (this.over) return; this.over = true; this.free(); const { game, heap: h } = this, { world } = game.fight.phys, own = h as unknown as { bodies: Parameters<typeof world.removeRigidBody>[0][]; leaf: Parameters<typeof world.removeRigidBody>[0] };
    for (const s of h.apart.sections) { for (const p of [...s.pieces, ...s.loads]) world.removeRigidBody(p.body); if (s.frame) world.removeRigidBody(s.frame); } for (const b of [...own.bodies, own.leaf]) world.removeRigidBody(b);
    game.extras.delete(this); heaps.delete(game); if (now.heap === h) now.heap = now.scene = null; this.own?.removeFromParent();
  }
}
const heaps = new WeakMap<Game, Inside>();
/** the one that is played now, whoever asks */ export const under = (): Heap | null => now.heap, digging = (): Scene | null => now.scene;
/** the heap this game is in now */ export const heapIn = (game: Game): Heap | null => heaps.get(game)?.heap ?? null;

/** he is out of it, or it is over: nothing of the kit's is left */ export const ends = (game: Game): void => { heaps.get(game)?.stop(); };

/** At a fork, standing still: he may listen. (How far he is with it fills the button) */
const listens = (h: Heap): Playing['prompt'] => (h.offer ?? (h.part === 'forks' && h.fork && h.hears < 1 ? { press: 'parry', text: 'Listen', hold: 0.7, far: h.hears } : null));

/** Round what sticks out of the walls of the upper run: the shop's counter and shelves, then the stair's teeth; and to its end */
const STATIONS: readonly (readonly [x: number, z: number])[] = [[X0 + 1.4, 1.1], [X0 + 2.9, 1.1], [X0 + 4.2, -1.1], [X0 + 5.4, -1.1], [X0 + 8, 0], [X0 + 15.4, -1.1], [X0 + 16.6, -1.1], [X0 + 17.1, 1.1], [X0 + 18.6, 1.1], [X0 + 18.8, -1.1], [X0 + 19.8, -1.1], [X0 + 20.1, 1.1], [X0 + 21.6, 1.1], [X1 - 1.8, 0]];
/** Where the arrow leads him under the heap: along the house and round its end, not through the rock at the red door. Before a fork it waits for him; which lane it is, it knows when he does: he has
 *  listened there, or the floor of the other one has gone. In the kit's own metres */
export function leads(p: Vec, heard: (f: Fork) => boolean): Vec {
  const up = p.z < W + 0.4 && p.y > LOW + 0.8; if (up && p.x > X1 - 2.6) return { x: X1 - 1.8, y: LOW - 0.8, z: BACK };
  for (const f of FORKS) {
    const on = (p.x - f.x) * f.way; if ((f.z === 0) !== up || on > 6.2) continue; if (up && on < -1.2) break; const at = (far: number, side = 0): Vec => ({ x: f.x + f.way * far, y: f.y, z: f.z + side * 1.05 });
    if (!heard(f)) return at(-1); /* (out of the lane that was none, back past the end of what parts them, and across) */ if ((p.z - f.z) * f.good < 0.4) return on > 0.25 ? at(-0.3, -f.good) : at(-0.1, f.good); return at(Math.min(6.6, Math.max(1.6, on + 2.5)), f.good);
  }
  if (!up) return { x: DOOR.x + 4, y: 0, z: BACK }; const [x, z] = STATIONS.find(([q]) => q > p.x + 0.25) ?? STATIONS.at(-1)!; return { x, y: IN - 2, z };
}
/** which forks he is done with asking: he has listened, or stands two metres down one of the lanes, or in the hole of the other */
export function knows(h: Heap, known: Set<Fork>): void {
  if (h.fork && h.listening) known.add(h.fork); const p = h.s.hero.pos; for (const f of FORKS) { const on = (p.x - f.x) * f.way; if (Math.abs(p.z - f.z) < W && on > 0 && on < 6.4 && p.y > f.y - 2.6 && (p.y < f.y - 0.8 || (on > 2.2 && p.y < f.y + 1 && (p.z - f.z) * f.good > 0))) known.add(f); }
}
export const down = (sill: boolean): Beat => ({ game, fresh }) => {
  const f = Inside.of(game, sill, fresh), h = f.heap, known = new Set<Fork>(), waits = (): boolean => h.part === 'forks' && !!h.fork && !known.has(h.fork);
  return {
    /** for whoever plays it by keys (tests/one/m7-keys.ts) */ heap: h, scene: h.s,
    get prompt() { return listens(h); }, get count() { return h.count ?? null; }, get shot() { return h.shot; }, get to() { return h.part === 'sill' ? { x: DOOR.x + 1, y: 0, z: DOOR.z } : h.part === 'in' || h.part === 'forks' ? leads(h.s.hero.pos, (q) => known.has(q)) : null; },
    /** (at a fork; between them it is the quest's own line) */ get todo() { return waits() ? { text: 'Stand still and listen' } : null; },
    tick() { h.tick(game.hand); knows(h, known); if (h.ended === 'failed') return 'lost'; return (sill ? h.part === 'out' || h.ended === 'done' : h.part === 'sill') ? 'done' : 'on'; },
    /* (its floors stay under him until he is out of there: `ends`) */ stop() { /* */ },
  } as unknown as Playing;
};
