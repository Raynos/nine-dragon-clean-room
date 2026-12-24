// Chow in her hall behind Coffin Row's upper road (story-v2/bosses-and-zone.md; her rules: src/foes/bosses/chow.ts). Once the mission that the
// story names (story/crews.json) is in the city she is there from its end on; until it is, from the first minute. A place without her mark has no Chow.
import * as THREE from 'three/webgpu';
import story from '../../../story/crews.json';
import { Hall, chowIn } from '../../foes/bosses/chow';
import { CHOW_HEAD_BODY, chowThings } from '../../foes/bosses/chow-body';
import { ChowCurtains } from '../../foes/bosses/chow-curtains';
import type { BoxCol } from '../../core/physics';
import type { Vec } from '../../core/hook';
import { GridNav } from '../../foes/nav';
import { headed } from '../../one/standing';
import { FoeBody } from '../../yard/bodies';
import type { Mark } from '../../../pages/one/types';
import { worldBoss } from '../world-boss';
import type { Zone } from '../open';

const ID = 'chow', LEVELS = [8, 10] as const, GONE = 30;
/** Her mark is her desk, at the foot of the third aisle, and she looks to the way in: from there the hall is known */
export function hallAt({ at, facing }: Mark): Hall { const yaw = facing + Math.PI, zero = new Hall({ x: 0, y: 0, z: 0 }, yaw).desk; return new Hall({ x: at.x - zero.x, y: at.y - 0.05, z: at.z - zero.z }, yaw); }
/** a wall in the way in, for as long as it is wanted */
class Gate {
  private body: ReturnType<Zone['fight']['phys']['addStatic']> | null = null;
  constructor(private readonly o: Zone, private readonly box: BoxCol) {}
  shut(): void { this.body ??= this.o.fight.phys.addStatic([this.box]); }
  open(): void { if (this.body) this.o.fight.phys.world.removeRigidBody(this.body); this.body = null; }
}
/** The lens over the bunks and down into the aisle: they end at 2.55 m and the hall at 6. On the tiles of the washroom nothing stands before it, and it is as in any duel; so it is
 * while she is far off down the aisle, or she would be over its upper edge */
const AISLE = { boom: 0.95, tilt: -0.72, rise: 1.25 } as const, TILES = { boom: 1, tilt: -0.12, rise: 0.2 } as const, SHOT = { ...AISLE } as { boom: number; tilt: number; rise: number };
const curtains = new WeakMap<object, ChowCurtains>();
const FIRST = 'Parry the first iron, after the tick on the bedpost: that breaks the whole row.';
export default worldBoss({
  rule: 'In the aisle a wide cut sticks in the bedposts. Parry the first iron, then strike.',
  learns: { left: FIRST, right: FIRST, elbow: `${FIRST} In the aisle only the point goes through; wide cuts stick in the posts.`, drop: 'One curtain stirs before she drops: slide away from that bunk.' },
  id: ID, name: 'Chow', body: CHOW_HEAD_BODY, reach: 3, greets: true, level: (o) => Math.min(LEVELS[1], Math.max(LEVELS[0], o.haul.level)),
  shot: SHOT,
  open: (o) => o.visit.quests.behind(story.chow.after),
  walks(o, mark) {
    const { phys } = o.fight, hall = hallAt(mark), all = hall.boxes(), under = (p: { x: number; z: number }): boolean => !!phys.cast(p.x, mark.at.y + 1, p.z, 0, -1, 0, 1.6); if (!under(hall.desk) || !under(hall.tiles)) return null;
    const x = all.flatMap((b) => [b.x - 1, b.x + 1]), z = all.flatMap((b) => [b.z - 1, b.z + 1]), nav = new GridNav(phys, { min: { x: Math.min(...x) - 1, y: mark.at.y - 0.6, z: Math.min(...z) - 1 }, max: { x: Math.max(...x) + 1, y: mark.at.y + 2.2, z: Math.max(...z) + 1 } }); return nav.pos.length ? nav : null;
  },
  ground(o, mark) {
    const hall = hallAt(mark), own = new ChowCurtains(); curtains.set(o, own); own.group.position.set(hall.middle.x, hall.middle.y, hall.middle.z); own.group.rotation.y = hall.yaw; o.game.scene.add(own.group);
    return { draw: (dt) => { if ((own.group.visible = o.near(mark.at, GONE))) own.draw(dt); }, end: () => { curtains.delete(o); own.end(); } };
  },
  stands({ o, mark, tries, level, parts, nav, beaten }) {
    const has = (camp: string): boolean => o.visit.won.camps.includes(camp), { game, fight } = o, hall = hallAt(mark), gate = new Gate(o, hall.gate), own = curtains.get(o)!, stirs = (at: Vec, much: number): void => { const p = hall.own(at); own.stirs(p.x, p.z, much); };
    const { foe } = chowIn(fight, level, { ...mark.at }, mark.facing, { hall, tries, friends: has(story.chow.friends), lamps: has(story.chow.lamps), home: has(story.chow.home), on: (e) => {
      if (e.type === 'tick') { game.sound('stick', foe.pos); stirs(foe.pos, 0.25); } else if (e.type === 'sticks') game.sound('hit_wood', fight.hero.pos); else if (e.type === 'sleeve') { game.sound('cloth', fight.hero.pos); stirs(fight.hero.pos, 0.6); }
      else if (e.type === 'up') { game.sound('step_wood', foe.pos); stirs(foe.pos, 0.8); } else if (e.type === 'curtain') { game.sound('cloth', e.at); stirs(e.at, 1.2); } else if (e.type === 'lands') game.sound('land_heavy', foe.pos); else if (e.type === 'beaten') { gate.open(); beaten(); }
    } }, { nav });
    const body = new FoeBody(foe, 'npc', { ...CHOW_HEAD_BODY, holds: true }, parts), group = new THREE.Group(); chowThings(body.body); group.add(body.body.group); void headed(body.body, ID);
    return {
      foe,
      // (behind a curtain nobody sees her)
      wears: { group, draw: (dt, him) => { body.draw(dt, him, ''); body.body.group.visible = foe.mind?.look?.stance !== 'hidden' || (foe.act?.tell.strikeAt ?? Infinity) - fight.time < 0.3; } },
      begins() { gate.shut(); const p = hall.own(fight.hero.pos), desk = hall.own(mark.at); if (p.z < desk.z - 0.75) { const w = hall.world(desk.x - 1.5, desk.z); fight.hero.teleport({ x: w.x, y: mark.at.y, z: w.z }); } },
      tick(dt) { const { pos } = fight.hero, to = Math.hypot(pos.x - foe.pos.x, pos.z - foe.pos.z) > 4.5 || hall.own(pos).z > hall.own(hall.tiles).z - 2.6 ? TILES : AISLE, k = 1 - Math.exp(-4 * dt); for (const a of ['boom', 'tilt', 'rise'] as const) SHOT[a] += (to[a] - SHOT[a]) * k; },
      end() { gate.open(); Object.assign(SHOT, AISLE); },
    };
  },
});
