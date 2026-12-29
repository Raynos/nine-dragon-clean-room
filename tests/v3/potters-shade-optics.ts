import { Matrix4, Triangle, Vector3, type BufferGeometry } from 'three/webgpu';
import type { Vec } from '../../src/core/hook';
import { fulcrum, levers } from '../../src/districts/tile-post/potters-shade-balance';
import { Balance } from '../../src/districts/tile-post/potters-shade-hours';
import { Shape } from '../../src/look/parts/shape';
import { M } from '../../src/metrics';
import { shadeAt } from '../../src/things/potters-shade';
import { booth } from '../../src/things/stall';

// The collision boxes are unchanged. Sweep the actual cloth and frame
// triangles separately so a projecting post outside its box still counts.
export function nearTheEye(original: boolean) {
  const tri: Triangle[] = [], point = new Vector3(), nearest = new Vector3();
  const add = (g: BufferGeometry, mat: Matrix4) => {
    g.applyMatrix4(mat);
    const p = g.getAttribute('position'), i = g.index!.array;
    const v = (at: number) => new Vector3().fromBufferAttribute(p, i[at]!);
    for (let j = 0; j < i.length; j += 3) tri.push(new Triangle(v(j), v(j+1), v(j+2)));
    g.dispose();
  };
  for (const [no, x, z, turn] of [[163489, -.45, -139.46, 229.66], [163499, -2.98, -142.9, 346.46]] as const) {
    const seed = (no * 7 + (no >> 5)) % 3;
    const f = original ? booth(3.2, 2.6, 2.4, seed + 3, 0) :
      shadeAt({ kind: 'tent', no, x, y: 65.3, z, l: 3.4, w: 2.4, h: 2.6 })!.form(3.4, 2.4, seed, 0);
    const mat = new Matrix4().makeRotationY(turn * Math.PI / 180).setPosition(x, 65.3, z);
    if (original) mat.scale(new Vector3(3.4 / 3.2, 1, 1));
    for (const shape of [f.cloth, f.frame, f.goods]) if (shape) add(shape.build(), mat);
  }
  if (!original) {
    const s = new Shape();
    fulcrum(s, false);
    add(s.build(), new Matrix4());
    const balance = new Balance(), moving = levers(balance);
    for (const shut of [0, 1]) {
      balance.shut = shut;
      balance.angle = shut ? 0 : -.27;
      for (const part of moving) {
        const mat = new Matrix4();
        part.at(0, mat);
        add(part.shape.build(), mat);
      }
    }
  }
  return (eye: Vec) => {
    point.copy(eye);
    for (const face of tri) {
      face.closestPointToPoint(point, nearest);
      if (nearest.distanceToSquared(point) < M.lensRadius ** 2) {
        return nearest.toArray().map(n => n.toFixed(3)).join(',');
      }
    }
    return undefined;
  };
}
