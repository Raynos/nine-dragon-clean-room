// Mission 6 in the running city, by real key events: for the walk tools/walks/one-more-cut.mjs, which brings this module into the page. He thinks as in its test (one-more-cut.test.ts):
// from pole to pole up the scaffold, the kit's own players in the doorway, in the falling house and among the seats, and whoever comes on the roof is fought. No test is in here.
import type { Vec } from '../../src/core/hook';
import { Faller } from '../../src/kit/bouts/house';
import { Keeper } from '../../src/kit/bouts/stands';
import { rooms } from '../../src/kit/rooms/seats';
import { CLIMB, POLE } from '../../src/one/m6/ground';
import { CART } from '../../src/one/m6/roof';
import { ROOF_AT } from '../../src/one/m6/where';
import type { Rules } from '../../src/one/stories/city/one-more-cut';
import { byKeys, type Now, type Plays, type Where } from './by-keys';
import { fights, plain } from './m12-hands';

const DT = 1 / 60;
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } }; playing?: unknown }
const where: Where = () => { const one = (window as unknown as { one: City }).one, { visit } = one, id = visit.file.mine.live.get('beat')?.at.m6 ?? '', over = visit.quests.done('m6'); return { id, on: !!id && !over && !!one.playing, over }; };
const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
const rules = (n: Now): Rules | undefined => (n.p as { fight?: Rules }).fight;
const looks = (n: Now, at: Vec): void => { const { pos, eye } = n.g.hero; n.look.yaw = Math.atan2(pos.x - at.x, pos.z - at.z); n.look.pitch = Math.atan2(at.y - eye.y, Math.max(0.2, flat(pos, at))); };
const goes = (n: Now, x: number, z: number, near = 0.4): boolean => { const to = ROOF_AT.to(x, 0, z), h = n.g.hero.pos; n.look.yaw = Math.atan2(h.x - to.x, h.z - to.z); n.look.pitch = -0.1; const there = flat(h, to) < near; n.hand.move.y = there ? 0 : 1; return there; };
/** the kit's own player: what his hands do goes out as keys, and he looks where it looks */
interface Bot { think(): void; readonly hand: unknown; look: { yaw: number; pitch: number } }
const lent = (n: Now, bot: Bot): (() => void) => { n.hand = bot.hand as Now['hand']; return () => { bot.think(); n.look.yaw = bot.look.yaw; n.look.pitch = bot.look.pitch; }; };

/** up from pole to pole: he looks at the next one until the hook has it */
function climbs(n: Now): () => void {
  let next = 0; return () => {
    const { hero } = n.g, { hand } = n, h = ROOF_AT.from(hero.pos); hand.now += DT; hand.move.x = hand.move.y = 0; if (hero.st === 'zip') return; if (h.y < -48 && (h.z < 12 || h.z > 15 || Math.abs(h.x + 1.5) > 2.5)) { goes(n, -1.5, 13.4); return; }
    const c = CLIMB.find((q) => q.y > h.y + 1); if (!c) return; const at = ROOF_AT.to(c.x, c.y + (c.y === 0 ? 1.1 : 1.5), 8 + (c.y === 0 ? 0.1 : POLE)); looks(n, at); if (hero.hook && Math.hypot(hero.hook.x - at.x, hero.hook.y - at.y, hero.hook.z - at.z) < 0.4 && n.t > next) { hand.tap('grapple'); next = n.t + 0.8; }
  };
}
/** out of the doorway and to the roof's front corner; whoever comes is fought */
function leaves(n: Now): () => void { const blow = fights(n, 'm6 roof'); return () => { const r = rules(n)?.roof; if (r?.up.length) { blow(); return; } n.hand.now += DT; n.hand.move.x = n.hand.move.y = 0; const h = ROOF_AT.from(n.g.hero.pos); if (h.z < 2.4 && Math.abs(h.x) < 1) goes(n, 0, 3); else goes(n, 7, 6); }; }
const OWN: Readonly<Record<string, (n: Now) => (() => void) | null | undefined>> = {
  race: climbs, wall: climbs, free: leaves,
  exchange: (n) => { const s = rules(n)?.step; return s && lent(n, new Keeper(s, { fight: n.g.fight, hero: n.g.hero, place: n.g.fight.place } as never, 'well')); },
  theatre: (n) => { const r = rules(n); if (!r?.theatre || !r.hero) return null; const b = rooms[0]!.bot(r.theatre, r.hero as never, 'well'), look = { yaw: 0, pitch: -0.1 }; n.hand = b.pad as unknown as Now['hand']; /* (he thinks in the aisle's metres) */ return () => { b.pad.now += DT; b.think(look); n.look.yaw = look.yaw; n.look.pitch = look.pitch; }; },
};
const falls = (n: Now): (() => void) | null => { const h = rules(n)?.house; return h ? lent(n, new Faller(h, { fight: n.g.fight, hero: n.g.hero, place: n.g.fight.place } as never, 'well')) : null; };
for (const id of ['open-room', 'well', 'corridor', 'one-stair', 'old-floors']) (OWN as Record<string, typeof falls>)[id] = falls;

export const hands6: Plays = {
  begins() { /* (what he goes by may come later than the beat: `acts` asks) */ },
  acts(n) {
    if (n.p.hands === 'none') { plain(n); return; } n.think ??= OWN[n.id]?.(n) ?? null; if (n.think) { n.think(); return; }
    // (the far end of the cart, and hold it there: plain hands press what is offered)
    if (n.id === 'cart' && !n.p.use?.()) { n.hand.now += DT; n.hand.move.x = 0; goes(n, CART.at.x + CART.long + 0.9, CART.at.z); return; } plain(n);
  },
};
/** in the page */
export const plays = () => byKeys(hands6, where);
