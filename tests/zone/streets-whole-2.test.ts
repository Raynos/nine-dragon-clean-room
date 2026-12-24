// The streets stay whole, part 2 of 3: streets-whole.ts
import * as THREE from 'three/webgpu';
import { it, vi } from 'vitest';
import { asked, whole } from './streets-whole';

vi.mock('../../src/look/pictures', () => ({ compressed: async () => new THREE.Texture(), pictureAt: async () => new THREE.Texture() }));
it.runIf(asked)('no street is cut by what stands in it where a man still fits through, part 2', () => whole(1, 3), 300_000);
