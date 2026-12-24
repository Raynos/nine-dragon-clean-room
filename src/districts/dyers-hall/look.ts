// The Dyers' Hall as the city calls it when he comes near: what the worker drew (shapes.ts), and steam over the vats.
import type * as THREE from 'three/webgpu';
import { bakeNoise } from '../../look/noise';
import { steamMesh } from '../../look/parts/steam';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { GREAT, VAT, VATS, Y } from './plan';
import { zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const { prints: _, ...drawn } = await shapesOf(card.id, { phone }), noise = bakeNoise(), over = [...VATS.map(([x, z]) => ({ at: [x, Y + VAT.high, z] as [number, number, number], high: 2.6, wide: 0.8, thick: 0.55 })), ...[[-2, -2], [2, 2], [2, -2], [-2, 2]].map(([x, z]) => ({ at: [GREAT.x + x!, Y + GREAT.high, GREAT.z + z!] as [number, number, number], high: 3.4, wide: 1.3, thick: 0.5 }))], { mesh, time } = steamMesh(phone ? over.slice(-6) : over, drawn.lamps ?? [], noise);
  mesh.name = 'steam over the vats'; return { ...drawn, things: [mesh], zone, draw: (dt) => { time.value += Math.min(dt, 0.1); }, end: () => { mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); noise.dispose(); } };
};
