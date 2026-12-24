// Whoever plays mission 16 in the running city, by real key events: for its walk (tools/walks/their-windows.mjs), which brings this module into the page. He goes where he is
// led, fights whoever is near, reads Siu's hooks as often as an ordinary player does, and comes down on him, and on Zhen, from above. No test is in here.
import type { Playing } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import type { Foe } from '../../src/foes/foe';
import { city, home } from '../../src/districts/steel-door/where';
import { LEDGE, type Keeper } from '../../src/one/m16/ledge';
import { DECK, HIGH, LOW, onwards, PERCH, WALK } from '../../src/one/m16/ridge';
import type { Siu } from '../../src/one/m16/siu';
import { byKeys, type Now, type Plays, type Where } from './by-keys';
import { fights, plain } from './m12-hands';

const DT = 1 / 60, flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
const looks = (n: Now, at: Vec): void => { const h = n.g.hero.pos; n.look.yaw = Math.atan2(h.x - at.x, h.z - at.z); n.look.pitch = Math.atan2(at.y - h.y - 1.5, Math.max(0.3, flat(h, at))); };
/** the lens has come round to where he looks: a line thrown before that catches what was in sight till then */ const round = (n: Now): boolean => { const { yaw, pitch } = n.g.cam, d = n.look.yaw - yaw; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < 0.06 && Math.abs(n.look.pitch - pitch) < 0.08; };
const rests = (n: Now): void => { n.hand.now += DT; n.hand.move.x = n.hand.move.y = 0; };
/** Up with the hook to where it stands, then off its edge and down on whoever is below. `back`: he steps away from under it first */
function above(n: Now, top: Vec, foe: Foe): () => void {
  let next = 0, off = 0; return () => {
    const { hero } = n.g, { hand } = n, h = hero.pos, him = { ...foe.pos, y: foe.pos.y + 1 }; if (h.y > top.y - 0.4 && hero.grounded) { looks(n, him); hand.move.y = 1; off = n.t; next = 0; return; }
    if (!hero.grounded && off && n.t - off < 1.2) { looks(n, him); hand.move.y = 1; if (n.t > next && h.y > foe.pos.y + 2) { next = n.t + 0.12; hand.tap('attack'); } return; }
    if (hero.grounded && n.t > next) { looks(n, { ...top, y: top.y + 0.7 }); if (Math.hypot(flat(h, top), top.y - h.y) < 3.6) { hand.move.y = -1; return; } next = n.t + 1.6; hand.tap('grapple'); }
  };
}
/** which of the three low roofs that is, by x */ const roofOf = (x: number): number => (x < 184 ? 0 : x < 194.7 ? 1 : 2);
/** over the roofs: whoever is near is fought, the gap is leapt, and where the iron is he throws his line */
function roofs(n: Now): () => void {
  const blow = fights(n, 'm16 roofs'); let next = 0; return () => {
    const { hero, fight } = n.g, h = hero.pos; if (hero.st === 'hang') { rests(n); if (n.t > next) { next = n.t + 0.7; n.hand.tap('jump'); } return; } if (h.y < LOW - 2 && h.x < 173.5 && hero.grounded && n.t > next && flat(h, { x: 172.4, z: -155.5 }) < 1) { rests(n); looks(n, { x: 174.5, y: LOW + 1.35, z: -155.5 }); if (!round(n)) return; next = n.t + 1.6; n.hand.tap('grapple'); return; } const foe = fight.foes.find((f) => f.alive && f.awake && !f.gone && !f.yielded && flat(f.pos, h) < 6.5 && Math.abs(f.pos.y - h.y) < 1.5 && roofOf(f.pos.x) === roofOf(h.x)); if (foe) { blow(); return; }
    if (h.y > LOW - 1 && h.y < HIGH - 1 && h.x > 197.6 && h.z > -152.2 && hero.grounded && n.t > next) { rests(n); looks(n, { x: 199, y: HIGH + 1.35, z: -150 }); next = n.t + 1.6; n.hand.tap('grapple'); return; }
    if (h.x > 192.6 && h.x < 195.4 && h.y > LOW - 1 && h.y < LOW + 3) { rests(n); looks(n, { x: 198, y: h.y + 1.5, z: -152.2 }); n.hand.move.y = 1; if (hero.grounded && h.x > 193.1 && n.t > next) { next = n.t + 1; n.hand.tap('jump'); } return; }
    // (on the lower roof beside the first house: off its west side, to the street)
    if (h.y > 399 && h.y < LOW - 2 && h.x > 171 && h.x < 184 && h.z > -152) { rests(n); looks(n, { x: 168, y: h.y, z: h.z }); n.hand.move.y = 1; return; }
    // (down in the yard south of the second house: along to the alley at its east end, which is two metres wide. Straight north from there is the house's wall, and he stood at it till the time was up)
    if (h.y < LOW - 2 && h.x > 183.4 && h.x < 203 && h.z > -151 && h.z < -140.5 && Math.abs(h.x - 194.6) > 0.5) { rests(n); looks(n, { x: 194.6, y: h.y + 1.5, z: h.z > -149.4 ? h.z - 0.6 : -149.9 }); n.hand.move.y = 1; return; }
    // (down between the houses: out at the north end of the alley, along behind them, and back to the first iron)
    if (h.y < LOW - 2 && h.x > 173.6 && h.x < 197 && h.z > -161.5 && h.z < -141) { rests(n); const to = Math.abs(h.z + 160.4) > 0.7 ? { x: h.x, y: h.y, z: -160.4 } : { x: 172.4, y: h.y, z: -160.4 }; looks(n, { ...to, y: h.y + 1.5 }); n.hand.move.y = 1; return; }
    // (and the last five metres before the houses, to under the iron: open paving)
    if (h.y < LOW - 2 && h.x > 168 && h.x <= 173.6 && h.z > -162 && h.z < -149) { rests(n); looks(n, { x: 172.4, y: h.y + 1.5, z: -155.5 }); n.hand.move.y = 1; return; }
    // (from the engine house's roof up on to the deck, which is a leap)
    if (h.y > 419 && h.y < DECK - 0.5) { rests(n); looks(n, { ...onwards(h), y: h.y + 1.5 }); n.hand.move.y = 1; if (hero.grounded && flat(h, { x: 184.75, z: -169.5 }) > 1 && n.t > next) { next = n.t + 0.9; n.hand.tap('jump'); } return; }
    // (a gap the ground's own ways don't know: straight over)
    if (h.x > 184 && h.x < 187.4 && h.y > LOW - 1 && h.y < LOW + 3) { rests(n); looks(n, { x: 190, y: h.y + 1.5, z: -152.5 }); n.hand.move.y = 1; if (hero.grounded && h.x > 185.3 && n.t > next) { next = n.t + 1; n.hand.tap('jump'); } return; }
    if (n.t > next || hero.grounded) plain(n, true); else rests(n);
  };
}
function siu(n: Now): () => void {
  const { siu: him, foe } = (n.p as Playing & { fight: { siu: Siu; foe: Foe } }).fight, rng = new Rng(`siu walk ${n.tries}`), seen = new Map<object, boolean>(), up = above(n, PERCH, foe); let next = 0, lied = -9;
  return () => {
    rests(n); const { hand } = n, { hero, fight } = n.g, { act } = foe, { t } = n, h = hero.pos, d = flat(h, foe.pos); if (h.y < WALK - 1.5 && hero.grounded) { plain(n); return; } if (h.y > PERCH.y - 1.5 && him.last_) { up(); return; } looks(n, { ...foe.pos, y: foe.pos.y + 1 });
    if (act && !act.tell.struck && act.a.does) { if (!seen.has(act)) seen.set(act, rng.chance(0.85)); const left = act.tell.strikeAt - fight.time; if (seen.get(act) && left < 0.2 && left > 0.1 && t > next) { next = t + 0.3; if (act.a.does === 'dodge') hand.move.y = -1; hand.tap(act.a.does as 'parry'); } return; }
    if (t < next || !hero.grounded) { if (him.last_ && him.mood === 'crossed') up(); return; } if (him.last_ && him.mood === 'crossed') { up(); return; }
    if (d > 2) { hand.move.y = 1; return; } if (him.open > 0) { hand.tap('attack'); next = t + 0.3; return; }
    if (him.mood === 'open') { if (lied > 0 && t > lied) { hand.tap('attack'); lied = -9; next = t + 0.5; } else if (lied < 0) { hand.tap('heavy'); lied = t + 0.1; } return; } lied = -9;
  };
}
/** he hacks at her five times, sees that it is no good, and comes from above */
function clash(n: Now): () => void {
  const { her, foe } = (n.p as Playing & { fight: { her: Keeper; foe: Foe } }).fight, { pipe } = LEDGE, top = city({ x: 2.4, y: pipe.y + pipe.r, z: pipe.z }), up = above(n, top, foe); let next = 0, cuts = 0;
  return () => { if (her.locked) { plain(n); return; } rests(n); const { hand } = n, h = n.g.hero.pos; if (cuts < 5) { looks(n, { ...foe.pos, y: foe.pos.y + 1 }); if (flat(h, foe.pos) > 1.8) hand.move.y = 1; else if (n.t > next) { hand.tap('attack'); cuts++; next = n.t + 0.4; } return; } if (home(h).z < 2.6 && home(h).y < 1 && n.g.hero.grounded) { looks(n, city({ x: 1.5, y: 1, z: 6 })); hand.move.y = 1; return; } up(); };
}
/** what a beat is played with in place of going where he is led */ const OWN: Readonly<Record<string, (n: Now) => () => void>> = { ridge: roofs, siu, clash };
export const hands16: Plays = { begins(n) { const own = OWN[n.id]; let is: (() => void) | null = null; /* (a beat may still be on its way) */ if (own) n.think = () => { if (!is && (n.id === 'ridge' || (n.p as Playing & { fight?: unknown }).fight)) is = own(n); is?.(); }; }, acts(n) { if (n.think && n.p.hands !== 'none') n.think(); else plain(n); } };
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } }; playing?: unknown }
const where: Where = () => { const { visit } = (window as unknown as { one: City }).one, id = visit.file.mine.live.get('beat')?.at.m16 ?? '', over = visit.quests.done('m16'); return { id, on: !!id && !over && !!(window as unknown as { one: City }).one.playing, over }; };
/** in the page */ export const plays16 = () => byKeys(hands16, where);
