// D20, Cloud Gardens: the greenest place in the city, and the quietest. Its card, so that no two districts are alike:
//   shape      two white gardens on arches and a still pool, a narrow bridge between them
//   moves      over grass and stone, slowly; nothing here has to be climbed
//   light      open sky, low sun over the valley; after dark a few lanterns at knee height
//   landmark   the round red gate in the white wall, and pines cut into clouds
//   trade      tea, and an edge on whatever cuts. The work is shears, brooms and water
//   runs it    General Mok, who guards the way to the top
//   only here  the ground is grass; it is so quiet that one hears shears and water, and the pool shows a step before it is taken
//   sounds     the city's hum, which dies away as one steps on to the grass; shears; the water in its channel
//   next to    The Four Towers (over the red bridge), Kite Roofs (below)
//   comes in by its travel stop, known after mission 6 (chart.json), and on foot by the gardeners' stair, or over the red bridge and through the round gate
import type { Card } from '../../zone/city/district';
import { FOOT } from './climb';
import { BRIDGE, GARDEN, Y } from './where';

const spot = (x: number, z: number, degrees: number, y: number = Y): { at: { x: number; y: number; z: number }; facing: number } => ({ at: { x, y: y + .05, z }, facing: degrees * Math.PI / 180 });
export const card: Card = {
  id: 'cloud-gardens', number: 20, name: 'Cloud Gardens',
  // from under the garden's slab up (the street below the bridge is Kite Roofs'), and as far as the last lawn's north end
  box: { min: { x: 205, y: 410.5, z: -146 }, max: { x: 248, y: 432, z: -26 } },
  // the red bridge and the head of the gardeners' stair, which lie in Kite Roofs' box: whoever stands on them is here already
  floor: [[168.4, -127], [202.7, -127], [202.7, -141.2], [206, -141.2], [206, -120.6], [168.4, -120.6]],
  // the city's plain paving, tea house, stair and landing under what is drawn here. They stay solid
  covers: [{ min: { x: 205.8, y: 411.35, z: -144 }, max: { x: 236.2, y: 423, z: -115 } }, /* the railings on the footbridge's pillar, and the last lawn's slabs */ { min: { x: 225, y: 421.52, z: -93 }, max: { x: 229.6, y: 423, z: -87 } }, { min: { x: 222, y: 421.35, z: -64.8 }, max: { x: 248.4, y: 422.6, z: -26 } }],
  // its painted lawns lie a hand higher than the floor, and its lanterns stand where the round gate is
  unpainted: [/* the ledge on the arcades, in the way of whoever climbs the gardeners' stair: climb.ts */ { min: { x: 205.6, y: 402.7, z: -129.6 }, max: { x: 205.8, y: 402.76, z: -129.44 } }, { min: { x: 205, y: 411.95, z: -144 }, max: { x: 233, y: 417.5, z: -115 } }, /* the red bridge's posts, tubs and stalls: bridge.ts draws it */ { min: { x: 166, y: 411.99, z: -127 }, max: { x: 205.9, y: 416, z: -120.5 } }, /* the footbridge and the last lawn */ { min: { x: 222, y: 421.5, z: -115 }, max: { x: 248.4, y: 426, z: -26 } }, /* an empty frame, 25 m high, whose middle posts stand on the footbridge */ { min: { x: 224, y: 421.5, z: -106.5 }, max: { x: 234.5, y: 450, z: -96 } }],
  walk: [{ min: { x: GARDEN.x0, y: Y - 1, z: GARDEN.z0 }, max: { x: GARDEN.x1, y: Y + 12, z: GARDEN.z1 } }, { min: { x: 222, y: 420.5, z: GARDEN.z1 }, max: { x: 248, y: 431, z: -27 } }],
  ways: [
    // the round gate, open to everybody: no mission shuts a way between two districts
    { at: { x: 206.75, y: Y, z: BRIDGE.z }, facing: -Math.PI / 2, wide: 4.2, high: 4.2, to: 'four-towers' },
    // the foot of the gardeners' stair, in the lane among the kite houses
    { at: FOOT, facing: Math.PI, wide: 1.2, high: 2.4, to: 'kite-roofs' },
  ],
  // from the upper landing he may jump down into the garden, over its west side and its south
  leaps: [{ min: { x: 227.6, y: 421.4, z: -122.9 }, max: { x: 228.2, y: 423, z: -117.6 } }, { min: { x: 227.6, y: 421.4, z: -122.9 }, max: { x: 233.2, y: 423, z: -122.4 } }],
  open: true, stops: { stop: 'Cloud Gardens' },
  spots: {
    /** on the way in, with the tea house before him */ stop: spot(213, -122.7, 90),
    rise: spot(212.5, BRIDGE.z, 90), gate: spot(209.6, BRIDGE.z, -90), lawn: spot(217, -133, 90), view: spot(207.9, -135, -90), tea: spot(225.4, -127.1, 90),
    /** mission 17: the young guard at the foot of the garden stair */ stair: spot(232.2, -141.6, -90), landing: spot(230.6, -119.6, 0, 421.6), /** on the footbridge, and on the last lawn with the pool and the sky before him */ footbridge: spot(229.4, -114.5, -5, 421.6), pool: spot(237.1, -45.35, -90, 422), sweeps: spot(219, -142.3, 90),
  },
};
