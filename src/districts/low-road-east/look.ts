// What the low road's eastern half looks like: out of its plan (../quarter.ts, ../quarter-look.ts), and its boards.
import { puddles } from '../../look/water';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { Falls, hears } from './falls';
import { LIE, POOLS } from './lane';
import { BURNS, high } from './net';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { signs } from './signs';
import { NET } from './where';
import { zone } from './zone';

const all = lookOf(card.id, QUARTER, edge, zone);
export const load: typeof all = async (o) => { const l = await all(o), falls = new Falls(), mid = [(NET.x0 + NET.x1) / 2, (NET.z0 + NET.z1) / 2] as const; return { ...l, look: { ...l.look!, movers: falls.movers }, begin: (game) => hears(game, falls),
  // (the lanterns in the net light the yard under it)
  lamps: [...l.lamps ?? [], ...BURNS.map(([x, z], i) => ({ at: [x, high(x, z) - .3, z] as const, colour: i ? [1, .55, .2] as const : [1, .3, .1] as const, power: 24, reach: 9, kind: 'lamp' as const }))],
  draw(dt, eye) { l.draw?.(dt, eye); falls.puts(dt, Math.hypot(eye.x - mid[0], eye.y - NET.y, eye.z - mid[1])); },
  things: [...l.things ?? [], ...signs(), puddles(POOLS, [...LIE, ...(l.lamps ?? []).filter((q) => q.at[0] > 84)], { y: QUARTER.y, phone: o?.phone ?? false, big: 3 })] }; };
