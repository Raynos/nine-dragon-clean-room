// Temple Street as the city calls it when he comes near (src/zone/city/district.ts): the whole hollow; the ledge north of it and the flat roof south are the plain city's still.
import * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import { Shape } from '../../look/parts/shape';
import type { Asked, Looks } from '../../zone/city/district';
import { Ash } from './ash';
import { Smoke } from './smoke';
import { coils } from './coils';
import { SOLID, hollow } from './hollow';
import { STANDS, candles, props } from './props';
import { shops } from './shops';
import { holds } from './rail';
import { AT, TURN } from './where';
import { zone } from './zone';

const RAD = Math.PI / 180, turned = (b: Solid): Solid => { const h = (TURN * RAD) / 2 + (b.rot ? Math.atan2(b.rot.y, b.rot.w) : 0), c = Math.cos(TURN * RAD), n = Math.sin(TURN * RAD); return { ...b, x: b.x * c + b.z * n, z: -b.x * n + b.z * c, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) } }; };
const pause = (): Promise<void> => new Promise((done) => { setTimeout(done, 16); });
export async function load(_: Asked): Promise<Looks> {
  const shapes: Record<string, Shape> = {}; for (const [name, part] of Object.entries({ hollow, shops, coils, candles })) { const s = new Shape(); s.at([0, 0, 0], TURN, () => part(s)); shapes[name] = s; await pause(); }
  const moves = [new Ash(), new Smoke()], all = new THREE.Group(); all.add(...moves.map((m) => m.mesh), await props());
  return { at: AT, zone, look: { shapes }, things: [all], begin: holds, lamps: Object.values(shapes).flatMap((s) => s.lamps), solids: [], ground: { solids: [...SOLID, ...STANDS].map(turned) }, draw: (dt, eye) => { for (const m of moves) m.draw(dt, eye); }, end: () => { for (const m of moves) m.dispose(); } };
}
