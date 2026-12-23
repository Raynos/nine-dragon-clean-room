// Whoever plays mission 13 in the tests: he climbs by hook, gets round a shield, and comes down under the umbrella. He has the buttons and no more. No test is in here.
import type { Playing } from '../../pages/one/types';
import type { Hand } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { M } from '../../src/metrics';
import { BOLT, HANGS, IRON, LEDGES, WATER } from '../../src/one/m13/falls';
import type { Hunt } from '../../src/one/m13/hunt';
import { LANDS, LAST } from '../../src/one/m13/valley';
import type { Bare } from './m12-bare';

/** walks towards it with the stick */
export const walk = (g: Bare, x: number, z: number): number => { const { pos } = g.hero, d = Math.hypot(x - pos.x, z - pos.z); g.cam.yaw = Math.atan2(pos.x - x, pos.z - z); g.hand.move.y = d > 0.15 ? 1 : 0; return d; };
/** the next iron: he turns to it and throws as soon as it is offered; at the top the bolt */
export function climber(g: Bare, p: Playing): (t: number) => void {
  let last = -9; return (t) => {
    const { hero, hand, cam } = g, { pos } = hero, use = p.use?.(); if (use) { use.press(); return; } if (hero.st === 'zip') return;
    if (pos.y > WATER.top - 1.1) { walk(g, BOLT.x, BOLT.z + 1); return; }
    const i = LEDGES.findIndex((l) => l.y > pos.y + 1), l = LEDGES[i]!, end = i === LEDGES.length - 1, at = { x: l.x, y: l.y + (end ? 1.1 : HANGS), z: end ? 0.1 : IRON };
    if (pos.y < 1 && Math.hypot(at.x - pos.x, at.z - pos.z) > 5.5) { walk(g, l.x, 6); return; }
    cam.yaw = Math.atan2(pos.x - at.x, pos.z - at.z); cam.pitch = Math.atan2(at.y - hero.eye.y, Math.hypot(at.x - pos.x, at.z - pos.z)); if (hero.hook && Math.abs(hero.hook.y - at.y) < 0.4 && t - last > 0.6) { last = t; hand.tap('grapple'); }
  };
}
/** nothing gets through the front of a shield, and he turns slowly: round him at a run, and strike his back */
export function round(g: Bare, f: { pos: { x: number; z: number }; facing: number }, hand: Hand, t: number): void {
  const { pos } = g.hero, a = Math.atan2(pos.x - f.pos.x, pos.z - f.pos.z), off = Math.atan2(Math.sin(a - f.facing), Math.cos(a - f.facing)), d = Math.hypot(pos.x - f.pos.x, pos.z - f.pos.z), back = Math.abs(off) > 1.9;
  hand.now += M.tick; const b = back ? a : a + (off < 0 ? -0.7 : 0.7), r = back ? 1.2 : 2.3, x = f.pos.x + Math.sin(b) * r, z = f.pos.z + Math.cos(b) * r; g.cam.yaw = Math.atan2(pos.x - (back ? f.pos.x : x), pos.z - (back ? f.pos.z : z)); hand.move.x = 0; hand.move.y = back && d < 1.6 ? 0.1 : 1; if (back && d < 2.2 && Math.floor(t * 60) % 14 === 0) hand.tap('attack');
}
export type Way = Playing & { hunt: Hunt; again: number; on: number; to: Vec };
/** down to the door frame; `turns`: he steers off the line that is drawn to him */
export function flier(g: Bare, p: Way, turns: boolean): () => void {
  const { hero, hand, cam } = g; return () => {
    const { pos } = hero, to = p.to, aim = p.hunt.aim; let yaw = Math.atan2(pos.x - to.x, pos.z - to.z); if (turns && aim && !hero.grounded) yaw += aim.at.x > pos.x ? 0.9 : -0.9; cam.yaw = yaw; hand.move.y = 1; if (hero.grounded && !hand.isHeld('sprint')) hand.press('sprint');
    const land = LANDS[p.on - 1], edge = land && p.on <= LAST && hero.grounded && pos.z < land.z - land.hz + 0.9; if (edge && !hand.isHeld('jump')) hand.press('jump'); else if (!hero.grounded && hero.st !== 'glide' && hero.vel.y < 1) { if (hand.isHeld('jump') && hand.heldFor('jump') > 0.5) hand.release('jump'); else if (!hand.isHeld('jump')) hand.press('jump'); } else if (hero.grounded && !edge && hand.isHeld('jump')) hand.release('jump');
  };
}
