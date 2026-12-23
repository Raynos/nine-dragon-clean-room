// The people of a house: ten bodies, each its own, put where the mission wants them. They play mah-jong, stand about, run down a stair, and reel when it moves.
//
//   const home = await residents(game);                                    // or only some: residents(game, TABLE)
//   home.put('aunt', { x, y, z }, facing, { sits: 0.45 });                 // each tick, for as long as they are there
//   home.put('boy', at, facing, { speed: 3.2, reel: 0.6 });                // reel: 0 stands firm, 1 is all but thrown down
//   home.away('boy');                                                      // he is not there any more
//   home.tick(dt); home.draw(dt);                                          // once each, as for every crowd
import { FloorShade } from '../crowd/floor-shade';
import { HER, nightDye, nightRoster } from '../crowd/wardrobe';
import type { Wanted } from '../crowd/cut';
import { CrowdView, type Live } from '../crowd/view';
import { reels, type Bend, type Pose } from '../crowd/poses';
import { Things } from '../crowd/things';
import type { Vec } from '../core/hook';
import type { People, Stage } from './crowds';

/** by slot of the night's roster, and what makes them somebody else than whoever wears it in the street */
const WHO = {
  aunt: { slot: 2, params: { sex: 1, age: 72 } }, granny: { slot: 10, params: { sex: 1, age: 78 } }, uncle: { slot: 20, params: { sex: 0, age: 63 } }, girl: { slot: 16, params: { sex: 1, age: 22 } },
  peng: { slot: 21, params: { sex: 1, age: 65, build: 0.35 } }, porter: { slot: 0, params: { sex: 0, age: 36 } }, father: { slot: 12, params: { sex: 0, age: 40 } }, mother: { slot: 1, params: { sex: 1, age: 36 } },
  boy: { slot: 6, params: {} }, sister: { slot: 9, params: { sex: 1 } },
} as const satisfies Record<string, { slot: number; params: Wanted['params'] }>;
export type Resident = keyof typeof WHO;
export const RESIDENTS = Object.keys(WHO) as Resident[];
/** four who have played together for thirty years, and one who learns it */
export const TABLE: readonly Resident[] = ['aunt', 'granny', 'uncle', 'girl'];
export interface How { /** m/s, the way they face */ speed?: number; /** 0 to 1 */ reel?: number; /** the height of the seat (m); left out: on their feet */ sits?: number; /** in place of what they would do */ pose?: Pose | null; look?: Vec | null }
export interface Residents extends People { put(who: Resident, at: Vec, facing: number, how?: How): void; away(who: Resident): void }

export const roster = (who: readonly Resident[]): Wanted[] => {
  const night = nightRoster(24).filter((o) => o.key !== HER), at = (slot: number): Wanted => night[slot > 14 ? slot - 1 : slot];
  return who.map((id) => { const o = at(WHO[id].slot); return { ...o, key: `home ${id}`, params: { ...o.params, ...WHO[id].params }, outfit: { ...o.outfit, hat: null, hood: null } }; });
};

/** by this everybody's coat has its colour: the same whoever else is there */
export const seedOf = (id: Resident): number => 840 + 17 * RESIDENTS.indexOf(id);

class Neighbour implements Live {
  readonly who: Live['who']; readonly pos: Vec = { x: 0, y: 0, z: 0 }; readonly vel: Vec = { x: 0, y: 0, z: 0 }; facing = 0; doing: Live['doing'] = 'stand'; look: Vec | null = null; far = 0; readonly idle = true; act: Live['act'] = null; job: Live['job'] = null; seat?: number;
  pose: Pose | Bend | null = null; holds: Live['holds'] = []; readonly body: string; here = false; reel = 0;
  readonly sways: Bend;
  constructor(id: Resident, look: Wanted['look'], seed: number) {
    this.who = { id: `home/${id}`, role: 'watcher', kind: look === 'child' ? 'child' : undefined, voice: look === 'child' ? 'shop' : look, seed, pace: 0, stops: [], walks: [] };
    this.body = `home ${id}`; this.sways = reels(() => this.reel, seed);
  }
}

export async function residents(game: Stage, who: readonly Resident[] = RESIDENTS): Promise<Residents> {
  const cast = roster(who), all = new Map(who.map((id, i) => [id, new Neighbour(id, cast[i].look, seedOf(id))]));
  const view = new CrowdView(game.scene, game.camera, { bodies: cast.length, roster: cast, most: cast.length, dye: nightDye, night: true, shade: new FloorShade(), things: new Things(8) });
  await view.make();
  let clock = 0; const people: Neighbour[] = [];
  const list = (): void => { people.length = 0; for (const p of all.values()) if (p.here) people.push(p); };
  return {
    people, tick(dt) { clock += dt; },
    put(id, at, facing, { speed = 0, reel = 0, sits, pose, look = null } = {}) {
      const p = all.get(id); if (!p) return;
      if (!p.here) { p.here = true; list(); }
      p.pos.x = at.x; p.pos.y = at.y; p.pos.z = at.z; p.facing = facing; p.look = look; p.reel = Math.min(1, Math.max(0, reel));
      p.vel.x = Math.sin(facing) * speed; p.vel.z = Math.cos(facing) * speed; p.seat = sits; p.job = sits === undefined ? null : 'sit';
      p.pose = p.reel > 0.15 && sits === undefined ? p.sways : pose !== undefined ? pose : sits !== undefined ? 'plays' : speed > 2 ? 'flees' : null;
    },
    away(id) { const p = all.get(id); if (p?.here) { p.here = false; list(); } },
    nearest() { let d = Infinity; for (const p of people) d = Math.min(d, Math.hypot(p.pos.x - game.hero.pos.x, p.pos.y - game.hero.pos.y, p.pos.z - game.hero.pos.z)); return Number.isFinite(d) ? d : null; },
    draw(dt) { view.draw(dt, clock, game.camera.position, people, null); }, stop() { view.stop(); },
  };
}
