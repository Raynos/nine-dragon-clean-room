// What Kang has in his hands (src/one/m3/folk.ts): an iron bar stood in the air between two open palms while he asked "May I, sir?".
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { Folk, type Held } from '../../src/one/m3/folk';

type Game = ConstructorParameters<typeof Folk>[0];

const place = (): { folk: Folk; scene: THREE.Scene } => {
  const scene = new THREE.Scene(), game = { id: 'door', scene, extras: new Set(), hero: { pos: { x: 0.5, y: 0, z: 1 } }, line: null, light: {}, camera: new THREE.PerspectiveCamera(), fight: { fighting: false } } as unknown as Game;
  return { folk: new Folk(game, () => 0), scene };
};
/** he holds that, and has stood there for a second */
const holds = (folk: Folk, what: Held | null, hand: 'gripR' | 'gripL' = 'gripR'): void => { folk.holds('kang', what, hand); const s = folk.put('kang', 0, 0, 0); s.looks = null; for (let i = 0; i < 60; i++) s.draw(1 / 60); };

describe('Kang', () => {
  it('has a fist round his bar and round an umbrella, and none round a ticket', () => {
    const { folk } = place(), shut = (hand: 'L' | 'R'): boolean => folk.get('kang').body.anim.S.shuts[hand];
    holds(folk, 'bar'); expect(shut('R')).toBe(true); holds(folk, 'umbrella'); expect(shut('R')).toBe(true);
    holds(folk, null); expect(shut('R')).toBe(false); holds(folk, 'ticket', 'gripL'); expect(shut('L')).toBe(false);
  });

  it('has one thing in a hand, also when he is handed it before he is made', () => {
    const { folk } = place(); folk.holds('kang', 'umbrella'); expect(folk.get('kang').body.sockets.gripR.children.length).toBe(1);
  });

  it('leans it against the wall while he wants both hands, and takes it up again', () => {
    const { folk, scene } = place(), { gripR } = folk.get('kang').body.sockets, had = scene.children.length; expect(gripR.children.length).toBe(1);
    folk.leans({ x: -1.5, z: 0.34, back: 0.27 }); expect(gripR.children.length).toBe(0); expect(scene.children.length).toBe(had + 1);
    const box = new THREE.Box3().setFromObject(scene.children[had]!); expect(box.min.y).toBeGreaterThan(-0.03); expect(box.min.y).toBeLessThan(0.02); expect(box.min.z).toBeGreaterThan(0.02); expect(box.min.z).toBeLessThan(0.12); expect(box.max.y).toBeGreaterThan(1);
    folk.leans(null); expect(gripR.children.length).toBe(1); expect(scene.children.length).toBe(had);
    folk.leans({ x: 0, z: 0.3, back: 0.2 }); folk.talks(null); expect(gripR.children.length, 'a talk broken off').toBe(1);
    folk.leans({ x: 0, z: 0.3, back: 0.2 }); folk.stop(); expect(scene.children.some((o) => o.type === 'Group' && o.position.z === 0.3)).toBe(false);
  });
});
