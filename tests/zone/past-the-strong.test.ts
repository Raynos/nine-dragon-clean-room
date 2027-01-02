// The main quest leads him along streets where gangs stand that are far above him, and there is no other way. Whoever only follows the arrow there isn't noticed by one of them: every second player was beaten
// on Goodnight Bridge in Supper, by a camp he had not asked for (24 December 2026). Gangs up to two levels above him are ordinary play; from three on they let him by until he strikes (`lets`).
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { CARDS, settle } from '../../src/zone/city/district';
import type { Camp, Ground } from '../../src/zone/grounds';
import { follows, spot } from './follows';

settle(() => true);
const camps = Object.values(import.meta.glob<{ zone?: Ground; zoneNow?: () => Ground }>('../../src/districts/*/zone.ts', { eager: true })).flatMap((m) => { const g = m.zoneNow?.() ?? m.zone; return g ? g.camps : []; }), FAR = 3;
const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), SQUARE = V(1, 250, 87), PATH = V(-175.6, 362.5, -154.2), TABLE = V(-179.4, 325, -66), RIDGE = V(175.7, 376.8, -155.4), GATE = V(-186.4, 400, -170.4);
/** does it come for him, standing there at that level? */
const comes = ({ box: { min, max }, walks, bands, lets = 0 }: Camp, p: Vec, level: number): boolean => {
  if (level <= lets || p.x < min.x || p.x > max.x || p.y < min.y || p.y > max.y || p.z < min.z || p.z > max.z) return false; if (!walks) return true; const { by, notices } = walks, l = by.x * by.x + by.z * by.z || 1;
  return bands.some((b) => b.some(({ at }) => { const k = Math.max(0, Math.min(1, ((p.x - at.x) * by.x + (p.z - at.z) * by.z) / l)); return Math.hypot(p.x - at.x - by.x * k, p.z - at.z - by.z * k) < notices; }));
};
it.each([['m2', 'to the station road', SQUARE, spot('station-road', 'travel')], ['m3', 'to the red door', SQUARE, spot('red-door', 'stop')], ['m4', 'back to the red door', spot('drowned-market', 'stop'), spot('red-door', 'stop')], ['m15', 'to the square', spot('hanging-village', 'stop'), SQUARE], ['m15', 'to the plank path', SQUARE, PATH], ['m16', 'from the table to the ridge', TABLE, RIDGE], ['m20', 'to the last street', SQUARE, GATE]] as [string, string, Vec, Vec][])('in %s, %s', async (id, _what, from, to) => {
  const level = JSON.parse(readFileSync(`story/quests/${id}.json`, 'utf8')).level as number, met = new Set<string>(); let on = 0, still = 0, last = from;
  await follows(from, to, to, (m) => Number(m.slice(1)) < Number(id.slice(1)), (p) => { on += Math.hypot(p.x - last.x, p.z - last.z); still = p.x === last.x && p.z === last.z ? still + 1 : 0; last = { ...p }; if (still > 80) throw new Error(`he stands at ${JSON.stringify(p)}`); for (const c of camps) if (c.level >= level + FAR && comes(c, p, level)) met.add(`${c.id}, level ${c.level}`); }).catch((e: Error) => { console.log(`${id}: ${e.message}`); });
  console.log(`${id}: ${on.toFixed(0)} m, ${camps.length} camps in ${CARDS.length} places`); expect(on).toBeGreaterThan(200); expect([...met]).toEqual([]);
}, 120_000);
/** the places the map has always warned a beginner of, and an errand leads him through: he goes from one stop to the next */
const STRONG = ['engine-row', 'four-towers', 'goodnight-bridge', 'mill-roofs', 'linen-walk', 'wheel-makers'];
const THROUGH = [['kite-roofs', 'goodnight-bridge'], ['goodnight-bridge', 'hanging-village'], ['hanging-village', 'engine-row'], ['goodnight-bridge', 'engine-row'], ['kite-roofs', 'four-towers'], ['cloud-gardens', 'four-towers'], /* (their bronze gates are shut before the story opens them: behind them, once they are open) */ ['four-towers', 'four-towers', 'north'], ['four-towers', 'white-wards', 'travel']] as [string, string, string?][];
it.each(THROUGH)('at level 1, from %s to %s', async (a, b, at = 'stop') => {
  const met = new Map<string, string>(); let on = 0, last = spot(a, 'stop'), end = '';
  await follows(last, spot(b, at), undefined, () => a === 'four-towers', (p) => { on += Math.hypot(p.x - last.x, p.z - last.z); last = { ...p }; for (const c of camps) if (STRONG.some((s) => c.id.startsWith(s)) && comes(c, p, 1) && !met.has(c.id)) met.set(c.id, `${c.id}, level ${c.level}, at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`); }).then((r) => { end = `${r.left.toFixed(1)} m left, by ${r.names.join(', ')}`; }).catch((e: Error) => { end = e.message; });
  console.log(`${a} to ${b}: ${on.toFixed(0)} m, ${end}, at ${last.x.toFixed(1)}, ${last.y.toFixed(1)}, ${last.z.toFixed(1)}`); expect([...met.values()]).toEqual([]);
}, 120_000);
