import { DISTRICTS, ORDER, legs, onFloor, point, world, type District } from '../ground/atlas';
import { BOLTS, clothY, TAILORS } from '../places/stack/market';
import { STREET } from '../ground/stack';
import { PLATFORMS } from '../ground/stack-rail';
import type { At, LifeSpot, LifeWay, PlaceLife } from './spots';

type Stop = readonly [floor: string, u: number, v: number, who: LifeSpot['who'], doing: LifeSpot['doing'], yaw: number];
// These are individuals with a home and two visits, rather than a population
// rolled at the edge of the view. settle() routes each trip over the baked grid.
const RESIDENTS: Record<District, readonly Stop[]> = {
  square: [
    ['S2', .26, .45, 'granny', 'talk', 0], ['S2', .26, .49, 'old man', 'talk', Math.PI],
    ['S2', .83, .84, 'porter', 'stand', -1.8], ['S2', .05, .74, 'girl', 'stand', 1],
    ['S2', .71, .78, 'man', 'sit', -1.2], ['S3', .65, .5, 'girl', 'stand', .4],
    ['S4', .39, .7, 'auntie', 'stand', -1.8], ['S4', .75, .23, 'man', 'stand', 2.3],
    ['S-hall', .17, .65, 'porter', 'sit', 1.5], ['S-hall', .21, .65, 'man', 'sit', -1.5],
    ['S-hall', .88, .2, 'auntie', 'cook', -1.2], ['S-y', .31, .28, 'old man', 'sit', 0],
    ['S-k', .72, .45, 'man', 'lean', .2], ['S5', .55, .77, 'porter', 'stand', 1],
  ],
  station: [
    ['T2', .21, .3, 'man', 'stand', 1], ['T2', .5, .68, 'porter', 'stand', -1.5],
    ['T4', .33, .8, 'girl', 'stand', 3], ['T4', .51, .62, 'auntie', 'stand', 3],
    ['T4', .83, .8, 'old man', 'sit', 3], ['T-hall', .7, .5, 'porter', 'stand', 1],
  ],
  market: [
    ['K1', .18, .2, 'man', 'stand', .4], ['K3', .42, .7, 'auntie', 'cook', 1.8],
    ['K3', .3, .52, 'girl', 'stand', .5], ['K3', .33, .59, 'granny', 'stand', 3],
    ['K-y', .2, .2, 'old man', 'sit', 0], ['K-y', .7, .5, 'porter', 'stand', 1],
  ],
  steps: [
    ['E1', .2, .6, 'man', 'stand', 1], ['E3', .2, .5, 'old man', 'sit', -1.7],
    ['E3', .6, .66, 'auntie', 'stand', -1], ['E3', .7, .6, 'man', 'stand', 1],
    ['E5', .51, .48, 'porter', 'stand', 2], ['E-hall', .31, .55, 'girl', 'sell', .8],
  ],
  ward: [
    ['W2', .4, .22, 'man', 'sit', 0], ['W2', .8, .72, 'old man', 'stand', -1.2],
    ['W3', .15, .31, 'girl', 'stand', 1], ['W3', .64, .74, 'porter', 'stand', 1.5],
    ['W-y', .6, .42, 'auntie', 'cook', 2], ['W-y', .25, .58, 'man', 'stand', -1],
  ],
  vein: [
    ['V2', .18, .46, 'man', 'stand', 1], ['V2', .32, .5, 'old man', 'sit', 0],
    ['V2', .48, .63, 'auntie', 'stand', 2], ['V2', .78, .6, 'girl', 'stand', -1.5],
    ['V3', .22, .55, 'porter', 'stand', .3], ['V3', .68, .5, 'porter', 'stand', 1],
  ],
};
const floor = (id: string, x: number, z: number) => onFloor(legs(id)[0], x, z);
const line = (a: At, b: At): At[] => {
  const n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[2] - b[2]) / 6));
  return Array.from({ length: n + 1 }, (_, i) => a.map((j, k) => j + (b[k] - j) * i / n) as unknown as At);
};
// Pairs live near the equipment they talk about. Their ten o'clock walk
// goes past a real work station and back under cover. Routes remain in
// Square-local coordinates here, with world heights assigned in lives().
type Errands = readonly [who:LifeSpot['who'], home:At, work:At, shelter:At];
export const ROUNDS:Record<District,readonly [Errands,Errands]>={
  square:[
    ['girl',[-82.48,0,-31.34],[-89.25,0,-31.69],[-95,0,-25.47]],
    ['granny',[-81.14,0,-31.34],[-75.74,0,-31.21],[-68.67,0,-25.72]],
  ],
  station:[
    ['porter',[47.8,11,14.6],[50.5,11,11.63],[38.38,11,14.79]],
    ['man',[49.09,11,14.6],[41.28,11,10.97],[34.48,11,14.48]],
  ],
  market:[
    ['granny',[-72.94,6,57],[-70.08,6,51.37],[-65.46,6,57.34]],
    ['auntie',[-71.61,6,57],[-68.62,6,54.97],[-74.58,6,52.1]],
  ],
  steps:[
    ['old man',[-88.62,0,77.75],[-86.03,0,84.48],[-92.18,0,80.06]],
    ['girl',[-87.13,0,77.75],[-81.33,0,84.27],[-84.36,0,73.7]],
  ],
  ward:[
    ['girl',[38.64,-30,2.13],[45.39,-30,.2],[33.36,-30,3.4]],
    ['porter',[39.97,-30,2.13],[44.29,-30,4.44],[47.05,-30,-2.41]],
  ],
  vein:[
    ['porter',[-49.41,-44,14.84],[-46,-44,13.13],[-42,-44,10.67]],
    ['old man',[-48.06,-44,14.84],[-38.59,-44,14.27],[-48.49,-44,10.19]],
  ],
};
function lives(d: District): PlaceLife {
  const place = DISTRICTS[d].id, spots: LifeSpot[] = [], ways: LifeWay[] = [];
  function stop(id: string, at: At, doing: LifeSpot['doing'], facing: number, extras: Partial<LifeSpot> = {}) {
    spots.push({ id: place + '/' + id, at, doing, facing, dry: true, on: doing === 'sit' ? 'stool' : undefined, ...extras });
  }
  function lane(name: string, who: LifeWay['who'], people: number, a: At, b: At) {
    ways.push({ id: place + '/' + name, who, people, points: line(a, b), loop: false });
  }
  for (const [i, [f, x, z, who, doing, yaw]] of RESIDENTS[d].entries()) {
    stop('resident-' + i, floor(f, x, z), doing, yaw, { who, group: f + '-' + Math.floor(i / 2) });
  }
  const p = PLATFORMS.find((a) => a.district === d);
  if (p) {
    for (const i of [-1, 1]) {
      const [x, y, z] = p.wait;
      stop('rail-' + i, [x + p.sideZ * i * 8, y, z + p.sideX * i * 8], 'buy', Math.atan2(-p.sideX, -p.sideZ));
    }
  }
  for (const k of ['board', 'shop']) stop(k + '-visit', point(d + '-' + k).at, 'buy', d === 'square' && k === 'shop' ? Math.PI : 0);
  for(const [i,[who,home,work,shelter]] of ROUNDS[d].entries()){
    stop('neighbour-'+i,world(home),'talk',i===0?1.48:-1.48,{
      who,group:'neighbours',routine:{
        offset:i===0?18:49,
        errands:[
          {at:world(work),facing:Math.PI,secs:17,doing:'buy'},
          {at:world(shelter),facing:i===0?.65:-.71,secs:21,doing:'stand'},
        ],
      },
    });
  }
  if (d === 'square') {
    for (const s of STREET.shops) {
      const { operator: o } = s;
      if (s.id !== 'mei') stop(s.id, [o.x, o.y, o.z], ['tea', 'noodles'].includes(s.id) ? 'cook' : 'sell', s.yaw,
        { who: s.id === 'tea' ? 'granny' : s.id === 'laundry' ? 'girl' : 'man', group: s.id });
      stop(s.id + '-queue', [s.x, s.y, s.z], 'buy', s.yaw + Math.PI, { group: s.id });
    }
    for (const [i, [x, z]] of [[-107, -30], [-100.5, -31], [-94, -25.4], [-85, -31], [-82, -26], [-79, -25], [-73, -31], [-65, -26], [-60, -31], [-55, -26]].entries()) {
      stop('alley-' + i, world([x, 0, z]), 'stand', z > -28 ? Math.PI : 0, { who: i % 3 === 0 ? 'porter' : i % 2 ? 'girl' : 'old man' });
    }
    lane('lunch', 'strollers', 12, world([-108, 0, -28.8]), world([-43, 0, -28.8]));
    // The yokes turn at the stair mouth, beyond the lens behind the Courier.
    lane('parcel', 'porters', 5, world([-99.5, 0, -27.2]), world([-35, 0, -27.2]));
    lane('temple-road', 'strollers', 8, world([-40, 0, -15]), world([37, 0, -15]));
    lane('gallery', 'strollers', 5, world([-47, 5, -45]), world([-5, 5, -45]));
    stop('temple', world([-6, 0, -28]), 'bow', 1.57);
    stop('clock', world([23, 0, -23]), 'buy', Math.PI);
    stop('kitchen', world([-16, 0, -58]), 'buy', 1.2);
    stop('gallery-buyer', world([-32, 5, -45]), 'buy', Math.PI);
    // The four open cubbies in cityscape/yard.ts. The rim is 20 cm above
    // the roof, on the side facing out into the open flight corridor.
    const perches = [[1, 1], [5, 2], [4, 1], [3, 0]].map(([i, j]) =>
      world([-82.5 - (i - 3) * 0.936, 14.2 + j * 0.806, -23.516]));
    return { place, spots, ways, birds: [{ id: 'pigeon-loft', at: world([-79, 14, -29]), wide: 2.5, many: 13, perches }],
      kites: [{ id: 'square-swallow', kind: 'blue swallow', hand: world([53, 13.3, -54]), up: world([30, 42, -64]), who: 'girl' }] };
  }
  for (const f of [...new Set(RESIDENTS[d].map(([k]) => k))]) {
    const [x0, x1, z0, z1] = legs(f)[0].floor, x = x1 - x0 > z1 - z0;
    const to = (k: number) => floor(f, x ? k : .38, x ? .38 : k);
    lane(f, 'strollers', Math.max(3, Math.round(Math.max(x1 - x0, z1 - z0) / 6)), to(.12), to(.88));
    stop(f + '-stand', floor(f, .24, .71), 'buy', Math.PI);
    stop(f + '-chat', floor(f, .75, .29), 'buy', 0);
  }
  if (d === 'market') {
    // A person handling stock stands on the downhill side of the counter.
    // Leave the centre to the yokes and the last bend to Han's shutter.
    const along = (x:number, z:number) => world([x, clothY(z), z]);
    const rack = (side:number, row:number, shift = 0) => along(-88 + side * 2.08, BOLTS[row] + shift);
    for (const { side, row, who } of TAILORS) {
      stop('silk-cutter-' + row, along(-88+side*2.24, BOLTS[row]), 'sell', side * Math.PI/2, {who, group:'silk-' + row});
    }
    // Three trips from a favoured bolt to a second colour and back via a
    // different rack. A shopper can be away when the Courier doubles back.
    for (const [i,[who,side,home,first,last,offset]] of ([
      ['granny', 1, 0, 2, 4, 30], ['girl', -1, 3, 1, 0, 122], ['man', 1, 4, 3, 5, 154],
    ] as const).entries()) {
      stop('silk-buyer-' + i, rack(side, home), 'stand', side * Math.PI/2, {
        who, group:'silk-' + home, routine:{offset, errands:[
          {at:rack(-side,first,-1.37), facing:-side*Math.PI/2, secs:14, doing:'buy'},
          {at:rack(-1,last), facing:-Math.PI/2, secs:18, doing:'buy'},
        ]},
      });
    }
    // Both ends disappear round a corner. Follow the breaks in grade at
    // the gate and the landing before climbing the fishmongers' stair.
    const route: At[] = [
      world([-81,5,16.6]), world([-87.8,5,16.6]), world([-88,5,20]),
      ...line(along(-88,20),along(-88,50)).slice(1),
      world([-88,2,52.5]), world([-84,2,52.5]), world([-79,4.5,52.5]),
    ];
    ways.push({id:place + '/silk-haul', who:'porters', people:3, points:route, loop:false});
  }
  return { place, spots, ways };
}
export const stackLives = (): PlaceLife[] => ORDER.map(lives);
