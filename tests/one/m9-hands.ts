// Mission 9 in the running city, by real key events: for the walk tools/walks/goodnight.mjs, which brings this module into the page. He heeds the word on the sledge, reads
// Lady Sung's eyes nearly always, and does at the gate what is offered. No test is in here.
import type { Playing } from '../../pages/one/types';
import { Rng } from '../../src/core/rng';
import type { SledgeRun } from '../../src/one/m9/ride';
import type { SungFight } from '../../src/one/m9/sung';
import { AT, type WindingGate } from '../../src/one/m9/gate';
import { STREET, WAY } from '../../src/one/m9/place';
import { GATE_AT, ROOM_AT } from '../../src/one/m9/where';
import { byKeys, type Now, type Plays, type Where } from './by-keys';
import { fights, plain } from './m12-hands';
import { reader, type Reads, READS } from './m9-player';

const DT = 1 / 60; let who: Reads = READS.knows, luck = 0;
/** what the screen says, 0.2 s after it says so */
function sledge(n: Now): () => void {
  const { fight: run } = n.p as Playing & { fight: SledgeRun }; let word: string | null = null, since = 0, did = false;
  return () => {
    const { hand } = n, is = run.says; if (!run.off) { if (n.t - n.pressed > 1) { n.pressed = n.t; hand.tap('interact'); } return; } if (is !== word) { word = is; since = 0; did = false; } since += DT; const now = is !== null && since > 0.2, left = run.next?.t ?? 9;
    if (now && is === 'bend') { if (!hand.isHeld('interact')) hand.press('interact'); } else if (hand.isHeld('interact')) hand.release('interact'); if (now && !did && is === 'root' && left < 0.55) { did = true; hand.tap('dodge'); } if (now && !did && is === 'gap' && left < 0.42) { did = true; hand.tap('jump'); }
  };
}
/** The way he sees there: over her tables, to the handle, and down and up the stair in its middle */
function winding(n: Now): () => void {
  const rules = (n.p as Playing & { fight: WindingGate }).fight, { tables, foot, post, steel } = STREET;
  return () => {
    const { hand, p } = n, { pos } = n.g.hero, at = GATE_AT.from(pos), tap = (a: 'interact' | 'jump'): void => { if (n.t - n.pressed > 0.6) { n.pressed = n.t; hand.tap(a); } }; hand.now += DT; hand.move.x = hand.move.y = 0;
    if (p.prompt?.hold) { if (!hand.isHeld('interact')) hand.press('interact'); return; } if (hand.isHeld('interact')) hand.release('interact'); if (p.use?.()) { tap('interact'); return; }
    const inside = at.z < 0.6, middle = { x: 0, z: foot.z - 0.8 };
    const mark = rules.bag === 'jammed' ? { x: AT.bag.x, z: 1 } : rules.boy === 'missed' && rules.lets ? AT.boy : rules.boy === 'follows' ? { x: 0, z: 1.6 } : rules.steel <= 0 && rules.lets ? { x: AT.hand.x, z: steel.z - 0.7 } : { x: post.x + 0.1, z: post.z + 0.66 };
    let to = mark; const down = mark.z < -1;
    if (at.x < tables.x - 0.2) to = at.x < tables.x - 1.5 && Math.abs(at.z - 2.3) > 0.4 ? { x: tables.x - 1.6, z: 2.3 } : { x: tables.x + 2, z: 2.3 }; else if (down && at.z > foot.z - 0.5) to = !inside && Math.abs(at.x) > 0.5 ? { x: 0, z: 1.1 } : middle; else if (!down && at.z < foot.z + 0.2 && at.x > 0.5) to = { x: 0, z: foot.z - 0.8 }; else if (!down && inside && at.z < -0.1) to = { x: 0, z: 1.6 };
    if (at.x < tables.x && at.x > tables.x - 1.1 && at.z > 1) tap('jump'); const w = GATE_AT.to(to.x, 0, to.z); if (Math.hypot(w.x - pos.x, w.z - pos.z) > 0.2) { n.look.yaw = Math.atan2(pos.x - w.x, pos.z - w.z); hand.move.y = 1; }
  };
}
/** From the steel to the rail: up through the middle of the gate and along the street, and there straight on */
function home(n: Now): () => void {
  return () => {
    const { hand } = n, { pos } = n.g.hero, at = GATE_AT.from(pos), { foot } = STREET; if (at.x < WAY[1]!.x + 0.5) { plain(n); return; } hand.now += DT; hand.move.x = hand.move.y = 0;
    const to = at.x > 0.5 && at.z < foot.z + 0.2 ? { x: 0, z: foot.z - 0.8 } : at.z < 1 && at.x > -2 ? { x: 0, z: 1.6 } : WAY[1]!, w = GATE_AT.to(to.x, 0, to.z); n.look.yaw = Math.atan2(pos.x - w.x, pos.z - w.z); hand.move.y = 1;
  };
}
/** From the fight at the gate to her door: out into the open street first, and round the corner of her house */
function toHer(n: Now): void {
  const { hand } = n, { pos } = n.g.hero, at = GATE_AT.from(pos), { door } = STREET, to = at.x > -8.4 && at.z < 1.5 ? { x: Math.max(at.x, -7), z: 2.3 } : at.x > -9.6 ? { x: -10.2, z: 2.4 } : { x: door.x, z: door.z }, w = GATE_AT.to(to.x, 0, to.z);
  hand.now += DT; hand.move.x = hand.move.y = 0; n.look.yaw = Math.atan2(pos.x - w.x, pos.z - w.z); if (Math.hypot(w.x - pos.x, w.z - pos.z) > 0.2) hand.move.y = 1;
}
/** (when he tries again, the beat is there a moment before its rules are) */
function ready(n: Now): void {
  const { fight } = n.p as { fight?: unknown }; if (n.think || !fight) return;
  if (n.id === 'ride') n.think = sledge(n); else if (n.id === 'out') n.think = winding(n); else if (n.id === 'handle' || n.id === 'himself') n.think = reader({ rng: new Rng(30 + luck + n.tries), w: fight as SungFight, hand: n.hand, hero: n.g.hero, look: n.look, from: (p) => ROOM_AT.from(p), get t() { return n.t; } }, who);
}
export const hands: Plays = {
  begins(n) { if (n.id === 'stair') { const blow = fights(n, 'm9 stair'); let fought = false; n.think = () => { if (n.g.fight.foes.some((f) => f.alive && f.awake && !f.gone && !f.yielded)) { fought = true; blow(); } else if (fought) toHer(n); else plain(n); }; } },
  acts(n) {
    if (n.id === 'leave' && !n.think) n.think = home(n); ready(n);
    if (n.id === 'ride') { n.hand.now += DT; n.hand.move.x = n.hand.move.y = 0; n.think?.(); return; } if (n.think && n.p.hands !== 'none') { if (!['stair', 'out', 'leave'].includes(n.id)) n.hand.now += DT; n.think(); return; }
    if (n.id === 'cup' && n.p.hands === 'walk') { const { hero } = n.g, at = ROOM_AT.from(hero.pos), u = n.p.use?.(); n.hand.now += DT; n.hand.move.x = n.hand.move.y = 0; if (u) { if (n.t - n.pressed > 0.6) { n.pressed = n.t; n.hand.tap('interact'); } return; } const to = ROOM_AT.to(0.55, 0, -3.2); if (Math.hypot(at.x - 0.55, at.z + 3.2) > 0.15) { n.look.yaw = Math.atan2(hero.pos.x - to.x, hero.pos.z - to.z); n.hand.move.y = 1; } return; }
    plain(n);
  },
};
interface City { visit: { quests: { done(id: string): boolean }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } }; playing?: unknown }
const where: Where = () => { const one = (window as unknown as { one: City }).one, { visit } = one, id = visit.file.mine.live.get('beat')?.at.m9 ?? '', over = visit.quests.done('m9'); return { id, on: !!id && !over && !!one.playing, over }; };
/** `as`: how well he reads her (m9-player.ts, READS); `seed`: another go of the same man */
export const plays = (as: keyof typeof READS = 'knows', seed = 0): ReturnType<typeof byKeys> => { who = READS[as]; luck = seed; return byKeys(hands, where); };
