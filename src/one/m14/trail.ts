// Mission 14, part 2, the ward (missions/m11-m15.md): twenty beds, two guards who turn every hand up to a torch, and drops of blood that lead to the last bed.
// He can't fight in here. The rules of going without a sound are the kit's (src/kit/hush.ts), the room is as long and as wide as the kit's own, which a bot has
// been through (src/kit/rooms/ward.ts); what is new is the end: he is under the last bed when the hound comes in on the same trail, and an old woman whose eyes
// are shut slides her slipper over the drop. It stands there for three breaths. Then it goes. Plain numbers and no renderer.
//
//   const trail = new Trail(hero, place, { on });    trail.tick(hands) once a tick;    trail.ended: null, 'done', 'failed'
import type { Vec } from '../../core/hook';
import type { Place } from '../../core/place';
import { angDiff, clamp } from '../../core/rng';
import type { Carrier } from '../../kit/carry';
import { EVERY } from '../../kit/breath';
import { Hush, type HushEvent, type Patch, Watch } from '../../kit/hush';
import type { Buttons } from '../../kit/pad';
import type { Offer } from '../../kit/room';
import { M } from '../../metrics';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), DT = M.tick;
const BED_Z = (i: number): number => -1.9 - i * 2.15;
export const WARD = {
  /** half its width; from the window's wall to the door's (z); how high the sill is he comes in by */ hx: 4.6, near: 9, far: -26.4, sill: 1.75,
  /** where he stands on the sill, and the door the hound comes and goes by */ start: V(-3, 1.75, 2.8), door: V(0, 0, -25.4),
  /** twenty beds in two rows; where the eleventh pair would be somebody has dropped a tray of glasses */ beds: [0, 1, 2, 3, 4, 6, 7, 8, 9, 10].flatMap((i): Patch[] => [-2.95, 2.95].map((x) => ({ x, z: BED_Z(i), hx: 1.05, hz: 0.52 }))),
  glass: { x: 0, z: -13.6, hx: 4.6, hz: 0.42 } as Patch,
  /** the last bed, and where on the floor beside it the drop is */ last: { x: -2.95, z: BED_Z(10) }, drop: V(-1.72, 0, BED_Z(10) + 0.1),
  /** the hound: how fast it comes and goes (m/s), how fast it turns (rad/s), and for how many breaths it stands over the slipper */ comes: 1.7, goes: 2.6, turns: 3.2, breaths: 3,
  /** it stands so far short of the drop (m), its nose over it */ nose: 0.92,
  /** nearer than this (m) it needs no trail to find him, unless he is under the bed */ smells: 3.2, /** its man walks so far behind it (m) */ behind: 1.7,
} as const;
/** the drops, three tiles from one to the next: from the sill down the middle, and then to the last bed on the left */
export const DROPS: readonly Vec[] = (() => {
  const out: Vec[] = [], way: readonly [number, number][] = [[-2.7, 1.2], [-1, -1.6], [0.4, -6], [-0.3, -11.5], [0.5, -17], [-0.2, -21.2], [WARD.drop.x, WARD.drop.z], [WARD.last.x + 0.4, WARD.last.z]]; let left = 0;
  for (let i = 0; i + 1 < way.length; i++) { const [a, b] = [way[i], way[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; left < l; left += 0.95) out.push(V(a[0] + ((b[0] - a[0]) * left) / l + 0.09 * Math.sin(out.length * 5.3), 0, a[1] + ((b[1] - a[1]) * left) / l)); left -= l; } return out;
})();
export type TrailEvent = HushEvent | { type: 'hound' | 'slipper' | 'stands' | 'leaves' };

const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
export class Trail {
  ended: null | 'done' | 'failed' = null; readonly hush: Hush;
  /** the hound: out of the room, on the trail, over the slipper, on its way out again */ readonly hound = { pos: { ...WARD.door }, facing: 0, st: 'away' as 'away' | 'comes' | 'stands' | 'goes', speed: 0 };
  /** how far the slipper has slid over the drop, 0 to 1 */ slipper = 0;
  /** its man, with his lamp. He finds whoever isn't under a bed */ readonly man = new Watch('handler', { way: [{ ...WARD.door }] }); private t = 0; private gone = 0;
  constructor(readonly hero: Carrier, place: Place, private readonly o: { on?: (e: TrailEvent) => void } = {}) {
    this.man.st = 'down'; this.hush = new Hush(hero, place, [new Watch('near', { way: [V(0, 0, -10.6), V(0, 0, -1.2)], stands: 2.2 }), new Watch('far', { way: [V(0.3, 0, -23), V(0.3, 0, -16)], stands: 2 }), this.man]);
    this.hush.beds.push(...WARD.beds); this.hush.glass.push(WARD.glass); this.hush.onEvent((e) => { this.o.on?.(e); if (e.type === 'found') this.ended ??= 'failed'; });
  }
  get offer(): Offer | null { return this.hush.offer; }
  /** he is under the bed the trail goes under */
  get there(): boolean { return this.hush.under && flat(this.hero.pos, { ...WARD.last, y: 0 }) < 1.3; }
  private walks(to: Vec, pace: number): boolean {
    const { hound: h } = this, d = flat(h.pos, to), off = angDiff(h.facing, Math.atan2(to.x - h.pos.x, to.z - h.pos.z)); if (d < 0.12) { h.speed = 0; return true; }
    h.facing += clamp(off, -WARD.turns * DT, WARD.turns * DT); h.speed = Math.abs(off) > 0.9 ? pace * 0.35 : pace; const go = Math.min(d, h.speed * DT); h.pos.x += ((to.x - h.pos.x) / d) * go; h.pos.z += ((to.z - h.pos.z) / d) * go; return false;
  }
  tick(c: Buttons): void {
    if (this.ended) return; const { hush, hound: h, man } = this; hush.tick(c); if (this.ended) return; this.t += DT;
    if (h.st === 'away') { if (this.gone > 0) { if ((this.gone += DT) > 1.2) this.ended = 'done'; } else if (this.there && !hush.held) { h.st = 'comes'; h.facing = Math.atan2(WARD.drop.x - h.pos.x, WARD.drop.z - h.pos.z); man.st = 'walks'; man.pos.x = WARD.door.x; man.pos.z = WARD.door.z - 0.4; this.o.on?.({ type: 'hound' }); } return; }
    if (h.st === 'comes') { if (flat(h.pos, WARD.drop) < 1.5 && this.slipper === 0) { this.slipper = 0.001; this.o.on?.({ type: 'slipper' }); } if (this.walks(WARD.drop, WARD.comes) || (flat(h.pos, WARD.drop) < WARD.nose && Math.abs(angDiff(h.facing, Math.atan2(WARD.drop.x - h.pos.x, WARD.drop.z - h.pos.z))) < 0.1)) { h.st = 'stands'; this.t = 0; this.o.on?.({ type: 'stands' }); } }
    else if (h.st === 'stands') { h.speed = 0; if (this.t > WARD.breaths * EVERY) { h.st = 'goes'; this.o.on?.({ type: 'leaves' }); } }
    else if (this.walks({ ...WARD.door, z: WARD.door.z - 0.5 }, WARD.goes)) { h.st = 'away'; man.st = 'down'; this.gone = 0.001; return; }
    if (this.slipper > 0) this.slipper = Math.min(1, this.slipper + DT / 0.7);
    // (its man keeps behind it, and holds his lamp where it looks)
    const back = { x: h.pos.x - Math.sin(h.facing) * WARD.behind, z: h.pos.z - Math.cos(h.facing) * WARD.behind }, d = Math.hypot(back.x - man.pos.x, back.z - man.pos.z); if (d > 0.05) { const go = Math.min(d, 2.8 * DT); man.pos.x += ((back.x - man.pos.x) / d) * go; man.pos.z += ((back.z - man.pos.z) / d) * go; man.speed = go / DT; } man.pos.x = clamp(man.pos.x, -4.2, 4.2); man.facing += clamp(angDiff(man.facing, h.facing), -2.6 * DT, 2.6 * DT);
    if (!hush.under && flat(this.hero.pos, h.pos) < WARD.smells) { this.ended = 'failed'; this.o.on?.({ type: 'found', watch: man }); }
  }
}
