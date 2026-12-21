// Painted plates on the physical machinery. Each room shares one sheet,
// including its trim and mounting screws. A single draw for all legends.
import * as THREE from 'three/webgpu';

type Coat = 'jade' | 'wine' | 'gold' | 'ink';
type Plate = readonly [zh: string, name: string, x: number, y: number, z: number, width: number, yaw?: number, coat?: Coat];

const palette = {
  jade: ['#16504f', '#edd9a4', '#c8bc76'],
  wine: ['#7f251c', '#fff3cd', '#e0b267'],
  gold: ['#e1b463', '#242b2b', '#713316'],
  ink: ['#253231', '#f6efdd', '#e09554'],
} as const;

/** Face towards +Z at yaw zero. Letters are inset from their mounting board. */
export function legends(group: THREE.Group, plates: Plate[]) {
  if (typeof document === 'undefined' || !plates.length) return;
  const pages = Math.ceil(plates.length / 2), width = 512, height = 128;
  const sheet = document.createElement('canvas');
  sheet.width = width * 2;
  sheet.height = pages * height;
  const ctx = sheet.getContext('2d')!;
  const pos: number[] = [], uv: number[] = [], faces: number[] = [];
  const tc = '"Nine Dragon Song", "Songti TC", "PingFang TC", serif';
  for (let i = 0; i < plates.length; i++) {
    const [zh, name, x, y, z, w, yaw = 0, coat = 'jade'] = plates[i];
    const [bg, ink, trim] = palette[coat], column = i % 2, row = i >> 1;
    ctx.setTransform(1, 0, 0, 1, column * width, row * height);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = ctx.fillStyle = trim;
    ctx.lineWidth = 3;
    ctx.strokeRect(7, 7, width - 14, height - 14);
    ctx.lineWidth = 1;
    ctx.strokeRect(12, 12, width - 24, height - 24);
    for (const u of [24, 488]) for (const v of [24, 104]) {
      ctx.beginPath(); ctx.arc(u, v, 3.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = ink;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.font = '900 55px ' + tc;
    ctx.fillText(zh.split('').join(' '), 256, 48, 416);
    ctx.font = '800 29px sans-serif';
    ctx.fillText(name.toUpperCase(), 256, 93, 444);
    const l = (column * width + 2) / sheet.width, r = l + (width - 4) / sheet.width;
    const b = 1 - ((row + 1) * height - 2) / sheet.height, t = b + (height - 4) / sheet.height;
    const dx = Math.cos(yaw) * w / 2, dz = -Math.sin(yaw) * w / 2, dy = w / 8, n = pos.length / 3;
    pos.push(x - dx, y - dy, z - dz, x + dx, y - dy, z + dz, x + dx, y + dy, z + dz, x - dx, y + dy, z - dz);
    uv.push(l, b, r, b, r, t, l, t);
    faces.push(n, n + 1, n + 2, n + 2, n + 3, n);
  }
  const geom = new THREE.BufferGeometry(), map = new THREE.CanvasTexture(sheet);
  geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geom.setIndex(faces);
  geom.computeVertexNormals();
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new THREE.Mesh(geom, new THREE.MeshBasicNodeMaterial({ map }));
  mesh.name = 'Enamel signs';
  group.add(mesh);
}
