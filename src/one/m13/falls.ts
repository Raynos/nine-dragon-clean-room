// The way out of the First Station (missions/m11-m15.md, M13, 1 and 2): through the falling water before its front door, fifty metres of wet rock beside it by hook and ledge, a
// door in the bars whose bolt is on the inside; and the top of the pump shaft, where nine guards have left a rope hanging on purpose. The rock, the pit and its pumps are the
// city's own (where.ts); the water, the stones before the door, the shelves with their irons, the bars and the rope are here only while it is played. What Yun and Fei say, they
// say unseen so far.
import * as THREE from 'three/webgpu';
import { color, float, mix, mx_noise_float, positionLocal, smoothstep, uniform, vec3 } from 'three/tsl';
import type { Beat, Game, Playing } from '../../../pages/one/types';
import type { Anchor, Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { send } from '../../foes/kinds';
import type { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import { dice } from '../../look/stand/street';
import type { Lends } from '../../zone/city/lent';
import { flat, shot } from '../m2/talks';
import type { Doorway } from '../m3/where';
import { CLIMB, FALL, FOOT, TOP, YARD } from './where';
import { nearestOf, stillMen } from '../../zone/stories/beats';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** the water he walks through, in the door's metres: how far out, half as wide, and how high it falls from */
export const WATER = { z: 3.4, half: 6.5, top: CLIMB.at.y + TOP - FALL.at.y } as const;
/** the shelves he climbs by, in the rock's metres, the last one the top itself; `rest`: wide, to stand and look. The last lies between two beams of the trestle that stands up there */
export const LEDGES: readonly { x: number; y: number; rest?: true }[] = [{ x: 11, y: 8.2 }, { x: 17.4, y: 16.4 }, { x: 11, y: 24.6, rest: true }, { x: 17.4, y: 32.8 }, { x: 11, y: 41, rest: true }, { x: 17.4, y: 49.2 }, { x: 18.9, y: TOP }];
/** how far out from the rock the iron stands that the hook takes; and the door in the bars, before the house on top */
export const IRON = 2.5, /** and how high over the shelf: over the lens, or it hangs between it and him */ HANGS = 2.9, /** along the top runs the river bank's own iron rail (src/districts/river-bank/plan.ts, RAIL): the hook takes that, and he comes down behind it */ RAIL = 1.1, BOLT = V(13.4, TOP, -4);
/** the bars: from where to where along the rock */ const BARS = [8.6, 18.2] as const;
/** the shaft's mouth in the pit, with the rope over it */
export const MOUTH = { x: 4.4, z: -6.2, half: 1.1 } as const;
const ROCK: Paint = { scan: 'concrete-cast', tint: [0.3, 0.33, 0.3], wet: 1, grime: 0.9 }, LEDGE: Paint = { ...ROCK, tint: [0.42, 0.44, 0.38] }, RUST: Paint = { scan: 'metal-flaking', tint: [0.5, 0.36, 0.26], wet: 0.8, grime: 0.8 };

/** a great fall of water, lit gold from behind */
export function curtain(wide: number, tall: number, /** how far it leaps out from the lip */ out: number): { mesh: THREE.Mesh; tick(dt: number): void } {
  const t = uniform(0), m = new THREE.MeshStandardNodeMaterial({ roughness: 0.2, transparent: true, side: THREE.DoubleSide, depthWrite: false }), p = positionLocal;
  const run = mx_noise_float(vec3(p.x.mul(1.5), p.y.mul(0.09).add(t.mul(1.7)), 3)).add(mx_noise_float(vec3(p.x.mul(6), p.y.mul(0.3).add(t.mul(5)), 8)).mul(0.6)), foam = smoothstep(-0.55, 0.6, run), edge = smoothstep(wide / 2, wide / 2 - 1.2, p.x.abs());
  m.colorNode = mix(color(0x4a5a50), color(0xe8e6d6), foam); m.emissiveNode = color(0xffb04a).mul(foam.mul(0.1).add(0.03)); m.opacityNode = mix(float(0.74), float(0.97), foam).mul(edge);
  const g = new THREE.PlaneGeometry(wide, tall, 1, 40), at = g.getAttribute('position'); for (let i = 0; i < at.count; i++) at.setZ(i, -out * Math.exp((at.getY(i) - tall / 2) / 2.6)); g.computeVertexNormals(); const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.name = 'the great fall'; return { mesh, tick(dt) { t.value = ((t.value as number) + dt) % 600; } };
}
/** it, where it falls before the door, in the door's metres */
export function water(): ReturnType<typeof curtain> { const w = curtain(WATER.half * 2, WATER.top + 1.6, WATER.z + 1); w.mesh.position.set(0, (WATER.top + 0.4) / 2, WATER.z); return w; }

/** Before the door, in its metres: old stones to stand on with a low kerb round them, and the two bronze doors, standing open */
export function stones(s: Set4): void {
  const { shape } = s, r = dice(1354), x0 = -6.5, x1 = 8.9, z0 = 0.62, z1 = 28; s.floor(x0, x1, 0, z0, z1, LEDGE, 0.9, { wet: true }); shape.box([x0 + 0.3, -3, z0 + 0.4], [x1 - 0.3, -0.9, z1 - 0.3], ROCK);
  s.box(x0, x0 + 0.4, 0, 0.55, z0, z1, LEDGE, { bevel: 0.05 }); s.box(x0, x1, 0, 0.55, z1 - 0.4, z1, LEDGE, { bevel: 0.05 });
  for (let i = 0; i < 22; i++) { const z = z0 + 0.5 + r() * (z1 - z0 - 2), w = 0.5 + r() * 1.3; shape.box([x0 - 0.4 - r(), -1.4, z], [x0 + 0.1, 0.1 + r() * 0.4, z + w], ROCK, { bevel: 0.12 }); }
  for (const x of [-1, 1]) { shape.box([x * 2.05 - 0.6, 0, 0.62], [x * 2.05 + 0.6, 2.5, 0.74], P.brass, { bevel: 0.03 }); shape.box([x * 2.72 - 0.1, 0, 0.5], [x * 2.72 + 0.1, 2.7, 0.8], LEDGE); } shape.box([-2.82, 2.6, 0.5], [2.82, 3.1, 0.82], LEDGE); shape.box([-1.45, 0, 0.6], [1.45, 2.6, 0.64], { scan: 'plain', tint: [0.8, 0.46, 0.18], glow: 0.1 });
}
/** Up the rock, in its metres: a shelf at each height with an iron over it that the hook takes and a rag on it, so that he sees where it goes; at the top steel bars right across, one square of them a door */
export function shelves(s: Set4): void {
  const { shape } = s, last = LEDGES[LEDGES.length - 1]!, RAG: Paint = { scan: 'plain', tint: [0.62, 0.12, 0.08] };
  for (const { x, y, rest } of LEDGES.slice(0, -1)) {
    const w = rest ? 2.6 : 1.8; s.box(x - w, x + w, y - 0.35, y, -1.4, 1.95, LEDGE, { tone: 'floor', bevel: 0.06 }); shape.box([x - w + 0.25, y - 1.2, -1.4], [x + w - 0.35, y - 0.3, 1.25], ROCK, { bevel: 0.2 });
    shape.tube([[x - 1.5, y + HANGS, IRON], [x + 1.5, y + HANGS, IRON]], 0.04, RUST, 7, true); for (const k of [-1.45, 1.45]) shape.tube([[x + k, y + HANGS + 0.5, -1], [x + k, y + HANGS, IRON]], 0.035, RUST, 6, true); shape.box([x - 1.25, y + HANGS - 0.42, IRON - 0.015], [x - 0.95, y + HANGS - 0.02, IRON + 0.015], RAG);
    if (rest) shape.box([x + 2.01, y + 1.57, 0.21], [x + 2.19, y + 1.83, 0.39], { scan: 'plain', tint: [1, 0.7, 0.36], glow: 0.75 }, { bevel: 0.04 });
  }
  shape.box([last.x - 0.15, TOP + RAIL - 0.45, 0.08], [last.x + 0.15, TOP + RAIL + 0.02, 0.11], RAG);
  const [a, b] = BARS, { x, z } = BOLT; s.box(a, b, TOP, TOP + 4.2, z - 0.08, z + 0.08, RUST, { unseen: true, clear: true }); shape.box([a, TOP, z - 0.9], [b, TOP + 4.2, z - 0.7], { scan: 'plain', tint: [0.02, 0.02, 0.02] });
  for (let q = a + 0.2; q < b; q += 0.42) shape.tube([[q, TOP, z], [q, TOP + 4.2, z]], 0.03, RUST, 5); for (const y of [0.1, 1.7, 3.3, 4.1]) shape.box([a, TOP + y, z - 0.05], [b, TOP + y + 0.09, z + 0.05], RUST);
  for (const q of [-0.65, 0.65]) shape.box([x + q - 0.06, TOP, z - 0.08], [x + q + 0.06, TOP + 2.1, z + 0.1], RUST); shape.box([x - 0.9, TOP + 1.05, z + 0.08], [x - 0.35, TOP + 1.13, z + 0.16], P.brass);
}
/** Yun's rope over the shaft's mouth, in the pit's metres */
export function rope(s: Set4): void {
  const { shape } = s, { x, z, half } = MOUTH; shape.box([x - half, 0, z - half], [x + half, 0.03, z + half], { scan: 'plain', tint: [0.01, 0.01, 0.01] });
  for (const k of [-1, 1]) { shape.box([x + k * half - 0.1, 0, z - half], [x + k * half + 0.1, 0.3, z + half], RUST); shape.tube([[x + k * 1.5, 0, z], [x, 3.2, z]], 0.07, RUST, 8); } shape.tube([[x, 3.15, z], [x, 0.02, z]], 0.025, { scan: 'plain', tint: [0.6, 0.5, 0.34] }, 6);
}
/** what his hook takes on the rock, in the city's metres */
export const irons = (): Anchor[] => LEDGES.map(({ x, y }, i): Anchor => { const top = i === LEDGES.length - 1; return { id: top ? 'm13 the top' : `m13 iron ${y}`, ...CLIMB.to(x, y + (top ? RAIL : HANGS), top ? 0.1 : IRON), land: CLIMB.to(x, top ? y + RAIL + 0.1 : y, top ? -1.2 : 0.95) }; });
const lent = (d: Doorway, x: number, y: number, z: number, power: number): Lends => { const p = d.to(x, y, z); return { at: [p.x, p.y, p.z], colour: [1, 0.68, 0.33], power }; };
/** the light behind the water, on the two shelves to rest on, and by the bolt */
export const LIGHTS: readonly Lends[] = [lent(FALL, 0, 2.6, 1.7, 40), lent(FALL, 0, 14, 1.4, 90), ...LEDGES.filter((l) => l.rest).map((l) => lent(CLIMB, l.x + 2.1, l.y + 1.6, 0.7, 16)), lent(CLIMB, BOLT.x + 2.4, TOP + 2.6, BOLT.z + 0.5, 16)];

/** he stands between the doors and the falling water, so long (s) */
const FIRST = 2.2;
/** He walks into the water. Outside, the lens turns back with him for three seconds: the river, coming down out of the light */
export const fall: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); const { hero } = game, to = V(0, 0, WATER.z + 3.6); let out = -1, wet = false, seen = 0;
  return {
    get hands() { return out < 0 && seen > FIRST ? 'walk' as const : 'none' as const; }, to, skip() { game.put('through'); out = 9; },
    tick(dt) { seen += dt; if (!wet && hero.pos.z > WATER.z - 0.3) { wet = true; game.sound('step_wet', hero.pos); } if (out < 0 && hero.pos.z > WATER.z + 3) out = 0; if (out >= 0) out += dt; return out > 3.4 ? 'done' : 'on'; },
    lens() { if (seen < FIRST) return shot(V(-4.6 + 0.25 * seen, 1.75, 2.6), V(1.2, 1.35, 1.7), 58); if (out < 0) return null; const k = Math.min(1, out / 3), e = k * k * (3 - 2 * k); return shot(V(-3.2, 1.5, 15.6), V(0, 2 + 25 * e, WATER.z), 58); }, stop() { /* nothing stays */ },
  } as Playing;
};

/** what is said on the way up, and from how high on (m over the stones) */
export const SAID: readonly (readonly [high: number, line: string])[] = [[4, 'last-part'], [4, 'hear'], [12, 'fall'], [28, 'minute'], [28, 'clock'], [45, 'stayed'], [45, 'window']];
/** Up beside it. Whoever falls begins again at the last shelf he stood on, and not at the foot */
export const climb: Beat = ({ game, fresh }) => {
  if (fresh) game.put('foot'); const { hero } = game; let best = -1, n = 0, since = 9, done = false, word: (() => void) | null = null; const at = (): Vec => { const l = LEDGES[Math.min(LEDGES.length - 1, best + 1)]!; return best >= LEDGES.length - 1 ? V(BOLT.x, BOLT.y, BOLT.z + 0.9) : V(l.x, l.y, 0.95); };
  return {
    hands: 'all', get to() { return at(); }, skip() { game.put('lip'); done = true; },
    use: () => (best >= LEDGES.length - 1 && flat(hero.pos, BOLT) < 1.9 ? { at: V(BOLT.x, BOLT.y + 1.1, BOLT.z), word: 'Draw the bolt', press() { done = true; game.sound('lever', BOLT); } } : null),
    tick(dt) {
      since += dt; const { pos } = hero; if (hero.grounded) LEDGES.forEach((l, i) => { if (i > best && Math.abs(pos.y - l.y) < 0.6 && pos.x > 5 && pos.x < 22 && pos.z < 3) best = i; });
      const l = LEDGES[best]; if (l && pos.y < l.y - 7) game.put({ at: V(l.x, l.y + 0.05, best === LEDGES.length - 1 ? -1.6 : 0.95), facing: Math.PI }); /* (over the kerb, into the river's bed) */ else if (!l && pos.y < FOOT - 1.5) game.put('foot');
      if (n < SAID.length && pos.y - FOOT > SAID[n]![0] && since > 3.6) { word?.(); word = game.says(`m13/climb.${SAID[n]![1]}`); n++; since = 0; } return done ? 'done' : 'on';
    },
    stop() { word?.(); },
  } as Playing;
};

/** Who waits at the top: nine, and most of them never get a shield up. `calm`: they stand with their backs to him so long (s); `level`: tired men, and by the try; `most`: so many of them come at him at once */
export const NINE = { who: ['baton', 'baton', 'baton', 'baton', 'baton', 'baton', 'baton', 'baton', 'shield'], level: [9, 8, 7], calm: 2.8, most: 4, sun: 4 } as const;
/** where they stand between the pumps, in the pit's metres; the last is the one with the shield */
export const POSTS: readonly (readonly [x: number, z: number])[] = [[-3, 0.5], [-1.5, 0.5], [-0.3, 0], [-4.8, 0], [-3.5, -2], [-2, -2], [-5.5, -2.2], [-3, -6.5], [-1, -1.3]];
let gang: Nine | null = null;
/** those he fights just now: whoever plays it by keys asks (tests/one/m13-hands.ts) */
export const guards = (): Nine | null => gang;
export class Nine {
  state: 'on' | 'won' | 'lost' = 'on'; t = 0; readonly men: Foe[];
  /** (a fight is told in the city's metres, whatever place it is in) */
  constructor(private readonly game: Pick<Game, 'fight'>, tries = 0) { this.men = NINE.who.map((id, i) => { const [x, z] = POSTS[i]!; return send(game.fight, id, NINE.level[Math.min(tries, NINE.level.length - 1)]!, YARD.to(x, 0.05, z), { facing: Math.PI + YARD.out, committed: true }); }); }
  get up(): Foe[] { return this.men.filter((f) => f.alive && !f.gone && !f.yielded); }
  tick(dt: number): void {
    if (this.state !== 'on') return; this.t += dt; const { up } = this, awake = up.filter((f) => f.awake).length; if (this.t > NINE.calm && awake < NINE.most) up.find((f) => !f.awake)?.wake();
    if (this.game.fight.fighter.down || !this.game.fight.fighter.alive) this.state = 'lost'; else if (!up.length) this.state = 'won';
  }
  stop(): void { for (const f of this.men) if (!f.gone) this.game.fight.remove(f); }
}
/** Then the sun, and the whole valley */
export const shaft: Beat = ({ game, tries }) => {
  game.put('yard'); const nine = (gang = new Nine(game, tries)), next = nearestOf(() => nine.up, () => game.hero.pos, (p) => YARD.from(p)); let sun = 0;
  return {
    nine, get still() { return stillMen(nine.up.length, NINE.who.length, 'Beat the guards at the pumps', 'Beat the last guard at the pumps'); }, get to() { return next(); }, get hands() { return sun > 0.8 ? 'none' as const : 'all' as const; }, tick(dt: number) { nine.tick(dt); if (nine.state === 'lost') return 'lost'; if (nine.state === 'won') sun += dt; return sun > NINE.sun ? 'done' : 'on'; },
    lens: () => { if (sun <= 0.8) return null; const k = (sun - 0.8) / (NINE.sun - 0.8), h = game.hero.pos; return shot(V(h.x + 1.2, h.y + 1.5, h.z + 2.2 + 0.4 * k), V(h.x - 0.4, h.y + 3.4 + 2.5 * k, h.z - 9), 58); }, stop() { nine.stop(); gang = null; },
  } as unknown as Playing;
};
