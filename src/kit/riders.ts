// Who a moving floor takes along (apart.ts): him, and whoever fights him.
import type { Fight } from '../combat/fight';
import type { Foe } from '../foes/foe';
import type { Rider } from './apart';

const his = new WeakMap<Fight, Rider>(), theirs = new WeakMap<Foe, Rider>();
export function heroRides(fight: Fight): Rider {
  const h = fight.hero;
  let r = his.get(fight);
  if (!r) his.set(fight, r = {
    get pos() { return h.pos; }, get grounded() { return h.grounded; }, get loose() { return h.st === 'zip'; },
    carry: (move, yaw) => h.carry(move(h.pos), yaw),
    struck: (share, dx, dz, knock) => { fight.fighter.scathe('house', share, { x: dx, y: 0, z: dz }, knock, knock > 4 ? 'down' : knock > 0 ? 'stagger' : 'flinch'); },
  });
  return r;
}
export function foeRides(f: Foe): Rider {
  let r = theirs.get(f);
  if (!r) theirs.set(f, r = {
    get pos() { return f.pos; }, get grounded() { return f.grounded; }, carry: (move, yaw) => f.carry(move, yaw),
    struck: (share, dx, dz, knock) => { if (f.alive) f.hit({ amount: Math.max(1, Math.round(f.maxHp * share * 2)), poise: knock > 4 ? 4 : 3, knock, heavy: knock > 4, dx, dz }); },
  });
  return r;
}
