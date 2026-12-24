// The mask yard, a roof of 16 by 15 metres over the gorge between Red Door's stair tower and the ledge under Station Road's stair: a stage under the open sky with its back to the drop, great paper masks
// round it with a light in each, benches, and the players' shops. The roof is the city's own; what is ours is made out of this list (../quarter.ts) and in stage.ts.
import type { Trade } from '../../look/doors/fronts';
import type { Front } from '../../look/street/plan';
import { beside, type Quarter } from '../quarter';
import { masks, solids } from './stage';
import { BENCHES, inner, INNER, on, RIM, TEA, Y } from './where';

const row = (id: string, left: readonly [number, number], right: readonly [number, number], sells: readonly Trade[], door: number): Front => ({ id, left, right, foot: [Y, Y], top: Y + 3.7, deep: 1.6, corner: true, ground: 'shops', sells, doors: [{ id: `${id} door`, at: door, y: Y, wide: 1.1, high: 2.4, open: false }] });
/** one ground of two edges, cut wherever one of them turns */
const cuts = [...new Set([...RIM, ...INNER].map(([, z]) => z))].filter((z) => z <= 22.5).sort((a, b) => a - b);
export const QUARTER: Quarter = {
  plan: { id: 'mask-yard', seed: 1851, bare: true, way: ([[135.6, -7.6, 1.6], [135, -2, 1.6], [133.6, 3.6, 2.4], [134.6, 7.6, 1.6], [132.6, 14.4, 1.6]] as const).map(([x, z, free]) => ({ at: [x, Y, z], free })), yard: 3, fronts: [
    row('costumes', [138.2, -9.8], [138, -3.4], ['tailor'], 1), row('tea', [138, -3.2], [137.85, 3.8], ['tea', 'cakes'], 6), row('noodles', [139.9, 8.55], [135.5, 11.35], ['noodles'], .9)] }, y: Y, ground: beside(RIM, inner, cuts[0]!, 22.5), benches: BENCHES, lines: [[...on(4.6, 3), 136.4, 10.6, 4.7], [...on(1.6, 3), 139, 6.2, 4.7], [...on(-1.6, 3), 137.9, 3.6, 4.7], [...on(-4.6, 3), 137.9, -3.2, 4.7]], ends: [],
  rails: [...RIM.slice(1).map(([x, z], i) => [...RIM[i]!, x, z] as const), [140.3, 8.4, 135.3, 11.6], [135.3, 11.6, 135.4, 18.4]],
  lamps: [[131, 17.4, 60], [134.2, -9.2, 80]],
  goods: [['stall', 137.6, 5.9, -58, 21], ['cart', 134.2, 13.2, -80, 33], ['crates', 137.4, -8.4, -90, 12], ['basket', 137.2, 1.4, 0, 6], ['basket', 137.3, 2.2, 0, 9], ['pot', 130.6, -3.6, 0, 41], ['pot', 134.6, -8, 0, 44], ['pot', 134.7, 17.6, 0, 47], ['pot', 128, 15.6, 0, 52], ['pot', 122.2, 2, 0, 55], ['carton', 137.3, 9.4, 25, 8]],
  things: [['tea-counter', ...TEA], ['hamper', ...on(-6.2, 1.7), 100], ['hamper', ...on(-6.4, .5), 130], ['jute-sack', ...on(6.3, -.6), 20]],
  more: masks, also: solids,
};
