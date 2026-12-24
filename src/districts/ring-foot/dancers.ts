// Who dances on the glass floor. Two of the city's crowd can't hold each other, so these are moved here and drawn with it (src/zone/people.ts, `Guests`): four couples who turn round the floor to a
// quick two, and three who dance by themselves. They make room for him.
import { Quaternion, Vector3 } from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import type { Bend } from '../../crowd/poses';
import type { Live } from '../../crowd/view';
import type { Doll } from '../../town/jobs';
import type { StreetVoiceId } from '../../town/lines';
import { brings } from '../../zone/people';
import { DYES } from './paint';
import { DANCE, floorOf, AT, on, toCity } from './where';

type Mine = { -readonly [K in keyof Live]: Live[K] } & { pos: Vec; vel: Vec };
/** seconds a step takes, and m from one's middle to the other's */
const BEAT = .46, APART = .52, MIDDLE = { x: 0, z: 11.4 }, RING = 2.35, VOICES: readonly StreetVoiceId[] = ['porter', 'bun', 'tiles', 'shop', 'skewer', 'granny'];
const p = new Vector3(), bend = new Vector3(), q = new Quaternion(), r = new Quaternion(), UP = new Vector3(0, 1, 0), AHEAD = new Vector3(1, 0, 0);
const hand = (d: Doll, side: 'L' | 'R', x: number, y: number, z: number, out = .7): void => d.reach(`arm${side}`, `fore${side}`, `hand${side}`, p.set(x, y, z), bend.set(side === 'L' ? out : -out, -1, -.2));
const tip = (d: Doll, bone: string, over: number, left = 0): void => { const i = d.rig.id[bone]!, up = d.rig.parent[i]!; r.setFromAxisAngle(AHEAD, over).premultiply(q.setFromAxisAngle(UP, left)); r.multiply(d.wq[i]!); d.q[i]!.copy(up < 0 ? r : q.copy(d.wq[up]!).invert().multiply(r)); d.solve(); };
/** the feet step from side to side, one a beat, and the hips go with them */
function steps(d: Doll, beat: number, side: 1 | -1): void {
  const feet = (['L', 'R'] as const).map((k) => ({ k, i: d.rig.id[`foot${k}`]!, at: d.wp[d.rig.id[`foot${k}`]!]!.clone(), turn: d.wq[d.rig.id[`foot${k}`]!]!.clone() })), sway = Math.sin(beat * Math.PI); d.hips.y += -.03 - .022 * Math.cos(beat * Math.PI * 2); d.hips.x += .045 * sway * side; d.solve();
  for (const { k, i, at, turn } of feet) { const u = (beat + (k === 'L' ? 0 : 1)) % 2, e = u < 1 ? Math.sin(Math.PI * u) : 0; at.y += .07 * e; at.x += (k === 'L' ? .07 : -.07) * e * side; d.reach(`thigh${k}`, `shin${k}`, `foot${k}`, at, bend.set(0, 0, 1)); d.q[i]!.copy(q.copy(d.wq[d.rig.parent[i]!]!).invert().multiply(turn)); d.solve(); }
}
const leads = (beat: () => number): Bend => (d) => { steps(d, beat(), 1); tip(d, 'neck', -.02, .15); hand(d, 'L', .44, 1.3, APART / 2, .6); hand(d, 'R', -.12, 1.12, APART + .04, .95); };
const follows = (beat: () => number): Bend => (d) => { steps(d, beat(), -1); tip(d, 'neck', -.05, .25); hand(d, 'R', -.44, 1.3, APART / 2, .6); hand(d, 'L', .17, 1.35, APART - .06, .8); };
const alone = (beat: () => number, high: boolean): Bend => (d) => { const b = beat(), w = Math.sin(b * Math.PI); steps(d, b, 1); tip(d, 'chest', .03, .2 * w); if (high) { hand(d, 'L', .3 + .08 * w, 1.72 + .08 * w, .12, .9); hand(d, 'R', -.3 + .08 * w, 1.72 - .08 * w, .12, .9); } else { hand(d, 'L', .3, 1.12 + .13 * w, .26, 1); hand(d, 'R', -.3, 1.12 - .13 * w, .26, 1); } };
function guest(id: string, n: number, pose: Bend): Mine {
  const seed = 8101 + n * 37, coat = DYES[n % DYES.length]!, legs = n % 2 ? coat : [.05, .05, .06] as const; return { who: { id: `ring-foot/dances-${id}`, role: 'watcher', voice: VOICES[n % VOICES.length]!, seed, pace: 0, stops: [], walks: [] }, pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, facing: 0, doing: 'stand', look: null, far: 0, idle: true, act: null, job: null, pose, holds: [], own: [.5, .5, .46], wears: { coat, trim: DYES[(n + 3) % DYES.length]!, legs } } as unknown as Mine;
}
/** a place on the floor, in the city's metres */
const place = (x: number, z: number): Vec => toCity(on(DANCE, x, .04, z));
export class Dance {
  private t = 0; readonly all: Mine[] = []; private readonly pairs: { he: Mine; she: Mine; at: number; turn: number; out: number }[] = []; private readonly ones: { is: Mine; x: number; z: number; out: number }[] = [];
  constructor(phone = false) {
    let n = 0; const beat = (seed: number) => (): number => this.t / BEAT + seed; for (let i = 0; i < (phone ? 2 : 4); i++) { const b = beat(hash2(i, 5) * .16); this.pairs.push({ he: guest(`he-${i}`, n++ * 2, leads(b)), she: guest(`she-${i}`, n++ * 2 + 1, follows(b)), at: i / (phone ? 2 : 4) * Math.PI * 2, turn: i * 1.9, out: 0 }); }
    for (const [i, [x, z]] of ([[-.2, 11.3], [-4.6, 14.6], [4.7, 12]] as const).slice(0, phone ? 1 : 3).entries()) this.ones.push({ is: guest(`one-${i}`, 20 + i, alone(beat(i * .08), i === 0)), x, z, out: 0 }); for (const c of this.pairs) this.all.push(c.he, c.she); for (const o of this.ones) this.all.push(o.is); this.now(0, null);
  }
  now(dt: number, hero: Vec | null): readonly Live[] {
    this.t += dt; const near = (o: Vec): number => (hero && Math.abs(hero.y - o.y) < 2 ? Math.hypot(hero.x - o.x, hero.z - o.z) : 99);
    for (const c of this.pairs) {
      const spot = (at: number, out: number): Vec => place(MIDDLE.x + Math.sin(at) * (RING + out) * 1.25, MIDDLE.z + Math.cos(at) * (RING + out)), d = near(spot(c.at, c.out)); c.out += ((d < 1.5 ? .85 : 0) - c.out) * Math.min(1, dt * 2.4); if (d > 1.15) c.at -= .2 * dt; c.turn += .95 * dt;
      const o = spot(c.at, c.out), x = Math.sin(c.turn) * APART / 2, z = Math.cos(c.turn) * APART / 2; Object.assign(c.he.pos, { x: o.x - x, y: o.y, z: o.z - z }); Object.assign(c.she.pos, { x: o.x + x, y: o.y, z: o.z + z }); c.he.facing = c.turn; c.she.facing = c.turn + Math.PI;
    }
    for (const [i, o] of this.ones.entries()) { const d = near(place(o.x, o.z)); o.out += ((d < 1.1 ? .8 : 0) - o.out) * Math.min(1, dt * 2.4); Object.assign(o.is.pos, place(o.x + o.out, o.z)); o.is.facing = Math.sin(this.t * .5 + i * 2) * 1.2 + i * 2.1; } return this.all;
  }
}
const MID = place(0, 11.4);
/** they dance as long as he is so near that he could see it */
export function dances(game: Game, phone: boolean): Extra { const d = new Dance(phone), y = AT.y + floorOf(DANCE), away = brings(game.scene, { on: 'ring-foot', box: { min: { x: MID.x - 7, y: y - 1, z: MID.z - 7 }, max: { x: MID.x + 7, y: y + 3, z: MID.z + 7 } }, wakes: 26, now: (dt) => d.now(dt, game.hero.pos) }); return { stop: away }; }
