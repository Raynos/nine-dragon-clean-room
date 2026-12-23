// How Station Road looks: the street kit along the first street, the houses over it, the edge over the drop, and the station's things.
import type { Solid } from '../../core/place';
import { streetLook } from '../../look/street/look';
import { behind } from '../../look/towers/behind';
import { CARDS, type Looks } from '../../zone/city/district';
import { Rock } from '../../look/green/cliff';
import { rockface, rockLens } from '../../look/green/face';
import { ROCK } from './cliff';
import { kerb, railing, solids as edges } from './edge';
import { bigLamp, hall } from './hall';
import { CUT, PLAN } from './plan';
import { faces } from './signs';
import { openPosters } from '../../look/catalogue/posters';
import { Green } from '../../look/green/green';
import { bareWall, kerbside, kiosk, landings, lines, mends, oldWall, PAINTING, pools, streaks } from './road';
import { bays, portal, station } from './station';
import { furniture, lamps as posts, lorriesOf, paving, POSTERS, verge } from './things';
import { roof, stands } from './roof';
import { stair } from './stair';
import { coaches, train } from './train';
import { wallSolids, walls } from './walls';
import towers from './towers.bin?url';
import list from './towers.json';
import { zone } from './zone';

/** the city's hour (src/zone/city/open.ts) */
const CLOCK = 18.64;
export const load = async (): Promise<Looks> => {
  const [rails, props, posters, painted, houses] = await Promise.all([railing(), furniture(), openPosters(), faces(POSTERS), behind(towers, list as unknown as Parameters<typeof behind<'awake' | 'asleep'>>[1], { awake: [.75, 1], asleep: [.12, .5] }, CLOCK, 1.6)]);
  let cars: Solid[] = [];
  const { look, things, solids, lamps } = streetLook(PLAN, (b) => { kerb(b.walls); posts(b.walls); cars = lorriesOf(b.walls); station(b.walls); portal(b.walls); kerbside(b); landings(b.walls); stair(b.walls); walls(b.walls); bareWall(b.walls); oldWall(b.walls); kiosk(b); if (stands(CARDS)) roof(b.walls); if (CUT) cars.push(...hall(b.walls)); }), lamp = CUT ? bigLamp() : null;
  // (the kit gives each shop two or three lamps close to its wall: too much for this pale plaster)
  for (const l of lamps) if (l.kind !== 'lamp' && !(l.at[0] < 197 && l.at[2] > 4 && l.at[2] < 19)) l.power *= .38;
  const old = new Green(); old.at(PAINTING.at, PAINTING.turn, () => posters.put(old, 'painting-tram'));
  paving(look.wet); verge(look.wet, look.shapes[PLAN.id]!); lines(look.wet, look.shapes[PLAN.id]!); mends(look.wet);
  const rock = new Rock(); rockface(rock, ROCK);
  return { look: { ...look, rock, lens: [...(look.lens ?? []), ...rockLens(ROCK)] }, things: [...things, ...rails.things, ...props.things, posters.mesh(old), ...painted, pools(), streaks(), ...train(), ...houses, ...(lamp ? [lamp.thing] : [])], solids, lamps, zone, ground: { solids: [...solids.map((q) => ({ ...q, tone: 'wall' as const })), ...edges(), ...props.solids, ...bays(), ...wallSolids(), ...coaches(), ...cars] }, draw: (dt, eye) => { rails.draw(eye); lamp?.tick(dt); } };
};
