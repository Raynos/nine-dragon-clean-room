// Nobody of the city's bare floors stands or walks in the cloth, the crates or the boards that the stalls and tents really draw: their back cloths hang farther out than the boxes one bumps into
import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { folk } from '../../src/zone/folk/folk';
import { DrawnThings, FILE } from './drawn-things';

type At = { x: number; y: number; z: number };
/** m from the middle of a body to its shoulder; with its arms and its bag */ const BODY = 0.3, WIDE = 0.45;
/** every `by` m of a way */
const every = (along: readonly At[], by = 0.25): At[] => along.flatMap((a, i) => { const b = along[i + 1]; if (!b) return [a]; const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / by)); return Array.from({ length: n }, (_, k) => ({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n, z: a.z + (b.z - a.z) * k / n })); });

it('keeps everybody out of what the stalls, tents, crates, washing and signs draw', { skip: !existsSync(FILE) }, async () => {
  const things = await DrawnThings.of(), { stands, rounds = [] } = folk(), said: string[] = []; expect(things.count).toBeGreaterThan(5000); expect(stands.length).toBeGreaterThan(300);
  // (who buys at a stall, or keeps it, stands close to its counter; the arms are over it)
  const looks = (id: string, at: At): boolean => { const is = things.nearest(at), room = /-(buys\d+|keeps)$/.test(id) ? BODY : WIDE; if (is.m >= room) return true; said.push(`${id} at ${at.x.toFixed(2)}, ${at.y.toFixed(1)}, ${at.z.toFixed(2)} is ${is.m.toFixed(2)} m from ${is.kind} ${is.no}`); return false; };
  for (const s of stands) looks(s.id, s.at); for (const r of rounds) for (const p of every(r.along)) if (!looks(r.id, p)) break;
  expect(said).toEqual([]);
});
