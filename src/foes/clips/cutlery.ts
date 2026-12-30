// The things the other passengers have handed over before Tao gets
// to the door. Each tool is made upright, with the point at the origin.
// The lip of the pail is 242 mm above the floor inside it.
import * as THREE from 'three/webgpu';

type Part = THREE.BufferGeometry;
export interface Tool {
  /** Distance out to the heel on the bottom of the pail. */
  foot: number;
  /** Radial bearing, inclination at the lip, and shape in the two batches. */
  yaw: number; lean: number;
  iron: Part[];
  wood: Part[];
}

export function patina(g: Part, red = 1, green = red, blue = red, rubbed = 0): Part {
  const p = g.attributes.position, tint = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    // Long marks run along old grips. The outermost arc of a
    // scissor bow goes bright where it is rubbed by the fingers.
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const grain = .18 * Math.sin(x * 1790 + y * 14 + 1220 * z) + .08 * Math.cos(x * 791 + z * 315);
    const gain = 1 + grain + rubbed * Math.max(0, Math.sin(1400 * z - y * 26));
    tint[i * 3] = red * gain; tint[i * 3 + 1] = green * gain; tint[i * 3 + 2] = blue * gain;
  }
  g.setAttribute('color', new THREE.BufferAttribute(tint, 3));
  return g;
}

function knife(large: boolean): Tool {
  const foot = large ? .054 : .043;
  const iron: Part[] = [], wood: Part[] = [];
  const heel = large ? .219 : .203, w = large ? .014 : .011;
  const grip = [[1.06, 0], [1.07, .006], [.94, .022], [1, .068],
    [1.12, .10], [1.18, .111], [1.05, .117], [0, .118]];
  const lathe = new THREE.LatheGeometry(grip.map(([r, y]) => new THREE.Vector2(r * w, y + heel)), 14);
  lathe.scale(1, 1, large ? .78 : .7);
  wood.push(large ? patina(lathe, .75, .51, .4) : patina(lathe, 1.6, 1.58, 1.3));
  iron.push(patina(new THREE.CylinderGeometry(w * 1.08, w, .012, 12).scale(1, 1, .79).translate(0, heel, 0), .88, .73, .49));
  for (const at of [.028, .089]) {
    const pin = new THREE.CylinderGeometry(.0025, .0025, w * (large ? 1.68 : 1.54), 8);
    iron.push(patina(pin.rotateX(Math.PI / 2).translate(0, heel + at, 0), .92));
  }
  // The fine blade comes to a point. Leave a square heel on the
  // cleaver. Both keep their cutting edge down inside the pail.
  const blade = new THREE.BoxGeometry(large ? .055 : .029, heel, .0035);
  const p = blade.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), high = p.getY(i) > 0;
    p.setXYZ(i, x * (large || high ? 1 : .055), high ? heel : 0, p.getZ(i) * (x > 0 ? .15 : 1));
  }
  blade.computeVertexNormals(); iron.push(patina(blade, .74));
  return { foot, yaw: large ? -.21 : 2.29, lean: Math.atan2((large ? .1188 : .1213) - foot, .242), iron, wood };
}

function shears(): Tool {
  const iron: Part[] = [];
  // Two forged teardrop bows. Each emerges on the opposite side of
  // the hinge to its blade. The smaller is for the tailor's thumb.
  for (const s of [-1, 1]) {
    const bow = s > 0 ? .95 : 1.08;
    const loop = [[0, 0], [.013, .028], [.011, .061], [.013, .088], [.028, .099],
      [.043, .092], [.047, .072], [.04, .043], [.029, .019], [.009, .003]];
    const path = loop.map(([x, y]) => new THREE.Vector3((x - .005) * s, .222 + y * bow, .0032 * s));
    const arc = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path, true), 27, .0031, 6, true);
    iron.push(patina(arc, .32, .29, .24, 1.65));
    const blade = new THREE.BoxGeometry(.017, .225, .0032);
    const p = blade.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const at = p.getY(i) > 0;
      p.setXYZ(i, at ? p.getX(i) - .004 * s : p.getX(i) * .15, at ? .225 : 0, p.getZ(i) + .0018 * s);
    }
    blade.computeVertexNormals(); iron.push(patina(blade, .52, .51, .49));
  }
  const pivot = new THREE.CylinderGeometry(.007, .007, .017, 12).rotateX(Math.PI / 2).translate(0, .225, 0);
  iron.push(patina(pivot, 1, .66, .23));
  return { foot: .065, yaw: .92, lean: Math.atan2(.1196 - .065, .242), iron, wood: [] };
}

export const cutlery = (): Tool[] => [knife(true), knife(false), shears()];
