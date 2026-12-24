// The three rooms of mission 14 as they stand in the city (where.ts): solid and drawn only while he is in them, one at a time. The ward and the white room are closed: the city isn't
// drawn behind their walls, and four lamps burn in them. The corridor has windows and a ledge, so there the city is, and it has its evening.
import * as THREE from 'three/webgpu';
import type { Game, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import { AT } from '../../districts/white-wards/where';
import { Set4 } from '../../look/hall/build';
import type { Shape } from '../../look/parts/shape';
import { Inside, type Lamp } from '../../zone/stories/inside';
import type { Tools } from '../../zone/stories/story';
import { AtDoor, type Doorway } from '../m3/where';
import { crew, rubber } from './bags';
import * as long from './long';
import * as night from './night';
import { TORCH } from './ring';
import { cast, seat } from './staged';
import { WARD } from './trail';
import { LEVEL, ofBend, WARD_AT, WHITE_AT, WHOLE, within } from './where';
import * as white from './white';

export type RoomId = 'ward' | 'long' | 'white';
/** what is solid of a room told in its own metres, in the city */
export function solidsOf(still: (s: Set4) => void, door: Doorway): BoxCol[] { const s = new Set4(); still(s); return s.solids.map((b) => ({ ...b, ...door.to(b.x, b.y, b.z) })); }
const into = (s: Shape): Set4 => Object.assign(new Set4(), { shape: s }), flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);

export class Rooms {
  readonly ward: AtDoor; readonly white: AtDoor; readonly long: Game; readonly at: Readonly<Record<RoomId, Inside>>; private readonly things = { ward: new THREE.Group(), white: new THREE.Group(), long: new THREE.Group() }; private made: Promise<void> | null = null; private is = false; private readonly undo: () => void;
  constructor(private readonly t: Tools, /** the city, with the mission's own marks on the ring and in the corridor */ city: Game) {
    const { game } = t.o; this.long = city; this.ward = new AtDoor(game, WARD_AT, night.MARKS, { id: 'night' }); this.white = new AtDoor(game, WHITE_AT, white.MARKS, { id: 'white' }); for (const d of [this.ward, this.white]) { within(d.game, game); d.group.visible = false; } this.ward.group.add(this.things.ward); this.white.group.add(this.things.white);
    const { long: l } = this.things; l.position.set(AT.x, LEVEL, AT.z); l.visible = false; game.scene.add(l);
    const shell = { ward: t.props.add((s) => { night.still(into(s)); }, WARD_AT.at), white: t.props.add((s) => { white.still(into(s)); }, WHITE_AT.at), long: t.props.add((s) => { long.still(into(s)); }, { x: AT.x, y: LEVEL, z: AT.z }) };
    const burn = (d: AtDoor, all: () => readonly Lamp[]) => (): readonly Lamp[] => all().map((q) => { const p = d.door.to(...q.at); return { ...q, at: [p.x, p.y, p.z] as const }; }), high = (p: Vec): boolean => p.y > LEVEL - 3 && p.y < LEVEL + 6;
    this.at = {
      ward: new Inside(t, { sunless: true, shows: [this.ward.group, shell.ward], solids: () => solidsOf(night.still, WARD_AT), holds: (p) => { const q = WARD_AT.from(p); return high(p) && Math.abs(q.x) < WARD.hx + 1 && q.z < WARD.near + 1 && q.z > WARD.far - 4; },
        lamp: () => { const { low } = night.ward(this.ward.game); return { ...low, at: WARD_AT.to(low.at.x, low.at.y, low.at.z) }; }, burns: burn(this.ward, () => night.ward(this.ward.game).burns(this.ward.game.camera.position)) }),
      white: new Inside(t, { sunless: true, shows: [this.white.group, shell.white], solids: () => solidsOf(white.still, WHITE_AT), holds: (p) => { const q = WHITE_AT.from(p); return high(p) && Math.abs(q.x) < white.WHITE.hx + 1 && Math.abs(q.z) < white.WHITE.hz + 1; },
        lamp: () => ({ at: WHITE_AT.to(0, 2.4, 0), power: 0, reach: 1 }), burns: burn(this.white, () => white.machine(this.white.game).burns) }),
      // (over the edge is over the edge: then he is in the city, and it catches him or doesn't)
      long: new Inside(t, { shows: [l, shell.long], solids: () => long.still(new Set4()), holds: (p) => { const { s, x } = ofBend(p); return high(p) && s > -2 && s < WHOLE + 2 && Math.abs(x) < 9; }, lamp: () => { const p = game.camera.position; return { at: long.TUBES.reduce((a, b) => (flat(b, p) < flat(a, p) ? b : a)), power: 15, reach: 11 }; } }),
    };
    this.undo = this.belt();
  }
  /** what hangs, lies and breathes in them. Once, while he is still on the ring */
  makes(): Promise<void> {
    return (this.made ??= (async () => {
      const { things, ward, white: w } = this, breath = (): Promise<void> => new Promise((r) => { setTimeout(r, 40); }); for (const [to, all] of [[things.ward, night.things], [things.long, long.things]] as const) { to.add(...await all()); await breath(); }
      night.ward(ward.game); await breath(); const c = crew(ward.game); rubber(ward.game); for (const s of [c.sister, c.ping, c.boy, ...c.help]) s.hide(true); await breath(); const two = cast(w.game); two.lin.hide(true); two.ping.hide(true); await breath(); white.machine(w.game); seat(w.game); await breath();
      const { view } = this.t.o.game as Game & { view?: { makes?(o: THREE.Object3D): Promise<void> } }; for (const g of [ward.group, w.group, things.long]) { await view?.makes?.(g); await breath(); }
    })().catch((e: unknown) => { console.warn('the rooms behind the ring were not made beforehand:', e); }));
  }
  /** the one he is in now */
  get now(): RoomId | null { return (Object.keys(this.at) as RoomId[]).find((k) => this.at[k].on) ?? null; }
  get busy(): boolean { return Object.values(this.at).some((r) => r.busy); }
  /** into it, under the dark */
  enters(id: RoomId, to: Mark): Promise<void> { return new Promise((yes) => { this.at[id].moves(to, yes); }); }
  /** and out on to the ring */
  leaves(to: Mark): Promise<void> { const { now } = this; return now ? new Promise((yes) => { this.at[now].leaves(to, yes); }) : Promise.resolve(); }
  /** the torch at his belt on the ring: the same one lamp (inside.ts, lights) */
  private belt(): () => void {
    const { scene, hero } = this.t.o.game, lamp = scene.children.find((c): c is THREE.PointLight => (c as THREE.PointLight).isPointLight === true); if (!lamp) return () => undefined; const was = scene.onBeforeRender, reach = lamp.distance;
    scene.onBeforeRender = (...a) => { was.apply(scene, a); if (TORCH.on) { this.is = true; const p = TORCH.at(hero.pos, hero.facing); lamp.position.set(p.x, p.y, p.z); lamp.distance = TORCH.reach; lamp.intensity = TORCH.power; } else if (this.is) { this.is = false; lamp.distance = reach; lamp.intensity = 0; } }; return () => { scene.onBeforeRender = was; lamp.distance = reach; };
  }
  tick(): void { for (const r of Object.values(this.at)) r.tick(); }
  /** once a picture */ follow(): void { this.ward.follow(); this.white.follow(); }
  stop(): void { this.undo(); TORCH.on = false; for (const r of Object.values(this.at).reverse()) r.stop(); this.ward.stop(); this.white.stop(); this.things.long.removeFromParent(); }
}
