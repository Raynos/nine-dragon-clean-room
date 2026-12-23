// The canopy of parachute silk under which the rare of these roofs flies (six.ts): eight gores on lines to a harness at his shoulders. Every catch tears some
// of them away; shut, it hangs together in a long rag over him. One mesh of silk and one of lines.
import * as THREE from 'three/webgpu';
import { positionLocal } from 'three/tsl';
import { sin, uniform, uv, vec3 } from '../../look/tsl';
import type { SixOClock } from './six';

/** m: from its middle to its hem, how deep it is, how high over his shoulders the hem hangs */
export const SILK = { r: 2.1, deep: 1.15, lines: 2.5, gores: 8, shoulders: 1.42 } as const;
/** which gores are gone after so many catches */
const TORN: readonly (readonly number[])[] = [[], [2, 3], [2, 3, 6], [1, 2, 3, 6]];
const RINGS = 6, ACROSS = 4, CREAM = new THREE.Color(0xeee3c8), RED = new THREE.Color(0xb23422);
/** a point of the canopy: `a` round it, `k` from the top (0) to the hem (1). Each gore bellies out between its seams */
const on = (a: number, k: number, belly: number): readonly [number, number, number] => { const r = Math.sin(k * 1.42) / Math.sin(1.42) * SILK.r * (1 + belly * .05 * k); return [Math.cos(a) * r, (Math.cos(k * 1.42) - Math.cos(1.42)) / (1 - Math.cos(1.42)) * SILK.deep + belly * .1 * k, Math.sin(a) * r]; };
export function canopy(torn: number): { silk: THREE.BufferGeometry; lines: THREE.BufferGeometry } {
  const v: number[] = [], c: number[] = [], u: number[] = [], l: number[] = [], gone = TORN[Math.min(torn, TORN.length - 1)]!, step = Math.PI * 2 / SILK.gores;
  for (let g = 0; g < SILK.gores; g++) {
    if (!gone.includes(g)) for (let i = 0; i < RINGS; i++) for (let j = 0; j < ACROSS; j++) {
      const p = (di: number, dj: number): void => { const w = (j + dj) / ACROSS, k = (i + di) / RINGS; v.push(...on((g + w) * step, k, Math.sin(w * Math.PI))); u.push(w, k); const by = g % 2 ? CREAM : RED, seam = w < .01 || w > .99 ? .72 : 1; c.push(by.r * seam, by.g * seam, by.b * seam); };
      p(0, 0); p(0, 1); p(1, 1); p(0, 0); p(1, 1); p(1, 0);
    }
    if (gone.includes(g) && gone.includes((g + SILK.gores - 1) % SILK.gores)) continue; /* a line down each seam that still holds silk, as a thin blade of three sides */
    const [x, y, z] = on(g * step, 1, 0), side = x > 0 ? .19 : -.19, end = [side, -SILK.lines, 0] as const; for (const [dx, dz] of [[.012, 0], [-.006, .01], [-.006, -.01]] as const) { const [ex, ez] = dx > 0 ? [-.006, .01] : dz > 0 ? [-.006, -.01] : [.012, 0]; l.push(x + dx, y, z + dz, x + ex, y, z + ez, end[0] + ex, end[1], end[2] + ez, x + dx, y, z + dz, end[0] + ex, end[1], end[2] + ez, end[0] + dx, end[1], end[2] + dz); }
  }
  const silk = new THREE.BufferGeometry(), lines = new THREE.BufferGeometry(); silk.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); silk.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); silk.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); silk.computeVertexNormals(); lines.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); lines.computeVertexNormals(); return { silk, lines };
}
export interface Silk { group: THREE.Group; draw(dt: number, who: { six: SixOClock; pos: { x: number; y: number; z: number }; facing: number } | null): void; end(): void }
export function silk(): Silk {
  const group = new THREE.Group(), t = uniform(0), shapes = TORN.map((_, i) => canopy(i)), cloth = new THREE.MeshStandardNodeMaterial({ roughness: .55, side: THREE.DoubleSide, vertexColors: true, emissive: 0x5a3a20 }), cord = new THREE.MeshStandardNodeMaterial({ color: 0xcdbf9f, roughness: .8 }); group.name = 'a canopy of parachute silk'; group.visible = false;
  // (the hem flutters, the top hardly)
  cloth.positionNode = positionLocal.add(vec3(0, sin(t.mul(11).add(positionLocal.x.mul(4)).add(positionLocal.z.mul(5))).mul(uv().y.mul(uv().y)).mul(.055), 0)); const dome = new THREE.Mesh(shapes[0]!.silk, cloth), lines = new THREE.Mesh(shapes[0]!.lines, cord); dome.castShadow = true; group.add(dome, lines);
  // (against the evening sky he was a dark speck: a paper lantern swings at his belt, and the silk over him has its light)
  const paper = new THREE.MeshStandardNodeMaterial({ color: 0xff9a4a, emissive: 0xff8a36, emissiveIntensity: 2.6, roughness: .9 }), lantern = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 8).scale(1, 1.2, 1), paper); lantern.position.set(.3, -SILK.lines - .62, .22); group.add(lantern);
  return {
    group,
    draw(dt, who) {
      t.value += dt; group.visible = !!who && who.six.canopy > .03 && who.six.phase !== 'stands'; if (!who || !group.visible) return; const { six, pos } = who, open = six.canopy, wide = .1 + .9 * open, s = shapes[Math.min(six.caught, shapes.length - 1)]!; if (dome.geometry !== s.silk) { dome.geometry = s.silk; lines.geometry = s.lines; }
      group.position.set(pos.x, pos.y + SILK.shoulders + SILK.lines, pos.z); group.rotation.set(Math.sin(t.value * 1.3) * .05, who.facing, Math.sin(t.value * .9) * .07); group.scale.set(wide, 1.25 - .25 * open, wide); lantern.scale.set(1 / wide, 1, 1 / wide); lantern.position.x = .3 / wide; lantern.position.z = .22 / wide;
    },
    end() { for (const s of shapes) { s.silk.dispose(); s.lines.dispose(); } cloth.dispose(); cord.dispose(); lantern.geometry.dispose(); paper.dispose(); },
  };
}
