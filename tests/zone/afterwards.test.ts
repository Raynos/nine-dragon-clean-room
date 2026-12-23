// What is different where a camp has been beaten, until they are back.
import { expect, it } from 'vitest';
import type { Ground } from '../../src/zone/grounds';
import { type After, Seen } from '../../src/zone/open/afterwards';
import type { Zone } from '../../src/zone/open';

const files = import.meta.glob<readonly After[]>('../../src/districts/*/after.json', { eager: true, import: 'default' }), zones = import.meta.glob<{ zone?: Ground }>('../../src/districts/*/zone.ts', { eager: true });
it('shows it once when they are beaten and once when they are back, and asks again while the place is not there yet', () => {
  let back = 0, there = false; const told: string[] = [], o = { game: { show: (n: string, how: string) => { if (there) told.push(`${n} ${how}`); return there; } }, visit: { city: { campBack: () => back } } } as unknown as Zone;
  const s = new Seen(o, [{ place: 'a', camp: 'a.b', respawn: 60, thing: 'tap', beaten: 'open', full: 'locked' }]), run = (): void => { for (let i = 0; i < 120; i++) s.tick(1 / 60); };
  run(); expect(told).toEqual([]); there = true; run(); expect(told).toEqual(['tap locked']); back = 40; run(); expect(told).toEqual(['tap locked', 'tap open']); back = 0; run(); expect(told).toEqual(['tap locked', 'tap open', 'tap locked']);
});
it('names camps that there are, with their own time', () => {
  for (const [file, all] of Object.entries(files)) { const camps = zones[file.replace('after.json', 'zone.ts')]?.zone?.camps ?? []; for (const a of all) { const c = camps.find((x) => x.id === a.camp); if (camps.length) expect(c?.respawn, a.camp).toBe(a.respawn); } }
});
