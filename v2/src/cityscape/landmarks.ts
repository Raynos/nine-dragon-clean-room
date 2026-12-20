// Facade-mounted landmarks. Each socket is a point on a specific exposed
// wall, in world coordinates. A moved or buried wall takes its fitting with it.
import * as THREE from 'three/webgpu';
import { Geo, NZ, S, V3 } from '../look/geo';
import { hash3, rng } from '../look/rng';
import { streetSet } from '../look/ranges';
import type { SignAtlas } from '../look/signs';
import { attribute, texture } from '../look/tsl';
import { along, type Face } from './faces';
import { yawOf } from './relief';

const IRON = 0x423b32, COPPER = 0xad5429, JADE = 0x27665c, GOLD = 0xd9a341;
const TAU = Math.PI * 2;
type Socket = [number, number, number, string, number];
const SIGNS: Socket[] = [
  [15, 270, -17.5, 'goldsmith', 7.6], [15, 275, -32.5, 'mahjong', 7.2],
  [20, 275, -40, 'inn', 7.3], [-45, 270, 45, 'restaurant', 12.3],
  [-27.5, 252.5, 20, 'wonton', 8.4], [-32.5, 265, 40, 'goldsmith', 6.8],
  [-27.5, 285, -45, 'kowloon-cyan', 13], [-20, 275, -45, 'canteen', 8.3],
  [0, 245, 82.5, 'herbal', 8.1], [0, 255, 77.5, 'pharmacy', 7.1],
  [-5, 222.5, -27.5, 'dentist-yi-neon', 8.4], [-15, 235, -12.5, 'dentist-yi', 7.4],
  [-65, 225, -20, 'dentist-teeth', 9], [2.5, 270, 80, 'inn', 8.2],
  [65, 225, 42.5, 'dragon-vein', 17], [65, 232.5, 57.5, 'oil', 7.2],
  [75, 192.5, 67.5, 'gas', 8], [57.5, 485, 10, 'kowloon-red', 15],
  // From Siu's roof the laundry is below the crane, the old trading
  // house across the train bend and the inn above the watch shop.
  [54, 337.5, -70, 'laundry', 6.41], [12.5, 355, 40, 'wanhinglung', 14.76],
  [49.3, 345.7, 25, 'watch', 8.461], [45, 378, 30, 'inn', 16.263],
  [10, 341.3, -32.5, 'electric', 8.41], [90, 332.3, -32.5, 'tolet', 5.301],
];

// Reuse the artist's character set and packed sign atlas of the play streets.
// Only the broad faces need it. All the boards cost one shared draw.
class Boards {
  private g = new Geo();

  put(atlas: SignAtlas, shell: Geo, yaw: number, x: number, y: number, z: number, id: string, span: number): void {
    const rect = atlas.rect(id), w = span * Math.min(1, rect.aspect), h = span / Math.max(1, rect.aspect);
    const half = w / 2, tall = h / 2;
    shell.at(x, y, z, yaw);
    for (const d of [-1, 1]) {
      const p = 0.875 * tall * d;
      shell.hex(IRON).box(w * 0.87, 0.21, 1.16, 0, p, 0.56, NZ);
      shell.hex(0x83603c).box(w + 0.42, 0.135, 0.24, 0, tall * d, 1.1, NZ);
    }
    shell.hex(0x312b29).box(w + 0.29, h + 0.29, 0.34, 0, 0, 1.02, NZ);
    const lamp = rect.spec.style === 'neon';
    for (const d of [-1, 1]) {
      shell.hex(0xb48153).box(0.11, h, 0.16, d * (half + 0.069), 0, 1.2, NZ);
      if (lamp) shell.color(rect.r * 2.2, rect.g * 2.2, rect.b * 2.2).surf(S.emissive)
        .box(0.057, h * 0.94, 0.06, d * (half + 0.055), 0, 1.29, NZ).surf(S.concrete);
    }
    shell.pop();
    const g = this.g;
    g.at(x, y, z, yaw).color(lamp ? 2.35 : 1.15, 0, 0)
      .rectZ(-half, -tall, half, tall, 1.23).pop();
    for (let k = g.face.length - 16; k < g.face.length; k += 4) {
      g.face[k] = rect.u + rect.du * g.face[k] / w;
      g.face[k + 1] = rect.v + rect.dv * g.face[k + 1] / h;
    }
  }

  finish(atlas: SignAtlas): THREE.Mesh {
    const m = new THREE.MeshBasicNodeMaterial();
    const light = attribute('aCol', 'vec4').r;
    m.colorNode = texture(atlas.texture, attribute('aFace', 'vec4').xy).rgb.mul(light);
    const signs = new THREE.Mesh(this.g.build(), m);
    signs.name = 'Trade boards above the street';
    return signs;
  }
}

// The station clock can be read from the first train stairs.
function clock(g: Geo): void {
  g.at(17.5, 272.5, 75, Math.PI);
  g.hex(JADE).box(4.4, 6.3, 0.53, 0, 0, 0.24, NZ);
  g.hex(GOLD).cyl(2.11, 2.15, 0.5, 32, 0, 0, 0.49, 'z');
  g.color(1.45, 1.19, 0.7).surf(S.emissive).cyl(2, 2, 0.1, 32, 0, 0, 0.97, 'z').surf(S.concrete);
  for (let i = 0; i < 12; i++) {
    g.at(0, 0, 1.09, 0, 0, i * TAU / 12).hex(IRON).box(0.095, i % 3 === 0 ? 0.45 : 0.27, 0.05, 0, 1.71, 0).pop();
  }
  for (const [t, h] of [[-1.02, 1.63], [0.94, 1.12]]) {
    g.at(0, 0, 1.16, 0, 0, t).hex(IRON).box(0.13, h + 0.28, 0.06, 0, h / 2 - 0.14).pop();
  }
  g.hex(COPPER).cyl(0.17, 0.17, 0.08, 12, 0, 0, 1.2, 'z').pop();
}

// A slow impeller and two risers mark the head of the lower works. Mount
// the rotor out from a glowing drum, behind a separate fixed grille.
function turbine(g: Geo, metal: THREE.Material): THREE.Mesh {
  g.at(80, 192.5, 52.5, -Math.PI / 2);
  g.hex(0x433833).box(16, 14, 0.35, 0, 0, 0.14, NZ);
  g.hex(COPPER).cyl(6.6, 6.4, 0.38, 36, 0, 0, 0.29, 'z');
  g.color(1.7, 0.26, 0.035).surf(S.emissive).cyl(6.05, 6.05, 0.09, 36, 0, 0, 0.63, 'z').surf(S.concrete);
  for (const d of [-1, 1]) {
    const x = 8.6 * d;
    g.hex(0xac3b1c).cyl(0.64, 0.64, 15, 9, x, -7.5, 0.65);
    for (let i = -6; i < 7; i += 3) g.hex(IRON).cyl(0.75, 0.75, 0.33, 9, x, i, 0.65);
  }
  for (let x = -5; x <= 5; x++) {
    const span = Math.sqrt(6.25 ** 2 - x * x) * 2;
    g.hex(0x343536).box(0.096, span, 0.14, x, 0, 1.29);
  }
  g.pop();
  const rotor = new Geo();
  for (let i = 0; i < 9; i++) {
    rotor.at(0, 0, 0, 0, 0, i * TAU / 9).hex(0x413b34)
      .quad(V3(0, -0.4, 0), V3(5.7, -1.32, 0), V3(5.85, 0.32, 0.14), V3(0, 0.46, 0.14)).pop();
  }
  rotor.hex(0x825339).cyl(1.25, 1.1, 0.34, 20, 0, 0, 0, 'z');
  const blades = new THREE.Mesh(rotor.build(), metal);
  blades.position.set(79.2, 192.5, 52.5);
  blades.rotation.set(0, -Math.PI / 2, 0, 'YXZ');
  blades.name = 'Vein impeller';
  return blades;
}

function spire(g: Geo): void {
  // The ten-metre-wide spine steps in to a single five-metre lantern at
  // 500 m. Keep the copper ribs and flaring hoods below the crown cap.
  for (const [x, z, yaw] of [[60, 10, Math.PI], [55, 15, -Math.PI / 2], [60, 20, 0], [65, 15, Math.PI / 2]]) {
    g.at(x, 471, z, yaw);
    g.hex(0x502717).box(9.94, 47.9, 0.45, 0, 0, 0.21, NZ);
    for (const d of [-1, 1]) {
      for (const a of [3.72, 4.63]) {
        g.hex(COPPER).box(0.58, 47.9, 0.81, a * d, 0, 0.59, NZ);
        g.color(3.9, 1.7, 0.46).surf(S.emissive).box(0.14, 47.4, 0.22, a * d, 0, 1, NZ).surf(S.concrete);
      }
    }
    for (let a = -22; a <= 24; a += 9) {
      g.hex(GOLD).box(10.8, 0.25, 1.06, 0, a, 0.5, NZ);
      g.hex(JADE).box(10.45, 0.64, 0.8, 0, a - 0.47, 0.4, NZ);
    }
    g.pop();
  }
  g.color(5.2, 2.7, 0.59).surf(S.emissive).box(5.2, 4.75, 5.2, 57.5, 497.39, 12.5).surf(S.concrete);
  for (const dx of [-2.55, 0, 2.55]) for (const dz of [-2.55, 0, 2.55]) {
    if (dx || dz) g.hex(COPPER).box(0.28, 4.82, 0.28, 57.5 + dx, 497.41, 12.5 + dz);
  }
  g.hex(GOLD).box(5.74, 0.23, 5.74, 57.5, 499.87, 12.5);
}

function roofs(g: Geo, faces: Face[], phone: boolean): void {
  for (const f of faces) {
    const [x, y, z] = along(f, f.w / 2, f.h / 2);
    if (f.n[1] < 1 || y < 350 || y > 480 || f.w < 9 || f.h < 9) continue;
    const r = rng(hash3(x, y, z) * 10000);
    if (r.chance(phone ? 0.57 : 0.28)) continue;
    g.at(x, y, z, 0);
    if (r.chance(0.53)) {
      const h = r.range(1.8, 4.5);
      g.hex(0x655242).box(3.2, 1.6, 3.2, 0, 0.8, 0);
      g.hex(r.pick([0x43515c, JADE, 0xa34c31])).cyl(1.85, 1.85, h, 8, 0, 1.6, 0);
      g.hex(0x625447).cyl(1.95, 0.35, 0.65, 8, 0, 1.6 + h, 0);
      g.hex(IRON).box(0.17, 9, 0.17, 2.34, 4.5, 0);
      g.color(4.4, 0.13, 0.028).surf(S.emissive).box(0.27, 0.4, 0.27, 2.34, 9, 0).surf(S.concrete);
    } else {
      g.hex(0x6e684c).box(6.5, 0.85, 4.4, 0, 0.42, 0);
      for (let i = -1; i <= 1; i++) {
        const h = r.range(1.4, 3.9);
        g.hex(r.pick([0x648932, 0x3f773e, 0x44703a])).cyl(1.4, 0.83, h, 5, i * 1.58, 0.84, r.range(-0.8, 0.8));
      }
    }
    g.pop();
  }
}

export function landmarks(faces: Face[], material: THREE.Material, phone: boolean, atlas?: SignAtlas) {
  const g = new Geo(), boards = new Boards();
  if (atlas) for (const [x, y, z, id, span] of SIGNS) {
    const wall = faces.find((f) => {
      if (f.n[1]) return false;
      const a = x - f.at[0], b = y - f.at[1], c = z - f.at[2], at = a * f.u[0] + c * f.u[2];
      return a * f.n[0] + c * f.n[2] === 0 && at > 0 && at < f.w && b > 0 && b < f.h;
    });
    if (wall) boards.put(atlas, g, yawOf(wall), x, y, z, id, span);
  }
  if (atlas) {
    boards.put(atlas, g, -Math.PI / 2, -55.81, 262.03, -30.12, 'carter', 4.7);
    boards.put(atlas, g, -Math.PI / 2, -55.81, 284.36, -30.12, 'kowloon-cyan', 10.7);
    boards.put(atlas, g, -Math.PI / 2, 89.36, 335.13, -67, 'kites', 2.84);
    boards.put(atlas, g, -Math.PI / 2, 89.36, 335.19, -72.824, 'teahouse', 5.09);
    boards.put(atlas, g, 0, 77.72, 335.04, -79.287, 'carter', 5.07);
  }
  clock(g);
  const fan = turbine(g, material);
  spire(g);
  const marks = new THREE.Mesh(g.build(), material);
  marks.name = 'Spire and district landmarks';
  const gardens = new Geo();
  roofs(gardens, faces, phone);
  const skyline = streetSet(gardens.build(), material);
  skyline.name = 'Cisterns, aerials and roof gardens';
  return { marks, skyline, fan, signs: atlas && boards.finish(atlas) };
}
