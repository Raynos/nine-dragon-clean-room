// The way up to the square, seen from the market: the grille is up, a lacquered board with the square's name hangs over the doorway, lanterns stand on both
// sides of it, and light falls from above on the stair's first flight. Only the board is a mesh of its own, for its letters. In the hall's metres.
import * as THREE from 'three/webgpu';
import { float, texture, uv } from '../look/tsl';
import type { Lamp, Shape } from '../look/parts/shape';

const DAY: Lamp['colour'] = [1, 0.84, 0.6], ROSE: Lamp['colour'] = [1, 0.4, 0.22], RED = { scan: 'wood-planks', tint: [0.7, 0.07, 0.04], wet: 0.5, grime: 0.2 } as const, IRON = { scan: 'metal-flaking', tint: [0.3, 0.28, 0.26], wet: 0.6, grime: 0.6 } as const;
/** m: the board's middle, before the sheet of the grille's box, and its size */
const BOARD = { x: 13.62, y: 4.42, wide: 3.1, high: 0.86 } as const;

/** gold letters on red: the name in both scripts, and an arrow up on each side */
function written(name: string, zh: string): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 284; const g = c.getContext('2d')!;
  g.fillStyle = '#5c0f0a'; g.fillRect(0, 0, c.width, c.height); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${i % 2 ? '20,2,2' : '150,40,24'},0.07)`; g.fillRect(0, (i * 37) % 284, 1024, 1 + (i % 4)); }
  g.strokeStyle = '#c8943c'; g.lineWidth = 7; g.strokeRect(14, 14, 996, 256); g.fillStyle = '#f2bd57'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 138px "Nine Dragon Kai", "Songti TC", "Songti SC", "Noto Serif CJK TC", serif'; g.fillText([...zh].join(' '), 512, 108, 700); g.font = '600 62px Georgia, "Noto Serif", serif'; g.fillText(name, 512, 220, 720);
  for (const x of [104, 920]) { g.beginPath(); g.moveTo(x, 66); g.lineTo(x + 46, 128); g.lineTo(x + 17, 128); g.lineTo(x + 17, 222); g.lineTo(x - 17, 222); g.lineTo(x - 17, 128); g.lineTo(x - 46, 128); g.closePath(); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function wayUp(s: Shape, name: string, zh: string): THREE.Mesh {
  const { x, y, wide, high } = BOARD, w = wide / 2, h = high / 2;
  s.box([x + 0.01, y - h - 0.05, -w - 0.05], [x + 0.09, y + h + 0.05, w + 0.05], RED, { bevel: 0.02 });
  for (const z of [-w + 0.25, w - 0.25]) s.tube([[x + 0.05, y + h, z], [x + 0.05, y + h + 0.5, z], [x + 0.35, y + h + 0.75, z]], 0.014, IRON, 5);
  // two lamps on arms over the board, and a lantern on each side of the doorway
  for (const z of [-0.85, 0.85]) { s.tube([[x + 0.1, y + h + 0.1, z], [x - 0.25, y + h + 0.3, z], [x - 0.42, y + h + 0.16, z]], 0.014, IRON, 6); s.box([x - 0.52, y + h + 0.06, z - 0.12], [x - 0.32, y + h + 0.16, z + 0.12], IRON, { bevel: 0.03 }); s.lamp({ at: [x - 0.46, y + h, z], colour: DAY, power: 16, reach: 3.5, kind: 'lamp' }); }
  for (const z of [-2.02, 2.02]) { s.tube([[13.9, 3.55, z], [13.55, 3.62, z], [13.5, 3.4, z]], 0.014, IRON, 6); s.box([13.36, 2.95, z - 0.14], [13.64, 3.4, z + 0.14], { scan: 'plain', tint: [1, 0.22, 0.07], glow: 0.85 }, { bevel: 0.1 }); s.lamp({ at: [13.2, 3, z], colour: ROSE, power: 22, reach: 5, kind: 'lamp' }); }
  // what falls down the stair from above: strong on the flight's upper steps, less on the lower ones and on the floor before them
  s.lamp({ at: [21.2, 6.6, -1.6], colour: DAY, power: 130, reach: 11, kind: 'lamp' }); s.lamp({ at: [18.2, 4.6, -1.2], colour: DAY, power: 55, reach: 7, kind: 'lamp' });
  const letters = texture(written(name, zh), uv()), m = new THREE.MeshStandardNodeMaterial(); m.name = 'WayUp'; m.colorNode = letters.rgb; m.emissiveNode = letters.rgb.mul(0.35); m.roughnessNode = float(0.42); m.metalnessNode = float(0);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), m); board.name = 'WayUp'; board.position.set(x, y, 0); board.rotation.y = -Math.PI / 2; board.receiveShadow = true; return board;
}
