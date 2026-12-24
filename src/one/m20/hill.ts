// Mission 20: what the beats turn off when the city switches off. In the city that is the city itself (city.ts): `lit` is all of it, `lit.gone.value` 0 all lit and
// 1 all dark; `towers` are the four that stay lit, one after another.
import type * as THREE from 'three/webgpu';
import type { Lit } from '../roof/lit';

export interface Hill { lit: Lit; towers: Lit[]; things: THREE.Object3D[] }
