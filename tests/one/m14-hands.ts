// Whoever plays mission 14 in the running city, by real key events: for its walk (tools/walks/left-arm.mjs), which brings this module into the page. He asks at the counters,
// creeps on the click, cuts his hand, fights Doctor Lin and the guards, and squeezes the bag. No test is in here.
import type { Hand } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import { card } from '../../src/districts/white-wards/card';
import { AT, mark } from '../../src/districts/white-wards/where';
import { HUSH } from '../../src/kit/hush';
import { rooms } from '../../src/kit/rooms/ward';
import type { LinFight } from '../../src/one/m14/lin';
import { WINDOWS, type Chase } from '../../src/one/m14/long';
import { WARD, type Trail } from '../../src/one/m14/trail';
import { ofBend, onBend } from '../../src/one/m14/where';
import { byKeys, type Now, type Plays, type Where } from './by-keys';
import { fights, plain } from './m12-hands';
import { player, WHO, type Plays as Fences } from './m14-player';

const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z), fightOf = <T>(n: Now): T | undefined => (n.p as unknown as { fight?: T }).fight;
const spot = (n: string): Vec => (card.spots as Readonly<Record<string, { at: Vec }>>)[n]!.at, lane = (bay: number): Vec => mark(bay, -1.2, 2.3, 0).at;
const bayOf = (p: Vec): number => { let best = 0, d = Infinity; for (let b = 0; b <= 14; b++) { const q = lane(b), e = flat(p, q) + 2 * Math.abs(p.y - q.y); if (e < d) { d = e; best = b; } } return best; };
/** along the street of the ring, bay by bay, and at the end to the thing itself; out of a room by the way he came in */
const round = (p: Vec, to: Vec): Vec => { const a = bayOf(p), b = bayOf(to); return a === b ? to : Math.hypot(p.x - AT.x, p.z - AT.z) > 19.8 ? lane(a) : lane(a + Math.sign(b - a)); };
/** from the street in to the door of the ward: past the bench where the two sit, and between the beds */
const into5 = (p: Vec): Vec => { const z = 20.9 - flat(p, AT); return bayOf(p) !== 5 && z > 0 ? round(p, lane(5)) : z > 0.7 ? mark(5, 0.1, 0.4, 0).at : z > -1.9 ? mark(5, -0.4, -2.2, 0).at : spot('ward-door'); };
/** where he goes in the beats that are no fight */
const GOES: Readonly<Record<string, (n: Now) => Vec | null>> = {
  counters: (n) => { const asked = fightOf<{ asked: Set<string> }>(n)?.asked, left = (['midwife', 'ward-sister', 'dentist'] as const).find((c) => !asked?.has(c)); return left ? round(n.g.hero.pos, spot(left === 'ward-sister' ? 'sister' : left)) : null; },
  hound: (n) => { const chase = fightOf<{ chase: Chase }>(n)?.chase; if (!chase) return null; const { s, x } = ofBend(n.g.hero.pos); if (chase.state === 'runs' || chase.state === 'turns') return onBend(s + 3, 0); const w = WINDOWS.reduce((a, b) => (Math.abs(b - s) < Math.abs(a - s) ? b : a)); return x < 1.4 && Math.abs(s - w) > 0.3 ? onBend(w, 0) : onBend(w, 4.4); },
  round: ({ g }) => round(g.hero.pos, mark(0, -1.7, 1.5, 0).at), bench: ({ g }) => into5(g.hero.pos), yes: ({ g }) => lane(Math.max(0, bayOf(g.hero.pos) - 1)),
};
function lin(n: Now): () => void { const w = fightOf<{ lin: LinFight }>(n)!.lin; return player({ rng: new Rng(20 + n.tries), w, hand: n.hand, hero: n.g.hero, look: n.look, fight: n.g.fight, get t() { return n.t; } } as Fences, WHO.knows); }
function creeps(n: Now): () => void {
  const { trail } = fightOf<{ trail: Trail }>(n)!, { hero } = trail, own = rooms[0]!.bot(trail as never, hero as never, 'well'), { pad } = own; n.hand = pad as unknown as Hand; return () => {
    const taken = trail.hush.watches.filter((w) => w !== trail.man).every((w) => !w.up); if (!taken || trail.hush.held) { own.think(n.look as never); return; } const h = hero.pos; pad.release('sprint'); pad.move.x = pad.move.y = 0; if (trail.there && Math.abs(h.z - WARD.last.z) < 0.3) return;
    const edge = WARD.glass.z + WARD.glass.hz, left = HUSH.every - trail.hush.t; if (h.z > edge && h.z < edge + 0.3 && (left > 0.24 || left < 0.12)) return; pad.to(h, Math.abs(h.z - WARD.last.z) < 2 ? WARD.last.x : -2.6, WARD.last.z, n.look as never);
  };
}
/** what a beat is played with in place of going where he is led */ const OWN: Readonly<Record<string, (n: Now) => () => void>> = { lin, trail: creeps };
export const hands14: Plays = {
  begins(n) { const own = OWN[n.id]; let is: (() => void) | null = null; if (own) n.think = () => { if (!is && fightOf(n)) is = own(n); is?.(); }; else if (n.id === 'hound' || n.id === 'round') n.think = fights(n, `m14 ${n.id} ${n.tries}`); },
  acts(n) {
    const { g, p, id, hand, look } = n, h = g.hero.pos; if (OWN[id]) { hand.now += 1 / 60; if (p.hands !== 'none') n.think?.(); return; }
    const { prompt } = p, press = prompt?.press, to = GOES[id]?.(n), chase = fightOf<{ chase?: Chase }>(n)?.chase, foes = g.fight.foes.some((f) => f.alive && !f.gone && f.st !== 'idle' && flat(f.pos, h) < 9 && Math.abs(f.pos.y - h.y) < 2.5);
    if (p.hands === 'all' && foes && n.think && (id !== 'hound' || chase?.out)) { n.think(); return; } if (!to && id !== 'bags') { plain(n); return; }
    hand.now += 1 / 60; hand.move.x = hand.move.y = 0; for (const a of ['interact', 'attack'] as const) if (prompt?.hold && press === a) hand.press(a); else if (hand.isHeld(a)) hand.release(a);
    if (press === 'interact' && !prompt?.hold && n.t - n.pressed > 0.4 && (id !== 'bags' || (fightOf<{ since(): number }>(n)?.since() ?? 9) < 0.25)) { n.pressed = n.t; hand.tap('interact'); }
    else if (p.hands !== 'none' && to && flat(h, to) > 0.15 && !prompt?.hold) { look.yaw = Math.atan2(h.x - to.x, h.z - to.z); hand.move.y = 1; }
  },
};
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } }; playing?: unknown }
const where: Where = () => { const { visit, playing } = (window as unknown as { one: City }).one, id = visit.file.mine.live.get('beat')?.at.m14 ?? '', over = visit.quests.done('m14'); return { id, on: !!id && !over && !!playing, over }; };
/** in the page */
export const plays = () => byKeys(hands14, where);
