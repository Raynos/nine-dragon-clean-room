// Where a side story is to be had, for the quest log and the map of the city, before anything of it is loaded: its file lies in its district's folder. (Its own word for the place stands on no chart.)
import { SHEETS } from '../../mmo/hud/city-map';
import type { Vec } from '../../core/hook';
import { CARDS } from '../city/district';

const files = Object.keys(import.meta.glob('../../one/stories/*/*.ts')).map((p) => p.split('/').slice(-2) as [string, string]);
const beyond = (v: number, a: number, b: number): number => Math.max(a - v, 0, v - b);
/** the district with a chart of its own whose ground is nearest to that spot */
export function nearest(at: Vec): string | null {
  let best: string | null = null, least = Infinity; for (const { id, box: { min, max } } of CARDS) { if (!SHEETS[id]) continue; const d = Math.hypot(beyond(at.x, min.x, max.x), beyond(at.y, min.y, max.y), beyond(at.z, min.z, max.z)); if (d < least) [best, least] = [id, d]; } return best;
}
/** The district (its folder) that a side story lies in; null: it goes through the whole city, or nobody knows it */
export function lies(quest: string): string | null {
  const id = files.find(([, f]) => f === `${quest}.ts`)?.[0]; if (!id || id === 'city') return null; if (SHEETS[id]) return id;
  // (a part of a district, or a lane between two of them)
  const c = CARDS.find((q) => q.id === id), of = c?.partOf ?? c?.onMap; if (of && SHEETS[of]) return of; return c ? nearest({ x: (c.box.min.x + c.box.max.x) / 2, y: (c.box.min.y + c.box.max.y) / 2, z: (c.box.min.z + c.box.max.z) / 2 }) : null;
}
