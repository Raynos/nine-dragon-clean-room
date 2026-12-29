// Mission 11 in the running page, by real key events: for its walk, tools/walks/the-count.mjs, which brings this module into it. He thinks in the metres of the two closed places
// (src/one/m11/where.ts), for the city's own ways know nothing of them, and turns only where he looks. No test is in here.
import type { Playing } from '../../pages/one/types';
import { Bot, ORDINARY } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { DrainBot } from '../../src/drains/bot';
import type { DrainGame } from '../../src/drains/game';
import { BOTTOM, ROOMS } from '../../src/drains/ground';
import type { DoorFight } from '../../src/one/m11/door';
import type { PitFight } from '../../src/one/m11/pit';
import { RIVER } from '../../src/one/m11/river';
import { DRAINS, ROAD } from '../../src/one/m11/where';
import type { Doorway } from '../../src/one/m3/where';
import { byKeys, type Now, type Plays, type Where } from './by-keys';

const DT = 1 / 60, { hatch } = RIVER, flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
const ruled = <T>(n: Now): T => (n.p as Playing & { fight?: unknown }).fight as T, his = (n: Now, d: Doorway): Vec => d.from(n.g.hero.pos);
/** what he sees coming, a fifth of a second after it begins */
function sees(n: Now, near: number): () => { blow: { foe: { pos: Vec }; strikeAt: number } | undefined; left: number } {
  const seen = new WeakMap<object, number>(), { fight, hero } = n.g; return () => { const blow = fight.director.tells.filter((t) => !t.struck && !t.cancelled && !t.attack.feint && t.foe.open && flat(t.foe.pos, hero.pos) < near).find((t) => { let at = seen.get(t); if (at === undefined) seen.set(t, (at = fight.time + 0.2)); return fight.time >= at; }); return { blow, left: blow ? blow.strikeAt - fight.time : 9 }; };
}
const parries = (n: Now, blow: { foe: { pos: Vec } }): void => { const c = n.g.hero.pos; n.look.yaw = Math.atan2(c.x - blow.foe.pos.x, c.z - blow.foe.pos.z); };
/** down the steps, a cut, a Stop, and up them again when his breath runs low; and at last both hands under the hatch */
function pitman(n: Now, f: PitFight): () => void {
  const { hand, look } = n, eyes = sees(n, 5); let pressed: object | null = null, airing = false, cut = 0;
  return () => {
    const h = his(n, ROAD), at = (p: Vec): Vec => ROAD.from(p), to = (x: number, z: number): void => { hand.move.x = 0; hand.move.y = 1; look.yaw = Math.atan2(h.x - x, h.z - z) + ROAD.out; }, rim = h.y > -0.6, foe = f.up.filter((x) => x.open).sort((p, q) => flat(at(p.pos), h) - flat(at(q.pos), h))[0], { blow, left } = eyes(); hand.move.x = hand.move.y = 0; cut -= DT; if (hand.isHeld('interact') && !f.free) hand.release('interact');
    if (f.air.mask <= 0 && f.air.left < 4) airing = true; if (airing && rim && f.air.left > 9.8) airing = false;
    if (airing) { if (rim) { if (h.z < -14.9) to(5.2, -14.4); } else if (h.x < 4.7 && h.z > -19.4) to(3.6, -20.2); else if (Math.abs(h.x - 5.2) > 0.4 && h.z < -19.2) to(5.2, -20); else to(5.2, -14.4); if (left < 0.25 && !rim) hand.tap('dodge'); }
    else if (rim || h.y > -2.8) { if (h.z > -14.9 && Math.abs(h.x - 5.2) > 0.5) to(5.2, -14.3); else to(5.2, -20.5); }
    else if (f.air.face && f.air.mask < 6) { if (n.t - n.pressed > 0.5) { n.pressed = n.t; hand.tap('interact'); } }
    else if (f.free) { if (flat(h, hatch) > 1.2) to(hatch.x, hatch.z); else if (!hand.isHeld('interact')) hand.press('interact'); }
    else if (blow && left < 0.24) { parries(n, blow); if (left < 0.18 && pressed !== blow) { pressed = blow; hand.tap('parry'); } }
    else if (foe) { const p = at(foe.pos), d = flat(p, h); look.yaw = Math.atan2(h.x - p.x, h.z - p.z) + ROAD.out; if (d > 2) hand.move.y = 1; if (d < 2.4 && cut <= 0 && left > 0.7) { hand.tap('attack'); cut = 0.32; } }
  };
}
/** beside their way, and at whoever stands in it */
function doorman(n: Now, f: DoorFight): () => void {
  const { hand, look } = n, eyes = sees(n, 6), post = { x: 56.5, y: BOTTOM, z: 48.6 }, at = (p: Vec): Vec => DRAINS.from(p); let pressed: object | null = null, cut = 0;
  return () => {
    const h = his(n, DRAINS), goes = (p: { x: number; z: number }): void => { look.yaw = Math.atan2(h.x - p.x, h.z - p.z) + DRAINS.out; hand.move.y = 1; }, foe = f.men.filter((m) => m.open).sort((p, q) => flat(at(p.pos), h) - flat(at(q.pos), h))[0], { blow, left } = eyes(); hand.move.x = hand.move.y = 0; cut -= DT;
    if (blow && left < 0.24) { parries(n, blow); if (left < 0.18 && pressed !== blow) { pressed = blow; hand.tap('parry'); } }
    else if (foe && flat(at(foe.pos), h) < 2.4) { const p = at(foe.pos); look.yaw = Math.atan2(h.x - p.x, h.z - p.z) + DRAINS.out; if (cut <= 0 && left > 0.6) { hand.tap('attack'); cut = 0.32; } }
    else if (f.blocks) goes(at(f.blocks.pos)); else if (flat(h, post) > 0.6) goes(post);
  };
}
/** A lamp breaker may have driven him back round the bend since he passed
 *  the fork. Recover the line of the tunnel before aiming at the shaft. */
export function towardsShaft(h: Pick<Vec, 'x' | 'z'>, to: Pick<Vec, 'x' | 'z'>) {
  const { right2 } = ROOMS;
  return to.x >= right2.x1 && h.x < right2.x0 && (h.z < right2.z0 + .6 || h.z > right2.z1 - .6)
    ? { x: 10, z: 50.6 } : to;
}
/** by these corners, or where a mark leads him; what is asked he does, and whoever is awake and near he fights */
function onward(n: Now, d: Doorway, way: readonly (readonly [number, number])[]): () => void {
  const { g, look } = n, bot = new Bot(g.fight, ORDINARY, `m11 ${n.id} ${n.tries}`, { ranged: false, hook: false }); n.hand = bot.hand as Now['hand']; const { hand } = n; let i = 0;
  return () => {
    const h = his(n, d), c = g.hero.pos, { prompt } = n.p, led = (n.p as { to?: Vec | null }).to ?? null, foe = g.fight.foes.some((f) => f.alive && !f.gone && !f.yielded && f.awake && flat(f.pos, c) < 8 && Math.abs(f.pos.y - c.y) < 2.5);
    if (foe && !(led && flat(led, c) > 2 && n.id === 'forks' && flat(led, c) > 8)) { bot.think(); look.yaw = bot.look.yaw; look.pitch = bot.look.pitch; return; }
    hand.now += DT; hand.move.x = hand.move.y = 0; look.pitch = -0.1; const use = n.p.use?.(); if (use && !/Leave/.test(use.word)) { if (n.t - n.pressed > 0.7) { n.pressed = n.t; hand.tap('interact'); } return; }
    if (prompt?.press === 'interact' && !/climb down/i.test(prompt.text)) { if (!hand.isHeld('interact')) hand.press('interact'); return; } hand.release('interact');
    if (i < way.length && flat(h, { x: way[i]![0], z: way[i]![1] }) < 0.6) i++;
    const to = i < way.length ? { x: way[i]![0], z: way[i]![1] } : led ? d.from(led) : null;
    const p = to && n.id === 'forks' ? towardsShaft(h, to) : to;
    if (!p || flat(h, p) < 0.15) return; look.yaw = Math.atan2(h.x - p.x, h.z - p.z) + d.out; hand.move.y = 1;
  };
}
/** down the rungs and from ring to ring, as whoever knows the drains does */
function shaft(n: Now): () => void {
  const rules = ruled<DrainGame>(n), look = { yaw: Math.PI / 2, pitch: 0 }, bot = new DrainBot(rules, () => ({ ...rules.lamp.lean, tall: rules.lamp.tall })), { hand } = n;
  return () => {
    bot.think(look); n.look.yaw = look.yaw + DRAINS.out; n.look.pitch = look.pitch; hand.now += DT; const { x, y } = bot.pad.move, k = Math.max(Math.abs(x), Math.abs(y)), up = k > 0.05 && k < 0.6 ? 0.6 / k : 1; hand.move.x = x * up; hand.move.y = y * up;
    for (const [b, on] of [['jump', bot.pad.isHeld('jump')], ['interact', bot.hands.held('interact')]] as const) if (on !== hand.isHeld(b)) { if (on) hand.press(b); else hand.release(b); }
  };
}
const WAYS: Readonly<Record<string, readonly [Doorway, readonly (readonly [number, number])[]]>> = { dark: [ROAD, []], way: [ROAD, [[-1, 6.5]]], six: [ROAD, []], forks: [DRAINS, [[0, 3.6], [6, 7], [9, 8], [9, 47], [10, 50.6], [36.6, 50.1]]], click: [DRAINS, []], warm: [DRAINS, []] };
export const hands11: Plays = {
  /* (put down in the middle of it, he has the beat only a moment later: until then there are no rules to play by) */
  begins(n) { const w = WAYS[n.id]; if (['pit', 'door', 'drop'].includes(n.id) && !ruled(n)) return; n.think = n.id === 'pit' ? pitman(n, ruled<PitFight>(n)) : n.id === 'door' ? doorman(n, ruled<DoorFight>(n)) : n.id === 'drop' ? shaft(n) : w ? onward(n, ...w) : null; },
  acts(n) { if (!n.think) hands11.begins(n); if (!n.think || n.p.hands === 'none') { n.hand.now += DT; n.hand.move.x = n.hand.move.y = 0; return; } if (n.id === 'pit' || n.id === 'door') n.hand.now += DT; n.think(); },
};
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } }; playing?: unknown }
const inCity: Where = () => { const one = (window as unknown as { one: City }).one, { visit } = one, id = visit.file.mine.live.get('beat')?.at.m11 ?? '', over = visit.quests.done('m11'); return { id, on: !!id && !over && !!one.playing, over }; };
/** in the page, in the city */ export const plays = () => byKeys(hands11, inCity);
