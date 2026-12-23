// The rolling street as the city calls it when he comes near (src/zone/city/district.ts). What stands is in shapes.ts, what moves in mill.ts, its clock in bar.ts.
import type { Extra, Game } from '../../../pages/one/types';
import { lines, strongest } from '../../look/light/lines';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { FLOOR } from '../foundry/where';
import { burns, light, passes } from './bar';
import { card } from './card';
import { Mill } from './mill';
import { AT, GLOWS, TURN } from './where';
import { zone } from './zone';

/** Whoever stands on the table when the bar comes is thrown off it to the west and burnt a little. It never kills */
function scorches({ fight }: Game): Extra {
  const a = TURN * Math.PI / 180, SHARE = .07;
  return { tick() { const { hero: { pos: p }, fighter } = fight, dx = p.x - AT[0], dz = p.z - AT[2]; if (Math.abs(dx) + Math.abs(dz) > 20) return; const x = Math.cos(a) * dx - Math.sin(a) * dz, z = Math.sin(a) * dx + Math.cos(a) * dz, share = Math.min(SHARE, (fighter.hp - 2) / fighter.maxHp); if (share > 0 && burns(x, z, p.y - FLOOR)) fighter.scathe('plate', share, { x: -Math.cos(a), y: 0, z: Math.sin(a) }, 7, 'stagger'); }, stop() {} };
}
export async function load({ phone }: Asked): Promise<Looks> {
  const { prints: _, look, ...rest } = await shapesOf(card.id, { phone }), mill = new Mill(phone ? 28 : 110), damp = lines(strongest(rest.lamps, phone ? 6 : 10).map((l) => ({ ...l, power: l.power * .2, wide: l.wide * .16 })));
  return {
    ...rest, zone, look: { ...look, damp }, things: [mill.group], draw(dt) { passes(dt); mill.draw(dt); },
    // (the bar's lamps are the first of its list)
    burns(tint) { GLOWS.forEach((z, i) => { /* (the bar outshines its own light on the ground) */ const k = 2 + 54 * light(z); tint(i, k, k * .27, k * .045); }); },
    begin: scorches, end() { mill.end(); },
  };
}
