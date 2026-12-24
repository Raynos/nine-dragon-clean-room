// The streets stay whole, part 1 of 3: streets-whole.ts
import * as THREE from 'three/webgpu';
import { it, vi } from 'vitest';
import { asked, whole } from './streets-whole';

vi.mock('../../src/look/pictures', () => ({ compressed: async () => new THREE.Texture(), pictureAt: async () => new THREE.Texture() }));
it.runIf(asked)('no street is cut by what stands in it where a man still fits through, part 1', () => whole(0, 3), 300_000);
