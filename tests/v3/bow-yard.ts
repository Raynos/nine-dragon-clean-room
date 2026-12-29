import { direction, Plates } from '../../src/bow/plates';
import type { Vec } from '../../src/core/hook';
import { Mmo } from '../../src/mmo/state';
import { Haul } from '../../src/zone/haul';
import { smith } from '../../src/zone/shops/smith';
import { ring, type Ring } from '../combat/ring';
import { SaveShelf } from './saves/shelf';

export function aim(r: Ring, at: Vec) {
  const d = direction(r.fighter.eye, at);
  r.look.pitch = Math.asin(d.y);
  r.look.yaw = Math.atan2(-d.x, -d.z);
}

/** Start from the public walk, let a real shot join the plates and buy the
 * fitting out of that hero's purse. No earned flag or inventory writes. */
export async function yard(after = 'm3') {
  const shelf = new SaveShelf('../chain/kept/' + after), visit = shelf.visit(), mmo = new Mmo();
  const haul = new Haul(visit, visit.quests.book.get('m1')!);
  haul.free = true;
  const r = await ring({ level: haul.level });
  haul.joins(r.fight);
  const shop = smith({ id: 'smith', name: 'Smith' }, { visit, mmo, haul, soon() {} });
  let saves = 0;
  const plates = haul.harness && new Plates(r.fight, { at: { x: 0, y: 50, z: -5 }, yaw: 0 }, haul.harness, () => saves++);
  const demonstrate = () => {
    if (!plates) throw Error('This hero has not met the smith');
    r.fight.shield = true; plates.demonstrate({ x: 1.2, y: 51.33, z: .22 }); r.run(.48); r.fight.shield = false;
    plates.lend(); r.hand.tap('holster'); r.run(.3);
    return plates;
  };
  const buy = () => {
    const target = demonstrate();
    aim(r, target.rings[1]); r.hand.press('fire'); r.run(.95); r.hand.release('fire'); r.run(.25);
    target.close();
    if (!shop.buy('fit/arc')) throw Error('Could not earn the first fitting');
  };
  return { shelf, visit, haul, r, shop, plates, demonstrate, buy, saves: () => saves };
}
