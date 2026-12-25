// Whoever plays mission 7 in the running city, by real key events: for its walk (tools/walks/six-hundred-and-eleven.mjs), which brings this module into the page. He goes where he is
// led; under the heap he listens for the knocking, as in the kit's own test; from the plank he leaps on to the lift, walks over the glass, and fights as an ordinary player does; and
// over the roofs he holds the umbrella open. No test is in here.
import type { Playing } from '../../pages/one/types';
import { Bot, ORDINARY } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { Digger, type Heap } from '../../src/kit/bouts/heap';
import { type Ride, STAND } from '../../src/one/m7/ride';
import { HEAP, HOIST, PLANK, RAILS } from '../../src/one/m7/where';
import { byKeys, itself, type Now, type Plays, type Where } from './by-keys';
import { plain } from './m12-hands';

const DT = 1 / 60, flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
const rests = (n: Now): void => { n.hand.now += DT; n.hand.move.x = n.hand.move.y = 0; };
/** straight there; says how far it still is */
const goes = (n: Now, to: { x: number; z: number }, near = 0.3): number => { const h = n.g.hero.pos, d = flat(h, to); if (d > near) { n.look.yaw = Math.atan2(h.x - to.x, h.z - to.z); n.look.pitch = -0.15; n.hand.move.y = 1; } return d; };

/** under the heap: its own metres, and its own way of thinking */
function digs(n: Now): () => void {
  let who: Digger | null = null, of: unknown = null; return () => {
    const { heap, scene } = itself<{ heap: Heap; scene: Heap['s'] }>(n); if (!heap || !scene) { rests(n); return; } if (heap !== of) { of = heap; who = new Digger(heap, scene, 'well'); n.hand = who.hand as unknown as Now['hand']; }
    who!.think(); n.look.yaw = who!.look.yaw; n.look.pitch = who!.look.pitch;
  };
}
/** straight at the mark, corner by corner, as a player goes by the arrow */ const climbs = (n: Now) => (): void => { rests(n); const { to } = n.p as { to?: Vec | null }; if (to) goes(n, to, 0.15); };
/** up the crates, over the rail, and on to the car's roof; there he counts, and fights whoever comes up */
function rides(n: Now): () => void {
  const own = n.hand; let bot: Bot | null = null; return () => {
    const { ride } = itself<{ ride: Ride }>(n), h = n.g.hero.pos; if (!ride) { rests(n); return; }
    if (!ride.aboard) {
      n.hand = own; rests(n); const p = HEAP.from(h), at = (x: number, z: number): Vec => HEAP.to(x, 0, z); if (!n.g.hero.grounded) { goes(n, RAILS.at, 0.2); return; }
      if (p.y < 0.2 && (Math.abs(p.x - PLANK.x) > 0.3 || p.z > PLANK.z0)) { plain(n, true); return; } if (goes(n, p.z < PLANK.z2 - 0.5 ? at(PLANK.x, p.z + 1.2) : RAILS.at, 0.1) && p.y > PLANK.high - 0.3 && p.z > PLANK.z2 - 0.6 && n.t - n.pressed > 0.6) { n.pressed = n.t; n.hand.tap('jump'); } return;
    }
    if (!ride.up.some((f) => f.alive && !f.yielded)) { n.hand = own; rests(n); const q = ride.lift.at.door.from(h), next = STAND.map((s, i) => ({ at: s.at, i })).filter(({ i }) => !ride.seen.has(i)).sort((a, b) => Math.hypot(a.at[0] - q.x, a.at[1] - q.z) - Math.hypot(b.at[0] - q.x, b.at[1] - q.z))[0]; if (next) goes(n, ride.lift.at.door.to(next.at[0] * 0.8, 0, next.at[1] * 0.7), 0.4); return; }
    bot ??= new Bot(n.g.fight, ORDINARY, 5 + n.tries, /* (no bow: these hands have no key for one, and on a phone the city has no button for it. He asked for it sixty times a second and stood before the drone for 230 s. 25 December 2026) */ { ranged: false, hook: true, heavy: true }); n.hand = bot.hand as unknown as Now['hand']; bot.think(); n.look.yaw = bot.look.yaw; n.look.pitch = bot.look.pitch;
  };
}
/** off the edge towards the next roof, and the umbrella held open until his feet are on it */
function flies(n: Now): () => void {
  let stood = 0, hung = false; return () => {
    rests(n); const { hero } = n.g, to = (n.p as { to?: Vec | null }).to; if (!to) return; const d = goes(n, to, 0.4), rests2 = hero.grounded && Math.hypot(hero.vel.x, hero.vel.z) < 1; stood = rests2 ? stood + DT : 0;
    /* (a leap before the last door has ended with his hands on an edge: the game says Jump, so he does, and from then on he leaps no more. He hung there for 200 s. 25 December 2026) */
    if (hero.st === 'hang') { hung = true; if (n.hand.isHeld('jump')) n.hand.release('jump'); else if (n.t - n.pressed > 0.6) { n.pressed = n.t; n.hand.tap('jump'); } return; }
    /* (down on the last roof he goes round by the ground's own ways) */ if (hero.grounded && Math.abs(hero.pos.y - to.y) < 2) { if (n.hand.isHeld('jump')) n.hand.release('jump'); n.hand.now -= DT; plain(n, !hung); return; }
    if (d > 1 && hero.st === 'move' && (hero.grounded ? stood > 0.3 || edge(hero.pos) : hero.vel.y < 1)) n.hand.press('jump'); else if (hero.st !== 'glide') n.hand.release('jump');
  };
}
/** by the rail of the hoist's open side he leaps */ const edge = (p: Vec): boolean => { const q = RAILS.from(p); return Math.abs(q.x - HOIST.x) < HOIST.half && q.z < HOIST.z - HOIST.half + 0.5 && Math.abs(q.y - HOIST.y) < 1; };

export const hands: Plays = {
  begins(n) { const { id } = n; n.think = id === 'book' ? climbs(n) : id === 'way-down' || id === 'sill' ? digs(n) : ['faces', 'drone', 'guards', 'winchman'].includes(id) ? rides(n) : id === 'glide' ? flies(n) : null; },
  acts(n) { if (n.think && n.p.hands !== 'none') n.think(); else plain(n); },
};
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } }; playing?: Playing | null }
const where: Where = () => { const { one } = window as unknown as { one: City }, { visit } = one, id = visit.file.mine.live.get('beat')?.at.m7 ?? '', over = visit.quests.done('m7'); return { id, on: !!id && !over && !!one.playing, over }; };
/** in the page (tools/zone/mission-kit.mjs asks for `plays`) */ export const plays = () => byKeys(hands, where);
const FRAMES = { heap: HEAP, lift: RAILS } as const;
/** for a walk: a point of the heap or of the lift in the city's metres, and which way the lens looks so that he runs along `turn` there */
export const spot = (of: keyof typeof FRAMES, x: number, y: number, z: number, turn = 0): { at: Vec; yaw: number } => ({ at: FRAMES[of].to(x, y, z), yaw: turn + FRAMES[of].out + Math.PI });
