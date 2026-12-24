// The Drowned Market as the city calls it when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts; here are its things,
// its pictures, the water, and the eels in it (glass-eels.ts).
import * as THREE from 'three/webgpu';
import { tableLamp } from '../../life/table-look';
import type { Lamp } from '../../look/parts/shape';
import { puddles } from '../../look/water';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { CARDS } from './finds';
import { left, loose } from './furnish';
import { EELS, GlassEels } from './glass-eels';
import { pool } from './pool';
import { LIE, POOLS } from './ring-lit';
import { tankGlass } from './tanks';
import { AT, RING, TURN } from './where';
import { zone } from './zone';

/** the lamp over the card table: the look's lamps are told from the hall's middle */
const cards = (): Lamp => { const l = tableLamp(CARDS.spot); return { ...l, at: [l.at[0] - AT.x, l.at[1] - AT.y, l.at[2] - AT.z] }; };
export async function load({ phone }: Asked): Promise<Looks> {
  const eels = (EELS.is = new GlassEels(phone ?? false)), [{ prints: _, lamps, ...drawn }, things, glass] = await Promise.all([shapesOf(card.id, { phone }), loose(left()), tankGlass()]), all = new THREE.Group(); all.rotation.y = TURN * Math.PI / 180;
  all.add(...things, glass, pool(46.5, 0.02, lamps, AT, phone)); return { at: AT, ...drawn, things: [all, puddles(POOLS, LIE, { y: RING.y, zero: AT, phone: phone ?? false, big: 3 }), eels.mesh], draw: () => { eels.draw(); }, begin: (game) => eels.begin(game), end: () => { eels.end(); }, lamps: [...lamps, cards()], zone };
}
