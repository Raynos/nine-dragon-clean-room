// D10, Riverside, levels 7 to 9: Lady Sung's, at the bottom of the gorge, where the river runs. Its first street is the west quay.
//
//   Shape      a quay on one bank: houses on an arcade, 12 m of open ground, the river. Over it the cliff with Coffin Row.
//   Moving     along the arcade, down the steps to the gravel and from boat to boat. Half of it is gone when the water is up.
//   Light      fog, lamps on the boats, pink and gold on the water. The sky is a strip, 180 m up.
//   Landmark   the dam at the northern end, and two old bridges, one of them with a roof.
//   Trade      fish, ferries, and what the river leaves.
//   Runs it    Lady Sung, from her street of gaming houses 46 m further up. Her collectors come down with spears.
//   People     boat people, fishmongers, whoever waits: by every door stands a packed bag.
//   Trouble    collectors, and hook men who are after the boats.
//   Only here  the ground itself comes and goes: twice a day the dam lets water through.
//   Sound      the siren at the dam, water, wood that knocks on stone.
import type { Card } from '../../zone/city/district';
import { STEPS } from './bar';
import { PLAIN } from './bridges';
import { TURN, gable } from './end-wall';
import { NORTH, OUT, SOUTH, STREET, TEA, TRADER, by, over } from './where';

/** `turn`: 0 looks from the houses over the river, 90 to the dam, -90 downstream, 180 to the houses */
const mark = (z: number, out: number, turn: number, y = STREET) => ({ at: { ...by(z, out), y: y + 0.05 }, facing: over(z) + turn * Math.PI / 180 });
/** the hidden climb: where its cloth hangs on the gable, and where he stands in the yard before it */
const at3 = (u: number, v: number, y: number): [number, number, number] => { const p = gable(u, v, y); return [p.x, p.y, p.z]; }, SIGN = at3(6.2, 0.12, STREET + 8.4), YARD = at3(7, 4.4, STREET);
export const card: Card = {
  id: 'riverside', number: 10, name: 'Riverside',
  // (up to Coffin Row's lowest road: what hangs on the cliff above is that district's)
  box: { min: { x: -82, y: 59, z: NORTH - 2 }, max: { x: -38, y: 82, /* (with the yard and the lane to the public stair) */ z: -44 } },
  // the arcade's plain pillars, arches and party walls, and the two bridges: ours stand in their place (quay.ts, bridges.ts)
  covers: [{ min: { x: -74.2, y: 63.9, z: NORTH - 4 }, max: { x: -67, y: 76.4, z: SOUTH + 1.5 } }, ...PLAIN],
  // the shops' houses are open behind their shops (quay.ts, `open`): the city's homes and party walls begin over that
  raised: [[-79.8, -73], [-79.2, -76.3], [-78.8, -79.6], [-78.4, -82.6], [-78.2, -85.9], [-77.9, -88.9], [-77.7, -92.1], [-77.5, -95.1], [-77.4, -98.3], [-77.3, -100.9], [-77.1, -105.1], [-77, -109.4], [-76.9, -113.5], [-76.9, -117.8], [-76.8, -121.9], [-76.9, -126.1], [-79.4, -74.7], [-79, -77.9], [-78.6, -81], [-78.3, -84.1], [-78, -87.3], [-77.8, -90.4], [-77.6, -93.6], [-77.4, -96.7], [-77.2, -103.1], [-77, -107.2], [-76.9, -111.5], [-76.9, -115.6], [-76.8, -119.9], [-76.8, -123.9]].map(([x, z]) => ({ at: { x: x!, y: STREET + 1, z: z! }, to: STREET + 3 })),
  // the crates, stalls and signs painted on the city, from the shops to the river
  unpainted: [{ min: { x: -80, y: 62, z: NORTH - 3 }, max: { x: -53, y: 76, z: SOUTH + 1.5 } }, /* and the sign boxes with nothing on them, on the edge of the arcade's roofs */ { min: { x: -80, y: 76, z: NORTH - 3 }, max: { x: -66.5, y: 82, z: SOUTH + 1.5 } }, /* and all that stands and hangs over the yard and the lane */ { min: { x: -83, y: 62, z: SOUTH + 1 }, max: { x: -60, y: 82, z: -45 } }, /* and the panes without a window round them on the bare rock behind it */ { min: { x: -96, y: 62, z: -82 }, max: { x: -82, y: 94, z: -56 } }, /* and what stands about on the landing over the river */ { min: { x: -45, y: 62, z: -87 }, max: { x: -38, y: 67, z: -71.5 } }],
  // over the southern bridge: on along the water to the Foundry, once that bank is built
  ways: [{ ...OUT, over: 3, to: 'river-bank' }],
  // past the house that stands alone, on along the bank to the boat builders
  joins: [{ at: { x: -58.4, y: STREET + 0.03, z: NORTH - 1.7 }, to: 'boat-yards' }],
  // from the yard at the end of the row up on its roof, 13 m, beside the caged balcony
  climb: { name: 'the end of the row', sign: { at: SIGN, turn: TURN }, from: YARD, steps: [{ line: 'end-of-the-row' }], view: 'row roof', prize: 'row roof' },
  open: true, stops: { stop: 'Riverside' },
  spots: { quay: mark(-94.4, 15.4, 0), north: mark(-124, 13, -90), south: mark(-75, 14, 90), steps: mark(STEPS[1].z, 10, 0), bar: mark(-99, 4, 90, 63.1), stop: mark(-70, 15.6, 90), 'gives-work': mark(-72, 18, 0), tea: mark(TEA.z, TEA.out - 1.15, 180), 'tea-keeper': mark(TEA.z, TEA.out + 0.95, 0),
    trader: mark(TRADER.z, TRADER.out - 1.05, 180), 'trader-keeper': mark(TRADER.z, TRADER.out + 0.75, 0) },
};
