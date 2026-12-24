// Mission 18 in the city: the New Tower's gate on its bridge, three landings on the inside of its ring, and its top. The landings are closed places (zone/stories/inside.ts) at their true
// spot and height: the tower's own slices, solid blocks three storeys high, are out while he is on one, and the city is not drawn. Each is there only while he is in it.
//   They count from the tower's middle on the city's axes (where.ts), so all that is said there is in the city's metres as soon as `lies` says where: no frame, no turned lens.
//   No lamp is added for them: four of their own burn at a time, the nearest that aren't out, and the watcher's is one of them.
import * as THREE from 'three/webgpu';
import type { Game, Mark, PlaceParts } from '../../../pages/one/types';
import type { BoxCol } from '../../core/physics';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import { Rides, type RideSpec } from '../../core/rides';
import { SHUT, storeyOf } from '../../districts/new-tower/foot';
import { SILL, STOREY, TOWER, Y } from '../../districts/new-tower/plan';
import { Ways } from '../../kit/ways';
import type { Box } from '../../zone/city/district';
import { cityNow } from '../../zone/city/now';
import { as } from '../../zone/stories/as';
import { Inside, type Lamp } from '../../zone/stories/inside';
import type { Tools } from '../../zone/stories/story';
import { Doorway } from '../m3/where';
import { airOf, drawn, nearest } from '../m6/inner';
import type { Lit } from '../roof/lit';
import { CLIMB, well } from './climb';
import { eyeAt, lampless, lampOf } from './eye';
import type { Stands } from './front';
import { herself } from './her';
import { bag, table } from './knock';
import { forty, landing, thirtyOne } from './landings';
import { milk, swordOf } from './quiet';
import { leafName } from './tower';
import { lies, RING, up } from './where';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** before the gate's lock, in the middle of the bridge: z out towards the square, x to the south */
export const GATE_AT = new Doorway(V(SHUT.x - 0.25, Y, 143.4), -Math.PI / 2);
/** Two men who walk from the gate out over the bridge and back, and the people between them; and from over the square one looks back at the whole tower */
export const GATE_STANDS: Stands = {
  men: [[V(-2.6, 0, 1.7), V(-2.8, 0, 7)], [V(2.6, 0, 1.7), V(2.8, 0, 6.4)]], waits: 15.2, eye: V(6.6, 12, 90), look: V(0, 52, 0), fov: 68,
  crowd: [[-1.9, 10.4], [-0.5, 11.3], [1, 10.6], [2.3, 11.8], [-2.6, 12.6], [-0.9, 13.4], [0.7, 12.9], [2.7, 14.2], [-1.8, 15.1], [1.2, 15.4]].map(([x, z]) => ({ x: x!, z: z! })),
};
export const GATE_MARKS: Readonly<Record<string, Mark>> = { start: { at: V(0, 0.03, 21), facing: Math.PI }, out: { at: V(0, 0.03, 1.8), facing: 0 }, door: { at: V(0, 0.03, 1), facing: Math.PI } };
/** of the bridge's own people those stand where the two men walk */
export const GONE = ['looks-up', 'tells', 'waits', 'comes-to-look'].map((id) => `new-tower/${id}`);

/** the floor of the story's storey `n` */
export const floorOf = (n: number): number => SILL[1] + storeyOf(n) * STOREY;
export type Landings = 'well' | 'thirty-one' | 'forty';
/** The middle of each. The weight takes him up to floor thirty-one, where the loud men are, so it begins twelve storeys under it */
export const AT: Readonly<Record<Landings, Vec>> = { well: V(TOWER.x, floorOf(31) - RING.storey * (1 + CLIMB.floors), TOWER.z), 'thirty-one': V(TOWER.x, floorOf(31), TOWER.z), forty: V(TOWER.x, floorOf(40), TOWER.z) };
/** m over its floor that one of them reaches, and so far under it he has fallen off */
const HIGH: Readonly<Record<Landings, number>> = { well: RING.storey * (2 + CLIMB.floors), 'thirty-one': RING.high, forty: RING.high }, FELL: Readonly<Record<Landings, number>> = { well: 9, 'thirty-one': 5, forty: 5 };
/** what of the city is out meanwhile: all that lies wholly in here, and so every slice of the ring that reaches into it */
export const cleared = (id: Landings): Box => ({ min: { x: TOWER.x - 47, y: AT[id].y - 14, z: TOWER.z - 47 }, max: { x: TOWER.x + 47, y: AT[id].y + HIGH[id] + 14, z: TOWER.z + 47 } });
const NAME = 'm18', BUILD = { well, 'thirty-one': thirtyOne, forty } as const, CLOCK: Readonly<Record<Landings, number>> = { well: 20.2, 'thirty-one': 20.6, forty: 20.6 };
const put = (b: Solid, at: Vec): BoxCol => ({ ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z });

interface One { readonly id: Landings; readonly room: Inside; readonly marks: Readonly<Record<string, Mark>>; readonly solids: readonly BoxCol[]; stop(): void }
export class Landing18 {
  /** the city's game, as whoever plays on a landing has it */ readonly game: Game; private readonly own = new THREE.Group(); private readonly all = new Map<Landings, One>(); private readonly ways: Ways; private rides: Rides | null = null; private now: One | null = null; private dark = false; private made: Promise<void> | null = null; private over = false; private moved: Game['moves'] = null; private was: Game['aboard'] = null;
  constructor(private readonly t: Tools, private readonly city: Game) {
    const it = this; this.own.visible = false; city.scene.add(this.own); this.ways = new Ways(city.fight.phys);
    const light = as(city.light as unknown as Game, { reset: () => { it.dark = false; }, blackout: () => { it.dark = true; }, back: () => { it.dark = false; } }) as unknown as Game['light'];
    this.game = as(city, { get id() { return it.now?.id ?? 'well'; }, get marks() { return it.now?.marks ?? {}; }, get ways() { return it.ways; }, get rides() { return it.rides ?? city.rides; }, scene: this.own as unknown as THREE.Scene, light, put: (m: string | Mark) => { const k = typeof m === 'string' ? it.now?.marks[m] : m; if (!k) throw new Error(`no such place on ${it.now?.id ?? 'no landing'}: ${String(m)}`); city.put(k); } } as Partial<Game>);
    lampless.add(this.game);
  }
  get on(): boolean { return !!this.now?.room.on; } get busy(): boolean { return [...this.all.values()].some((o) => o.room.busy); } get at(): Landings | null { return this.on ? this.now!.id : null; }
  solids(id: Landings): readonly BoxCol[] { return this.all.get(id)?.solids ?? []; }
  /** all three, while he is still on his way */
  makes(): Promise<void> {
    return (this.made ??= (async () => {
      await herself(this.game); for (const id of ['well', 'thirty-one', 'forty'] as const) { const p = await BUILD[id]({} as never); if (this.over) return; this.all.set(id, this.one(id, p)); }
      lampOf(this.game); lies(AT.forty); try { milk(this.game); bag(this.game); table(this.game); swordOf(this.game); } finally { lies(null); } await this.t.props.readies();
    })());
  }
  private one(id: Landings, p: PlaceParts): One {
    const { t, city, own } = this, { phys } = city.fight, at = AT[id], still = drawn(t, p.look!.shapes.all!, at), group = new THREE.Group(), leaf = /^m18-leaf-(\d+)$/, isLeaf = (b: Solid): boolean => leaf.test((b as { of?: string }).of ?? ''); group.position.set(at.x, at.y, at.z); group.add(...(p.things ?? []) as THREE.Object3D[]); group.visible = false; own.add(group);
    const solids = p.ground.solids.filter((b) => !isLeaf(b)).map((b) => put(b, at)), leaves = new Map(p.ground.solids.filter(isLeaf).map((b) => [(b as { of?: string }).of!, put(b, at)])), shut = new Map<string, ReturnType<typeof phys.addStatic>>(), lit: Lit | null = id === 'well' ? null : landing({ id }).lit;
    const stops = (n: number, yes: boolean): void => { const name = leafName(n), body = shut.get(name), b = leaves.get(name); if (yes === !!body || !b) return; if (body) { phys.removeBody(body); shut.delete(name); } else if (this.now?.room.on) shut.set(name, phys.addStatic([b])); }; if (id !== 'well') landing({ id }).stops = stops;
    const hung = (p.lamps ?? []).map((l): Lamp => ({ at: [l.at[0] + at.x, l.at[1] + at.y, l.at[2] + at.z], colour: l.colour, power: l.power })), marks = Object.fromEntries(Object.entries(p.marks).map(([n, m]) => [n, { ...m, at: V(m.at.x + at.x, m.at.y + at.y, m.at.z + at.z) }]));
    const spec = p.ground.rides?.[0], lift: RideSpec | null = spec ? { ...spec, corners: spec.corners.map((c) => ({ ...c, x: c.x + at.x, y: c.y + at.y, z: c.z + at.z })), stops: spec.stops.map((s) => ({ ...s, at: V(s.at.x + at.x, s.at.y + at.y, s.at.z + at.z) })) } as RideSpec : null, day = airOf(CLOCK[id], 0.42), night = airOf(CLOCK[id], 0.16);
    const room = new Inside(t, {
      sunless: true, shows: [group, still], solids: () => solids, lamp: () => ({ at: city.hero.pos, power: 0, reach: 1 }), air: () => (this.dark ? night : day),
      // (he may fall a long way before he is back on his feet: the hollow is empty as far as this)
      holds: (q) => Math.hypot(q.x - at.x, q.z - at.z) < 31 && q.y > at.y - 70 && q.y < at.y + HIGH[id] + 4,
      burns: () => { const eye = id === 'well' ? eyeAt(this.game) : null, on = hung.filter((l) => !lit || (lit.power.value > 0 && l.at[1] < lit.down.value)); return nearest(city.camera.position, city.hero.pos, eye ? [{ at: [eye.at.x, eye.at.y, eye.at.z], colour: eye.colour, power: eye.power }] : [], on); },
      turned: (on) => { cityNow()?.clears(`${NAME} ${id}`, on ? [cleared(id)] : null); own.visible = on; if (on) this.enters(id, lift); else { for (const b of shut.values()) phys.removeBody(b); shut.clear(); this.leaves(); } if (on) for (const b of leaves.keys()) stops(Number(leaf.exec(b)![1]), true); },
    });
    return { id, room, marks, solids, stop: () => { room.stop(); } };
  }
  private enters(id: Landings, lift: RideSpec | null): void {
    const { city } = this, { phys } = city.fight, at = AT[id]; this.now = this.all.get(id)!; this.dark = false; lies(at); if (lift) { this.rides = new Rides(phys, [lift]); this.moved = city.moves; this.was = city.aboard; city.moves = () => { if (this.rides) city.cam.ease(this.rides.tick(city.hero)); }; city.aboard = () => this.rides?.get('weight').aboard != null; }
    else { phys.refreshQueries(); this.ways.look({ min: V(at.x - 27, at.y - 1, at.z - 31), max: V(at.x + 23, at.y + 3, at.z - 11) }); }
  }
  private leaves(): void { const { city, rides } = this; if (rides) { for (const r of rides.rides) for (const c of r.cars) city.fight.phys.world.removeRigidBody(c.body); city.moves = this.moved; city.aboard = this.was; this.rides = null; } this.now = null; lies(null); }
  /** under the dark, on to that landing; the one he was on is gone then */
  async goes(id: Landings): Promise<void> { await this.makes(); const one = this.all.get(id)!; if (one.room.on) return; await new Promise<void>((yes) => { one.room.moves(one.marks.start!, yes); }); }
  /** and out of it, to somewhere in the city */
  async out(to: Mark): Promise<void> { const { now } = this; if (now?.room.on) await new Promise<void>((yes) => { now.room.leaves(to, yes); }); else this.city.put(to); }
  tick(): void {
    for (const { room } of this.all.values()) room.tick(); const { now, city: { hero } } = this; if (now?.room.on && !now.room.busy && !hero.dead && !hero.grounded && hero.pos.y < up(-FELL[now.id])) hero.die(hero.drop);
  }
  stop(): void { this.over = true; for (const o of this.all.values()) o.stop(); this.own.removeFromParent(); lies(null); }
}
