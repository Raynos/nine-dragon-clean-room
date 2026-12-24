// Whoever plays mission 13 in the city (src/one/stories/city/nobody-believes-a-screen.ts): up the rock by hook, round a shield, down under the umbrella, and for the rest he goes where he
// is led. He has the buttons and no more. For its test (m13-city.test.ts) and for its walk (tools/walks/nobody-believes-a-screen.mjs), which brings this module into the page. No test
// is in here.
import type { Playing } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import { BOLT, HANGS, type Nine, IRON, LEDGES, RAIL } from '../../src/one/m13/falls';
import type { Flight } from '../../src/one/m13/valley';
import { CLIMB, EDGES, FOOT, LANDS, LAST, TOP } from '../../src/one/m13/where';
import { byKeys, itself, type Now, type Plays, type Where } from './by-keys';
import { fights, plain } from './m12-hands';

const DT = 1 / 60, flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
const rests = (n: Now): void => { n.hand.now += DT; n.hand.move.x = n.hand.move.y = 0; };
/** straight there */
const goes = (n: Now, to: Vec, near = 0.15): void => { const h = n.g.hero.pos; if (flat(h, to) < near) return; n.look.yaw = Math.atan2(h.x - to.x, h.z - to.z); n.look.pitch = -0.1; n.hand.move.y = 1; };
/** the next iron: he turns to it and throws as soon as it is offered; at the top the bolt */
const climbs = (n: Now) => (): void => {
  rests(n); const { hero } = n.g, { hand, look } = n; if (n.p.use?.()) { if (n.t - n.pressed > 0.6) { n.pressed = n.t; hand.tap('interact'); } return; } if (hero.st === 'zip') return;
  const q = CLIMB.from(hero.pos); if (q.y > TOP - 1.1) { goes(n, CLIMB.to(BOLT.x, BOLT.y, BOLT.z + 1)); return; }
  const i = LEDGES.findIndex((l) => l.y > q.y + 1), l = LEDGES[i]!, end = i === LEDGES.length - 1, at = CLIMB.to(l.x, l.y + (end ? RAIL : HANGS), end ? 0.1 : IRON); if (q.y < FOOT + 1 && flat(at, hero.pos) > 5.5) { goes(n, CLIMB.to(l.x, 0, 6)); return; }
  look.yaw = Math.atan2(hero.pos.x - at.x, hero.pos.z - at.z); look.pitch = Math.atan2(at.y - hero.eye.y, flat(at, hero.pos)); if (hero.hook && Math.abs(hero.hook.y - at.y) < 0.4 && n.t - n.pressed > 0.6) { n.pressed = n.t; hand.tap('grapple'); }
};
/** nothing gets through the front of a shield, and he turns slowly: round him at a run, and strike his back */
function round(n: Now, f: { pos: Vec; facing: number }): void {
  rests(n); const { pos } = n.g.hero, a = Math.atan2(pos.x - f.pos.x, pos.z - f.pos.z), off = Math.atan2(Math.sin(a - f.facing), Math.cos(a - f.facing)), d = flat(pos, f.pos), back = Math.abs(off) > 1.9;
  const b = back ? a : a + (off < 0 ? -0.7 : 0.7), r = back ? 1.2 : 2.3, x = f.pos.x + Math.sin(b) * r, z = f.pos.z + Math.cos(b) * r; n.look.yaw = Math.atan2(pos.x - (back ? f.pos.x : x), pos.z - (back ? f.pos.z : z)); n.hand.move.y = back && d < 1.6 ? 0.1 : 1; if (back && d < 2.2 && Math.floor(n.t * 60) % 14 === 0) n.hand.tap('attack');
}
/** where swords are swung a bot does it; the last with his shield is gone round */
function strikes(n: Now): () => void { const own = n.hand, blow = fights(n, `m13 ${n.id}`), bot = n.hand; return () => { const { nine } = itself<{ nine: Nine }>(n), wall = nine?.up.length === 1 && nine.up[0] === nine.men[8] ? nine.up[0]! : null; n.hand = wall ? own : bot; if (wall) round(n, wall); else blow(); }; }
/** down to the door frame; `turns`: he steers off the line that is drawn to him */
export const flies = (n: Now, turns = true) => (): void => {
  rests(n); const { hero } = n.g, { hand, look } = n, { hunt, to, on } = itself<Flight>(n), { pos } = hero; if (!hunt || !to || on === undefined) return; const aim = hunt.aim, from = EDGES[on - 1]; /* (at the edge he goes straight over it, though he is already shown the lamp beyond) */ const land = LANDS[on - 1]; goes(n, hero.grounded && from && land && flat(pos, from) < 2 ? { x: from.x * 2 - land.x, y: from.y, z: from.z * 2 - land.z } : to, 0.4); look.pitch = -0.3; if (turns && aim && !hero.grounded) look.yaw += Math.sin(Math.atan2(pos.x - aim.at.x, pos.z - aim.at.z) - look.yaw) > 0 ? 0.9 : -0.9;
  // (at the edge he leaps; in the air he lets go for a moment, and holds)
  const edge = hero.grounded && on <= LAST && !!from && Math.abs(pos.y - from.y) < 2 && (flat(pos, from) < 1.8 || (pos.y - to.y > 6 && Math.hypot(hero.vel.x, hero.vel.z) < 1)); if (edge && !hand.isHeld('jump')) hand.press('jump'); else if (!hero.grounded && hero.st !== 'glide' && hero.vel.y < 1) { if (hand.isHeld('jump') && hand.heldFor('jump') > 0.5) hand.release('jump'); else if (!hand.isHeld('jump')) hand.press('jump'); } else if (hero.grounded && !edge && hand.isHeld('jump')) hand.release('jump');
  if (hero.grounded && on > LAST) { hand.now -= DT; plain(n, true); }
};
export const hands13: Plays = {
  begins(n) { const { id } = n; n.think = id === 'climb' ? climbs(n) : id === 'glide' ? flies(n) : id === 'shaft' || id === 'beam' ? strikes(n) : id === 'fall' ? () => { rests(n); const { to } = n.p as { to?: Vec }; if (to) goes(n, to); } : null; },
  acts(n) { if (n.think && n.p.hands !== 'none') n.think(); else plain(n, true); },
};
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } }; playing?: Playing | null }
const where: Where = () => { const { one } = window as unknown as { one: City }, { visit } = one, id = visit.file.mine.live.get('beat')?.at.m13 ?? '', over = visit.quests.done('m13'); return { id, on: !!id && !over && !!one.playing, over }; };
/** in the page (tools/zone/mission-kit.mjs asks for `plays`) */ export const plays = () => byKeys(hands13, where);
