// Ho's borrowed work gear. The two bands and the foot of the pail are pressed
// into one piece of sheet. The wire and its lugs get the polished metal.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { finish } from './galvanized';

const turned = (profile: number[][], segments: number): THREE.LatheGeometry =>
  new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);

/** The brim projects furthest above the eyes. Ease its lip into the shell
 * and press a low strengthening rib from the forehead to the nape. */
export function hardHat(k: number): THREE.Mesh {
  const profile = [[.124, -.009], [.135, -.011], [.137, -.010], [.137, -.0075], [.134, -.006], [.127, -.004]];
  for (let j = 0; j <= 15; j++) {
    const a = j * Math.PI / 30;
    profile.push([.126 * Math.cos(a), .126 * Math.sin(a)]);
  }
  const g = turned(profile, 60).rotateY(Math.PI), { position: p, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), row = i % profile.length;
    const brim = (row > 0 && row < 5 ? 1 : 0) * Math.max(0, z / .137) ** 4;
    const rib = row < 6 ? 0 : .005 * (1 - THREE.MathUtils.smoothstep(Math.abs(x), .012, .023));
    p.setXYZ(i, .93 * x, y + rib * y / .126 - brim * .004, 1.1 * z + brim * .023 + rib * z / .126);
    uv.setY(i, .52 + .46 * uv.getY(i));
  }
  g.computeVertexNormals();
  // Duplicate vertices along the UV wrap must have the same normal.
  const n = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < profile.length; i++) {
    const j = p.count - profile.length + i;
    v.set(n.getX(i) + n.getX(j), n.getY(i) + n.getY(j), n.getZ(i) + n.getZ(j)).normalize();
    n.setXYZ(i, v.x, v.y, v.z); n.setXYZ(j, v.x, v.y, v.z);
  }
  const shell = new THREE.Mesh(g.scale(k, k, k), finish());
  shell.castShadow = shell.receiveShadow = true;
  return shell;
}

function zinc(): THREE.BufferGeometry {
  // Fraction of height and offset from the taper, in metres.
  const beads = [
    [0, .002], [.006, .003], [.022, .003], [.03, .0005], [.048, 0],
    [.088, 0], [.095, .0018], [.102, .0018], [.109, 0], [.14, 0],
    [.57, 0], [.60, 0], [.61, .002], [.62, .0025], [.63, 0],
    [.67, 0], [.68, .0025], [.69, .003], [.70, .0025], [.71, 0], [.74, 0],
    [.94, 0], [.96, 0], [.98, .001], [1, .0015],
  ];
  const wall = turned(beads.map(([f, depth]) => [.1 + .035 * f + depth, -.425 + .25 * f]), 52).rotateY(Math.PI);
  // Even density over the smooth sides and the closely spaced beads.
  const uv = wall.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setY(i, .018 + beads[i % beads.length][0] * .464);
  const bottom = new THREE.CylinderGeometry(.101, .101, .006, 52).translate(0, -.42, 0);
  const base = bottom.getAttribute('uv');
  for (let i = 0; i < base.count; i++) base.setY(i, .02 + base.getY(i) * .34);
  return mergeGeometries([wall, bottom]);
}

/** The inspection starts with the pail filled. Three different knife handles
 * show above the lip, with pins through their tangs and a metal bolster. */
export function pail(s: number, steel: THREE.Material, wood: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geo.scale(s, s, s), material);
    mesh.castShadow = true; group.add(mesh); return mesh;
  };
  add(zinc(), finish()).receiveShadow = true;
  const rim = add(new THREE.TorusGeometry(.135, .0055, 8, 52), steel);
  rim.position.y = -.175 * s; rim.rotation.x = Math.PI / 2;
  const hardware: THREE.BufferGeometry[] = [
    new THREE.TorusGeometry(.139, .0032, 8, 36, Math.PI).scale(1, 1.31, 1).translate(0, -.185, 0),
  ];
  for (const side of [-1, 1]) {
    hardware.push(new THREE.TorusGeometry(.0075, .002, 5, 14).rotateY(Math.PI / 2).translate(side * .139, -.186, 0));
    hardware.push(new THREE.CylinderGeometry(.006, .006, .021, 12).rotateZ(Math.PI / 2).translate(side * .134, -.193, 0));
  }
  const handles: THREE.BufferGeometry[] = [];
  for (const [x, z, a, y, wide] of [[.05, .03, .35, -.082, 1], [-.04, .05, -.3, -.064, .94], [.01, -.06, .12, -.094, .8]]) {
    const seat = (g: THREE.BufferGeometry) => g.scale(wide, 1, wide).rotateZ(a).translate(x, y, z);
    handles.push(seat(turned([[.012, -.18], [.013, -.095], [.011, -.074], [.011, -.019], [.013, -.009], [.013, -.003], [.011, 0], [0, 0]], 14).scale(1, 1, .76)));
    hardware.push(seat(new THREE.CylinderGeometry(.013, .014, .01, 14).scale(1, 1, .79).translate(0, -.095, 0)));
    for (const pin of [-.02, -.067]) hardware.push(seat(new THREE.CylinderGeometry(.00245, .00245, .018, 8).rotateX(Math.PI / 2).translate(0, pin, 0)));
  }
  add(mergeGeometries(hardware), steel);
  add(mergeGeometries(handles), wood);
  return group;
}
