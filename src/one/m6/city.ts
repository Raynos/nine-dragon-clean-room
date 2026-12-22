// What stands round Red Door in the drawn city, in the frame of this mission's block (city.json: middle, lengths, turn, colour, what it is, storeys).
// It is only looked at; nobody gets there. The near houses are finished with floors and windows, the far ones with their lit windows.
// The falling house has a cut of its own (house-city.json): what he sees on his way down, what that stands on, and the rock under it.
import * as THREE from 'three/webgpu';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import drawn from './city.json';
import fallen from './house-city.json';

type Row = [x: number, y: number, z: number, long: number, high: number, wide: number, turn: number, r: number, g: number, b: number, is: 'h' | 'c' | 'p' | 'm' | 'w' | 's', storeys: number, /** degrees that a sloping bar's end leans up */ tilt?: number];
const SCAN = { h: 'concrete-stained', c: 'concrete-dark', p: 'plaster-mossy', m: 'metal-flaking', w: 'wood-dark', s: 'paving-slabs' } as const;
const dice = (a: number, b: number): number => { const v = Math.sin(a * 91.17 + b * 47.71) * 43758.5453; return v - Math.floor(v); };
const CONCRETE: Paint = { scan: 'concrete-plain', grime: 0.8 }, LIT: Paint = { scan: 'plain', tint: [1, 0.66, 0.34], glow: 0.35 }, DARK: Paint = { scan: 'plain', tint: [0.03, 0.045, 0.05], wet: 0.6 }, UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

export function around(s: Shape, up = 0, rows = drawn as unknown as Row[]): void {
  for (const [n, [x, y, z, l, h, w, turn, r, g, b, is, storeys, tilt = 0]] of rows.entries()) {
    // (the drawing's colours are what is seen, the scans' tints are on top of a grey of about 0.4)
    const paint: Paint = { scan: SCAN[is], tint: [r * 2.4, g * 2.4, b * 2.4], grime: 0.7 }, hx = l / 2, hy = h / 2, hz = w / 2, far = Math.hypot(x, z), near = far < 60;
    s.at([x, y + up, z], turn, () => {
      s.box([-hx, -hy, -hz], [hx, hy, hz], paint, { skip: tilt ? '' : 'y' }); if (!storeys) return;
      // its windows are on the sides that look to the block; near by on both of them
      const to = new THREE.Vector3(-x, 0, -z).applyAxisAngle(UP, (-turn * Math.PI) / 180).normalize(), tall = h / storeys;
      for (const [k, much, half, deep] of [['z', to.z, hx, hz], ['x', to.x, hz, hx]] as const) {
        if (Math.abs(much) < (near ? 0.35 : 0.7)) continue; const side = Math.sign(much), face = side * deep, cols = Math.max(1, Math.floor((2 * half) / 2.6)), box = (a: number, c: number, y0: number, y1: number, out: number, p: Paint, skip = ''): void => { const f0 = Math.min(face, face + side * out), f1 = Math.max(face, face + side * out); if (k === 'z') s.box([a, y0, f0], [c, y1, f1], p, { skip }); else s.box([f0, y0, a], [f1, y1, c], p, { skip }); };
        for (let f = 0; f < storeys; f++) {
          const low = -hy + f * tall; if (near) box(-half - 0.12, half + 0.12, low - 0.09, low + 0.09, 0.35, CONCRETE);
          for (let i = 0; i < cols; i++) { const d = dice(n * 7 + i + (k === 'x' ? 3 : 0), f), at = -half + ((2 * half) / cols) * (i + 0.5); if (!near && d < 0.72) continue; box(at - 0.55, at + 0.55, low + tall * 0.3, low + tall * 0.78, 0.05, d > 0.78 ? LIT : DARK, k === 'z' ? 'xXyYz'.replace('z', side > 0 ? 'z' : 'Z') : 'zZyYx'.replace('x', side > 0 ? 'x' : 'X')); }
        }
      }
    }, tilt ? new THREE.Quaternion().setFromAxisAngle(Z, (tilt * Math.PI) / 180) : undefined);
  }
}

/** the neighbours of the falling house, and the cliff they are bolted to; not under `free`, where the place has its own ground */
export function neighbours(s: Shape, up: number, free: { x0: number; x1: number; z0: number; z1: number }): void {
  around(s, up, fallen.rows as unknown as Row[]); const { x0, z0, step, nx, nz, heights } = fallen.ground, ROCK: Paint = { scan: 'rock-dark', tint: [1.5, 1.3, 1.1], grime: 0.5 }, at = (i: number, j: number): V3 => [x0 + i * step, heights[i * nz + j] + up, z0 + j * step];
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nz - 1; j++) { const a = at(i, j + 1), b = at(i + 1, j + 1), c = at(i + 1, j), d = at(i, j); if (b[0] > free.x0 && a[0] < free.x1 && a[2] > free.z0 && c[2] < free.z1) continue; s.quad(a, b, c, d, ROCK, { u0: a[0], v0: a[2] }); }
}
