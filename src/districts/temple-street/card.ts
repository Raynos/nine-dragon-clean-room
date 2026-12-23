// D9, Temple Street, levels 7 to 9: Brother Shek, and what the living make for the dead.
//
//   Shape      a hollow in the rock, 46 m long, with a roof of concrete 27 m up. One long side is open to the gorge. No second temple square.
//   Moving     along a ledge, under the roof between two rows of columns, out on a flat roof; by the wall stair up and down.
//   Light      what the street makes: incense coils that hang and burn overhead. By day grey light from the gorge as well.
//   Landmark   a hundred coils over one's head, red at their ends; seen from over the gorge as a slit of embers.
//   Trade      incense, gold leaf, paper houses and paper money to be burnt, coffins. All of it is made here by hand.
//   Runs it    Brother Shek, who keeps the burials. Nobody is turned away, and nobody's name is on a stone.
//   People     coil makers, gold beaters, paper folders, whoever has somebody to bury.
//   Trouble    they come for the gold leaf, and for what is buried with the dead.
//   North      a court where incense dries in red fans, and the candle makers' arcade, open to the gorge.
//   Only here  ash falls like snow. The wall of stone doors, all of them blank. Hang a coil, and it burns for an hour of real time.
//   Sound      by day the gold beaters' hammers, two and two; by evening only a bell, and ash that makes no sound.
import type { Card } from '../../zone/city/district';
import { LOFT } from './loft';
import { BACK, BURIAL, FRONT, HOUSES, LEDGE, TURN, edge, toCity } from './where';

/** `turn`: 0 looks along the hollow to the south, 90 out to the gorge, 180 north, -90 to the rock */
const at3 = (q: number, y: number, s: number): [number, number, number] => { const p = toCity(q, y, s); return [p.x, p.y, p.z]; };
const mark = (q: number, s: number, turn: number) => ({ at: toCity(q, 0.05, s), facing: ((TURN + turn) * Math.PI) / 180 });
const about = (q: number, s: number, hx: number, hz: number, low: number, high: number) => { const { x, y, z } = toCity(q, 0, s); return { min: { x: x - hx, y: y + low, z: z - hz }, max: { x: x + hx, y: y + high, z: z + hz } }; };
/** where he may be: the ledge and the hollow from gate to gate, in short pieces, for they lie across the city's axes */
const PART = (52 - LEDGE[0]) / 10, walk = Array.from({ length: 10 }, (_, i) => {
  const s0 = LEDGE[0] + i * PART, ends = [[-12, s0], [7, s0], [-12, s0 + PART], [7, s0 + PART]].map(([q, s]) => toCity(q!, 0, s!)), x = ends.map((p) => p.x), z = ends.map((p) => p.z);
  return { min: { x: Math.min(...x), y: 109.2, z: Math.min(...z) }, max: { x: Math.max(...x), y: 131, z: Math.max(...z) } };
});
export const card: Card = {
  id: 'temple-street', number: 9, name: 'Temple Street', box: { min: { x: -156, y: 104, z: -30 }, max: { x: -97, y: 140.2, z: 48 } },
  // (the stair's box and Lady Sung's street lie over its ledge and the arcade in the north)
  /* (and the wedge at the rail between the stair's floor and this one: Lady Sung's street claimed it, and the arrow sent whoever came down the stair to and fro there) */
  floor: ([[-12, -29.4], [2.5, -29.4], [4.9, -30.7], [5.7, -29.4], [6, -26], [6.8, -17.6], [7.3, 0], [7.3, 12], [5.9, 16], [5.5, 24], [3.6, 40], [2, 53.4], [-12.5, 53.4]] as const).map(([q, s]) => { const { x, z } = toCity(q, 0, s); return [x, z] as const; }),
  covers: [
    ...[...FRONT, ...BACK].map(([q, s]) => about(q, s, 2.35, 2.35, -1.2, 21.7)), ...HOUSES.map((h) => about(-6.9, h.s, 5.2, 4.9, -1.45, 9.7)), about(BURIAL.q, BURIAL.s, 2.6, 2.6, -0.1, 5.5),
    // the rooms behind the arcade, whose fronts are new
    ...[-16.16, -19.59, -23.51, -26.94].map((s) => about(-8.06, s, 3.7, 3.4, -0.1, 8.1)),
    // ribs, beams and ceiling 
    { min: { x: -162, y: 131.5, z: -8 }, max: { x: -112, y: 140.1, z: 50 } },
  ],
  unpainted: [{ min: { x: -161, y: 108, z: -8 }, max: { x: -113, y: 131, z: 47 } }, { min: { x: -121, y: 108, z: -29 }, max: { x: -98, y: 118, z: -5 } }],
  // with a run at the wall of tin up on the incense makers' loft
  climb: { name: 'the incense loft', sign: { at: at3(-3.78, LOFT.y - .15, -13), turn: TURN + 90 }, from: at3(1.4, 0, -12), steps: [{ runs: at3(-5.2, LOFT.y, -12) }], view: 'loft', prize: 'loft' },
  open: true, stops: { stop: 'Temple Street' }, /* (and the closed rooms of a story, in the air over the gorge: one/stories/temple-street/dead-on-paper.ts) */ walk: [...walk, { min: { x: -116.5, y: 115.5, z: 6 }, max: { x: -99.5, y: 130, z: 33.8 } }],
  // both ends: the wall stair to the north, in the arcade and out on the shelf, and the great roof to the south. Neither is dressed yet
  ways: [
    { ...mark(-3.85, -29.4, 180), wide: 2.9, high: 4.4, over: 3.7, to: 'temple-stair-low' }, { ...mark(2.25, -29.4, 180), wide: 5, high: 4.4, over: 6, to: 'temple-stair-low' },
    { ...mark(-5.05, 51.6, 12), wide: 6.4, high: 4.4, over: 6, to: 'temple-yard' }, /* (over the slab: ledge.ts) */ { ...mark(5.2, -27.3, 90), wide: 2.6, high: 3.2, over: 3, to: 'riverside-street' },
  ],
  spots: {
    // where one arrives, the counter at the gold beater's, who gives work, something hidden
    /* (he sees the bowl under the coils, not the wall of papers) */ stop: mark(.1, 17.3, -79), rise: mark(-2.6, 13, 0), trader: mark(-2.85, 6.5, -90), 'trader-keeper': mark(-5.35, 6.5, 90), tea: mark(-6.5, 3.55, 0), 'tea-keeper': mark(-6.5, 5.3, 180), contract: mark(-5.2, 17.3, -90), 'find 1': mark(-9.75, 31.2, 90), 'find 2': mark(-2.9, -12.4, 90), 'find 3': mark(-10.2, 12.6, 90), 'find 4': mark(-7.45, 10.05, 0), 'find 5': mark(-8.2, 44.4, 90), 'find 6': { ...mark(-7.7, -11.9, 90), at: toCity(-7.7, LOFT.y + 0.05, -11.9) },
    // where the ledge is most open: the telescope
    lookout: mark(edge(-20) - 1.05, -20, 90),
    // a coil he lights at the candle rack; the flame stands under the hook
    coil: mark(-6.05, 11.85, -90), 'coil-hook': mark(-7.0, 11.85, 90),
    court: mark(1.5, -1, 180), arcade: mark(1.2, -15.5, 180), /* on foot: the landing of the wall stair, inside its shutter */ north: mark(2.25, -28.4, 0), hollow: mark(-2.6, 15, 0), burial: mark(-6.4, BURIAL.s, -90), south: mark(-2.6, 49.4, 180), paper: mark(-1.9, 36.6, -90), view: mark(2.6, 15.4, 90),
  },
};
