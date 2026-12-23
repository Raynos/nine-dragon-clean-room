// What the stair from Station Road down to Red Door looks like: shapes.ts, the railing over the drop, the homes beside the flights, and on every landing what people leave there (things.json).
import type { Solid } from '../../core/place';
import { LANDING, type LandingName, openLanding } from '../../look/catalogue/landing';
import { openStation, STATION } from '../../look/catalogue/station';
import { Green } from '../../look/green/green';
import { streetThings } from '../../look/street/look';
import { behind } from '../../look/towers/behind';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { turned } from '../station-road/plan';
import { card } from './card';
import { BENCHES, EDGES, PAVE, PLAN, Y } from './plan';
import told from './things.json';
import towers from './towers.bin?url';
import list from './towers.json';
import { zone } from './zone';

export interface Thing { name: LandingName; at: [number, number, number]; turn: number; stands?: true; lamp?: { at: [number, number, number]; colour: [number, number, number]; power: number; reach: number } }
export const THINGS = told as unknown as readonly Thing[];
/** the city's hour (src/zone/city/open.ts) */ const CLOCK = 18.64;
export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints, ground, lamps = [], ...drawn }, rail, station, landing, homes] = await Promise.all([shapesOf(card.id, { phone }), EDGES.railing(), openStation(), openLanding(), behind(towers, list as unknown as Parameters<typeof behind<'awake' | 'asleep'>>[1], { awake: [.75, 1], asleep: [.12, .5] }, CLOCK, 1.6)]), g = new Green(), k = new Green(), stood: Solid[] = [];
  const stands = ([w, h, d]: readonly number[], x: number, y: number, z: number, turn: number): void => { stood.push({ x, y: y + h! / 2, z, hx: w! / 2 * .92, hy: h! / 2, hz: d! / 2 * .92, rot: turned(turn), tone: 'wall' }); };
  for (const [x, z, turn] of BENCHES) { g.at([x, PAVE, z], turn, () => station.put(g, 'stone-bench')); stands(STATION['stone-bench'].size, x, PAVE, z, turn); }
  for (const { name, at: [x, y, z], turn, stands: down } of THINGS) { const up = y < Y + .5 && down ? PAVE : y; k.at([x, up, z], turn, () => landing.put(k, name)); if (down) stands(LANDING[name].size, x, up, z, turn); }
  return { ...drawn, lamps: [...lamps, ...THINGS.flatMap(({ lamp }) => (lamp ? [{ ...lamp, kind: 'lamp' as const }] : []))], things: [...streetThings(PLAN, prints), ...rail.things, station.mesh(g), landing.mesh(k), ...homes], zone, ground: { solids: [...ground.solids, ...stood] }, draw: (_, eye) => rail.draw(eye) };
};
