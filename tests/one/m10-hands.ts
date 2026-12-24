// Mission 10 in the running city, by real key events: for the walk tools/walks/the-gate.mjs, which brings this module into the page. He thinks as in its tests (m10-player.ts);
// Zhen's yard he sees in its own metres. No test is in here.
import type { Playing } from '../../pages/one/types';
import { Rng } from '../../src/core/rng';
import type { OneOnOne } from '../../src/duel/one';
import type { LoFight } from '../../src/one/m10/lo';
import type { Works } from '../../src/one/m10/works';
import { GATE_YARD } from '../../src/one/m10/where';
import { byKeys, type Now, type Plays, type Where } from './by-keys';
import { type Hands, player, sister, WHO, type Who } from './m10-player';
import { fights, plain } from './m12-hands';

const DT = 1 / 60, flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
let who: Who = WHO.knows, luck = 0;
const own = (n: Now): Hands => ({ rng: new Rng(20 + luck + n.tries), hand: n.hand, hero: n.g.hero, look: n.look, fight: n.g.fight, get t() { return n.t; } }) as Hands;
/** past the torch men: he fights whoever is awake near him, and goes on where he is led */
const street = (n: Now): (() => void) => { const blow = fights(n, 'm10 street'); return () => { const h = n.g.hero.pos; if (n.g.fight.foes.some((f) => f.alive && f.awake && !f.gone && !f.yielded && flat(f.pos, h) < 10 && Math.abs(f.pos.y - h.y) < 2.5)) blow(); else plain(n); }; };
const PARTS = { wall: 'wall', comes: 'comes', cheek: 'last' } as const;
/** the yard as Tao sees it from the gate */
function before(n: Now, part: 'wall' | 'comes' | 'last'): () => void {
  const { one, works } = (n.p as Playing & { fight: { one: OneOnOne; works: Works } }).fight, { foe } = one, { out } = GATE_YARD, b = own(n);
  const seen = { ...b, get t() { return n.t; }, hero: { get pos() { return GATE_YARD.from(n.g.hero.pos); } }, look: { get yaw() { return n.look.yaw - out; }, set yaw(v: number) { n.look.yaw = v + out; }, pitch: 0 } } as Hands;
  return sister(seen, { foe: { get pos() { return GATE_YARD.from(foe.pos); }, get facing() { return foe.facing - out; }, get act() { return foe.act; } } as never, her: one.her, yard: works.yard, part, offer: () => !!n.p.prompt });
}

/** (the beat is named before its fight stands) */
const when = (n: Now, make: () => () => void): (() => void) => { let does: (() => void) | null = null; return () => { if (!does && !(n.p as Playing & { fight?: unknown }).fight) return; (does ??= make())(); }; };
export const hands: Plays = {
  begins(n) {
    if (n.id === 'floor') n.think = street(n); else if (n.id === 'lo') n.think = when(n, () => player(Object.assign(own(n), { w: (n.p as Playing & { fight: LoFight }).fight }) as never, who)); else if (n.id in PARTS) n.think = when(n, () => before(n, PARTS[n.id as keyof typeof PARTS]));
    /* (whatever is pressed while she holds the man, his point only sinks) */ else if (n.id === 'lip') n.think = () => { if (n.t - n.pressed > 1.5) { n.pressed = n.t; n.hand.tap('attack'); } };
  },
  acts(n) {
    if (n.id === 'under' && n.p.prompt?.press === 'dodge') { n.hand.now += DT; if (n.t - n.pressed > 0.5) { n.pressed = n.t; n.hand.tap('dodge'); } return; }
    if (n.think && (n.p.hands !== 'none' || n.id === 'lip')) { if (n.id !== 'floor') n.hand.now += DT; n.think(); } else plain(n);
  },
};
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } }; playing?: unknown }
const where: Where = () => { const one = (window as unknown as { one: City }).one, { visit } = one, id = visit.file.mine.live.get('beat')?.at.m10 ?? '', over = visit.quests.done('m10'); return { id, on: !!id && !over && !!one.playing, over }; };
/** `as`: how good he is (m10-player.ts, WHO); `seed`: another go of the same man */
export const plays = (as: keyof typeof WHO = 'knows', seed = 0): ReturnType<typeof byKeys> => { who = WHO[as]; luck = seed; return byKeys(hands, where); };
