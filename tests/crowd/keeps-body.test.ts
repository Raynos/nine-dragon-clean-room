// Nobody turns into somebody else before one's eyes: who is near and in the picture keeps the body they have.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { CrowdView, type Live } from '../../src/crowd/view';
import { nightDye, nightRoster } from '../../src/crowd/wardrobe';
import { lookOf } from '../../src/town/looks';

const somebody = (id: string, x: number, z: number): Live => ({ who: { id, role: 'watcher', voice: 'shop', seed: 7, pace: 0, stops: [], walks: [] }, pos: { x, y: 0, z }, vel: { x: 0, y: 0, z: 0 }, facing: 0, doing: 'stand', look: null, far: 0, idle: true, act: null, job: null }) as unknown as Live;
const eye = { x: 0, y: 1.6, z: 0 };

const crowd = async (bodies: number): Promise<{ draws: (...all: Live[]) => void; turns: (z: number) => void; who: () => (string | null)[] }> => {
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 900), turns = (z: number): void => { camera.position.set(0, 1.6, 0); camera.lookAt(0, 1.6, z); camera.updateMatrixWorld(); }; turns(1);
  const same = nightRoster(24).filter((o) => o.look === lookOf('shop'))[0]!, view = new CrowdView(new THREE.Scene(), camera, { bodies, roster: Array.from({ length: bodies }, () => same), most: 8, dye: nightDye, night: true }); await view.make();
  let t = 0; return { turns, draws: (...all) => { for (let i = 0; i < 3; i++) view.draw(1 / 60, (t += 1 / 60), eye, all); }, who: () => (view as unknown as { pool: { who: string | null }[] }).pool.map((b) => b.who).sort() };
};

it('leaves whoever stands near and in the picture their body when somebody else comes nearer', async () => {
  const { draws, who } = await crowd(1), buyer = somebody('buyer', 0, 8), comes = somebody('comes', 0.5, 2);
  draws(buyer); expect(who()).toEqual(['buyer']); draws(buyer, comes); expect(who()).toEqual(['buyer']);
  draws(comes); expect(who()).toEqual(['comes']); /* (as soon as the other is gone) */
}, 60000);

it('takes it from whoever is behind the lens, and from whoever is far off', async () => {
  const behind = await crowd(1), a = somebody('a', 0, -4), b = somebody('b', 0, 3); behind.turns(-1); behind.draws(a); expect(behind.who()).toEqual(['a']); behind.turns(1); behind.draws(a, b); expect(behind.who()).toEqual(['b']);
  const { draws, who } = await crowd(2), near = somebody('near', 0, 9), far = somebody('far', 1, 22), comes = somebody('comes', 0.5, 2);
  draws(near, far); expect(who()).toEqual(['far', 'near']); draws(near, far, comes); expect(who()).toEqual(['comes', 'near']);
}, 60000);
