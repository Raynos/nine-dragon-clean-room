// One sheet, cut along a rib. The narrow strip below the paper holds
// the lamp's black wire, two brass collars and the hanging silk.
import * as THREE from 'three/webgpu';
import { Rng } from '../../core/rng';

export function ribs(phone: boolean): THREE.Texture {
  if (typeof document === 'undefined') return new THREE.Texture();
  const sheet = document.createElement('canvas');
  const k = phone ? .5 : 1;
  sheet.width = 1024*k; sheet.height = 384*k;
  const c = sheet.getContext('2d')!, r = new Rng('light through wet paper');
  c.scale(k, k);
  const folds = c.createLinearGradient(0, 0, 0, 336);
  for (const [at, colour] of [[0, '#6e4028'], [.125, '#cda071'], [.42, '#fff1d3'],
    [.68, '#ffedcd'], [.925, '#daa478'], [1, '#76502d']] as const) folds.addColorStop(at, colour);
  c.fillStyle = folds;
  c.fillRect(0, 0, 1024, 344);
  // Thin horizontal hoops under the paper, wide longitudinal seams
  // over it. The second ply darkens up the side of every cell.
  for (let j = 1; j < 42; j++) {
    c.fillStyle = '#612c141b'; c.fillRect(0, j * 8, 1024, 1.3);
    c.fillStyle = '#ffecbe39'; c.fillRect(0, j * 8 + 1.6, 1024, 1);
  }
  for (let i = 0; i < 16; i++) {
    const x = i * 64;
    const seam = c.createLinearGradient(x, 0, x + 64, 0);
    seam.addColorStop(0, '#4e210da8'); seam.addColorStop(.045, '#6c36239a');
    seam.addColorStop(.105, '#ffc77770'); seam.addColorStop(.48, '#ffbf4b00');
    seam.addColorStop(.97, '#491b105c'); seam.addColorStop(1, '#4e210da8');
    c.fillStyle = seam; c.fillRect(x, 0, 64, 339);
    for (const y of [0, 336]) {
      c.save(); c.translate(x, y); if (y) c.scale(1, -1);
      c.fillStyle = '#ab541cbe'; c.strokeStyle = '#ffe18cc7'; c.lineWidth = 2.8;
      c.beginPath(); c.moveTo(0, 41); c.quadraticCurveTo(32, 83, 64, 41);
      c.lineTo(64, 0); c.lineTo(0, 0); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#ffdb8e'; c.fillRect(1, 21, 63, 2.3); c.fillRect(1, 31, 63, 5);
      c.restore();
    }
  }
  for (let i = 0; i < 8800; i++) {
    c.fillStyle = i % 3 ? '#8f4b142a' : '#fff2bb5a';
    c.fillRect(r.next() * 1024, r.next() * 336, r.range(.6, 4.2), r.range(.7, 2));
  }
  for (const [i, col] of ['#553c2c', '#f2af4b', '#d92d1f', '#ffc357'].entries()) {
    c.fillStyle = col; c.fillRect(i * 256, 344, 256, 40);
  }
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  map.flipY = false;
  map.anisotropy = 4;
  return map;
}

/** A cord ends at the midpoint between neighbouring ties. Each of its
 * two halves belongs to the nearest lantern, including the fixed ends. */
export function globe(phone: boolean): THREE.InstancedBufferGeometry {
  const p: number[] = [], ink: number[] = [], thread: number[] = [], normal: number[] = [], faces: number[] = [];
  const n = phone ? 12 : 16, m = phone ? 9 : 13;
  function bridge(start: number, sides: number) {
    for (let j = 0; j < sides; j++) {
      const i = start + j, k = i + sides + 1;
      faces.push(i, k, k + 1, i, k + 1, i + 1);
    }
  }
  for (let i = 0; i <= m; i++) {
    const phi = Math.PI * (i / m - .5) * .78;
    for (let j = 0; j <= n; j++) {
      const a = 2 * Math.PI * j / n, phiCos = Math.cos(phi);
      const x = Math.cos(a) * phiCos, z = Math.sin(a) * phiCos;
      p.push(.223*x, .171*Math.sin(phi), .223*z);
      normal.push(x, 1.18*Math.sin(phi), z);
      ink.push(j/n, (.011 + .857 * (1 - i/m)), 1, 1);
      thread.push(0, 0, 0, 0);
    }
    if (i) bridge((i-1) * (n+1), n);
  }
  type Row = readonly [y: number, radius: number, strength: number, joint?: number, weight?: number, x?: number, z?: number];
  const run = (sides: number, dye: number, rows: readonly Row[]) => {
    for (const [i, [y, r, brightness, joint = 0, weight = 0, x = 0, z = 0]] of rows.entries()) {
      const start = p.length / 3;
      for (let k = 0; k <= sides; k++) {
        const a = 2 * Math.PI * k / sides, dx = Math.cos(a), dz = Math.sin(a);
        // Wire sections run along the line. Offset their rims up
        // as well as out so they remain visible from the gallery.
        p.push(x + dx * r, y + (dye === 0 ? (dx + dz) * r : 0), z + dz * r);
        normal.push(dx, 0, dz);
        ink.push((.5 + dye) * .25, .948, brightness, 0);
        thread.push(joint === 1 ? weight : 0, joint === 2 ? weight : 0, joint === 3 ? weight : 0, joint === 4 ? weight : 0);
      }
      if (i) bridge(start - sides - 1, sides);
    }
  };
  for (const k of [-1, 1]) run(phone ? 7 : 12, 1, [
    [.16*k, .077, .34], [.169*k, .082, .92], [.188*k, .074, .22], [.19*k, .008, .49],
  ]);
  run(4, 0, [[.17, .005, .32], [0, .005, .39, 4, 1]]);
  for (const j of [1, 2]) run(4, 0, [[0, .008, .41, 4, 1], [0, .008, .41, j, 1]]);
  run(5, 2, [[-.186, .006, .43], [-.14, .014, .89, 3, .25], [-.108, .008, .56, 3, .43]]);
  for (let i = 0; i < (phone ? 5 : 9); i++) {
    const x = Math.cos(2.4 * i), z = Math.sin(2.4 * i);
    run(3, i % 4 ? 2 : 3, [[-.118, .005, .58, 3, .38, .008*x, .008*z],
      [-.064, .0064, .81, 3, .66, .013*x, .013*z], [.003*x, .0026, .38, 3, 1, .024*x, .024*z]]);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('aInk', new THREE.Float32BufferAttribute(ink, 4));
  g.setAttribute('aTie', new THREE.Float32BufferAttribute(thread, 4));
  g.setIndex(faces);
  return g;
}
