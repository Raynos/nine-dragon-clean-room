// Yeung in the long gallery (story-v2/bosses-and-zone.md; his rules: src/foes/bosses/yeung.ts). A place without his mark has no Yeung. He stands in the north of the room and
// looks down it: the hall table and the three doors lie as his mark says. Who comes through them is the district's (its house.ts).
import * as THREE from 'three/webgpu';
import crews from '../../../story/crews.json';
import type { Vec } from '../../core/hook';
import { Cups } from '../../foes/bosses/yeung-cups';
import { YEUNG_BODY, yeungThings } from '../../foes/bosses/yeung-body';
import { yeungIn, type Tray } from '../../foes/bosses/yeung';
import { M } from '../../metrics';
import { headed } from '../../one/standing';
import { FoeBody } from '../../yard/bodies';
import type { Mark } from '../../../pages/one/types';
import { throwsUntil } from '../thrown';
import { worldBoss } from '../world-boss';

const ID = 'yeung', LEVELS = [16, 18] as const, PUT = 'Put your cup down', /** m: from his mark ahead and to his left. The table and how high it is; the doors along the room, and from where to where one crosses it */ TABLE = { ahead: 4.7, left: 3.55, high: 0.86 } as const, DOORS = [-4, 0.4, 9] as const, CROSS = [4.3, -3.1] as const;
interface House { draw(dt: number, now: readonly Tray[]): void; end(): void }
type Made = (scene: THREE.Scene, camera: THREE.Camera) => House;
const files = import.meta.glob<Made>('../../districts/*/house.ts', { import: 'house' }) as Readonly<Record<string, (() => Promise<Made>) | undefined>>;
export function roomOf({ at, facing }: Mark): { table: Vec; ways: { from: Vec; to: Vec }[] } {
  const s = Math.sin(facing), c = Math.cos(facing), y = at.y - 0.05, there = (ahead: number, left: number): Vec => ({ x: at.x + s * ahead + c * left, y, z: at.z + c * ahead - s * left });
  return { table: there(TABLE.ahead, TABLE.left), ways: DOORS.map((d) => ({ from: there(d, CROSS[0]), to: there(d, CROSS[1]) })) };
}
let staff: Made | undefined;
/** the staff are cut once, when he fights here for the first time, and not again for each try */
const crossing = new WeakMap<object, { house: House | null; now: readonly Tray[] }>();
const SPILLS = 'A dash, a jump or a heavy blow spills your tea, and he may cut. Walk, parry, and cut lightly.';
export default worldBoss({
  id: ID, name: 'Yeung', body: YEUNG_BODY, reach: 3, greets: true, floor: [10, 1.5], level: (o) => Math.min(LEVELS[1], Math.max(LEVELS[0], o.haul.level)),
  rule: SPILLS,
  learns: { long: `Stand and parry the long cut. ${SPILLS}`, turn: 'His tea leans away from where he is about to go. Parry as the cut comes round.', free: SPILLS, first: 'Three quick cuts: parry each, then he stands open.', second: 'Three quick cuts: parry each, then he stands open.', third: 'After the third cut he stands open.' },
  load: async (o) => { staff = await files[`../../districts/${o.place}/house.ts`]?.(); },
  ground(o) { const has: { house: House | null; now: readonly Tray[] } = { house: null, now: [] }; crossing.set(o, has); return { draw: (dt) => { has.house?.draw(dt, has.now); }, end: () => { crossing.delete(o); has.house?.end(); } }; },
  stands({ o, mark, tries, level, parts, nav, beaten, presses }) {
    const { game, fight } = o, { hero } = fight, { table, ways } = roomOf(mark), cups = new Cups(), stand = new THREE.Group(), body3 = new THREE.Group(), has = crossing.get(o)!; let on = false, may = false, set = false;
    const { foe, yeung } = yeungIn(fight, level, { ...mark.at }, mark.facing, { table, ways, tries, few: o.visit.won.camps.includes(crews.yeung.servants), on: (e) => {
      if (e.type === 'spilt') game.sound('splash', hero.pos); else if (e.type === 'filled') game.sound('cup', hero.pos); else if (e.type === 'steadies') { game.sound('cup', foe.pos); o.mmo.note({ type: 'say', text: 'He steadies his cup. Now.' }); }
      else if (e.type === 'door') game.sound('door', e.at); else if (e.type === 'puts') { set = true; game.sound('table_tap', table); if (things.cup.parent !== stand) stand.add(things.cup); } else if (e.type === 'down') { game.sound('table_tap', table); presses([]); }
      else if (e.type === 'beaten') { on = false; presses([]); if (e.full) o.mmo.note({ type: 'say', text: 'Your cup is still full.' }); beaten(); }
    } }, { nav });
    // (the hired man behind the hall door, the last of the three. For somebody who has lost twice he has gone home)
    const hired = throwsUntil(o, foe, crews.yeung.blade, { straight: true, from: () => { const { from } = ways.at(-1)!; return { ...from, y: from.y + 1.25 }; } });
    const body = new FoeBody(foe, 'npc', { ...YEUNG_BODY, holds: true }, parts), things = yeungThings(body.body); body3.add(body.body.group, stand); void headed(body.body, ID); stand.position.set(table.x, table.y + TABLE.high, table.z + 0.4);
    return {
      foe,
      wears: { group: body3, draw: (dt, him) => { body.draw(dt, him, ''); things.hangs(); const a = yeung.lean * 0.22 + Math.sin(fight.time * 9) * 0.12 * yeung.his; things.tea.rotation.x = Math.sin(foe.facing) * a; things.tea.rotation.z = Math.cos(foe.facing) * a; } },
      begins() { on = true; has.house ??= staff?.(game.scene, game.camera) ?? null; },
      // (he may put it down as soon as the other one has)
      tick(dt) { if (tries < 2) hired.tick(dt); if (!on || yeung.may === may) return; may = yeung.may; presses(may ? [{ id: 'cup', at: table, reach: 1.9, word: PUT, press: () => { yeung.puts(); } }] : []); },
      draw(dt) { hired.draw(dt); has.now = on ? yeung.trays : []; const { yaw } = game.cam, { vel } = hero, goes = (vel.x * Math.cos(yaw) - vel.z * Math.sin(yaw)) / M.runSpeed; cups.draw(dt, { state: yeung.cup, rock: yeung.rock, goes: Math.max(-1, Math.min(1, goes)) }, set ? 0 : yeung.his, yeung.lean, set); cups.shows(on); },
      count: () => (yeung.spilt ? `Spilt ${yeung.spilt} ${yeung.spilt === 1 ? 'time' : 'times'}` : 'Not a drop spilt'),
      end() { hired.end(); cups.end(); has.now = []; },
    };
  },
});
