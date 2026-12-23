// Fight one of M1 as a beat of the mission's page (pages/one/README.md): Zhen on the roof of the cable car, with one hand. The rules are zhen.ts's,
// the piece is one.ts's; here is only what the page has to hear and see of it.
import { Group, Vector3 } from 'three/webgpu';
import type { Beat } from '../../pages/one/types';
import type { EdgeLight } from '../rides/edge-light';
import { RIPPLES } from '../rides/ripples';
import { SIGHT } from '../rides/sight';
import { HIS_GUARD } from './clips';
import { OneOnOne, roofOf, type OneEvent } from './one';

/** where the two stand along the roof if the page has no marks `duel` and `zhen` for them (m), and how far under the roof he is put back on it (m) */
const HIS = 3.4, HERS = -0.4, UNDER = 16;
/** the sounds of it (audio/types.ts): her breath 0.7 s before the long cut, the flat of the blade, the roll from flat to edge, the point off the wet roof */
const SOUNDS = { breath: 'duel_breath', touch: 'duel_touch', roll: 'duel_roll', point: 'duel_point' } as const;

export const fightOne: Beat = async ({ game, fresh }) => {
  const { fight, hero, scene, deck, marks } = game;
  if (!deck) throw new Error('fight one is fought on a roof');
  const roof = roofOf(deck, scene, HERS), y = deck.point(0, 0).y, tip = new Vector3();
  const tells = (e: OneEvent): void => {
    if (e.type === 'lifts') { one.body.point(tip); game.sound(SOUNDS.point, tip); if (e.stroke === 'long') game.sound(SOUNDS.breath, one.foe.chest); }
    if (e.type === 'touch') game.sound(SOUNDS.touch, hero.pos);
    if (e.type === 'clean' && e.n === 1) game.cue('first-clean-block');
    // (she says it while the blade turns, not when it is down again: that is what tells him that she means it now)
    if (e.type === 'rolls') { game.sound(SOUNDS.roll, one.foe.chest); game.cue('third-clean-block'); }
    if (e.type === 'means') game.cue(e.on ? 'duel-edge' : 'duel-calm');
    if (e.type === 'left') game.cue('left-side');
  };
  const one: OneOnOne = new OneOnOne(fight, 'first', { ...roof, y, water: RIPPLES, ...(marks.zhen && { start: () => marks.zhen }) }, tells, game.him, game.zhen);
  // (without her finished head she fights as well: a file that does not come may not stop the mission)
  await one.ready().catch((e: unknown) => console.warn('Zhen has no finished head:', e));
  // (she is the picture, and before the dark city her face would be a dark spot: more light from behind than anybody has, and a soft one from the front)
  if (game.zhen) (game.light.edge as EdgeLight | undefined)?.on(game.zhen.group, { behind: 1.6, front: 1 });
  // (her own body, drawn below; the page's plain one stays away)
  game.wears(one.foe, { group: new Group(), draw: () => {} }); scene.add(one.group);
  game.him.carries(HIS_GUARD);
  const back = () => game.put(marks.duel ?? { at: deck.point(0, HIS), facing: deck.pose.yaw + Math.PI });
  if (fresh) back();
  return {
    hands: 'all', duel: true,
    // (nobody loses this one. It is done as the two blades lock: the film goes on from there)
    tick() {
      one.tick(); if (hero.pos.y < y - UNDER) back();
      return one.over ? 'done' : 'on';
    },
    draw(dt, between) {
      one.draw(dt, between);
      // (no lamp post between the lens and the two of them)
      const a = hero.pos, b = one.foe.pos; SIGHT.one.value.set(a.x, a.y + 1.1, a.z); SIGHT.other.value.set(b.x, b.y + 1.1, b.z); SIGHT.on.value = 1;
    },
    stop() { SIGHT.on.value = 0; game.him.carries(null); one.end(); },
  };
};
