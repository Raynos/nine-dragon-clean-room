// The way out of the First Station (missions/m11-m15.md, M13, 1 and 2): through the falling water, fifty-four metres of wet rock beside it by hook and ledge, a door
// in the bars whose bolt is on the inside; and the top of the pump shaft, where nine guards have left a rope hanging on purpose. A first plain staging, one place of
// its own. The rock's foot is y 0 and its face z 0; the yard at the shaft's head stands apart, at YARD. What Yun and Fei say, they say unseen so far.
import * as THREE from 'three/webgpu';
import { color, float, mix, mx_noise_float, positionLocal, smoothstep, uniform, vec3 } from 'three/tsl';
import type { Beat, BuildPlace, Game, Mark, Playing } from '../../../pages/one/types';
import type { Anchor, Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { send } from '../../foes/kinds';
import { cliff, Rock } from '../../look/green/cliff';
import { Green } from '../../look/green/green';
import { dice } from '../../look/stand/street';
import { flat, shot } from '../m2/talks';
import { airAt, dressed, ROUND } from '../../look/terrace/city';
import { painted } from '../../look/terrace/furnish';
import { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, y: number, z: number, facing: number): Mark => ({ at: V(x, y + 0.02, z), facing });
/** the water he walks through: how far from the rock, how wide; and the height of the top */
export const WATER = { z: 3.4, half: 6.5, top: 54 } as const;
/** the ledges he climbs by, the last one the top itself; `rest`: wide, to stand and look. As far from one another as mission 6's balconies, which are climbed the same way; the top is out of the hook's reach from the last but two */
export const LEDGES: readonly { x: number; y: number; rest?: true }[] = [{ x: 11, y: 8.2 }, { x: 17.4, y: 16.4 }, { x: 11, y: 24.6, rest: true }, { x: 17.4, y: 32.8 }, { x: 11, y: 41, rest: true }, { x: 17.4, y: 49.2 }, { x: 19.8, y: WATER.top }];
/** how far out from the rock the iron stands that the hook takes; and the door in the bars */
export const IRON = 2.5, /** and how high over the ledge: over the lens, or it hangs between it and him */ HANGS = 2.9, BOLT = V(13.4, WATER.top, -6);
/** the yard at the head of the shaft: its middle and half its side; the shaft's mouth */
export const YARD = { x: 70, y: 90, z: 0, half: 8.5, mouth: { x: 5.4, z: 5.6, half: 1.1 } } as const;
const ROCK: Paint = { scan: 'concrete-cast', tint: [0.3, 0.33, 0.3], wet: 1, grime: 0.9 }, LEDGE: Paint = { ...ROCK, tint: [0.42, 0.44, 0.38] }, RUST: Paint = { scan: 'metal-flaking', tint: [0.5, 0.36, 0.26], wet: 0.8, grime: 0.8 }, PAVE: Paint = { scan: 'paving-slabs', tint: [0.6, 0.6, 0.58], wet: 0.5, grime: 0.6 };

/** a great fall of water, lit gold from behind */
function curtain(wide: number, tall: number, /** how far it leaps out from the lip */ out: number): { mesh: THREE.Mesh; tick(dt: number): void } {
  const t = uniform(0), m = new THREE.MeshStandardNodeMaterial({ roughness: 0.2, transparent: true, side: THREE.DoubleSide, depthWrite: false }), p = positionLocal;
  const run = mx_noise_float(vec3(p.x.mul(1.5), p.y.mul(0.09).add(t.mul(1.7)), 3)).add(mx_noise_float(vec3(p.x.mul(6), p.y.mul(0.3).add(t.mul(5)), 8)).mul(0.6)), foam = smoothstep(-0.55, 0.6, run), edge = smoothstep(wide / 2, wide / 2 - 1.2, p.x.abs());
  m.colorNode = mix(color(0x4a5a50), color(0xe8e6d6), foam); m.emissiveNode = color(0xffb04a).mul(foam.mul(0.1).add(0.03)); m.opacityNode = mix(float(0.74), float(0.97), foam).mul(edge);
  const g = new THREE.PlaneGeometry(wide, tall, 1, 40), at = g.getAttribute('position'); for (let i = 0; i < at.count; i++) at.setZ(i, -out * Math.exp((at.getY(i) - tall / 2) / 2.6)); g.computeVertexNormals(); const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.name = 'the great fall'; return { mesh, tick(dt) { t.value = ((t.value as number) + dt) % 600; } };
}

export const falls: BuildPlace = () => {
  const s = new Set4(), { shape } = s, r = dice(1354), top = WATER.top, anchors: Anchor[] = [], X0 = -14, X1 = 27;
  // the rock, as it broke: one wall to stand against, and lumps on its face that nobody stands on
  s.box(X0, X1, -3, top, -18, 0, ROCK, { unseen: true }); const rock = new Rock(), green = new Green(); shape.box([X0 - 30, -3, -18], [X1 + 30, top - 0.4, -3.2], ROCK);
  for (const [i, x] of [-7, 9, 25].entries()) rock.at([x, -1, -1.9], 0, () => cliff(rock, green, { seed: 131 + i, wide: 16.4, high: top + 1, near: 1, lean: 0.6, green: 0.3 })); for (const [i, [x, z, turn]] of ([[-29, 5, 32], [47, 5, -32], [-52, 24, 55], [70, 24, -55]] as const).entries()) rock.at([x, -2, z], turn, () => cliff(rock, green, { seed: 141 + i, wide: 32, high: top + 8 + 5 * i, near: 0, green: 0.6 }));
  s.floor(X0, X1, 0, 0, 15, LEDGE, 0.8, { wet: true }); for (const [a, b, c, d] of [[X0 - 0.5, X0, 0, 15], [X1, X1 + 0.5, 0, 15], [X0, X1, 15, 15.5]] as const) s.box(a, b, 0, 7, c, d, ROCK, { unseen: true, clear: true });
  shape.box([-120, -1.6, -4], [150, -0.9, 190], { scan: 'plain', tint: [0.05, 0.07, 0.07], wet: 1 });
  for (let i = 0; i < 26; i++) { const x = X0 + r() * (X1 - X0), w = 0.6 + r() * 1.6; shape.box([x, -0.6, 14.4 + r()], [x + w, 0.25 + r() * 0.6, 16 + r()], ROCK, { bevel: 0.12 }); }
  // the bronze doors, standing open, behind the water
  for (const x of [-1, 1]) { shape.box([x * 2.5 - 0.7, 0, 0.62], [x * 2.5 + 0.7, 3.6, 0.76], P.brass, { bevel: 0.03 }); shape.box([x * 1.66 - 0.2, 0, -2], [x * 1.66 + 0.2, 4, 0.66], LEDGE); } shape.box([-1.9, 3.7, -2], [1.9, 4.6, 0.72], LEDGE); shape.box([-1.5, 0, 0.6], [1.5, 3.7, 0.62], { scan: 'plain', tint: [0.8, 0.46, 0.18], glow: 0.1 });
  shape.lamp({ at: [0, 3, 1.4], colour: [1, 0.66, 0.3], power: 70, reach: 14, kind: 'lamp' }); shape.lamp({ at: [0, 20, 1.6], colour: [1, 0.7, 0.36], power: 200, reach: 26, kind: 'lamp' });
  // the ledges, each with an iron over it that the hook takes and a rag on it, so that he sees where it goes
  for (const { x, y, rest } of LEDGES.slice(0, -1)) {
    const w = rest ? 2.6 : 1.8; s.box(x - w, x + w, y - 0.35, y, -2.4, 1.95, LEDGE, { tone: 'floor', bevel: 0.06 }); shape.box([x - w + 0.25, y - 1.2, -2.4], [x + w - 0.35, y - 0.3, 1.25], ROCK, { bevel: 0.2 }); anchors.push({ id: `iron ${y}`, x, y: y + HANGS, z: IRON, land: V(x, y, 0.95) });
    shape.tube([[x - 1.5, y + HANGS, IRON], [x + 1.5, y + HANGS, IRON]], 0.04, RUST, 7, true); for (const k of [-1.45, 1.45]) shape.tube([[x + k, y + HANGS + 0.5, -2], [x + k, y + HANGS, IRON]], 0.035, RUST, 6, true); shape.box([x - 1.25, y + HANGS - 0.42, IRON - 0.015], [x - 0.95, y + HANGS - 0.02, IRON + 0.015], { scan: 'plain', tint: [0.62, 0.12, 0.08] }); if (rest) s.lamp([x + 2.1, y + 1.7, 0.3], [1, 0.7, 0.36], 14, 8);
  }
  const last = LEDGES[LEDGES.length - 1]!; anchors.push({ id: 'the top', x: last.x, y: top + 1.1, z: 0.1, land: V(last.x, top, -1.2) }); shape.tube([[last.x - 1.6, top + 1.05, 0.1], [last.x + 1.6, top + 1.05, 0.1]], 0.04, RUST, 7, true); for (const k of [-1.5, 1.5]) shape.tube([[last.x + k, top, 0.1], [last.x + k, top + 1.05, 0.1]], 0.035, RUST, 6);
  // the top: rock at both sides, and steel bars right across, one square of them a door
  for (const [a, b] of [[X0, 5], [22, X1]]) s.box(a, b, top, top + 7, -18, 0, ROCK); shape.box([5, top, -18], [22, top + 7, -13], { scan: 'plain', tint: [0.02, 0.02, 0.02] }); s.box(5, 22, top, top + 5, BOLT.z - 0.1, BOLT.z + 0.1, RUST, { unseen: true, clear: true });
  for (let x = 5.2; x < 22; x += 0.42) shape.tube([[x, top, BOLT.z], [x, top + 5, BOLT.z]], 0.03, RUST, 5); for (const y of [0.1, 1.7, 3.3, 4.9]) shape.box([5, top + y, BOLT.z - 0.05], [22, top + y + 0.09, BOLT.z + 0.05], RUST); for (const x of [-0.65, 0.65]) shape.box([BOLT.x + x - 0.06, top, BOLT.z - 0.08], [BOLT.x + x + 0.06, top + 2.1, BOLT.z + 0.1], RUST); shape.box([BOLT.x - 0.9, top + 1.05, BOLT.z + 0.08], [BOLT.x - 0.35, top + 1.13, BOLT.z + 0.16], P.brass);
  s.lamp([BOLT.x + 2.4, top + 2.6, BOLT.z + 0.4], [1, 0.7, 0.36], 16, 9);
  // the yard at the shaft's head: slabs, a low wall, sheds, and Yun's rope over the mouth
  const { x: yx, y: yy, z: yz, half: q, mouth } = YARD; s.floor(yx - q, yx + q, yy, yz - q, yz + q, PAVE, 3); for (const [a, b, c, d] of [[-q, q, -q - 0.3, -q], [-q, q, q, q + 0.3], [-q - 0.3, -q, -q, q], [q, q + 0.3, -q, q]] as const) { shape.box([yx + a, yy, yz + c], [yx + b, yy + 0.9, yz + d], P.brick, { bevel: 0.03 }); s.box(yx + a, yx + b, yy, yy + 6, yz + c, yz + d, P.brick, { unseen: true, clear: true }); }
  const mx = yx + mouth.x; shape.box([mx - mouth.half, yy, yz + mouth.z - mouth.half], [mx + mouth.half, yy + 0.02, yz + mouth.z + mouth.half], { scan: 'plain', tint: [0.01, 0.01, 0.01] }); for (const k of [-1, 1]) { shape.box([mx + k * mouth.half - 0.1, yy, yz + mouth.z - mouth.half], [mx + k * mouth.half + 0.1, yy + 0.3, yz + mouth.z + mouth.half], RUST); shape.tube([[mx + k * 1.5, yy, yz + mouth.z], [mx, yy + 3.2, yz + mouth.z]], 0.07, RUST, 8); } shape.tube([[mx, yy + 3.15, yz + mouth.z], [mx, yy - 1, yz + mouth.z]], 0.025, { scan: 'plain', tint: [0.6, 0.5, 0.34] }, 6);
  s.box(yx - q, yx - q + 2.6, yy, yy + 2.6, yz + 3.8, yz + 7.6, { scan: 'metal-sheet', tint: [0.4, 0.5, 0.5], grime: 0.8 });
  // the valley round the yard: mission 6's rings of houses, without those that would stand in the rock or before it
  const town = ROUND.map((h) => [h[0] + yx, h[1] + yy, h[2] + yz, ...h.slice(3)] as unknown as (typeof ROUND)[number]).filter((h) => h[0] > 52 || h[2] < -34), eyes = [[0, 1.7, 4.4], [-7, 1.7, -6], [7, 1.7, -6], [7, 1.7, 6]].map(([x, y, z]) => [yx + x!, yy + y!, yz + z!] as const);
  const water = curtain(WATER.half * 2, top + 1.6, WATER.z + 1), more = curtain(6, top + 1.6, 3); water.mesh.position.set(0, (top + 0.4) / 2, WATER.z); more.mesh.position.set(-11, (top + 0.4) / 2, 2);
  return {
    look: { shapes: { all: shape }, wet: s.wet, rock, green }, ground: { solids: s.solids, anchors }, solids: s.light, lamps: shape.lamps, things: [water.mesh, more.mesh, ...(painted() ? [dressed(eyes as never, airAt(17.2), 0, town as never)] : [])], draw(dt) { water.tick(dt); more.tick(dt); }, lights: { clock: 17.2, open: 0.85, faces: 1.1 }, gone: -4,
    marks: { start: mark(0, 0, 1.7, 0), foot: mark(8, 0, 6.5, Math.PI), lip: mark(last.x, top, -2, Math.PI), yard: mark(yx, yy, yz + 4.4, Math.PI) }, box: { min: V(X0, -0.5, -q), max: V(yx + q, yy + 2, 15) },
  };
};

/** he stands between the doors and the falling water, so long (s) */
const FIRST = 2.2;
/** He walks into the water. Outside, the lens turns back with him for three seconds: the river, coming down out of the light */
export const fall: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); const { hero } = game, to = V(0, 0, WATER.z + 3.6); let out = -1, wet = false, seen = 0;
  return {
    get hands() { return out < 0 && seen > FIRST ? 'walk' as const : 'none' as const; }, to, skip() { game.put('foot'); out = 9; },
    tick(dt) { seen += dt; if (!wet && hero.pos.z > WATER.z - 0.3) { wet = true; game.sound('step_wet', hero.pos); } if (out < 0 && hero.pos.z > WATER.z + 3) out = 0; if (out >= 0) out += dt; return out > 3.4 ? 'done' : 'on'; },
    lens() { if (seen < FIRST) return shot(V(-4.6 + 0.25 * seen, 1.75, 2.5), V(1.2, 1.35, 1.7), 58); if (out < 0) return null; const k = Math.min(1, out / 3), e = k * k * (3 - 2 * k); return shot(V(3.2, 1.5, 13.6), V(0, 2 + 25 * e, WATER.z), 58); }, stop() { /* nothing stays */ },
  } as Playing;
};

/** what is said on the way up, and from how high on (m) */
export const SAID: readonly (readonly [high: number, line: string])[] = [[7, 'last-part'], [7, 'hear'], [15, 'fall'], [31, 'minute'], [31, 'clock'], [48, 'stayed'], [48, 'window']];
/** Up beside it. Whoever falls begins again at the last ledge he stood on, and not at the foot */
export const climb: Beat = ({ game, fresh }) => {
  if (fresh) game.put('foot'); const { hero } = game; let best = -1, n = 0, since = 9, done = false, word: (() => void) | null = null; const at = (): Vec => { const l = LEDGES[Math.min(LEDGES.length - 1, best + 1)]!; return best >= LEDGES.length - 1 ? V(BOLT.x, BOLT.y, BOLT.z + 0.9) : V(l.x, l.y, 0.95); };
  return {
    hands: 'all', get to() { return at(); }, skip() { game.put('lip'); done = true; },
    use: () => (best >= LEDGES.length - 1 && flat(hero.pos, BOLT) < 1.9 ? { at: V(BOLT.x, BOLT.y + 1.1, BOLT.z), word: 'Draw the bolt', press() { done = true; game.sound('lever', BOLT); } } : null),
    tick(dt) {
      since += dt; const { pos } = hero; if (hero.grounded) LEDGES.forEach((l, i) => { if (i > best && Math.abs(pos.y - l.y) < 0.6 && pos.x > 5 && pos.x < 22) best = i; });
      const l = LEDGES[best]; if (l && pos.y < l.y - 7) game.put({ at: V(l.x, l.y + 0.05, best === LEDGES.length - 1 ? -1.2 : 0.95), facing: Math.PI });
      if (n < SAID.length && pos.y > SAID[n]![0] && since > 3.6) { word?.(); word = game.says(`m13/climb.${SAID[n]![1]}`); n++; since = 0; } return done ? 'done' : 'on';
    },
    stop() { word?.(); },
  } as Playing;
};

/** Who waits at the top: nine, and most of them never get a shield up. `calm`: they stand with their backs to him so long (s); `level`: tired men, and by the try; `most`: so many of them come at him at once */
export const NINE = { who: ['baton', 'baton', 'baton', 'baton', 'baton', 'baton', 'baton', 'baton', 'shield'], level: [9, 8, 7], calm: 2.8, most: 4, sun: 4 } as const;
export class Nine {
  state: 'on' | 'won' | 'lost' = 'on'; t = 0; readonly men: Foe[];
  constructor(private readonly game: Pick<Game, 'fight'>, tries = 0) {
    this.men = NINE.who.map((id, i) => { const a = Math.PI + (i - 4) * 0.27, d = 4.6 + (i % 3) * 1.5, f = send(game.fight, id, NINE.level[Math.min(tries, NINE.level.length - 1)]!, V(YARD.x + Math.sin(a) * d, YARD.y + 0.05, YARD.z + 3.4 + Math.cos(a) * d), { facing: Math.PI, committed: true }); return f; });
  }
  get up(): Foe[] { return this.men.filter((f) => f.alive && !f.gone && !f.yielded); }
  tick(dt: number): void {
    if (this.state !== 'on') return; this.t += dt; const { up } = this, awake = up.filter((f) => f.awake).length; if (this.t > NINE.calm && awake < NINE.most) up.find((f) => !f.awake)?.wake();
    if (this.game.fight.fighter.down || !this.game.fight.fighter.alive) this.state = 'lost'; else if (!up.length) this.state = 'won';
  }
  stop(): void { for (const f of this.men) if (!f.gone) this.game.fight.remove(f); }
}
/** Then the sun, and the whole valley */
export const shaft: Beat = ({ game, tries }) => {
  game.put('yard'); const nine = new Nine(game, tries); let sun = 0;
  return {
    nine, get hands() { return sun > 0.8 ? 'none' as const : 'all' as const; }, tick(dt: number) { nine.tick(dt); if (nine.state === 'lost') return 'lost'; if (nine.state === 'won') sun += dt; return sun > NINE.sun ? 'done' : 'on'; },
    lens: () => { if (sun <= 0.8) return null; const k = (sun - 0.8) / (NINE.sun - 0.8), h = game.hero.pos; return shot(V(h.x + 1.6, h.y + 1.7, h.z + 3.2 + 0.5 * k), V(h.x - 0.5, h.y + 2.2, h.z - 12), 58); }, stop() { nine.stop(); },
  } as unknown as Playing;
};
