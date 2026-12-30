// Eight different hands on the paper. Four faces per sleeve. Coordinates
// on the atlas run from the top seam down to the hoop around the lamp.
import * as THREE from 'three/webgpu';
import { Rng } from '../../core/rng';

const PAPERS = ['平安', '如意', '長壽', '順風', '歸家', '團圓', '心願', '好夢'];

export function wishInk(phone: boolean): THREE.Texture {
  if (typeof document === 'undefined') return new THREE.Texture();
  const sheet = document.createElement('canvas');
  const k = phone ? .5 : 1;
  sheet.width = 1024 * k; sheet.height = 256 * k;
  const c = sheet.getContext('2d')!, r = new Rng('wish upon the harbour');
  c.scale(k, k);
  const light = c.createLinearGradient(0, 0, 0, 256);
  light.addColorStop(0, '#bd4e2d'); light.addColorStop(.105, '#ea7541');
  light.addColorStop(.61, '#ffc766'); light.addColorStop(.96, '#ffe388');
  light.addColorStop(1, '#f89f43');
  c.fillStyle = light; c.fillRect(0, 0, 1024, 256);
  for (const [i, wish] of PAPERS.entries()) {
    c.save(); c.translate(i * 128, 0);
    // Double thickness at the pasted seam. Shallow folds run diagonally
    // from it, along with old creases from storage at the rail.
    c.fillStyle = '#5e1b133d'; c.fillRect(0, 0, 6, 256); c.fillRect(125, 0, 3, 256);
    for (let j = 0; j < 32; j++) {
      const x = r.range(6, 98), y = r.range(4, 232);
      c.beginPath(); c.moveTo(x, y);
      c.lineTo(121, y + r.range(-23, 23)); c.lineTo(x + r.range(4, 15), y + r.range(1, 6));
      c.fillStyle = j % 2 ? '#7b252014' : '#fff4bd26'; c.fill();
    }
    c.save(); c.translate(r.range(53, 71), 77); c.rotate(r.range(-.12, .12));
    c.font = 'bold ' + r.int(57, 77) + 'px "Kaiti TC", "Songti SC", "Noto Serif CJK TC", serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = i % 3 ? '#4d1812bd' : '#ae2619d0';
    for (const ch of wish) {
      c.fillText(ch, 0, 0, 84);
      c.translate(r.range(-8, 8), 75); c.rotate(r.range(-.13, .13));
    }
    c.restore();
    c.strokeStyle = '#ae2215ca'; c.lineWidth = 2;
    c.strokeRect(92, 184, 16, 21);
    c.fillStyle = '#ae221599'; c.fillRect(95, 188, 4, 10); c.fillRect(101, 190, 4, 12);
    c.restore();
  }
  for (let i = 0; i < 1907; i++) {
    c.fillStyle = i % 3 ? '#b15e352d' : '#fffaea75';
    c.fillRect(r.next() * 1024, r.next() * 256, r.range(1, 5), 1);
  }
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  map.flipY = false;
  map.wrapS = THREE.RepeatWrapping;
  return map;
}

export function sleeve(phone: boolean): THREE.InstancedBufferGeometry {
  const mesh = new THREE.InstancedBufferGeometry();
  const p: number[] = [], ink: number[] = [], faces: number[] = [];
  const pt = (x: number, y: number, z: number, u: number, v: number, glow: number) => {
    const n = p.length / 3;
    p.push(x, y, z);
    ink.push(u, v, glow);
    return n;
  };
  const rings = phone ? 8 : 12;
  const strip = (rows: number, sample: (j: number, v: number) => number) => {
    const ids: number[] = [], w = rings + 1;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= rings; j++) {
      const n = ids.length;
      ids.push(sample(j, i));
      if (i && j) faces.push(ids[n - 1]!, ids[n]!, ids[n - w]!, ids[n - 1]!, ids[n - w]!, ids[n - w - 1]!);
    }
  };
  // Flared, rounded-square head on a thin circular hoop. Pressing the
  // seams in makes the lit panels catch at slightly different angles.
  const profile = [
    [.194, -.352, .38], [.191, -.328, 2.36], [.249, -.17, 2.04],
    [.286, .105, 1.18], [.295, .305, .69], [.265, .386, .53], [.001, .402, .34],
  ] as const;
  strip(profile.length - 1, (j, row) => {
    const a = j * Math.PI * 2 / rings, [w, h, power] = profile[row]!;
    const seam = .5 * Math.cos(4 * a) + .5;
    const corner = w * (1 + seam * .104 * row / 6 + .024 * Math.sin(a * 5 + row * 1.91));
    return pt(corner * Math.sin(a), h + .009 * Math.cos(a * 5 + row), corner * Math.cos(a),
      j / (rings * 2), .53 - h * 1.28, power * (1 - .24 * seam));
  });
  // Open underneath. Looking up past the rim one sees the pair of crossed
  // wires and a shielded, incandescent core, not a lit disc.
  strip(1, (j, row) => {
    const a = j * Math.PI * 2 / rings;
    return pt(.198 * Math.sin(a), -.362 + .029 * row, .198 * Math.cos(a), .07, .78, .095);
  });
  strip(2, (j, row) => {
    const a = j * Math.PI * 2 / rings;
    const r = row === 1 ? .066 : .001;
    return pt(r * Math.sin(a), -.373 + row * .093, r * Math.cos(a), .067, .94, row === 0 ? 1.6 : 6.3);
  });
  for (let i = 0; i < 2; i++) {
    const arm = (x: number, y: number) => pt(i ? x : 0, -.36 + y, i ? 0 : x, .061, .93, .112);
    const a = arm(-.198, 0), b = arm(.198, 0), c = arm(.198, .013), d = arm(-.198, .013);
    faces.push(a, b, c, a, c, d);
  }
  mesh.setIndex(faces);
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  mesh.setAttribute('aInk', new THREE.Float32BufferAttribute(ink, 3));
  mesh.computeVertexNormals();
  return mesh;
}
