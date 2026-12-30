// A descending camera used to see the same dots as one 500 m up. The bay
// and the low city are now in metres, in the same place from every terrace.
// The ground is part of the sky. The houses are one batch of solid shapes.
import * as THREE from 'three/webgpu';
import { FLATS, PODIUM, podium } from './kowloon/podium';
import { WATERFRONT } from './kowloon/pavement';
import { ferryColour, fleet, sailing, wake, type Offshore } from './ferry';
import { channel } from './kowloon/channel';
import { HIP, skyline, terracesBelow } from './kowloon/streets';
import { sampleSuns, terraces } from './kowloon/terrace-light';
import { berthed, hoist, terminalColour, terminals } from './terminal';
import { If, cameraProjectionMatrix, mx_noise_float } from 'three/tsl';
import { Fn, abs, atan, attribute, cameraPosition, cameraViewMatrix, clamp, dot, exp, float, floor, fract, fwidth, hash, length, max, min, mix, normalGeometry, positionGeometry, pow, sin, smoothstep, sqrt, step, texture, vec2, vec3, vec4 } from '../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const TAU = 2 * Math.PI, PIERS = 72;
const amber = (): N => vec3(1, .53, .21);
const colour = (a: N): N => mix(mix(amber(), vec3(.48, .82, 1), step(.61, a)), vec3(1, .25, .18), step(.91, a));
// The surveyor and the shader use the same coast.
const BENDS = [[3, .8, 90], [5, -.6, 58], [11, 1, 24]] as const;
export function coast(a: number): number { let r = 660; for (const [n, p, h] of BENDS) r += Math.sin(a * n + p) * h; return r; }
function coastAt(a: N): N { let r = float(660); for (const [n, p, h] of BENDS) r = r.add(sin(a.mul(n).add(p)).mul(h)); return r; }

interface View { eye: N; d: N; across: N; sun: N; under: N; sky: N; lamps: N; time: N; moon: N; bolt: N; pavement?: THREE.DataTexture }

// The loading bays sit in real gaps between plots. Follow the solar
// ray through a few neighbouring footprints so a low sun catches a
// road end while the far side of the same building stays in shade.
function downstairs(v: View, p: N, stone: N, lamp: N): N {
  if (!v.pavement) return stone.add(lamp.mul(v.lamps));
  const map = v.pavement;
  const read = (where: N): N => texture(map,where.div(WATERFRONT).add(.5)).level(0);
  const shop = read(p).toVar('shopShadows');
  const clear = float(0).toVar();
  If(v.sun.y.greaterThan(.035), () => {
    let shadow = float(0);
    for (const distance of [7,19,39,72]) {
      const h = read(p.add(v.sun.xz.mul(distance))).g.mul(255);
      const rise = v.sun.y.mul(distance);
      shadow = max(shadow,smoothstep(rise.mul(.39),rise.mul(1.5).add(17),h));
    }
    clear.assign(shadow.oneMinus().mul(smoothstep(.035,.54,v.sun.y)));
  });
  const open = shop.r.mul(.95).oneMinus();
  const sky = stone.mul(open.mul(.86).add(.14)).mul(clear.mul(open).mul(.65).add(.46));
  const spill = amber().mul(shop.b).add(vec3(.36,.8,1).mul(shop.a));
  const shops = lamp.mul(open).add(spill.mul(1.51));
  return sky.add(shops.mul(v.lamps));
}

// The same bands between plots that the surveyor clears below.
// Cars travel in opposing streams. Compute their stations in complete
// turns, so a tail lamp crosses the atan seam without changing lanes.
function streets(v: View, p: N, px: N, bank: N, angle: N): N {
  const along = angle.div(TAU).add(.5);
  const ring = bank.sub(1.5).div(81).add(.5).floor().max(1);
  const offset = bank.sub(ring.mul(81)).sub(1.5).toVar('harbourLane');
  const side = abs(offset), dir = step(0,offset).mul(2).sub(1);
  const span = ring.mul(81).add(661.5).mul(TAU);
  const footprint = clamp(px.mul(.49),.32,4);
  const road = smoothstep(footprint.add(8.4),float(8.4).sub(footprint),side);
  const width = abs(side.sub(4.55));
  const asphalt = smoothstep(footprint.add(3.25),float(3.25).sub(footprint),width);
  const pier = floor(along.mul(PIERS)), crossing = abs(fract(along.mul(PIERS)).sub(.5)).oneMinus();
  const service = smoothstep(.91,.975,crossing).mul(step(.79,hash(pier.add(34))));
  const terrace = floor(bank.add(39).div(81));
  const plot = hash(terrace.mul(2063).add(floor(along.mul(149))));
  const alley = abs(fract(along.mul(149)).sub(.5)).mul(span.div(149));
  const back = smoothstep(14,2,alley);
  const yard = smoothstep(8,21,side).mul(smoothstep(41,22,side));
  const cover = mix(.16,.24,yard).add(back.mul(.038)).mul(plot.mul(.71).add(.58));
  // Hash converts to uint. Put lots on both banks in the positive quadrant.
  const blocks = floor(vec2(along.mul(851),bank.div(5.4))).add(5);
  const patches = hash(dot(blocks,vec2(37,1301)));
  const stone = cover.mul(patches.mul(.54).add(.73));
  const deck = mix(stone, .29, max(road,service));
  const paving = v.under.mul(mix(deck,.087,asphalt)).mul(vec3(.85,.85,.88));
  const dash = smoothstep(.91,.16,width).mul(step(.44,fract(along.mul(731))));
  const edge = smoothstep(.68,.05,abs(width.sub(3.02)));
  const lane = dash.add(edge).mul(asphalt).mul(.16);

  // A pocket of amber at each bent arm. Carry part of it into the
  // loading bays and the browner light behind the department stores.
  const pitch = ring.mul(15).add(132);
  const row = along.mul(pitch).add(dir.mul(.24));
  const part = fract(row).sub(.5);
  const lamp = part.mul(span.div(pitch));
  const from = vec2(lamp,side.sub(8.5));
  const d2 = dot(from,from);
  const bulb = float(1).div(d2.mul(1.6).add(1));
  const pool = smoothstep(.5,.16,abs(part)).div(d2.mul(.016).add(1));
  const bay = back.mul(yard).mul(step(.47,plot));
  const post = hash(floor(row).add(ring.mul(1709)));
  const warm = mix(amber(),vec3(.62,.79,1),step(.84,post).mul(.66))
    .mul(pool.mul(.57).add(bulb.mul(4.8))).mul(post.mul(.62).add(.79));
  const apron = smoothstep(31,7,side).mul(.085).add(.019);
  const yardLamp = colour(plot).mul(back.mul(back)).mul(bay).mul(patches.mul(.074).add(.15));
  const lampLit = warm.add(yardLamp).add(amber().mul(lane.add(apron)));

  const count = ring.mul(17).add(166);
  const station = fract(along.sub(dir.mul(v.time).mul(10.6).div(span)));
  const cell = station.mul(count);
  const id = hash(floor(cell).add(ring.mul(731)).add(dir.mul(103)));
  const bus = step(.897,id);
  const train = fract(cell).sub(.5).mul(span.div(count));
  const extent = bus.mul(3).add(2.25);
  const within = abs(side.sub(mix(2.96,6,step(.64,fract(id.mul(23))))));
  const vehicle = max(abs(train).sub(extent),within.sub(1.04));
  const chassis = smoothstep(footprint,footprint.negate(),vehicle).mul(step(.39,id));
  const paint = mix(vec3(.09,.12,.16),vec3(.61,.65,.63),step(.66,id));
  const line = mix(paint,vec3(.83,.053,.025),bus);
  const lightAt = length(vec2(abs(train).sub(extent),within));
  const radius = max(.93,footprint);
  const spot = smoothstep(radius.mul(1.69),0,lightAt).div(radius);
  const front = step(0,train.mul(dir));
  const running = mix(vec3(1,.045,.013),vec3(1,.91,.70),front);
  const beams = running.mul(spot).mul(front.mul(1.9).add(2.1)).mul(step(.39,id));
  const lit = downstairs(v,p,paving.add(v.under.mul(lane)),lampLit);
  return mix(lit,line.mul(v.under.mul(.72).add(.26)),chassis)
    .add(beams.mul(v.lamps)).toVar('harbourTraffic');
}

// The roads between the warehouses, picked out at night by groups of
// moving lamps. As a pixel covers more than a lane take their mean.
function inland(v: View, p: N, px: N, bank: N): N {
  const grid = vec2(p.x.add(p.y.mul(.24)), p.y.sub(p.x.mul(.24))).add(sin(p.yx.mul(.003)).mul(62));
  const district = mx_noise_float(grid.div(250)) as N;
  const parcel = hash(dot(floor(grid.div(21)).add(800), vec2(1, 2281)));
  const marks = abs(fract(grid.div(vec2(312, 236))).sub(.5)).mul(vec2(312, 236));
  const highway = min(marks.x, marks.y), kerb = min(highway, abs(bank.sub(8)));
  const road = smoothstep(15, 0, kerb), strip = smoothstep(4, .25, abs(kerb.sub(2)));
  const local = vec2(grid.x, grid.y.add(v.time.mul(6))).div(15), spot = length(fract(local).sub(.5));
  const lamp = smoothstep(.21, .01, spot).mul(step(.86, hash(dot(floor(local).add(2000), vec2(1, 3137)))));
  const dots = road.mul(.05).add(strip.mul(parcel.mul(.54))).add(lamp.mul(.72)).add(step(.83, parcel).mul(.055));
  const busy = clamp(district.mul(1.68).add(.42), .02, 1);
  const land = v.under.mul(parcel.mul(.08).add(.16)).mul(busy.mul(.36).add(.7));
  return land.add(amber().mul(mix(.032, dots, smoothstep(34, 7, px)).mul(v.lamps).mul(busy)));
}

function land(v: View, p: N, px: N, bank: N, angle: N): N {
  const town = vec3(0).toVar();
  If(bank.greaterThan(419), () => { town.assign(inland(v,p,px,bank)); });
  If(bank.lessThan(470), () => {
    const light = streets(v,p,px,bank,angle);
    town.assign(mix(light,town,smoothstep(419,470,bank)));
  });
  return town;
}

// The lit parapets and their reflections share a quay number.
function signal(n: N): N {
  const id = hash(n.add(491)), hue = fract(id.mul(131));
  const neon = mix(mix(amber(), vec3(.21, .71, 1), step(.40, hue)), vec3(1, .095, .13), step(.68, hue));
  return mix(neon, vec3(.19, 1, .71), step(.87, hue)).mul(id.mul(id).mul(2.8).add(.17));
}

/** Light from each terminal runs partway along the sea wall. The amber
 * street lights and their pools on the promenade all face the water. */
function promenade(behind: N, plot: N, p: N, height: N, under: N, lamps: N): N {
  return Fn(() => {
    const c = behind.toVar();
    If(plot.w.lessThan(-1.5), () => {
      const stone = hash(floor(p.z.add(301).div(3)));
      const waterline = smoothstep(-1.2, 1.27, p.y);
      const splash = under.mul(stone.mul(.13).add(.36)).mul(waterline);
      const face = signal(plot.w.negate().sub(2)).mul(smoothstep(.46, .12, abs(p.y.sub(.91)))).mul(lamps);
      const edge = smoothstep(1.4, .15, abs(abs(p.x).sub(5.6)));
      const pool = smoothstep(12, 1, length(vec2(p.x, p.z.mul(.82))));
      const bulb = amber().mul(lamps);
      const top = under.mul(edge.mul(.43).add(.14)).add(bulb.mul(pool.mul(.86).add(.075)));
      const deck = mix(splash.add(face), top, step(.5, normalGeometry.y));
      const post = under.mul(.17).add(bulb.mul(12).mul(step(8, height)));
      c.assign(mix(deck, post, step(2, height)));
    });
    return c;
  })();
}

function water(v: View, p: N, px: N): N {
  // Short crossing ripples break up the image of each lamp. Filter the
  // shorter waves first on the far side of the sound.
  const a = mx_noise_float(p.mul(vec2(.21, .13)).add(vec2(v.time.mul(.47), 0))) as N;
  const b = mx_noise_float(p.mul(vec2(.55, .33)).add(vec2(3, v.time.mul(.68)))) as N;
  const rough = a.mul(smoothstep(20, 2, px)).add(b.mul(.72).mul(smoothstep(9, .7, px)));
  // Intersect the reflected ray with the opposite bank. Start on a circle,
  // then correct the distance with the actual shore at that bearing.
  const along = dot(v.eye.xz, v.across), side = v.eye.x.mul(v.across.y).sub(v.eye.z.mul(v.across.x));
  const reach = (r: N): N => sqrt(max(0, r.mul(r).sub(side.mul(side)))).sub(along);
  const angle = (depth: N): N => { const at = v.eye.xz.add(v.across.mul(depth)); return atan(at.y, at.x); };
  const depth = reach(coastAt(angle(reach(float(660)))).add(34));
  const h = depth.mul(v.d.y.negate()).div(max(.001, length(v.d.xz))).sub(v.eye.y).max(0);
  // Which wave slope would carry a ray from the disc to the eye? The
  // normal bisects the two directions. Crossing waves break up the image
  // and glancing rays see more of the sky between reflected buildings.
  const slope = vec2(rough, b.sub(a.mul(.4))).mul(.28).mul(smoothstep(15, 1.5, px));
  const path = (source: N): N => {
    const half = source.sub(v.d), need = half.xz.div(max(.06, half.y));
    const wave = slope.sub(need);
    return exp(dot(wave, wave).mul(-113)).mul(exp(dot(need, need).mul(-15)));
  };
  const open = smoothstep(3, 95, h), glancing = pow(v.d.y.add(1).max(0), 5);
  const reflect = glancing.mul(.38).add(.058).mul(open.mul(.51).add(.49));
  const sky = v.sky.mul(reflect).mul(rough.mul(.35).add(1));
  const sun = path(v.sun).mul(smoothstep(.87, .996, dot(v.sun, v.sun)));
  const moon = path(v.moon.xyz).mul(v.moon.w).toVar('moonPath');
  const pathLight = vec3(3, 1.93, .93).mul(sun).add(vec3(.62, .8, 1).mul(moon));
  const surface = sky.add(pathLight.mul(open.mul(.84).add(.16)).mul(glancing.add(.33))).toVar();
  If(v.bolt.w.greaterThan(.0001), () => {
    const to = v.bolt.xyz.sub(vec3(p.x, 0, p.y));
    const from = (h: number) => {
      const q = vec3(to.x, h, to.z);
      return path(q.div(max(1, length(q))));
    };
    const pulse = from(360).add(from(766)).add(from(1060)).mul(v.bolt.w).toVar('boltPath');
    surface.addAssign(vec3(.24, .41, .77).mul(pulse).mul(open.mul(.77).add(.23)));
  });
  const id = angle(depth).div(TAU).add(.5).mul(PIERS);
  const projected = id.add(rough.mul(h.mul(.002).add(.26)));
  const narrow = smoothstep(.56, .07, abs(fract(projected).sub(.5)));
  const source = signal(floor(projected).mod(PIERS)).mul(berthed(projected, h, PIERS).mul(.88).oneMinus());
  const light = source.mul(smoothstep(170, 6, h)).mul(narrow).mul(rough.mul(1.43).add(.245).max(0)).mul(v.lamps);
  return wake(surface.add(light), p, rough, v.time, v.sky, v.d, v.lamps);
}

/** The gorge has a river of its own which runs past the carriage even
 * when the camera is standing still (hills.ts). */
export function harbour(air: N, eye: N, d: N, sun: N, under: N, sky: N, lamps: N, time: N, moon: N, bolt: N = vec4(0), far?: { rain: N; glow: N; pavement?: THREE.DataTexture }): N {
  return Fn(() => {
    // Take the derivative before the rays part. Only the narrow strip
    // straddling the shore has to shade both water and streets.
    const pixel = max(length(fwidth(d)).mul(.62), .00028).toVar('shorePixel');
    const colour = air.toVar(), down = d.y.negate();
    If(down.greaterThan(.003), () => {
      const across = d.xz.div(max(length(d.xz), .0001)).toVar();
      const v: View = { eye, d, across, sun, under, sky, lamps, time, moon, bolt, pavement: far?.pavement };
      const t = min(far ? 84000 : 9000, max(1, eye.y).div(down)).toVar('waterline');
      const p = eye.xz.add(d.xz.mul(t)).toVar('shorePosition'), px = pixel.mul(t).div(max(.12, down));
      const angle = atan(p.y,p.x).toVar(), bank = length(p).sub(coastAt(angle));
      const below = vec3(0).toVar('shoreColour');
      If(bank.lessThan(px), () => { below.assign(water(v, p, px)); });
      const dry = bank.greaterThan(px.negate());
      If(far ? dry.and(length(p).lessThan(2610)) : dry, () => {
        below.assign(mix(below, land(v, p, px, bank, angle), smoothstep(px.negate(), px, bank)));
      });
      if (far) {
        const veil = under.mul(.64).add(amber().mul(pow(max(0, dot(d, sun)), 8)).mul(lamps).mul(.87));
        const low = mix(colour,veil,smoothstep(290,1280,t));
        const city = mix(low,below,exp(t.div(-3420))).toVar('cityPlain');
        If(length(p).greaterThan(2010), () => {
          const w = { ...far, sun, air: under, sky, lamps, strike: bolt };
          const { haze, clarity, shore } = channel(w,d,vec3(p.x,0,p.y),t,float(0),clamp(far.rain,0,1),px);
          city.assign(mix(city, mix(haze,shore,clarity), smoothstep(2010,2610,length(p))));
        });
        colour.assign(mix(colour,city,smoothstep(24700,9450,t).mul(smoothstep(.003,.015,down))));
      } else {
        colour.assign(mix(colour, below, exp(t.div(-3200)).mul(smoothstep(.003, .035, down))));
      }
    });
    return colour;
  })();
}

// The flat of the wall follows a chord between two points on the bank.
// A lamp comes every 25–40 m. Negative plot numbers below −1 mark the
// promenade, sharing their light colour with the terminal behind them.
function seawall(): Offshore[] {
  const wall: Offshore[] = [];
  const edge = (i: number): [number, number] => {
    const a = i * TAU / (2 * PIERS) - Math.PI, r = coast(a) + 2;
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  for (let i = 0; i < PIERS * 2; i++) {
    const [x0, z0] = edge(i), [x1, z1] = edge(i + 1);
    const turn = Math.atan2(x0 - x1, z1 - z0);
    const site = { x: (x0 + x1) * .5, z: (z0 + z1) * .5, turn, seed: i / (PIERS * 2), pier: -2 - Math.floor(i / 2) };
    wall.push({ ...site, base: -.42, high: 3.1, deep: 12, wide: Math.hypot(x1 - x0, z1 - z0) + 3.8 });
    wall.push({ ...site, base: 2.68, high: 5.37, deep: .24, wide: .24 });
    wall.push({ ...site, base: 8.05, high: .71, deep: 1.38, wide: .88 });
  }
  return wall;
}

// The carriageways follow the shore at 81 m intervals. Each shop
// turns towards its own section of street, including inside a bend.
// Check both the corners and the midpoint of each wall against the footways.
function frontage(row: number, bearing: number, drift: number, angle: number, wide: number, deep: number) {
  const r = coast(bearing) + 42 + row * 81;
  const slope = (coast(bearing+.005) - coast(bearing-.005))/(r*.01);
  const turn = bearing - Math.atan(slope) + .36*(angle-bearing);
  const c = Math.cos(turn), s = Math.sin(turn), u = Math.cos(bearing), v = Math.sin(bearing);
  const metres = r + drift*.34;
  const x = u*metres, z = v*metres;
  let size = 1;
  const bound = row ? 31.4 : 29;
  for (let attempt=0; attempt<3; attempt++) {
    let edge = 0;
    for (let i=-1; i<=1; i++) for (let j=-1; j<=1; j++) {
      if (!i && !j) continue;
      const a = i*deep*.5*size, b = j*wide*.5*size;
      const xx = x+c*a-s*b, zz = z+s*a+c*b;
      const d = Math.hypot(xx,zz)-coast(Math.atan2(zz,xx));
      edge = Math.max(edge,Math.abs(d - (42+row*81)));
    }
    if (edge<=bound) break;
    size *= (bound-1)/edge;
  }
  return { x,z,turn,deep:deep*size,wide:wide*size };
}

// The foothills are shared by estates of two to four short, parallel
// wings. Each has its own alignment and roof line. The long axes run
// across the slope so the camera sees their ends as it rounds the coast.
function estates(phone: boolean): Offshore[] {
  const all: Offshore[] = [];
  let seed = 966;
  const next = (): number => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < (phone ? 81 : 168); i++) {
    const a = TAU * ((i * .618034) % 1) + next() * .037;
    const r = 1728 + Math.sin(6 * a + .2) * 58 + (next() - .5) * 327;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const turn = a + (next() - .5) * 1.4, dx = -Math.sin(turn), dz = Math.cos(turn);
    const number = 2 + Math.floor(next() * 3), spacing = 45 + next() * 18;
    const deep = 48 + next() * 37, wide = 22 + next() * 14;
    const floors = 21 + next() * 29, paint = next();
    for (let j = 0; j < number; j++) {
      const along = (j - (number - 1) / 2) * spacing;
      const high = Math.round(floors + next() * 5) * 3.4;
      all.push({ x: x + dx * along, z: z + dz * along, base: 0, high, deep, wide, turn, seed: paint + j * .0017, pier: -1 });
    }
  }
  return all;
}

/** Factories and warehouses on the shore, then clusters of housing on
 * longer streets up the hillside. Owners of neighbouring lots build to
 * the same line. The nearer rows are the same on a phone. */
export function waterfront(phone: boolean): Offshore[] {
  const ports = terminals(coast);
  const all = seawall().concat(ports.parts, skyline(), terracesBelow(), estates(phone));
  let seed = 2142;
  const next = (): number => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let row = 0; row < (phone ? 9 : 15); row++) {
    const count = PIERS + row * 4, offset = row ? next() : 0;
    for (let i = 0; i < count; i++) {
      const a = (i + offset + .5) * TAU / count - Math.PI;
      const r = coast(a) + 42 + row * 81;
      const zone = .5 + .21 * Math.sin(a * 5 + .9) + .19 * Math.sin(a * 9 + .15 * row) + .1 * Math.sin(a * 17 + row);
      if (next() < .16 - zone * .15) continue;
      const block = r * TAU / count, n = Math.max(1, Math.round(block / (next() * 28 + 22)));
      const angle = a + (next() - .5) * .46 + (row ? .42 * Math.sin(13 * a + .9 * row) : 0);
      for (let j = 0; j < n; j++) {
        const bearing = a + ((j + .5) / n - .5) * TAU / count;
        const deep = 21 + next() * 38, wide = block / n * (.62 + next() * .31);
        const drift = (next() - .5) * (69 - deep);
        const lot = row < 6 ? frontage(row,bearing,drift,angle,wide,deep)
          : { x:Math.cos(bearing)*(r+drift), z:Math.sin(bearing)*(r+drift), turn:angle, deep,wide };
        const metres = Math.hypot(lot.x,lot.z);
        const high = 3.4 * Math.floor(3 + next() * 7 + next() ** 2 * zone * (row ? 66 : 22));
        const h = { ...lot, base: 0, high, seed: next(), pier: row === 0 ? i : -1 };
        // Trade the lowest sheds behind the fourth street for a
        // continuous skyline. Keep the same lots and sun on both screens.
        const build = row > 2 ? !phone || metres < 1130 || high >= 22
          : !ports.occupied(lot.x, lot.z, Math.hypot(lot.deep, lot.wide) * .5);
        if (build) {
          // Densify the first six blocks without disturbing the random
          // sequence that sets out the hills or the working docks.
          const corner = h.seed*131%1;
          const retail = row<6 && high>=27.2 && corner>.17;
          if (retail) {
            const w = Math.max(wide,block/n*(.91+corner*.07));
            const d = Math.max(deep,47+corner*13);
            const shops = frontage(row,bearing,drift,angle,w,d);
            if (row>2 || !ports.occupied(lot.x,lot.z,Math.hypot(shops.deep,shops.wide)*.5)) {
              all.push(...podium(h,shops));
            } else all.push(h);
          } else all.push(h);
        }
        if (high > 75 || next() < .23) {
          // Keep the skyline and streets on a phone. The back rows'
          // little lift rooms disappear first at this distance.
          const room = next() * 8 + 3;
          if (build && (!phone || metres < 1010 || high > 158)) all.push({ ...h, base: high, deep: lot.deep * .53, wide: lot.wide * .41, high: room, pier: -1 });
        }
      }
    }
  }
  // The city is painted behind the playable one. Draw whole terraces from
  // the furthest one in. Put a roof's water tank after the house it sits on.
  return all.sort((a, b) => b.x * b.x + b.z * b.z - (a.x * a.x + a.z * a.z) || a.base - b.base);
}

// Eight solar bearings per lot. Send only the interpolated shadow height
// and the street's mean obstruction to the fragment shader.
function shadowLine(sun: N, p: N, world: N) {
  const a = attribute('iEast', 'vec4').mul(510), b = attribute('iWest', 'vec4').mul(510);
  const az = atan(sun.x, max(.001, sun.z));
  const cuts = [a.x, a.y, a.z, a.w, b.x, b.y, b.z, b.w];
  let line = cuts[0];
  for (let i = 1; i < cuts.length; i++) {
    line = mix(cuts[i], line, smoothstep(sampleSuns[i]!.azimuth, sampleSuns[i - 1]!.azimuth, az));
  }
  const near = dot(a.add(b), vec4(.125));
  const data = vec2(line, near).toVarying();
  const elevation = world.y.sub(p.y.mul(.14));
  const open = smoothstep(-52, 76, elevation.sub(data.y));
  const clear = smoothstep(-6, 10, world.y.sub(data.x)).toVar('sunlitFloors');
  return { open, clear };
}

/** A single opaque background draw. Put its depth on the far plane after
 * projection. The 900 m camera still sees the far bank with true parallax.
 * Draw it last so a street or a ceiling rejects the hidden pixels before
 * lighting a single window. The depth buffer stays the playable city's. */
export function oppositeBankCombinedH21(sun: N, under: N, lamps: N, phone: boolean, reversed = false, tide: N = float(0), bolt: N = vec4(0), lots = waterfront(phone), selected: readonly number[] = [], strength: N = float(0), diagnostic: N = float(0), roofStrength: N = float(0), approvedPhoneSelection = false, upperFlatsPreservePodium = false, elevatedSelected: readonly number[] = [], elevatedStrength: N = float(0)): THREE.Mesh<THREE.InstancedBufferGeometry, THREE.MeshBasicNodeMaterial> {
  // Opposite sides of a rectangular building cannot both face the
  // eye. A high lens can see both sloping panels on a hipped roof,
  // and an approaching ferry shows both cheeks of its bow.
  const list: Offshore[] = [], other: number[] = [];
  for (const part of lots.concat(fleet())) {
    list.push(part); other.push(0);
    if (part.both) { list.push(part); other.push(1); }
  }
  const n = list.length, box = new THREE.BoxGeometry(1, 1, 1), g = new THREE.InstancedBufferGeometry();
  const sides = box.attributes.normal;
  g.setIndex(Array.from(box.index!.array).filter(i => sides.getY(i) > -.5 && sides.getZ(i) < .5 && sides.getX(i) < .5));
  for (const k of ['position', 'normal']) g.setAttribute(k, box.attributes[k]);
  const centre = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  const size = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  const style = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  list.forEach((b, i) => {
    centre.setXYZW(i, b.x, b.base + b.high / 2, b.z, b.seed);
    size.setXYZW(i, b.deep, b.high, b.wide, b.pier);
    style.setXYZW(i, Math.cos(b.turn), Math.sin(b.turn), b.velocity ?? 0, b.part ?? 0);
  });
  g.setAttribute('iHarbour', centre); g.setAttribute('iPlot', size); g.setAttribute('iTurn', style); g.instanceCount = n;
  g.setAttribute('iReturn', new THREE.InstancedBufferAttribute(new Float32Array(other), 1));
  const [eastSky, westSky] = terraces(list);
  g.setAttribute('iEast', new THREE.InstancedBufferAttribute(eastSky, 4, true));
  g.setAttribute('iWest', new THREE.InstancedBufferAttribute(westSky, 4, true));
  // Opt-in only, exact source owner indices rejoined before use by caller.
  // Source lot bytes, ordering and six native stock triangles remain untouched.
  // H20 source-aware policy: strict H19 ground selection remains default.
  // Optional upper-flat coverage keeps each original tall apartment owner
  // represented after the upstream split, while holding new retail podiums.
  const eligible = (b: Offshore): boolean => {
    const part = b.part ?? 0;
    const ground = part <= 0 && b.base < .01;
    const wings = part === FLATS && b.base >= .01;
    const policy = upperFlatsPreservePodium ? (ground && part !== PODIUM) || wings : ground;
    return (b.velocity ?? 0) === 0 && b.pier >= -1 && b.high >= 10 && policy;
  };
  const selector = new Float32Array(n);
  if (!phone || approvedPhoneSelection) for (const i of selected) {
    if (!Number.isInteger(i) || i < 0 || i >= n) throw Error('Stale opposite-bank owner index');
    const b = list[i]!;
    if (other[i] !== 0 || !eligible(b)) throw Error('Not an existing source owner for selected H20 policy');
    selector[i] = 1;
  }
  // Full-tier source predicate variant: prove the supplied current exact
  // full selector against original attributes, including return instances.
  // The CPU audit attribute is not consumed by the shader. The fragment
  // derives eligibility from already-present source at/plot/turn varyings,
  // avoiding an extra inter-stage varying on the current upstream shader.
  const fullOptIn = selected.length > 0 && (!phone || approvedPhoneSelection);
  if (fullOptIn) {
    for (let i=0;i<n;i++) {
      const b=list[i]!, qualifies = eligible(b);
      if (qualifies && other[i] !== 0) throw Error('Return face must not qualify for macro material');
      if (selector[i] !== Number(qualifies)) throw Error('Full source selector must match exact original full-tier predicate');
    }
  }
  g.setAttribute('iMacro',new THREE.InstancedBufferAttribute(selector,1));
  // H21 independent structural arm covers only existing previously ungraded
  // elevated plant rooms, upper stepped tower masses, and original sloped
  // crowns. No H20 ground/FLATS, new PODIUM, docks or small aerials.
  const elevatedClass = (b: Offshore, back: number): number => {
    if ((b.velocity ?? 0) !== 0 || b.pier < -1 || b.base < .5) return 0;
    const part=b.part ?? 0;
    if (part===0 && back===0) return 1;
    if (part===-1 && back===0 && Math.min(b.deep,b.wide)>=10 && b.high>=10) return 2;
    if (part===HIP && b.both) return 3;
    return 0;
  };
  const elevatedOptIn = elevatedSelected.length>0 && (!phone || approvedPhoneSelection);
  const elevatedAudit = new Float32Array(n);
  if (elevatedOptIn) {
    const parentKey=(b:Offshore)=>JSON.stringify([b.x,b.z,b.seed]);
    const parentMap = new Map<string,Offshore[]>();
    for(let i=0;i<n;i++){
      const b=list[i]!;
      if(other[i]!==0 || (b.velocity ?? 0)!==0 || b.pier < -1) continue;
      const k=parentKey(b),group=parentMap.get(k)??[];group.push(b);parentMap.set(k,group);
    }
    for(const i of elevatedSelected){
      if(!Number.isInteger(i)||i<0||i>=n) throw Error('Stale H21 elevated source ordinal');
      const b=list[i]!, c=elevatedClass(b,other[i]!);
      if(!c || selector[i]!==0) throw Error('H21 elevated selection is invalid or overlaps H20 material');
      const parents=(parentMap.get(parentKey(b))??[]).filter(q=>q!==b&&q.base<b.base&&Math.abs(q.base+q.high-b.base)<.001);
      if(parents.length!==1) throw Error('H21 source child must have exact current original parent roof');
      const q=parents[0]!, hip=c===3;
      const fits=hip?b.deep<=q.wide+.001&&b.wide<=q.deep+.001:b.deep<=q.deep+.001&&b.wide<=q.wide+.001;
      const angle=hip?Math.abs(Math.cos(b.turn-q.turn))<1e-6:Math.abs(Math.sin(b.turn-q.turn))<1e-6&&Math.cos(b.turn-q.turn)>.99999;
      if(!fits||!angle||(c!==1&&q.part!==-1)) throw Error('H21 source parent footprint/bearing mismatch');
      elevatedAudit[i]=c;
    }
    for(let i=0;i<n;i++) if(elevatedAudit[i]!==elevatedClass(list[i]!,other[i]!)) throw Error('H21 exact full-tier elevated predicate mismatch');
  }
  // CPU-only class audit; never consumed as a ninth vertex buffer. HIP
  // physical owners have both original return faces, and both get class 3.
  g.setAttribute('iElevatedAudit',new THREE.InstancedBufferAttribute(elevatedAudit,1));


  const m = new THREE.MeshBasicNodeMaterial({ fog: false, depthWrite: false });
  m.name = 'harbour, opposite bank';
  const at = attribute('iHarbour', 'vec4'), plot = attribute('iPlot', 'vec4'), turn = attribute('iTurn', 'vec4');
  // Derive the chosen exact policy from existing native attributes only.
  // No selector buffer consumption: original upstream iReturn still uses
  // the eighth active vertex binding. Current source part codes are exact.
  const sourceBottom = at.y.sub(plot.y.mul(.5));
  const sourceGround = step(.01,sourceBottom).oneMinus().mul(step(turn.w,0));
  const sourcePodium = step(abs(turn.w.sub(PODIUM)),.016);
  const sourceUpperFlats = step(abs(turn.w.sub(FLATS)),.016).mul(step(.01,sourceBottom));
  const sourcePolicy = upperFlatsPreservePodium ? max(sourceGround.mul(sourcePodium.oneMinus()),sourceUpperFlats) : sourceGround;
  const macroSelection = float(fullOptIn ? 1 : 0)
    .mul(step(abs(turn.z),0)).mul(step(-1,plot.w)).mul(sourcePolicy).mul(step(10,plot.y))
    .toVar('harbourMacroSelection');
  const h21Static=step(abs(turn.z),0).mul(step(-1,plot.w)).mul(step(.5,sourceBottom));
  const h21Plant=step(abs(turn.w),.016).mul(h21Static);
  const h21Raised=step(abs(turn.w.add(1)),.016).mul(step(10,min(plot.x,plot.z))).mul(step(10,plot.y)).mul(h21Static);
  const h21Hip=step(abs(turn.w.sub(HIP)),.025).mul(h21Static);
  const h21Selection = max(h21Plant,max(h21Raised,h21Hip)).mul(float(elevatedOptIn?1:0)).toVar('harbourElevatedSelection');

  const rotate = (v: N): N => vec3(v.x.mul(turn.x).sub(v.z.mul(turn.y)), v.y, v.z.mul(turn.x).add(v.x.mul(turn.y)));
  // The top ring of vertices closes in towards the aerial. Tilt the
  // normals by the real slope of each of the four glass panels.
  const hip = step(abs(turn.w.sub(HIP)), .025).mul(.39);
  const scale = positionGeometry.y.add(.5).mul(hip).mul(2).oneMinus();
  const pitchY = dot(abs(normalGeometry.xz), plot.xz).mul(hip).div(max(.01, plot.y));
  const p = positionGeometry.mul(plot.xyz).mul(vec3(scale, 1, scale));
  // Select the two visible walls in local coordinates. Each quad can
  // turn independently by half a turn, preserving winding and the
  // grain of the plaster. Undo the ferry's orbit before choosing.
  const spin = turn.z.mul(tide), orbit = vec2(sin(spin.add(Math.PI / 2)),sin(spin));
  const eye = vec2(dot(cameraPosition.xz,orbit),cameraPosition.z.mul(orbit.x).sub(cameraPosition.x.mul(orbit.y)));
  const zEye = dot(eye.sub(at.xz),vec2(turn.y.negate(),turn.x));
  const sign = step(0,zEye).mul(abs(normalGeometry.z)).mul(2).oneMinus().toVarying('harbourEnd');
  const xEye = dot(eye.sub(at.xz),turn.xy);
  const back = attribute('iReturn','float');
  const axis = abs(normalGeometry.x);
  const flankSign = step(0,xEye).sub(back).abs().mul(axis).mul(2).oneMinus().toVarying('harbourSide');
  const turnFace = sign.mul(flankSign);
  const flip = vec3(turnFace,1,turnFace);
  const end = positionGeometry.z.mul(turnFace);
  const actual = p.mul(flip);
  const place = sailing(at, hoist(actual, turn.w, at.w, tide, end), turn, tide, orbit, end);
  const clip = (cameraProjectionMatrix as N).mul(cameraViewMatrix.mul(vec4(place, 1)));
  // The second instance supplies only the other sloping flank. Its
  // roof and end collapse to zero area before rasterisation.
  const use = back.mul(axis.oneMinus()).oneMinus();
  m.vertexNode = vec4(clip.xy.mul(use), reversed ? 0 : clip.w, clip.w);
  const normal = rotate(normalGeometry.mul(flip).add(vec3(0, pitchY, 0)).normalize()).toVarying(), roof = step(.5, normalGeometry.y), tank = step(.5, at.y.sub(plot.y.mul(.5))).mul(step(-.5, turn.w)).toVar('plantRoom');
  const world = place.toVarying(), to = world.sub(cameraPosition), dist = length(to), east = dot(normal, sun);
  const lit = max(0, east), side = abs(normalGeometry.z), kind = fract(at.w.mul(57.77));
  const ray = to.div(max(1, dist)), facing = max(0, dot(normal, ray).negate());
  const x = p.x.mul(normalGeometry.z).sub(p.z.mul(normalGeometry.x)), y = p.y.add(plot.y.mul(.5));
  const wide = mix(plot.z, plot.x, side), margin = wide.mul(.5).sub(abs(x));
  const inland = step(0, plot.w).oneMinus(), street = step(.5, plot.y.sub(20)), tower = step(68, plot.y);
  // The tight light wells of older flats, a hotel with long balcony
  // bands, and the paired vertical lights of new office towers.
  const arcade = step(abs(turn.w.sub(PODIUM)),.016);
  const upstairs = step(abs(turn.w.sub(FLATS)),.016);
  const office = max(step(.69, kind).mul(tower), step(.936, at.w).mul(step(turn.w, -.5)));
  const balcony = step(.63, fract(at.w.mul(21))).mul(office.oneMinus());
  const period = mix(at.w.mul(1.9).add(2.6), 2.25, office);
  const uv = vec2(x.div(period), y.div(3.4)), room = floor(uv), q = abs(fract(uv).sub(.5));
  const pixel = fwidth(uv), thick = length(pixel), half = thick.mul(.22).clamp(.04, .29), clear = smoothstep(1.9, .74, thick);
  const w = office.mul(.12).add(balcony.mul(.18)).add(.25), h = office.mul(.07).add(.28);
  const pane = smoothstep(w.add(half), w.sub(half), q.x).mul(smoothstep(h.add(half), h.sub(half), q.y));
  const row = hash(room.y.add(at.w.mul(997))), line = hash(room.x.add(1024).add(at.w.mul(851)));
  const who = hash(room.x.add(1024).mul(421).add(room.y).add(at.w.mul(7999)));
  // A bank of lifts or a fire stair fills a bay on the gable and
  // leaves a blank return on the apartments facing the harbour.
  const crown = step(.1, hip);
  const flat = office.oneMinus().mul(tank.oneMinus()).mul(crown.oneMinus());
  const plan = fract(at.w.mul(17.1).add(side.mul(.35)));
  const depth = min(11, mix(.12, .21, plan).mul(wide));
  const flank = step(.54, plan);
  const turnWall = mix(margin, abs(x.add(wide.mul(plan.sub(.53)).mul(.63))), flank);
  const core = smoothstep(depth.add(.86), depth.sub(.76), turnWall)
    .mul(flat).mul(step(.26, plan)).toVar('stairCore');
  const stair = step(.93, line).mul(office.oneMinus()), occupied = step(row.mul(.32).add(.53), who);
  const lights = mix(occupied.mul(who.mul(who).mul(1.6).add(.05)), step(.65, row).mul(.74), office.mul(.65));
  const officeLight = mix(mix(colour(fract(row.mul(131))), colour(at.w), .7), vec3(.97, .86, .67), step(.72, fract(who.mul(23))));
  const glow = officeLight.mul(mix(.093, max(lights, stair.mul(.25)).mul(pane), clear));
  // Group several rooms around a recessed service shaft. Its shaded wall
  // and the sunlit cheek remain distinct long after the panes merge.
  const bays = floor(wide.div(at.w.mul(6).add(9)).add(.5)).max(1);
  const pitch = wide.div(bays), bay = fract(x.add(wide.mul(.5)).div(pitch)).sub(.5);
  const shaft = mix(.25, 1, step(.39, fract(at.w.mul(19)))).mul(office.mul(.85).oneMinus());
  const resolve = smoothstep(.9, .2, pixel.x.mul(period).div(pitch)).mul(shaft);
  const recess = smoothstep(.22, .105, abs(bay)).mul(resolve).mul(tank.oneMinus()).mul(max(core,crown).oneMinus()).toVar('serviceShaft');
  const along = normal.z.mul(sun.x).sub(normal.x.mul(sun.z));
  const reveal = smoothstep(.095, .015, abs(abs(bay).sub(.168))).mul(resolve);
  const cheek = smoothstep(-.06, .1, bay.mul(along)).mul(reveal).mul(core.oneMinus()).mul(tank.oneMinus());
  const tint = mix(vec3(1, .92, .75), vec3(.54, .69, .71), at.w);
  const pigment = mix(tint, vec3(.62, .38, .27), step(.78, fract(at.w.mul(37))).mul(.78));
  const shadowAt = shadowLine(sun,p,world);
  const open = shadowAt.open.mul(.76).add(smoothstep(0,180,world.y).mul(.24));
  const landing = mix(.19, .34, tower).mul(open.mul(.87).add(.27));
  const daylight = smoothstep(.05, .75, sun.y);
  const clearAir = smoothstep(.899, .999, dot(sun,sun));
  const warm = mix(vec3(1,.436,.21),vec3(1,.94,.84),daylight);
  const beam = warm.mul(clearAir).mul(shadowAt.clear).mul(daylight.mul(.94).add(.96));
  const raking = lit.mul(1.04).add(cheek.mul(.44)).mul(beam);
  const wall = pigment.mul(landing.mul(under).add(raking));
  const grate = smoothstep(.36, .49, q.y).mul(balcony).mul(clear);
  const shadow = recess.mul(.74).add(stair.mul(clear).mul(.19).mul(core.oneMinus()).mul(flat)).oneMinus();
  // Rows under the same leaking lintel age together. Hatch marks
  // from individual replacement panels fade as the panes merge.
  const stain = line.mul(.21).add(who.mul(.22)).add(row.mul(.08));
  const repair = mix(.76, stain.add(.53), clear).mul(grate.mul(.61).oneMinus());
  const wind = abs(turnWall.sub(mix(depth.mul(.56), .21, flank)));
  const slit = smoothstep(1.06,.36,wind).mul(smoothstep(.26,.12,q.y)).mul(clear);
  const render = line.mul(.091).add(.91).sub(slit.mul(.84));
  const lime = mix(repair, render, core).mul(flat.mul(.24).add(.96)).toVar('mendedRender');
  const concrete = wall.mul(lime).mul(shadow);
  // Blue curtain wall and windows reflect a different part of the sky
  // from every terrace. At grazing angles the glass reflects more light.
  const glint = pow(max(0, dot(ray, sun).add(east.mul(facing).mul(2))), 74);
  const reflection = facing.oneMinus().mul(facing.oneMinus()).mul(.54).add(.10);
  const sky = under.mul(vec3(.46, .77, .94)).mul(open.mul(.71).add(.29));
  const reflectance = mix(.91, who.mul(.73).add(.63), clear).mul(mix(.54,1,office));
  const glass = sky.mul(reflection.add(line.mul(.079))).mul(reflectance).add(beam.mul(glint).mul(1.54)).toVar('harbourGlass');
  const glazing = mix(office.mul(.46).add(.27), pane.add(office.mul(pane.oneMinus()).mul(.37)), clear).mul(core.oneMinus());
  const belt = smoothstep(1.3, .22, abs(fract(y.div(41)).sub(.5)).mul(12)).mul(office).mul(step(.55, fract(at.w.mul(14))));
  const body = mix(concrete, glass.mul(shadow), mix(glazing.mul(tank.oneMinus()), .81, crown)).mul(belt.mul(.47).oneMinus());
  // Ground-floor awnings, strips of signs at the quay, and occasional
  // paired vertical lights at the outer edge of a glazed tower.
  const river = signal(plot.w).mul(inland.oneMinus());
  const low = smoothstep(3.1, .5, abs(y.sub(4.8)));
  const border = smoothstep(2.4, .25, margin).mul(smoothstep(7, 45, y));
  const cap = smoothstep(2.4, .6, abs(y.sub(plot.y).add(2.7)));
  const edge = border.mul(office).mul(step(.42, fract(at.w.mul(36))));
  const electric = colour(fract(kind.mul(18))).mul(step(.73, at.w)).mul(edge.add(cap.mul(tower))).mul(.94);
  const strip = river.mul(low.mul(1.7).add(cap.mul(.84)));
  const canopy = smoothstep(1.04,.24,abs(y.sub(5.96))).mul(arcade);
  const signs = max(street,arcade).mul(upstairs.oneMinus());
  const shops = colour(kind).mul(low.mul(signs).mul(.4).add(canopy.mul(.86))).mul(who.mul(who).add(.25));
  const window = mix(vec3(0), glow.mul(shadow).mul(belt.oneMinus()).mul(core.oneMinus()).add(shops).add(electric).add(strip), tank.oneMinus()).mul(lamps);
  // On the roofs: low parapets, their own shade and patches over vent
  // shafts, visible from the high terraces but nowhere near the horizon.
  const slab = plot.xz.mul(.5).sub(abs(p.xz)), rim = min(slab.x, slab.y);
  const painted = hash(dot(floor(p.xz.add(80).div(4)), vec2(1, 337)).add(at.w.mul(8191)));
  const runs = smoothstep(.11, .06, abs(fract(p.z.div(2.1)).sub(.5))).mul(smoothstep(2.2, .85, thick));
  const stockPlate = painted.mul(.20).add(.22).sub(step(.935, painted).mul(.17)).sub(runs.mul(.09));
  // Merge independent verified H17 roof-local footprint filter in this
  // same original instanced draw. Existing p.xz hash/stripe means only.
  const stripeFootprint = fwidth(p.z.div(2.1));
  const tileFootprint = length(fwidth(p.xz.div(4)));
  const stripeResolve = smoothstep(1.25,.32,stripeFootprint);
  const tileResolve = smoothstep(1.45,.35,tileFootprint);
  const hashPlate = painted.mul(.20).add(.22).sub(step(.935,painted).mul(.17));
  const filteredPlate = mix(.30895,hashPlate,tileResolve).sub(mix(.17,runs,stripeResolve).mul(.09));
  const plate = mix(stockPlate,filteredPlate,clamp(roofStrength,0,1).mul(macroSelection).mul(roof));
  const top = under.mul(open.mul(.43).add(.33)).add(beam.mul(max(0,sun.y))).mul(pigment)
    .mul(plate.mul(smoothstep(1, 3.6, rim).mul(.56).add(.41)).add(smoothstep(1, .2, rim).mul(.34)));
  // H17 macro architectural hierarchy: material-only, never shifts source
  // pane/grid/occupancy/lighting/geometry, never enlarges micro windows.
  // Existing service shafts and walls read differently across 4–6 floor
  // zones; broad podium/crown finishes preserve the family seed.
  const gate = clamp(strength,0,1).mul(macroSelection).mul(mix(.18,1,daylight));
  const floorsPerBand = mix(mix(4,6,step(.48,kind)),5,office);
  const zoneHeight = floorsPerBand.mul(3.4);
  const macroY = y.div(zoneHeight);
  const macroYpx = fwidth(macroY);
  const macroFadeY = smoothstep(.9,.30,macroYpx);
  const deckDist = abs(fract(macroY).sub(.5));
  const edgeBand = smoothstep(.5,.32,deckDist).oneMinus().mul(macroFadeY);
  const edgeLight = smoothstep(.09,.01,abs(deckDist.sub(.30))).mul(macroFadeY);
  const zoneTint = mix(vec3(1.11,1.065,.94),vec3(.91,1.055,1.14),step(.50,kind));
  const baseH = min(20,plot.y.mul(.20)), topH = min(25,plot.y.mul(.15));
  const softY = max(2, fwidth(y).mul(.72));
  const baseFinish = smoothstep(baseH.add(softY),baseH.sub(softY),y);
  const crownFinish = smoothstep(plot.y.sub(topH).sub(softY),plot.y.sub(topH).add(softY),y);
  const wholeFinish = max(baseFinish,crownFinish);
  // Wide structural bay cheeks; no geometry is displaced. The fwidth
  // fade is keyed to the existing source bay pitch before the branch.
  const macroXpx = fwidth(x.div(max(1,pitch)));
  const macroFadeX = smoothstep(.96,.24,macroXpx);
  const pierFinish = smoothstep(.31,.45,abs(bay)).mul(macroFadeX).mul(mix(.76,1,office)).mul(core.oneMinus());
  const insetFinish = smoothstep(.18,.03,abs(bay)).mul(macroFadeX).mul(core.oneMinus());
  // Retain the underlying source glass/masonry mix; modify broad reflectance
  // only, and add original window/terminal/ferry emissions untouched below.
  const frameTone = edgeBand.mul(.32).add(insetFinish.mul(.16)).add(wholeFinish.mul(.24)).oneMinus()
    .mul(edgeLight.mul(.17).add(pierFinish.mul(.17)).add(1));
  const facadeMacro = body.mul(zoneTint).mul(frameTone);
  // Roof treatment uses the actual original top plane; broad membrane and
  // weathered parapet bands, never a fabricated roof cap or new building.
  const roofWidth = min(plot.x,plot.z);
  const roofBand = min(6,roofWidth.mul(.16));
  const rimPx = max(.9, length(fwidth(p.xz)));
  const rimBand = smoothstep(roofBand.add(rimPx),roofBand.sub(rimPx),rim);
  const membrane = smoothstep(.18,.38,abs(fract(p.x.div(max(8,plot.x.mul(.62)))).sub(.5)));
  const membraneFade = smoothstep(.95,.24,fwidth(p.x.div(max(8,plot.x.mul(.62)))));
  // Large coherent membrane zones, resolved independently of tiny roof hash.
  const wearUV = p.xz.div(max(12,roofWidth.mul(.30)));
  const wearResolve = smoothstep(1.1,.24,length(fwidth(wearUV)));
  const wear = sin(wearUV.x.mul(2.8).add(at.w.mul(6.283))).mul(sin(wearUV.y.mul(2.4).add(at.w.mul(3.6)).add(1.5708)));
  const broadWear = wear.mul(wearResolve).mul(.11);
  const serviceBand = smoothstep(.12,.33,abs(p.z.div(plot.z))).mul(.07);
  const roofTone = rimBand.mul(.24).add(membrane.mul(membraneFade).mul(.09)).add(broadWear).sub(serviceBand).add(.84);
  const roofMacro = top.mul(mix(vec3(1.12,1.02,.89),vec3(.94,1.02,1.13),step(.5,kind))).mul(roofTone);
  const facade = mix(body,facadeMacro,gate);
  const roofFinish = mix(top,roofMacro,gate);
  // H21 geometry-aligned structural finishes on new source surface scope.
  // Preserve all H20 surfaces exactly; no new vertex binding or displacement.
  // Fade arm out near the eye; original stock source emissions remain below.
  const h21Gate=clamp(elevatedStrength,0,1).mul(h21Selection)
    .mul(smoothstep(180,420,dist)).mul(mix(.12,1,daylight));
  const h21Height=y.div(max(1,plot.y)), h21HeightPx=max(.025,fwidth(h21Height));
  const h21Plinth=smoothstep(float(.28).add(h21HeightPx),float(.08).sub(h21HeightPx),h21Height);
  const h21Coping=smoothstep(float(.76).sub(h21HeightPx),float(.96).add(h21HeightPx),h21Height);
  // Actual existing plant-room block: broad recessed ventilation panel,
  // source-edge plinth, and broad louver spacing resolved by footprint.
  const h21PanelX=abs(x.div(max(1,wide.mul(.5))));
  const h21Vent=smoothstep(.85,.62,h21PanelX)
    .mul(smoothstep(.13,.29,h21Height)).mul(smoothstep(.87,.66,h21Height));
  const h21SlatU=y.div(max(1.8,min(3.6,plot.y.mul(.32))));
  const h21SlatFade=smoothstep(1.0,.20,fwidth(h21SlatU));
  const h21Slat=smoothstep(.31,.47,abs(fract(h21SlatU).sub(.5))).mul(h21SlatFade);
  const h21PlantTone=float(1).sub(h21Plinth.mul(.34)).sub(h21Vent.mul(h21Slat.mul(.19).add(.29))).add(h21Coping.mul(.17));
  const h21PlantWall=body.mul(h21PlantTone);
  // Existing setback tower tiers share parent seed and x/z. Their
  // original ground parent was tall, so match its H20 floor-family
  // bands in world height rather than resetting the band at each setback.
  const h21FamilyOffice=max(step(.69,kind),step(.936,at.w));
  const h21ZoneHeight=mix(mix(4,6,step(.48,kind)),5,h21FamilyOffice).mul(3.4);
  const h21WorldBand=world.y.div(h21ZoneHeight),h21WorldFade=smoothstep(.9,.30,fwidth(h21WorldBand));
  const h21DeckDist=abs(fract(h21WorldBand).sub(.5));
  const h21Deck=smoothstep(.5,.32,h21DeckDist).oneMinus().mul(h21WorldFade);
  const h21DeckEdge=smoothstep(.09,.01,abs(h21DeckDist.sub(.30))).mul(h21WorldFade);
  const h21TowerTone=float(1).sub(h21Deck.mul(.32)).sub(insetFinish.mul(.16))
    .sub(h21Plinth.mul(.22)).sub(h21Coping.mul(.12))
    .mul(h21DeckEdge.mul(.17).add(pierFinish.mul(.17)).add(1));
  const h21TowerWall=body.mul(zoneTint).mul(h21TowerTone);
  // Keep stock sloped crown glass and both original return faces;
  // broad architectural glazing ribs, eave and ridge bands, not opacity.
  const h21RibU=x.div(max(6,wide.mul(.19))),h21RibFade=smoothstep(.9,.22,fwidth(h21RibU));
  const h21Rib=smoothstep(.36,.475,abs(fract(h21RibU).sub(.5))).mul(h21RibFade);
  const h21HipTone=float(1).sub(h21Rib.mul(.22)).sub(h21Plinth.mul(.18)).add(h21Coping.mul(.11));
  const h21HipWall=body.mul(h21HipTone);
  const h21Wall=mix(mix(h21PlantWall,h21TowerWall,h21Raised),h21HipWall,h21Hip);
  // Filter original stock roof noise only on these previously ungraded
  // elevated tops; independently readable parapet/service membrane.
  const h21Top = under.mul(open.mul(.43).add(.33)).add(beam.mul(max(0,sun.y))).mul(pigment)
    .mul(filteredPlate.mul(smoothstep(1,3.6,rim).mul(.56).add(.41)).add(smoothstep(1,.2,rim).mul(.34)));
  const h21RoofTone=rimBand.mul(.25).add(membrane.mul(membraneFade).mul(.13)).add(.84);
  const h21Roof=h21Top.mul(h21RoofTone);
  const finalFacade=elevatedOptIn?mix(facade,h21Wall,h21Gate):facade;
  const finalRoof=elevatedOptIn?mix(roofFinish,h21Roof,h21Gate):roofFinish;
  // Original source window/retail/canopy/terminal/ferry emissions untouched.
  const quay = promenade(mix(finalFacade.add(window.mul(crown.mul(.92).oneMinus())), finalRoof, roof), plot, actual, at.y, under, lamps);
  const surface = terminalColour(quay, turn.w, at.w, actual, plot, sun, normal, under, lamps, tide);
  // The setting sun lights the haze on its own side of the harbour.
  const sunset = pow(max(0, dot(ray, sun)), 8);
  const through = exp(dist.div(-5620));
  const air = under.mul(.64).add(amber().mul(sunset).mul(lamps).mul(.87));
  // On the far side of the harbour the strike can be almost overhead.
  // Evaluate its direction and inverse square falloff per corner.
  const arc = bolt.xyz.sub(place), radius = length(arc).max(50);
  const face = max(0, dot(arc, normal).div(radius));
  const pulse = bolt.w.mul(face.mul(1.37).add(.13)).div(dot(arc, arc).mul(1 / (848 * 848)).add(.5)).toVarying();
  const litBank = ferryColour(surface, turn.w, at.w, p, under, lamps).add(vec3(.21, .35, .62).mul(pulse).mul(open.mul(.69).add(.31)));
  // Diagnostic 1/2 retain exact selected owner / selected roof masks.
  // Diagnostic 3/4 independently show new stock PODIUM / FLATS pixels.
  // Production diagnostic=0 remains untouched; use original part attribute.
  const selectionMask = macroSelection.mul(mix(1,roof,step(1.5,diagnostic)));
  const sourcePartMask = mix(step(abs(turn.w.sub(PODIUM)),.016),step(abs(turn.w.sub(FLATS)),.016),step(3.5,diagnostic));
  const h20DebugMask = mix(selectionMask,sourcePartMask,step(2.5,diagnostic));
  // H21 diagnostic 5 all new surfaces, 6 plant rooms, 7 raised mass,
  // 8 hip crowns, 9 selected original elevated roof tops.
  const h21Debug=mix(mix(mix(mix(h21Selection,h21Plant,step(5.5,diagnostic)),h21Raised,step(6.5,diagnostic)),h21Hip,step(7.5,diagnostic)),h21Selection.mul(roof),step(8.5,diagnostic));
  const debugMask=mix(h20DebugMask,h21Debug,step(4.5,diagnostic));
  m.colorNode = mix(mix(air, litBank, through), vec3(debugMask), clamp(diagnostic,0,1));
  const mesh = new THREE.Mesh(g, m);
  mesh.name = m.name; mesh.frustumCulled = false; mesh.renderOrder = 1000;
  return mesh;
}
