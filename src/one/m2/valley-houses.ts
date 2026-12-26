// What one sees from the top of the wall, in the tower kit's own fronts (valley-bake.ts): three draws, for the streets where the power is gone have no lamp,
// and the New Tower has one in nearly every window.
import type * as THREE from 'three/webgpu';
import { behind } from '../../look/towers/behind';
import bin from './valley/towers.bin?url';
import list from './valley/towers.json';

/** Empty where nobody looks: then the plain valley stands there (valley.ts) */
export const valleyHouses = (clock: number): Promise<THREE.Object3D[]> => behind(bin, list, { town: [0.55, 0.8], dark: [0, 0], tower: [6, 1] }, clock, 1, false);
