// Mei draws the eye with a thumb, then pulls the chalk back to the fork
// of the tail. On the XZ plane, nose east toward +X, centre at the origin.
import * as THREE from 'three/webgpu';
import { Geo, S } from '../look/geo';
import { attribute } from '../look/tsl';

const mint = 0xafebd3;
type Line = (t: number) => number;
export function chalkFish(g: Geo, length = 1.15) {
  let pen = 0;
  const scale = length;
  function stroke(x: Line, z: Line, width: number, colour = mint, n = 14) {
    const j = ++pen;
    g.surf(S.emissive).hex(colour).grid(n, 1, (u, v, p) => {
      const dx = x(u + 0.001) - x(u), dz = z(u + 0.001) - z(u), d = Math.hypot(dx, dz) || 1;
      const scratch = 0.931 + 0.171 * Math.sin(u * 59.271 + j * 11) + 0.159 * Math.cos(v * 6.5 + u * 47.3 - j * 3);
      const radius = width * ((v - 0.5) * scratch + 0.053 * Math.sin(u * 14.4 + j * 7));
      p.set((x(u) - radius * dz / d) * scale, 0.012 + j * 0.0005, (z(u) + radius * dx / d) * scale);
    }, length, width * length, true);
  }
  for (const side of [-1, 1]) {
    stroke(t => 0.496 - t * 0.741, t => side * Math.sin(t * Math.PI) * (0.193 - 0.023 * t), 0.047);
    stroke(t => -0.223 - t * 0.262, t => side * (t * 0.193 + 0.017 * Math.sin(5.6 * t)), 0.059, mint, 7);
    stroke(t => -0.354 - t * 0.157, t => side * (0.013 + t * 0.103), 0.019, 0x8cc2b2, 5);
    stroke(t => 0.227 - t * 0.171, t => side * (0.191 + 0.014 * Math.sin(t * 4.1)), 0.007, 0x7fb1a2, 7);
  }
  stroke(t => 0.013 + 0.069 * Math.sin(t * Math.PI), t => (t - 0.5) * 0.223, 0.032, mint, 10);
  stroke(t => 0.258 + 0.032 * Math.sin(t * Math.PI * 2), t => -0.012 + 0.029 * Math.cos(t * Math.PI * 2), 0.053, 0xf7de85, 9);
  g.surf(S.concrete);
}

export function chalkPaint() {
  // The wet paving is itself a decal at -2. Offset the chalk a little
  // farther so the fish stays legible even at a grazing camera angle.
  const m = new THREE.MeshBasicNodeMaterial({
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });
  m.colorNode = attribute('aCol', 'vec4').rgb.mul(0.94);
  m.name = 'Mei’s chalk fish';
  return m;
}

export function chalkSign(length = 1.15) {
  const g = new Geo();
  chalkFish(g, length);
  return new THREE.Mesh(g.build(), chalkPaint());
}
