// A story's people far off are drawn by the street's crowd on a phone (src/one/afar.ts)
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { REACH } from '../../src/crowd/view';
import { Afar, asLive, drawsAfar, LIMIT } from '../../src/one/afar';
import type { Standing } from '../../src/one/standing';

const ROLE = { seed: 7, params: { sex: 1, age: 58, height: 1.58 }, outfit: { coat: { col: [.1, .2, .3], trim: [.4, .5, .6] }, trousers: [.7, .8, .9] } } as unknown as Parameters<typeof asLive>[1];
const set = (phone = true): { game: { light: { film: boolean }; line: string | null; scene: object; camera: THREE.PerspectiveCamera }; afar: Afar; s: Standing } => {
  const camera = new THREE.PerspectiveCamera(74, 390 / 844, .1, 900); camera.updateMatrixWorld(true); const game = { scene: {}, camera, light: { film: false }, line: null as string | null };
  return { game, afar: new Afar(game as unknown as Game, phone), s: { pos: { x: 0, y: 0, z: -50 }, facing: 1, walking: false, st: { mode: 'sit', seat: .44, vel: { x: 0, y: 0, z: 0 } }, body: { group: { visible: true } } } as unknown as Standing };
};
const takes = (o: ReturnType<typeof set>, n = 3): boolean => { let is = false; for (let i = 0; i < n; i++) is = o.afar.takes('x', o.s, ROLE); return is; };

it('gives him to the crowd, and draws him both ways until it has him', () => {
  const o = set(), crowd = drawsAfar(o.game.scene); expect(takes(o, 2)).toBe(false); expect([...crowd.now()]).toHaveLength(1); expect(o.s.body.group.visible).toBe(true);
  expect(takes(o, 1)).toBe(true); expect(o.s.body.group.visible).toBe(false); expect([...crowd.now()][0]).toMatchObject({ pos: { z: -50 }, facing: 1, job: 'sit', seat: .44, wears: { coat: [.1, .2, .3], legs: [.7, .8, .9] } });
});
it('has his own body back as he comes near, in a film and in a talk', () => {
  for (const near of [(o: ReturnType<typeof set>) => { o.s.pos.z = -8; }, (o: ReturnType<typeof set>) => { o.game.light.film = true; }, (o: ReturnType<typeof set>) => { o.game.line = 'a'; }]) {
    const o = set(), crowd = drawsAfar(o.game.scene); expect(takes(o)).toBe(true); near(o); expect(takes(o, 1)).toBe(false); expect(o.s.body.group.visible).toBe(true); expect([...crowd.now()]).toHaveLength(0);
  }
});
it('keeps his own body on a computer, near by, and where nobody draws a crowd', () => {
  const pc = set(false); drawsAfar(pc.game.scene); expect(takes(pc)).toBe(false); expect(takes(set())).toBe(false);
  const gone = set(), crowd = drawsAfar(gone.game.scene); expect(takes(gone)).toBe(true); crowd.end(); expect(takes(gone, 1)).toBe(false); expect(gone.s.body.group.visible).toBe(true);
});
it('has the crowd\'s own limit', () => { expect(LIMIT).toBe(REACH); });
it('knows an old woman and a child from their measures', () => {
  expect(asLive('a', ROLE).who).toMatchObject({ voice: 'bun', id: 'afar/a' }); expect(asLive('b', { ...ROLE, params: { height: 1.1 } }).who.kind).toBe('child');
});
