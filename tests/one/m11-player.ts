// Those who play mission 11 with the keys: the pump pit and the iron door as in their own tests, for the run through the whole of it. No test is in here.
import type { Hand } from '../../src/combat/bot';
import type { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import { BOTTOM } from '../../src/drains/ground';
import { RIVER } from '../../src/one/m11/river';
import type { DoorFight } from '../../src/one/m11/door';
import type { PitFight } from '../../src/one/m11/pit';

const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z), { hatch } = RIVER;
export interface Hands { hand: Hand; hero: { readonly pos: Vec }; look: { yaw: number; pitch: number }; fight: Fight }
/** what he sees coming, a fifth of a second after it begins */
function sees(b: Hands, near: number) { const seen = new WeakMap<object, number>(), { fight, hero } = b; return () => { const blow = fight.director.tells.filter((t) => !t.struck && !t.cancelled && !t.attack.feint && t.foe.open && flat(t.foe.pos, hero.pos) < near).find((t) => { let at = seen.get(t); if (at === undefined) seen.set(t, (at = fight.time + 0.2)); return fight.time >= at; }); return { blow, left: blow ? blow.strikeAt - fight.time : 9 }; }; }

/** down the steps, a cut, a Stop, and up them again when his breath runs low; and at last both hands under the hatch */
export function pitman(b: Hands, f: PitFight): () => void {
  const { hand, hero, look } = b, eyes = sees(b, 5); let pressed: object | null = null, airing = false, cut = 0; const to = (x: number, z: number): void => { const h = hero.pos; hand.move.x = 0; hand.move.y = 1; look.yaw = Math.atan2(h.x - x, h.z - z); };
  return () => {
    const h = hero.pos, rim = h.y > -0.6, foe = f.up.filter((x) => x.open).sort((p, q) => flat(p.pos, h) - flat(q.pos, h))[0], { blow, left } = eyes(); hand.move.x = hand.move.y = 0; cut -= 1 / 60;
    if (f.air.mask <= 0 && f.air.left < 4) airing = true; if (airing && rim && f.air.left > 9.8) airing = false;
    if (airing) { if (rim) { if (h.z < -14.9) to(5.2, -14.4); } else if (h.x < 4.7 && h.z > -19.4) to(3.6, -20.2); else if (Math.abs(h.x - 5.2) > 0.4 && h.z < -19.2) to(5.2, -20); else to(5.2, -14.4); if (left < 0.25 && !rim) hand.tap('dodge'); }
    else if (rim || h.y > -2.8) to(5.2, -20.5);
    else if (f.air.face && f.air.mask < 6) hand.tap('interact');
    else if (f.free) { if (flat(h, hatch) > 1.2) to(hatch.x, hatch.z); else hand.press('interact'); }
    else if (left < 0.24) { look.yaw = Math.atan2(h.x - blow!.foe.pos.x, h.z - blow!.foe.pos.z); if (left < 0.18 && pressed !== blow) { pressed = blow!; hand.tap('parry'); } }
    else if (foe) { look.yaw = Math.atan2(h.x - foe.pos.x, h.z - foe.pos.z); const d = flat(foe.pos, h); if (d > 2) hand.move.y = 1; if (d < 2.4 && cut <= 0 && left > 0.7) { hand.tap('attack'); cut = 0.32; } }
  };
}
/** beside their way, and at whoever stands in it */
export function doorman(b: Hands, f: DoorFight): () => void {
  const { hand, hero, look } = b, eyes = sees(b, 6), post = { x: 56.5, y: BOTTOM, z: 48.6 }; let pressed: object | null = null, cut = 0; const goes = (p: { x: number; z: number }): void => { const h = hero.pos; look.yaw = Math.atan2(h.x - p.x, h.z - p.z); hand.move.y = 1; };
  return () => {
    const h = hero.pos, foe = f.men.filter((m) => m.open).sort((p, q) => flat(p.pos, h) - flat(q.pos, h))[0], { blow, left } = eyes(); hand.move.x = hand.move.y = 0; cut -= 1 / 60;
    if (left < 0.24) { look.yaw = Math.atan2(h.x - blow!.foe.pos.x, h.z - blow!.foe.pos.z); if (left < 0.18 && pressed !== blow) { pressed = blow!; hand.tap('parry'); } }
    else if (foe && flat(foe.pos, h) < 2.4) { look.yaw = Math.atan2(h.x - foe.pos.x, h.z - foe.pos.z); if (cut <= 0 && left > 0.6) { hand.tap('attack'); cut = 0.32; } }
    else if (f.blocks) goes(f.blocks.pos); else if (flat(h, post) > 0.6) goes(post);
  };
}
