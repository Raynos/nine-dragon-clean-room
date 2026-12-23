// What of Temple Street is drawn and solid: a worker draws it while he is still somewhere else (src/zone/city/shapes.ts). The set's props, ash and smoke are in look.ts.
import type { Solid } from '../../core/place';
import { Shape } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { coils } from './coils';
import { SOLID, hollow } from './hollow';
import { shops } from './shops';
import { STANDS, candles } from './stands';
import { TURN } from './where';

const RAD = Math.PI / 180, turned = (b: Solid): Solid => { const h = (TURN * RAD) / 2 + (b.rot ? Math.atan2(b.rot.y, b.rot.w) : 0), c = Math.cos(TURN * RAD), n = Math.sin(TURN * RAD); return { ...b, x: b.x * c + b.z * n, z: -b.x * n + b.z * c, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) } }; };
export const shapes: Shapes = () => {
  const all: Record<string, Shape> = {}; for (const [name, part] of Object.entries({ hollow, shops, coils, candles })) { const s = (all[name] = new Shape()); s.at([0, 0, 0], TURN, () => part(s)); }
  return { look: { shapes: all }, lamps: Object.values(all).flatMap((s) => s.lamps), solids: [], prints: [], ground: { solids: [...SOLID, ...STANDS].map(turned) } };
};
