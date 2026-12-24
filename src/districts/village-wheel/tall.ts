// The village's wheel with its legs, masts and stays: one sees it from all over the gorge, so it is in the look that is always there (src/zone/city/skyline.ts), and not in the street's own, which goes
// when he is 130 m away.
import type * as THREE from 'three/webgpu';
import { Shape } from '../../look/parts/shape';
import { holds } from './made';
import { turns } from './ride';
import { STANDS } from './where';

export interface Tall { shapes: Record<string, Shape>; movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[] }
/** null as long as it is shut: nobody shall see what he can't get to */
export function tall(open: boolean = STANDS): Tall | null { if (!open) return null; const s = new Shape(); holds(s); return { shapes: { 'village-wheel-frame': s }, movers: turns() }; }
