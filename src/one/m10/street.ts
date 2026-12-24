// The first beat of the tenth mission: up the Foundry's street, past two torch men, one at the running iron and one at the pumps' way in the hall, to the small quiet door.
import type { Beat, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { card } from '../../districts/foundry/card';
import { inHall } from '../../districts/foundry/hall';
import { mark, outOf } from '../../districts/foundry/where';
import { send } from '../../foes/kinds';
import type { Waits } from '../../zone/stories/beats';
import { flat } from '../m2/talks';

/** what a heavy blow still does to him through a perfect Stop, for his sword is cracked: so much of his full health */
export const CRACKED = 0.08;
const [hx, hy, hz] = inHall(4.6, 14.5, 0.05);
/** where the two stand; before her door; and where it begins: so near the bend that he sees the furnace */
export const MEN: readonly Vec[] = [mark(41, 1.2).at, { x: hx, y: hy, z: hz }], DOOR = card.spots['lo-door']!, BEGINS = mark(52.5, 1.2);
/** he is on the street, between the bend and the gate */
export const near = (p: Vec): boolean => Math.abs(p.y - DOOR.at.y) < 3 && p.z > 78 && p.z < 140 && outOf(p.x, p.z).s < 55;

export const floor: Beat = ({ game }) => {
  const { fight, hero } = game, men = MEN.map((at) => send(fight, 'torch', fight.fighter.level, { ...at }, { facing: Math.atan2(BEGINS.at.x - at.x, BEGINS.at.z - at.z), committed: true })), left = () => men.filter((f) => f.alive && !f.gone && !f.yielded); let done = false, on = true;
  fight.on((e) => { if (!on || e.type !== 'parry') return; const { tell } = e as unknown as { tell: { attack: { heavy?: boolean } } }, { fighter } = fight; if (tell.attack.heavy) { fighter.hp = Math.max(1, fighter.hp - Math.ceil(fighter.maxHp * CRACKED)); game.sound('steel_snap', hero.pos); } });
  /* (whoever runs: his place anew every three metres, for the arrow asks for the way to each) */ let aim: Vec = DOOR.at;
  /* (over the river's bank he comes in by the hall's gate and never meets the one in the street: the door stayed shut, and nothing said why) */
  const at = { ...DOOR.at, y: DOOR.at.y + 1 }, next = (): Vec => { const [f] = left().sort((a, b) => flat(a.pos, hero.pos) - flat(b.pos, hero.pos)); if (!f) return DOOR.at; if (flat(aim, f.pos) > 3) aim = { ...f.pos }; return aim; };
  return {
    hands: 'all', get to() { return next(); }, get still() { const n = left().length; return n ? { text: n > 1 ? 'Beat the torch men' : 'Beat the last torch man', have: men.length - n, of: men.length } : null; }, use: () => (flat(hero.pos, DOOR.at) < 1.9 && !left().length ? { at, word: 'Go in', press() { done = true; } } : null), skip() { done = true; },
    // (they belong to no camp that would wake them: each of them sees him when he comes near)
    // (and whoever is left has heard the fight, and comes running)
    tick() { const all = left(); for (const f of all) if (f.open && !f.awake && (all.length < men.length || flat(f.pos, hero.pos) < 9)) f.wake(); if (fight.fighter.down || !fight.fighter.alive) return 'lost'; return done ? 'done' : 'on'; },
    stop() { on = false; for (const f of men) if (!f.gone) fight.remove(f); },
  } as Waits;
};
