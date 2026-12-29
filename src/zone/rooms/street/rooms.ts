import type { Shape, V3 } from '../../../look/parts/shape';
import { seedOf } from '../../../look/things/all';
import { BRASS, DARK, STEEL, WOOD, painted, plain, type RGB } from '../../../look/things/make';
import { insideOf, peopleIn } from '../open/inside';
import type { KindId } from '../open/kinds';
import { drawRoom, finished, lightsOf, makeRoom, type Box, type Made } from '../open/room';
import { assembleRooms, type BuiltRoom, type RoomRecord } from '../open/sites';
import { REVEAL, STEP, WALL, atSite, type StreetSite } from './plan';
import { bench, shelf } from './actions';
import { smallShop } from './small-shop';

export interface Life {
  trade: KindId;
  /** Surface colours from the district's own metalwork and linen. */
  trim: RGB;
  cloth: RGB;
  warm: RGB;
  /** Public foot crossings without delivery carts have their own flooring. */
  footway?: boolean;
  /** A long clear aisle for carrying full-height fittings and upholstered goods. */
  sideBench?: true;
  /** Black Streets has no overhead lighting. The household brings a low lamp. */
  setDown?: true;
}

function rearWall(boxes: readonly Box[], q: StreetSite): Box[] {
  const back = -REVEAL - q.deep - WALL / 2, mid = q.aside ?? 0, half = q.hole.wide / 2;
  const opening = boxes.filter((b) => !(Math.abs(b.at[2] - back) < .001 && b.half[1] >= q.high / 2 && b.half[2] <= WALL / 2));
  if (opening.length !== boxes.length - 1) throw new Error('The service exit has no matching wall in ' + q.id);
  for (const [a, b] of [[mid - q.wide / 2 - WALL, -half], [half, mid + q.wide / 2 + WALL]] as const) {
    opening.push({ at: [(a + b) / 2, q.high / 2, back], half: [(b - a) / 2, q.high / 2, WALL / 2] });
  }
  opening.push({ at: [0, (q.high + q.hole.high) / 2, back], half: [half, (q.high - q.hole.high) / 2, WALL / 2] });
  return opening;
}

function clearRoom(q: StreetSite, life: Life, seed: number): Made {
  const { id, wide, high, deep, aside, hole } = q, fight = q.purpose === 'fight';
  const made = finished({ id, seed, kind: 'card', wide, high, deep, aside, hole }, {
    taste: fight ? 'trade' : seed % 2 ? 'neat' : 'company', finish: seed % 23, cloth: life.cloth, front: 'open',
    pieces: [], uses: [], stands: [], steams: [],
    lamps: [{ is: fight ? 'tube' : 'shade', colour: life.warm, at: [0, high - .31, -REVEAL - deep * .48],
      power: fight ? 52 : 33, reach: fight ? 5.4 : 4.2 }],
  });
  return q.rear ? { ...made, solids: rearWall(made.solids, q), shade: rearWall(made.shade, q) } : made;
}

// Give each street use its own back wall. Both the shadow hull and the visible
// wall come from the same split, including the lintel above the service door.
function drawClear(s: Shape, made: Made, q: StreetSite, life: Life, phone: boolean): void {
  const { finish, high, line: { seed } } = made, rear = -REVEAL - q.deep, half = q.wide / 2;
  const trim = painted(life.trim, { wet: .1, grime: .24 }), paper = plain(life.cloth);
  for (const { at: [x, y, z], half: [a, b, c] } of made.solids) {
    const material = y <= 0 ? finish.floor : y > high ? finish.ceiling : finish.wall;
    // The threshold overlaps the floor in the physics hull. Stop its
    // visible top at the edge of the tiles so it cannot flicker.
    const start = y <= 0 && Math.abs(z + REVEAL / 2) < .001 ? -REVEAL + WALL : z - c;
    s.box([x - a, y - b, start], [x + a, y + b, z + c], material);
  }
  for (const side of [-1, 1]) {
    const x = (q.aside ?? 0) + side * (half - .028), h = q.purpose === 'fight' ? .65 : 1.03;
    s.box([x - .024, STEP, rear], [x + .024, h, -REVEAL], finish.low);
    s.box([x - .032, h, rear], [x + .032, h + .046, -REVEAL], trim);
  }
  if (q.rear && life.footway) {
    const outer = q.hole.wide / 2 - .12;
    for (const x of [-outer, outer]) s.box([x - .035, STEP, rear - WALL], [x + .035, STEP + .005, 0], trim);
  } else if (q.rear) {
    // Continuous brass at wheel spacing marks the old trolley track.
    for (const x of [-.36, .36]) s.box([x - .023, STEP, rear - WALL], [x + .023, STEP + .006, 0], BRASS);
    const side = seed % 2 ? 1 : -1, x = side * (half - .09);
    s.tube([[x, 1.2, rear + .08], [x, 1.2, -.43]], .038, BRASS, phone ? 4 : 7);
    for (let n = .53; n < q.deep; n += 1.27)
      s.box([x - .085, 1.17, -n - .02], [x + .085, 1.22, -n + .02], DARK);
  } else if (q.purpose === 'fight') {
    // Flush practice lane. The whole centre stays clear of obstacles.
    const m = half - .82;
    for (const x of [-m, m]) s.box([x - .043, STEP, rear + .6], [x + .043, STEP + .004, -.95], trim);
    for (const z of [rear + .6, -.95]) s.box([-m, STEP, z - .04], [m, STEP + .004, z + .04], trim);
    for (let i = -2; i <= 2; i++) {
      const x = i * .94;
      s.box([x - .32, .32, rear], [x + .32, 1.94, rear + .064], (i + seed) % 3 ? WOOD : trim);
      s.box([x - .18, 1.63, rear + .064], [x + .18, 1.69, rear + .075], paper);
    }
  } else {
    // One work surface is cut into the records rack. A shelf either
    // side holds returns while the centre belongs to the player's hands.
    const span = half - .28, gap = 2 * span / 7;
    s.box([-.714, bench.high - .061, rear], [.714, bench.high, rear + .56], WOOD);
    for (const x of [-.638, .638])
      s.tube([[x, bench.high - .42, rear], [x, bench.high - .059, rear + .47]], .022, BRASS, 5);
    s.box([-.74, .825, rear], [.74, 1.96, rear + .042], trim);
    for (let k = 0; k < 3; k++) {
      const y = .73 + k * .48;
      for (const [a, b] of [[-span, -.76], [.76, span]] as const)
        s.box([a, y, rear], [b, y + .05, rear + .16], WOOD);
      for (let j = 0; j < 7; j++) {
        const x = -span + j * gap;
        if ((x < .76 && x + gap > -.76) || j + 7 * k === seed % 21) continue;
        s.box([x + .02, y + .05, rear], [x + gap - .02, y + .29 + .03 * ((seed + j) % 4), rear + .14],
          (seed + j + k) % 4 ? paper : trim);
        if (!phone) s.box([x + gap * .44, y + .05, rear + .14], [x + gap * .54, y + .31, rear + .15], DARK);
      }
    }
    // Empty until something from this bench has been sent back outside.
    const edge = q.hole.wide / 2 + shelf.offset - .26;
    s.box([edge, shelf.above - .06, 0], [edge + .52, shelf.above, .269], WOOD);
    s.box([edge, shelf.above, .246], [edge + .52, shelf.above + .024, .269], BRASS);
  }
  const light = made.lamps[0]!, [x, y, z] = light.at, width = q.purpose === 'fight' ? .58 : .19;
  s.box([x - width, y, z - .1], [x + width, y + .06, z + .1], plain(light.colour, { glow: .65 }));
  s.box([x - width - .05, y + .06, z - .14], [x + width + .05, y + .12, z + .14], STEEL);
  s.tube([[x, y + .12, z], [x, high, z]], .019, DARK, 4);
  for (const l of lightsOf(made)) s.lamp(l);
}

export function roomRecord(q: StreetSite, life: Life): RoomRecord {
  const seed = seedOf(q.id) % 100000;
  if (q.purpose !== 'trade' && q.purpose !== 'home') return {
    ...q,
    make: () => clearRoom(q, life, seed),
    draw: (s, made, phone) => drawClear(s, made, q, life, phone),
  };
  const make = life.setDown && q.purpose === 'home' ? () => {
    const { id, wide, deep, high, hole, aside } = q;
    return { ...makeRoom({ id, wide, deep, high, hole, aside, kind: 'home', seed }), lamps: [] };
  } : smallShop(q, life, seed);
  return {
    ...q, ...(make ? { make } : { seed, kind: q.purpose === 'trade' ? life.trade : 'home' as const }),
    ...(life.setDown && {
      draw(s: Shape, made: Made, phone: boolean, near?: Shape) {
        // The little altar in each house would light the room by itself.
        // Keep its two tapers unlit even when the furniture streams in.
        const was = s.dead, other = near?.dead;
        s.dead = true;
        if (near) near.dead = true;
        try { drawRoom(s, made, phone, near); }
        finally { s.dead = was; if (near) near.dead = other!; }
      },
    }),
    play(made) {
      if (!made.uses.length) return;
      const inside = insideOf(made, q.foot, q.turn);
      if (inside.kind !== 'teahouse') return inside;
      // A tea order is taken at the free end of the first table. The
      // stool at the other end is already occupied during the meal.
      const [x, y, z] = atSite(q, 0, .04, -1.1);
      return { ...inside, at: { x, y, z } };
    },
    people(made) {
      const all = peopleIn(made, q.foot, q.turn, q.id, 1);
      return all.flatMap(({ desk: _, ...p }) => {
        if (p.does !== 'haggles') return [p];
        // Some counter plans put the customer just 50 mm outside the
        // shutter. A walk-in has a jamb there. Move to the free side of
        // a broad gallery, never out into an unsurveyed public street.
        const angle = q.turn * Math.PI / 180, sin = Math.sin(angle), cos = Math.cos(angle);
        const dx = p.at.x - q.foot[0], dz = p.at.z - q.foot[2];
        if (dx * sin + dz * cos < -.55) return [p];
        if (q.construction !== 'gallery') return [];
        const side = dx * cos - dz * sin < 0 ? -1 : 1;
        const [x, y, z] = atSite(q, side * (q.hole.wide / 2 + .36), .03, .59);
        return [{ ...p, at: { x, y, z }, facing: angle + Math.PI + side * .57 }];
      }).slice(0, q.purpose === 'trade' ? 2 : 1);
    },
  };
}

export const streetRooms = (area: string, sites: readonly StreetSite[], life: (q: StreetSite) => Life, origin?: V3): BuiltRoom[] =>
  assembleRooms(area, sites.map((q) => roomRecord(q, life(q))), origin);
