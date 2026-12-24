// What the meadow looks like: out of its plan (../quarter.ts, ../quarter-look.ts), and beside it the boat with its pole, the net, the buckets, and the fireflies.
import { openDrownedMarket, type DrownedMarketName } from '../../look/catalogue/drowned-market';
import { Green } from '../../look/green/green';
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { Glow } from './glow';
import { byBoat, NET, QUARTER } from './plan';
import { edge } from './shapes';
import { BOAT, Y } from './where';
import { zone } from './zone';

const street = lookOf(card.id, QUARTER, edge, zone);
export const load = async (asked: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [q, river] = await Promise.all([street(asked), openDrownedMarket()]), g = new Green(), glow = new Glow(), put = (name: DrownedMarketName, x: number, y: number, z: number, turn: number): void => g.at([x, y, z], turn, () => river.put(g, name, { dirt: .3 }));
  put('market-boat', BOAT[0], Y + .19, BOAT[1], BOAT[2]); const [px, pz] = byBoat(0, -1.05); put('boat-pole', px, Y + .03, pz, BOAT[2] - 88); const [bx, bz] = byBoat(-1.9, 1.15); put('buckets', bx, Y, bz, 30); put('net', NET[0], Y + .3, NET[1], NET[2]); const [ex, ez] = byBoat(-2.2, -1); put('eel-trap', ex, Y, ez, 70);
  return { ...q, things: [...q.things ?? [], river.mesh(g), glow.mesh], draw: (dt, eye) => { q.draw?.(dt, eye); glow.draw(dt, eye as never); } };
};
