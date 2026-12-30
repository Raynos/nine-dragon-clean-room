// Cable service walks at the turn above the gorge. The inside edge
// faces the cars. The ten jump from its yellow paint.
import type { Vec } from '../../core/hook';
import type { BoxCol, Physics } from '../../core/physics';
import { Shape } from '../../look/parts/shape';
import { PYLON } from '../../move/cars';
import { PAINTS, plain, type CableLook } from '../../rides/cable-look';

export function walks(look: CableLook, phys: Physics, at: Vec) {
  const s = new Shape(), solids: BoxCol[] = [];
  const { iron, bright, rib, red, dark } = PAINTS;
  const stripe = plain(.69, .38, .038, { grime: .64 });
  const bulb = plain(.95, .17, .026, { glow: .85 });
  const { edge } = PYLON, width = 1.06, outer = edge + width;
  const a = -7.5, b = 12.5;
  for (const side of [-1, 1]) {
    const x = side * (edge + width * .5), lip = side * edge, post = side * (outer - .05);
    const slab = (x: number, y: number, hx: number, hy: number) => {
      solids.push({ x: at.x + x, y: at.y + y, z: at.z + (a + b) / 2, hx, hy, hz: (b - a) / 2, floor: 'metal' });
    };
    slab(x, -.09, width / 2, .09);
    slab(post, .56, .05, .56);
    s.box([x - width / 2, -.18, a], [x + width / 2, 0, b], iron, { top: PAINTS.deck });
    s.box([lip - .03, -.18, a], [lip + .03, .004, b], dark);
    s.box([post - .06, -.35, a], [post + .06, .09, b], rib);
    for (const y of [.58, 1.1]) s.tube([[post, y, a], [post, y, b]], .031, y < 1 ? iron : red, 6);
    for (let z = a; z < b; z += 1) {
      s.box([lip - .034, -.147, z], [lip + .034, .009, z + .54], stripe);
    }
    for (let z = a; z <= b; z += 2.5) {
      const high = (z - a) % 5 === 0;
      s.box([post - .051, -.29, z - .058], [post + .051, high ? 2.5 : 1.1, z + .058], iron);
      s.box([x - .58, -.245, z - .06], [x + .58, -.182, z + .06], rib);
      s.box([post - .073, .08, z - .092], [post + .073, .28, z + .092], red);
      if (!high) continue;
      s.tube([[post, 1.68, z], [post - side * .81, 2.36, z]], .06, rib, 4);
      s.box([lip - .044, -.24, z - .086], [lip + .044, -.189, z + .086], bright);
      s.box([lip - .036, -.285, z - .055], [lip + .036, -.24, z + .055], bulb);
    }
  }
  // Cantilever out from the west side. The truss at z=22 and roof
  // at z=38 in the gorge stand at 221.6 and 216.4 m respectively.
  const mast = -5.1;
  for (const [z, down] of [[-6, 36.3], [10, 41.5]] as const) {
    const tip = 6.55;
    solids.push({ x: at.x + mast, y: at.y + (tip - down) / 2, z: at.z + z, hx: .27, hy: (tip + down) / 2, hz: .25, floor: 'metal' });
    for (const x of [mast - .21, mast + .21]) s.box([x - .06, -down, z - .24], [x + .06, tip, z + .24], iron);
    const bays = Math.ceil((down + tip) / 2.3);
    const brace = (i: number): [number, number, number] => [mast + (i % 2 ? .21 : -.21), tip - (down + tip) * i / bays, z];
    for (let i = 0; i < bays; i++) s.tube([brace(i), brace(i + 1)], .07, rib, 4);
    s.box([mast - .38, -down - .12, z - .45], [mast + .38, -down + .35, z + .45], rib);
    s.box([mast - .28, 2.36, z - .11], [outer + .16, 2.56, z + .11], iron);
    s.box([mast - .29, tip - .22, z - .25], [mast + .29, tip, z + .25], red);
    for (const x of [-outer, outer]) {
      s.tube([[mast, tip - .16, z], [x, 2.46, z]], .052, bright, 5);
      s.box([x - .06, -.28, z - .071], [x + .06, 2.5, z + .071], iron);
    }
  }
  for (const x of [-outer, outer]) s.box([x - .08, 2.36, a], [x + .08, 2.5, b], iron);
  for (let z = a; z <= b; z += 5) s.box([-outer, 2.36, z - .08], [outer, 2.55, z + .08], iron);
  const body = phys.addStatic(solids), mesh = look.mesh(s);
  mesh.name = 'Cable service walks';
  mesh.position.set(at.x, at.y, at.z);
  return { mesh, remove: () => phys.removeBody(body) };
}
