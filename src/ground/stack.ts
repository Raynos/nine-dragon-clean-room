// The walked stack. Presentation, story, navigation and physics read the same
// surfaces. Colliders are baked before shipping rather than sampling on a phone.
import type { Vec } from '../core/hook';
import { coveredRoadAt, repairLedge, shopApron, soupSign, STAIR_BEND, STAIR_LIGHTS, STAIR_MAIN, STREET_ID, TEA_BLADE } from '../look/street-plan';
import { Build, type P3, type Span } from '../places/build';
import type { Court, PlaceDef, Road } from '../places/types';
import { shopHoods, windowAwnings } from './shop-fronts';
import { HandCity } from './city';
import { SWITCH, switchHouse } from '../places/stack/switch-house';
import { court } from '../places/stack/court';
import { vein } from '../places/stack/vein';
import { ward } from '../places/stack/ward';
import { steps } from '../places/stack/steps';
import { market } from '../places/stack/market';
import { stationSigns } from '../places/stack/station-signs';
import { yardFight } from '../places/stack/yard-fight';
import { BACKROOMS, backrooms, insideRoom, local } from '../places/stack/backrooms';
import { noticeBoard } from '../places/stack/notices';
import { counters } from '../places/stack/counters';
import { storeroom } from '../places/stack/storeroom';
import { goodsYard } from '../places/stack/rack';
import { square } from '../places/stack/square';
import { channelWalls } from './channel';
import { enclose, paving } from './edges';
import { buildPlatform, PLATFORMS } from './stack-rail';
import { stackMass, stackShell } from './stack-shell';
import {
  DISTRICTS, FLOORS, ORDER, POINTS, SQUARE_Y, floorNear, legs, onFloor, point, role, streetName,
  type District, type Floor,
} from './atlas';

export const STREET = coveredRoadAt(SQUARE_Y);
const corner = (f: Floor, end: 0 | 1): P3 => f.axis === 'x' ? onFloor(f, end) : onFloor(f, 0.5, end);

function lay(b: Build, f: Floor): void {
  const [x0, x1, z0, z1] = f.floor, [y0, y1] = f.y;
  const x: Span = [x0, x1], z: Span = [z0, z1];
  if (y0 === y1) paving(b, f, x, z, y0, f.roof ? 'slab' : 'floor');
  else {
    const along = f.axis === 'x' ? x : z, across = f.axis === 'x' ? z : x;
    if (Math.abs(y1 - y0) / (along[1] - along[0]) < 0.19 || f.name.includes('Ramp')) {
      b.ramp(f.axis, ...along, y0, y1, across, 0.4);
    } else b.stair(f.axis, ...along, y0, y1, across, { rails: 'none' });
  }
}
function roadsAndCourts(fs: Floor[]): { roads: Road[]; courts: Court[] } {
  const roads: Road[] = [], courts: Court[] = [];
  for (const f of fs) {
    const [x0, x1, z0, z1] = f.floor, id = streetName(f);
    const all = legs(f.id);
    if (all[0] !== f) continue;
    if (f.kind !== 'leg' && f.kind !== 'way' && f.y[0] === f.y[1]) {
      courts.push({ id, name: f.name, y: f.y[0], poly: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] });
    } else {
      const sorted = [...all].sort((a, b) => a.floor[f.axis === 'x' ? 0 : 2] - b.floor[f.axis === 'x' ? 0 : 2]);
      const path = [corner(sorted[0], 0), ...sorted.map((s) => corner(s, 1))];
      roads.push({ id, name: f.name, path, wide: f.axis === 'x' ? z1 - z0 : x1 - x0 });
    }
  }
  return { roads, courts };
}
function bounds(floors: Floor[]): PlaceDef['box'] {
  // Integral boundaries also make the half-metre navigation grid stable across edits.
  const annex = BACKROOMS.filter(r=>r.district===floors[0].district)
    .flatMap(r=>[local(r,-r.width,r.depth),local(r,r.width,r.depth)]);
  const x0 = Math.floor(Math.min(...floors.map((s) => s.floor[0]),...annex.map(p=>p.x))), x1 = Math.ceil(Math.max(...floors.map((s) => s.floor[1]),...annex.map(p=>p.x)));
  const z0 = Math.floor(Math.min(...floors.map((s) => s.floor[2]),...annex.map(p=>p.z))), z1 = Math.ceil(Math.max(...floors.map((s) => s.floor[3]),...annex.map(p=>p.z)));
  return {
    min: [x0, Math.floor(Math.min(...floors.flatMap((s) => s.y))) - 1, z0],
    max: [x1, Math.ceil(Math.max(...floors.map((s) => Math.max(...s.y) + s.h))), z1],
  };
}
function definition(district: District): PlaceDef {
  const { id, name, zh, first } = DISTRICTS[district], fs = FLOORS.filter((s) => s.district === district);
  const spots: Record<string, P3> = {};
  for (const a of POINTS) if (a.district === district) spots[role(a)] = a.at;
  const at = district === 'square' ? point('spawn').at : onFloor(legs(first)[0]);
  spots[id + ':way-in'] = at;
  const stop = PLATFORMS.find((p) => p.district === district);
  if (stop) {
    spots[id + ':platform'] = stop.wait;
    spots[id + ':station'] ??= stop.wait;
  }
  if (district === 'square') {
    // The fan gallery can only be reached on the moving lift. Seed its static landing for saves.
    const [x, y, z] = SWITCH.westLip;
    spots[id + ':fan-gallery'] = [x - 1, SQUARE_Y + y, z];
    spots[id + ':tea-stores'] = [-65.3, SQUARE_Y, -39.3];
    spots[id + ':seven'] = [-75.5, SQUARE_Y, -31.4];
    spots[id + ':tables'] = [-26, SQUARE_Y, -60];
    spots[id + ':back-door'] = [-17, SQUARE_Y, -62];
    spots[id + ':escape'] = [-19, SQUARE_Y + 12, -58];
  }
  if (district === 'station') {
    spots[id + ':yard-gate'] = [69, SQUARE_Y + 5, 37];
    spots[id + ':yard-scales'] = [75, SQUARE_Y + 5, 41];
    spots[id + ':yard-stair'] = [86, SQUARE_Y + 5, 42];
    spots[id + ':yard-roof'] = [85, SQUARE_Y + 10, 30];
  }
  if (district === 'vein') {
    spots[id + ':signatory'] = [44.67, SQUARE_Y - 60, 47.42];
    spots[id + ':copier'] = [38, SQUARE_Y - 60, 48];
    spots[id + ':valve-house'] = [-53, SQUARE_Y - 44, 14];
    spots[id + ':works'] = [-26, SQUARE_Y - 44, 18];
    spots[id + ':red-pipe'] = [25, SQUARE_Y - 35, 53];
    spots[id + ':wire'] = [26.84, SQUARE_Y - 35, 54.38];
  }
  if (district === 'ward') {
    spots[id + ':mask'] = [42, SQUARE_Y - 30, -70];
    spots[id + ':desk'] = [44.8, SQUARE_Y - 30, -56.9];
  }
  if (district === 'steps') {
    spots[id + ':key-bowl'] = [-87, SQUARE_Y, 83];
    spots[id + ':shield-wall'] = [49.5, SQUARE_Y - 20, 69];
    spots[id + ':upper-gunner'] = [-26, SQUARE_Y - 1.9, 86];
    spots[id + ':lower-gunner'] = [21, SQUARE_Y - 14.5, 75];
    spots[id + ':marked'] = [59, SQUARE_Y - 20, 76.2];
    spots[id + ':scuff'] = [-10.9, SQUARE_Y - 10, 82];
    spots[id + ':workshop'] = [3, SQUARE_Y - 10, 93];
    spots[id + ':workshop-exit'] = [3, SQUARE_Y - 10, 89.25];
    spots[id + ':cart'] = [-2, SQUARE_Y - 10, 95];
    spots[id + ':brake'] = [56, SQUARE_Y - 20, 72.4];
  }
  if (district === 'market') {
    spots[id + ':ho'] = [-72.6, SQUARE_Y + 6, 54];
    spots[id + ':fork'] = [-86, SQUARE_Y + 5, 15];
    spots[id + ':carp'] = [-15, SQUARE_Y - 2, 32];
    spots[id + ':freezer'] = [-15, SQUARE_Y - 2, 51];
    spots[id + ':hall-edge'] = [-44, SQUARE_Y - 12, 26];
    spots[id + ':sellers'] = [-42, SQUARE_Y - 12, 23];
    spots[id + ':scales-floor'] = [-46.2, SQUARE_Y - 12, 21.4];
  }
  const build = (): Build => {
    const b = new Build();
    for (const f of fs) lay(b, f);
    buildPlatform(b, district);
    enclose(b, district);
    backrooms(b,district);
    counters(b,district);
    noticeBoard(b,district);
    if (district === 'station') { yardFight(b); stationSigns(b); }
    if (district === 'market') market(b);
    if (district === 'steps') steps(b);
    if (district === 'ward') ward(b);
    if (district === 'vein') {
      vein(b);
      channelWalls(b);
    }
    if (district === 'square') {
      // The street kit is drawn separately. Only collisions and anchors belong here.
      for (const box of STREET.boxes) b.parts.push({ ...box, ghost: true });
      // The fabric, steel valance and projecting sign are all in the
      // street kit. The camera must stop before the sign on a high swing
      // and still be able to look under it from inside the shop.
      for (const {x,y,id,out,wall,width,depth,counter} of STREET.shops) {
        const apron=shopApron(id);
        b.screen([x-width/2+.04,x+width/2-.04], [y+2.625,y+3.34],
          [wall+out*(apron-1.05),wall+out*(apron+.147)]);
        // The cupboard below is solid. Above it the stove, shelves and
        // hung stock stop the lens while the service aisle stays clear.
        const back=wall-out*depth;
        const reach=id==='radio'?.858:id==='noodles'?.96:.6;
        const high=id==='radio'?3.1:id==='noodles'?3.27:2.69;
        b.screen([x-width/2+.19,x+width/2-.19], [y+.857,y+high],
          [back+out*.175,back+out*reach]);
        if(id==='noodles'){
          // The enamel shade over the wok hangs well beyond the shelf.
          b.screen([counter.x+.258,counter.x+.742],[y+2.317,y+2.528],[counter.z-.24,counter.z+.24]);
          const sign = soupSign(width, true), centre = x + sign.x * out, front = wall + sign.z * out;
          b.screen([centre - sign.halfWidth, centre + sign.halfWidth],
            [y + sign.y - sign.height / 2, y + sign.top], [front - .09, front + .09]);
        }
      }
      const ledge = repairLedge(STREET.shops.find(s=>s.id==='radio')!);
      b.screen([ledge.x,ledge.x+ledge.depth], [ledge.y,ledge.y+.627],
        [ledge.z-ledge.half,ledge.z-.053]);
      // The player's shoulder passes within a hand's breadth of these
      // fittings while ascending past the radio shop.
      const base=SQUARE_Y;
      b.screen([STAIR_MAIN-.155,STAIR_MAIN+.34],[base+STAIR_BEND-.14,base+13.53],[-24.34,-24]);
      b.screen([-112,-103.7],[base+4.72,base+5.27],[-24.98,-24]);
      for(const y of [4.05,7.25])
        b.screen([-102.55,-86],[base+y-.07,base+y+1.69],[-24.135,-24]);
      for(const [x,z,h,drop] of STAIR_LIGHTS)
        b.screen([x-.22,x+.22],[base+h-drop-.16,base+h+.07],[z-.22,z+.22]);
      const [,x,y,,size,reach]=TEA_BLADE;
      b.screen([x-.1,x+.1],[base+y-size/2-.05,base+y+size/2+.05],[-24-reach-size*.6,-24-reach]);
      b.anchors.push(...STREET.anchors);
      square(b);
      switchHouse(b);
      goodsYard(b);
      storeroom(b);
      court(b);
    }
    shopHoods(b);
    windowAwnings(b);
    return b;
  };
  return { id, name, zh, box: bounds(fs), build, spawn: { at, yaw: 90 }, spots, ...roadsAndCourts(fs) };
}
export class StackCity extends HandCity {
  override readonly stack = true;
  constructor() { super(ORDER.map(definition), stackShell(), stackMass()); }
  override streetAt(p: Vec): string | null {
    const room=insideRoom(p);
    if(room)return room.title;
    const f = floorNear(p, 2.5);
    return f ? streetName(f) : super.streetAt(p);
  }
  override at(p: Vec): PlaceDef | null {
    const room=insideRoom(p);
    if(room)return this.places[ORDER.indexOf(room.district)];
    const f = floorNear(p);
    return f ? this.places[ORDER.indexOf(f.district)] : null;
  }
  override nameOf(w: string): string | null {
    const a = POINTS.find((p) => role(p) === w);
    return a?.name ?? super.nameOf(w);
  }
  /** Separate the street so the modelling kit sees one floor. */
  drawBuilds() {
    const road = new Build();
    lay(road, legs('S1')[0]);
    return [
      { id: STREET_ID, parts: road.parts, walls: road.walls, marks: road.marks },
      ...Array.from(this.builds, ([id, b]) => ({
        id, parts: id === DISTRICTS.square.id ? b.parts.slice(1) : b.parts,
        walls: b.walls, marks: b.marks,
      })),
    ];
  }
}
