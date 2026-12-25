// The page opened in the middle of a scene (missions 3, 4, 6 and 14): a district that does not stand yet hears nothing of what the scene tells its doors and signs (`game.show`). So the scene
// waits for it, in the dark, and tells it then. Before that Kang's whole talk was spoken before a shut door (25 December 2026).
import { expect, test, vi } from 'vitest';
import { RED_DOOR } from '../../src/districts/red-door/doorway';
import { MARKS as WARDS } from '../../src/one/m14/ring';
import { parts as door } from '../../src/one/stories/city/the-door';
import { parts as arm } from '../../src/one/stories/city/left-arm';
import { parts as cut } from '../../src/one/stories/city/one-more-cut';
import { parts as show } from '../../src/one/stories/city/the-show';
import type * as Now from '../../src/zone/city/now';
import type { Tools } from '../../src/zone/stories/story';

interface P { x: number; y: number; z: number }
const place = vi.hoisted(() => ({ asked: [] as { x: number; y: number; z: number }[], comes: (): void => {} }));
vi.mock('../../src/zone/city/now', async (all) => ({ ...await all<typeof Now>(), comesTo: (at: P) => { place.asked.push(at); return new Promise<void>((yes) => { place.comes = yes; }); } }));
vi.mock('../../src/one/m3/folk', async (all) => ({ ...await all<object>(), street: async () => ({ stop() {}, gone() {} }) }));
const breath = (): Promise<void> => new Promise((ok) => { setTimeout(ok, 5); });

/** a stage that says yes to everything, and writes down what the scene does there */
function stage(did: string[]): { t: Tools; it: never } {
  const yes: never = new Proxy(function () {}, { get: (_, k) => (k === 'then' ? undefined : k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : yes), apply: () => yes, set: () => true }) as never;
  const game = new Proxy({}, { get: (_, k) => (k === 'show' ? (name: string, how: string) => { did.push(`${name} ${how}`); return true; } : yes) }), at = { game, tells: () => () => { did.push('begins'); return Promise.resolve({ tick: () => 'on', stop() {} }); } };
  const it = new Proxy({ city: game, terrace: game, ring: game, door: at, made: Promise.resolve(), open: { visible: false }, rooms: Object.assign([], { now: null }), house: { room: { on: false } }, store: { room: { on: false } }, room: { on: false }, tries: 0, lost: null } as Record<string, unknown>, { get: (o, k) => (k in o ? o[k as string] : yes), set: () => true });
  return { t: { scene() {}, o: { game, visit: yes } } as unknown as Tools, it: it as never };
}
for (const [mission, id, at, list] of [['m3', 'uniform', RED_DOOR.at, door], ['m4', 'favour', RED_DOOR.at, (t: Tools, it: never) => show(t, it, true)], ['m6', 'supper', RED_DOOR.at, cut], ['m14', 'round', WARDS.dark!.at, arm]] as const)
  test(`${mission}, ${id}: nothing is told and nothing begins before its district stands`, async () => {
    place.asked.length = 0; const did: string[] = [], { t, it } = stage(did), part = list(t, it).find((p) => p.id === id)!; expect(part).toBeDefined();
    const comes = Promise.resolve(part.start(true)).catch(() => { /* (this stage has not all that the scene itself needs: here only the order is asked) */ }); await breath(); await breath();
    expect(place.asked[0]).toEqual(at); expect(did).toEqual([]); place.comes(); await comes; expect(did.length).toBeGreaterThan(0);
  });
