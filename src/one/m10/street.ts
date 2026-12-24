// The first beat of the tenth mission: up the Foundry's street, past two torch men, one at the running iron and one at the pumps' way in the hall, to the small quiet door.
import type { Beat, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { card } from '../../districts/foundry/card';
import { inHall } from '../../districts/foundry/hall';
import { mark, outOf } from '../../districts/foundry/where';
import { send } from '../../foes/kinds';
import { flat } from '../m2/talks';

/** what a heavy blow still does to him through a perfect Stop, for his sword is cracked: so much of his full health */
export const CRACKED = 0.08;
const [hx, hy, hz] = inHall(4.6, 14.5, 0.05);
/** where the two stand; before her door; and where it begins: so near the bend that he sees the furnace */
export const MEN: readonly Vec[] = [mark(41, 1.2).at, { x: hx, y: hy, z: hz }], DOOR = card.spots['lo-door']!, BEGINS = mark(52.5, 1.2);
/** he is on the street, between the bend and the gate */
export const near = (p: Vec): boolean => Math.abs(p.y - DOOR.at.y) < 3 && p.z > 78 && p.z < 140 && outOf(p.x, p.z).s < 55;

export const floor: Beat = ({ game }) => {
  const { fight, hero } = game, men = MEN.map((at) => send(fight, 'torch', fight.fighter.level, { ...at }, { facing: Math.atan2(BEGINS.at.x - at.x, BEGINS.at.z - at.z), committed: true })), left = (): number => men.filter((f) => f.alive && !f.gone && !f.yielded).length; let done = false, on = true;
  fight.on((e) => { if (!on || e.type !== 'parry') return; const { tell } = e as unknown as { tell: { attack: { heavy?: boolean } } }, { fighter } = fight; if (tell.attack.heavy) { fighter.hp = Math.max(1, fighter.hp - Math.ceil(fighter.maxHp * CRACKED)); game.sound('steel_snap', hero.pos); } });
  const at = { ...DOOR.at, y: DOOR.at.y + 1 };
  return {
    hands: 'all', to: DOOR.at, use: () => (flat(hero.pos, DOOR.at) < 1.9 && !left() ? { at, word: 'Go in', press() { done = true; } } : null), skip() { done = true; },
    // (they belong to no camp that would wake them: each of them sees him when he comes near)
    tick() { for (const f of men) if (f.open && !f.awake && flat(f.pos, hero.pos) < 9) f.wake(); if (fight.fighter.down || !fight.fighter.alive) return 'lost'; return done ? 'done' : 'on'; },
    stop() { on = false; for (const f of men) if (!f.gone) fight.remove(f); },
  } as Playing;
};
