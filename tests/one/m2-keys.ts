// Mission 2 in the running city, by real key events: for the walk tools/walks/the-rent.mjs, which brings this module into the page. He climbs the wall under Station Road
// on Yun's back, cuts the washing that hides them from the torches, throws the hook where she cannot reach, and does the last wall alone. On the 6:10 a bot swings the sword, and
// goes down when the screen says so. No test is in here.
import { FRONT } from '../../src/one/m2/cliff';
import { byKeys, type Now, type Plays, type Where } from './by-keys';
import { fights, plain } from './m12-hands';

const DT = 1 / 60;
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } } }
const where: Where = () => { const { visit } = (window as unknown as { one: City }).one, id = visit.file.mine.live.get('beat')?.at.m2 ?? '', over = visit.quests.done('m2'); return { id, on: !!id && !over, over }; };
const tap = (n: Now, a: Parameters<Now['hand']['tap']>[0], every: number): void => { if (n.t - n.pressed > every) { n.pressed = n.t; n.hand.tap(a); } };
const WALL = new Set(['carried', 'burnt', 'fair', 'alone']);

/** on the wall: x along it, y from its foot, and the lens looks straight at it */
function climbs(n: Now): void {
  const { g, p, id, hand, look } = n, { hero } = g, l = FRONT.from(hero.pos), go = (x: number, up: number): void => { hand.move.x = x; hand.move.y = up; }, to = (x: number, z: number): number => { const dx = x - l.x, dz = l.z - z, d = Math.hypot(dx, dz); if (d > .15) go(dx / d, dz / d); return d; };
  look.yaw = FRONT.out; look.pitch = -.05; if (p.offer) tap(n, 'attack', .5);
  if (id === 'alone') return go(Math.max(-1, Math.min(1, -l.x)), 1);
  if (hero.st === 'climb') return hero.hold?.id === 'b' && l.y > 11.8 ? go(1, 0) : go(0, 1);
  if (l.y > 19 && l.y < 30 && hero.grounded) { look.pitch = .75; if (to(2, -1.2) < .5) { go(0, 0); if (hero.hook) tap(n, 'grapple', 1); } return; }
  if (l.y > 30 && l.y < 32 && hero.grounded && Math.abs(l.x) > .6) { to(0, -4.4); return; }
  go(0, 1);
}
export const hands2: Plays = {
  begins(n) {
    if (n.id !== 'thieves' && n.id !== 'king') return; const blows = fights(n, `m2 ${n.id}`); let ducked = -9;
    n.think = () => { blows(); if (n.p.prompt?.press === 'dodge' && n.t - ducked > .8) { ducked = n.t; n.hand.tap('dodge'); } };
  },
  acts(n) {
    const { p, id, hand } = n; if (p.hands === 'none') return; if (n.think) { n.think(); return; }
    if (WALL.has(id)) { hand.now += DT; hand.move.x = hand.move.y = 0; climbs(n); return; }
    plain(n);
  },
};
/** in the page */
export const plays = () => byKeys(hands2, where);
