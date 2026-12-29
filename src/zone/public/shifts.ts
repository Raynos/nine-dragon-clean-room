// A thing made in one neighbourhood, used in another. These are stops on real floors.
// Keep the destination independent of the sending district's workers, even after a title return.
import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { mark } from '../../districts/white-wards/where';
import type { Visit } from '../visit';
import { streetLife } from '../street-life';
import { unlit } from './away';

export interface Stop { district: string; at: Vec; stand: Mark }
function stop(district: string, x: number, y: number, z: number, facing: number, reach = .98, rise = -.05): Stop {
  const at = { x, y, z };
  return { district, at, stand: { at: { x: x - reach * Math.sin(facing), y: y + rise, z: z - reach * Math.cos(facing) }, facing } };
}
export const stops = {
  dragon: stop('night-market', 8.8, 226.05, 108.65, Math.PI),
  till: stop('kitchen-line', -174.2, 250.16, 8.65, Math.PI / 2, .92, -.04),
  meter: stop('hum-street', 74.3, 215.05, -139.8, -Math.PI / 2),
  dyer: stop('night-market', 16.4, 226.05, 102.35, 0, 1.12),
  // All four wheels before the first riser. Leave an open hand by the tea and recovery marks.
  ward: { district: 'white-wards', at: mark(2,-1.07,2.37,0).at, stand: mark(2,-1.67,3.61,180,0) },
  seam: stop('sail-yard', -9.5, 64.08, -177, Math.PI + 8 * Math.PI / 180, 1.32, .62),
  kite: stop('kite-makers', 187.6, 395.18, -201.5, Math.PI),
} satisfies Record<string, Stop>;

type Counter = keyof typeof stops;
type Branch = 'eaves' | 'credit' | 'seconds' | 'shared' | 'loop' | 'bench' | 'private' | 'table' | 'pad' | 'edge' | 'pair';
export type Piece = Branch | 'tickets' | 'winder';
interface Order { id: string; choices: Branch[]; fallback?: 'tickets' | 'winder' }
const orders: Record<Counter, Order> = {
  dragon: { id: 'tale/dragon-gate/head', choices: ['eaves'] },
  till: { id: 'tale/night-market/sleeve', choices: ['credit', 'seconds'] },
  meter: { id: 'tale/the-well/window', choices: ['shared', 'loop'], fallback: 'winder' },
  dyer: { id: 'tale/hum-street/fan', choices: ['bench', 'private'], fallback: 'tickets' },
  ward: { id: 'tale/four-towers/minute', choices: ['table', 'pad'] },
  seam: { id: 'tale/engine-row/gaps', choices: ['edge'] },
  kite: { id: 'tale/engine-row/gaps', choices: ['pair'] },
};
export const byStreet = (district: string): Counter[] =>
  (Object.keys(stops) as Counter[]).filter(id => stops[id].district === district);

export interface Delivery {
  piece: Piece; beside?: Branch; occurrence: number; key: string; seen: boolean; late: boolean;
}
export function delivery(visit: Visit, name: Counter): Delivery | undefined {
  const life = streetLife(visit), order = orders[name], cut = order.fallback && unlit(visit);
  const origin = cut ? 'event/blackout' : order.id, source = life.read(origin);
  if (!source) return;
  const tale = life.read(order.id);
  const fitted = tale?.result === 'won' ? order.choices.find(c => c === tale.choice) : undefined;
  const piece = cut ? order.fallback : fitted;
  if (!piece) return;
  const key = 'witness/' + origin + '/' + name, last = life.read(key), occurrence = source.occurrence;
  const seen = last?.occurrence === occurrence && last.result === 'won' && last.choice === piece;
  return { piece, beside: cut ? fitted : undefined, key, occurrence, seen, late: piece === 'table' && visit.city.clock.between(18, 2, visit.hour) };
}
