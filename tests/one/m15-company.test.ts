// The crowds of mission 15: made ahead, let go when they have no part any more, and made anew for whoever asks again.
import * as THREE from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import type { Game } from '../../pages/one/types';
import type { Standing } from '../../src/one/standing';

const made: { stopped: number }[] = [];
vi.mock('../../src/one/standing', () => ({ Standing: class { stopped = 0; st = {}; constructor() { made.push(this); } stop(): void { this.stopped++; } } }));
let ready: (() => void)[] = []; vi.mock('../../src/yard/parts', () => ({ partsOf: () => new Promise<void>((yes) => { ready.push(yes); }) }));
const { company } = await import('../../src/one/m15/company');
const game = (): Game => ({ scene: new THREE.Scene(), camera: null, extras: new Set() }) as unknown as Game;
const three = () => company((put) => [0, 1, 2].map((x) => put({} as never, { x, z: 0, facing: 0 })));
const heads = async (): Promise<void> => { for (const yes of ready.splice(0)) yes(); for (let i = 0; i < 20; i++) await Promise.resolve(); };

test('they go once, leave the game, and come anew when asked for', async () => {
  made.length = 0; const g = game(), c = three(), first = c(g); expect(g.extras.size).toBe(3); expect(c(g)).toBe(first);
  await c.goes(g); expect(g.extras.size).toBe(0); expect(made.map((s) => s.stopped)).toEqual([1, 1, 1]);
  await c.goes(g); expect(made.map((s) => s.stopped)).toEqual([1, 1, 1]);
  const again: Standing[] = c(g); expect(again).not.toBe(first); expect(made.length).toBe(6); expect(g.extras.size).toBe(3);
});
test('sent away while they are being made, nobody comes after all', async () => {
  made.length = 0; ready = []; const g = game(), c = three(), on = c.ahead(g); await c.goes(g); await heads(); await on; expect(g.extras.size).toBe(0); expect(made.every((s) => s.stopped === 1)).toBe(true);
});
test('and asked for again meanwhile, each comes once', async () => {
  made.length = 0; ready = []; const g = game(), c = three(), on = c.ahead(g); await c.goes(g); const second = c.ahead(g); await heads(); await on; await second; expect(g.extras.size).toBe(3); expect(made.filter((s) => !s.stopped).length).toBe(3);
});
