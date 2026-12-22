// The moves of a fight that he may need a word about, and where each would help him (hints.ts). For any page or place with a
// Fight; nothing here knows where it is.
import { COUNTER, FINISHER, WEAPONS } from '../combat/data';
import type { Fight } from '../combat/fight';
import type { Hint } from './hints';

/** `bow`: say too how a bow is drawn and shot, where he has one */
export function swordHints(fight: Fight, bow = true): Hint[] {
  const him = fight.fighter, h = fight.hero;
  const near = (far: number): boolean => him.alive && fight.foes.some((f) => f.alive && Math.hypot(f.pos.x - h.pos.x, f.pos.z - h.pos.z) < far);
  /** somebody within reach is about to strike */
  const coming = (): boolean => near(5) && fight.foes.some((f) => f.alive && !!f.act && !f.act.tell.struck && Math.hypot(f.pos.x - h.pos.x, f.pos.z - h.pos.z) < 5);
  const blade = (): boolean => him.drawn === 'melee', act = () => him.act;
  const list: Hint[] = [
    { id: 'cut', way: 'attack', say: 'Cut', can: () => blade() && near(4), did: () => !!act() },
    { id: 'parry', way: 'parry', say: 'Parry just before it lands', brief: true, can: () => blade() && coming(), did: () => him.parrying > 0 },
    { id: 'dodge', way: 'dodge', say: 'Dodge out of the way', brief: true, can: coming, did: () => h.st === 'dodge' },
    { id: 'finish', way: 'attack', say: 'He is broken. Finish him', brief: true, can: () => blade() && !!him.finish, did: () => act()?.move.id === FINISHER.id },
    { id: 'heavy', way: 'heavy', say: 'A heavy blow breaks a guard', brief: true, can: () => blade() && fight.foes.some((f) => f.alive && f.guarding && Math.hypot(f.pos.x - h.pos.x, f.pos.z - h.pos.z) < 4), did: () => blade() && !!act()?.move.heavy && act()!.move.id !== COUNTER.id && act()!.move.id !== FINISHER.id && !act()!.grab },
    { id: 'throw', way: 'grapple', say: 'Throw him', brief: true, can: () => !!him.grab, did: () => !!act()?.grab },
  ];
  if (bow && him.has('crossbow')) list.push(
    { id: 'draw-bow', way: 'holster', say: `Take the ${WEAPONS.crossbow.name.toLowerCase()} in hand`, can: () => blade() && near(20) && !near(7), did: () => !blade() },
    { id: 'shoot', way: 'fire', say: 'Shoot', can: () => !blade() && near(30), did: () => !blade() && him.ammo < WEAPONS[him.ranged].mag },
    { id: 'sights', way: 'aim', say: 'Look down the sights', can: () => !blade() && near(30), did: () => him.aiming },
  );
  return list;
}
