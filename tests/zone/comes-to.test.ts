import { afterEach, expect, it } from 'vitest';
import { cityIs, comesTo } from '../../src/zone/city/now';

afterEach(() => { cityIs(null); });
/** a city whose two halves end when they are told to */
const city = () => {
  const log: string[] = [], ends: Record<string, (() => void)[]> = { ground: [], district: [] }, half = (what: string) => () => { log.push(what); return new Promise<void>((r) => { ends[what]!.push(r); }); };
  cityIs({ round: half('ground') } as never, { where: () => null, round: half('district'), stands: () => true, phone: false, indoors() {}, power: () => false } as never); return { log, end: (what: string) => ends[what]!.shift()!() };
};
const soon = (): Promise<void> => new Promise((r) => { setTimeout(r); });

it('waits for the ground and the district side by side, the district asked first, and looks at the ground once more', async () => {
  const c = city(); let there = false; const p = comesTo({ x: 0, y: 0, z: 0 }).then(() => { there = true; }); expect(c.log).toEqual(['district', 'ground']);
  c.end('ground'); await soon(); expect(there).toBe(false); expect(c.log.length).toBe(2); c.end('district'); await soon(); expect(c.log).toEqual(['district', 'ground', 'ground']); expect(there).toBe(false); c.end('ground'); await p; expect(there).toBe(true);
});
it('is there at once where there is no city', async () => { cityIs(null); await comesTo({ x: 0, y: 0, z: 0 }); });
