// What the painters' yard looks like: out of its plan (../quarter.ts, ../quarter-look.ts), and beside it what the theatre has left there to be mended: its costumes, drums and masks, and two lions; and the sea that begins to move (living-sea.ts).
import { openTheatre, type TheatreName } from '../../look/catalogue/red-door';
import { openStage, type StageName } from '../../look/catalogue/stage';
import { Green } from '../../look/green/green';
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { LivingSea, SEA } from './living-sea';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { STAGE, Y, stage } from './where';
import { zone } from './zone';

const F = Y + .03, UP = F + STAGE.high, street = lookOf(card.id, QUARTER, edge, zone);
const HOUSE: readonly (readonly [TheatreName, number, number, number, number])[] = [['drum', 80.9, F, 12.3, 60], ['costume-rail', 79.4, F, 23.9, 20], ['costume-chest', 81, F, 24.6, 70], ['masks', 77.1, F, 25.45, 180], ['crowns', 78.3, F, 26.2, 200], ['spotlight', 85.6, F, 13.2, -80], ['make-up-mirror', 90.4, F, 26.4, -160], ['red-stool', 89.9, F, 25.6, 20], ['red-robe', 80.3, F, 22.6, 100]];
const LEFT: readonly (readonly [StageName, number, number, number, number])[] = [['stage-pine', stage(-3, 2.6)[0], UP, stage(-3, 2.6)[1], 80], ['weapon-rack', 78.9, F, 11.4, 30], ['lion-costume', 95.2, F, 19.2, -20], ['paper-lion', 93.2, F, 20.4, -70], ['folding-chair', 86.3, F, 18.6, -80], ['basket-hoist', 90.6, F, 3.6, -90]];
export const load = async (asked: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [q, theatre, left] = await Promise.all([street(asked), openTheatre(), openStage()]), a = new Green(), b = new Green();
  for (const [name, x, y, z, turn] of HOUSE) a.at([x, y, z], turn, () => theatre.put(a, name, { dirt: .3 })); for (const [name, x, y, z, turn] of LEFT) b.at([x, y, z], turn, () => left.put(b, name, { dirt: .3 }));
  const sea = (SEA.is = new LivingSea()); return { ...q, things: [...q.things ?? [], theatre.mesh(a), left.mesh(b), sea.mesh], draw: (dt, eye) => { q.draw?.(dt, eye); sea.draw(); }, begin: (game) => sea.begin(game), end: () => { q.end?.(); sea.end(); } };
};
