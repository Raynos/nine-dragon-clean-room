// D15, White Wards, levels 13 to 15: the clinic ring round the inside of the great round tower, 81 to 95 m over the square.
//
//   In White Wards the whole street breathes: behind the white tiles forty machines draw breath together, in, click, out, and lamps, bellows and talk
//   along the ring keep to that beat. (All that stands or happens here has to serve that sentence.)
//
//   Shape      a street that winds up round the inside of a tower, open to the sky; every door five steps higher than the last.
//   Moving     up, in a queue, with a number.
//   Light      day down through the hollow on white tile; cold tubes that swell and sink, slowly; warm only where somebody lives.
//   Landmark   three signs over the way: a tooth, an eye, a foot.
//   Trade      whatever a body has too much or too little of.
//   Runs it    Doctor Lin, who takes no money and writes everything down.
//   Only here  one breath for a whole street (src/kit/breath.ts); mission 14 is won by knowing it.
//   Sound      a click, every 2.4 seconds.
import type { Card } from '../../zone/city/district';
import { AT, RING, TOWER, mark } from './where';

const box = (r: number, y0: number, y1: number) => ({ min: { x: AT.x - r, y: AT.y + y0, z: AT.z - r }, max: { x: AT.x + r, y: AT.y + y1, z: AT.z + r } });
export const card: Card = {
  id: 'white-wards', number: 15, name: 'White Wards', box: box(RING.wall + 1, -12, 41), covers: [TOWER],
  // a slab of the tower's outer wall, 3.4 m wide and 9 m high, and the balcony on it at the height of his head: both stood unseen across the way to the bridge
  unpainted: [{ min: { x: -6.6, y: 333.9, z: -111 }, max: { x: -2.9, y: 343.2, z: -109.7 } }, { min: { x: -5.9, y: 339.3, z: -110.5 }, max: { x: -3.5, y: 339.6, z: -108.7 } },
    /* a thick piece of the old wall outside the tiles, north of the queue: solid, and nobody saw it */ { min: { x: 16.4, y: 329.2, z: -117.6 }, max: { x: 21.8, y: 336, z: -112.6 } }],
  walk: [box(RING.wall + 1, -12, 20)],
  // the covered way to Goodnight Bridge, his from z -108 on; and three ends that nobody has dressed yet (no district has those names, so they stay shut):
  // the bridge from the east, the bridge to the west and the steps past it to the next turn below, the steps up past the white door
  ways: [{ at: { x: -3.9, y: 337.75, z: -109 }, facing: 0, wide: 4.6, high: 3.6, to: 'goodnight-bridge' }, { at: mark(-1, 0, -7, 180, 0).at, facing: mark(-1, 0, 0, 180).facing, wide: 6, high: 4.4, to: 'east-bridge' },
    { at: mark(-12, 0, -7, 180, 0).at, facing: mark(-12, 0, 0, 180).facing, wide: 6, high: 4.4, to: 'west-bridge' }, { at: mark(-12, -3.2, 2.2, -90, 0).at, facing: mark(-12, 0, 0, -90).facing, wide: 4.8, high: 4, over: 4, to: 'ring-below' }, { at: mark(13, 0.2, 2.2, 90, 0).at, facing: mark(13, 0, 0, 90).facing, wide: 4.8, high: 4, over: 4, to: 'ring-above' }],
  // he comes out at the head of the bridge, looking up the street, the post between him and the rail; known after mission 6 (chart.json)
  open: true, stops: { travel: 'White Wards' },
  spots: {
    /* he gets up here when he was beaten: by the tea counter, 19 m from the bridge watch and ten doors below the yard */ rise: mark(2, -2.6, 2.6, 90),
    travel: mark(-1, -0.6, 2.5, 90), street: mark(-1, -1.5, 2.4, 90), tea: mark(2, -0.6, 0.45, 180), /* (over his left shoulder: the counter, and the queue up the stairs) */ 'tea-lens': mark(2, -2.0, 1.75, 0, 0), cable: mark(-8, -1.6, 0.75, -90), 'tea-keeper': mark(2, -0.6, -1.3, 0), ward: mark(4, -1.2, 2.2, 180), 'ward-door': mark(5, -1, -4.6, 180), bench: mark(5, -1.6, 1.3, 0), rack: mark(3, -2.1, 1.05, 180), bag: mark(5, -0.95, -2.9, -90),
    midwife: mark(1, -1.2, 1.1, 180), eyes: mark(7, -1.2, 1.1, 180), 'bone-setter': mark(8, -1.1, 1.1, 180), dentist: mark(9, -1.1, 1.1, 180), sister: mark(5, 1.1, -2.6, 0), feet: mark(10, -1.2, 1.1, 180), 'white-door': mark(13, -1.1, 1.1, 180),
    below: mark(-3, -1.5, 2.4, -90), pumps: mark(-9, -0.4, 1.6, 180), limbs: mark(-7, -0.6, 1.6, 180), view: mark(6, -1.4, 3.8, 0), camp: mark(12, -0.4, -1.8, 0), top: mark(13, -1.4, 2.4, -90), 'find 1': mark(5, 1.4, -4.7, 180), 'find 2': mark(12, 1.35, -4.4, 90),
  },
};
