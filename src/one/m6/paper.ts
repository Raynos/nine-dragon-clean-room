// The wallpapers of the falling house: another one on every floor, so that he sees how far down he is. They are drawn here and lie on the walls that
// dress.ts makes; each section's papers go where the section goes.
import * as THREE from 'three/webgpu';
import type { House } from '../../kit/bouts/house';
import type { V3 } from '../../look/parts/shape';
import { dice as rolls } from '../../look/stand/street';

export type Pattern = 'roses' | 'stripes' | 'news' | 'blue' | 'leaves' | 'gold';
/** how much wall one sheet covers (m), and its pixels */
const WIDE = 1.6, PX = 512;
type Pen = CanvasRenderingContext2D;
const INK: Readonly<Record<Pattern, (c: Pen, r: () => number) => void>> = {
  roses(c, r) {
    c.fillStyle = '#d9c7a0'; c.fillRect(0, 0, PX, PX); c.fillStyle = '#cdb88d'; for (let x = 0; x < PX; x += 64) c.fillRect(x, 0, 3, PX);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
      const x = i * 128 + (k % 2 ? 96 : 32), y = k * 128 + 64; c.strokeStyle = '#7d8a5c'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y + 8); c.quadraticCurveTo(x + 22, y + 36, x + 6, y + 62); c.stroke();
      c.fillStyle = '#87935f'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + 10 + s * 14, y + 36, 13, 6, s * 0.6, 0, 7); c.fill(); }
      for (let q = 0; q < 6; q++) { c.fillStyle = q % 2 ? '#b4685c' : '#c47f70'; const a = (q / 6) * Math.PI * 2 + r(); c.beginPath(); c.ellipse(x + Math.cos(a) * 11, y + Math.sin(a) * 10, 13, 9, a, 0, 7); c.fill(); } c.fillStyle = '#94473f'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill();
    }
  },
  stripes(c) { c.fillStyle = '#cfae86'; c.fillRect(0, 0, PX, PX); for (let x = 0; x < PX; x += 64) { c.fillStyle = '#a4553f'; c.fillRect(x, 0, 26, PX); c.fillStyle = '#e2cfa6'; c.fillRect(x + 32, 0, 5, PX); c.fillRect(x + 53, 0, 5, PX); } },
  blue(c) { c.fillStyle = '#a9b7b0'; c.fillRect(0, 0, PX, PX); for (let x = 0; x < PX; x += 32) { c.fillStyle = '#5c7f8c'; c.fillRect(x, 0, 9, PX); } c.fillStyle = '#e0d8bd'; for (let x = 0; x < PX; x += 32) for (let y = 0; y < PX; y += 32) { c.beginPath(); c.arc(x + 20, y + ((x / 32) % 2 ? 8 : 24), 3.4, 0, 7); c.fill(); } },
  leaves(c, r) { c.fillStyle = '#8f9166'; c.fillRect(0, 0, PX, PX); for (let i = 0; i < 90; i++) { c.fillStyle = ['#6c7549', '#a9a878', '#5b6643'][i % 3]; const x = r() * PX, y = r() * PX, a = r() * 7; for (const dx of [0, PX, -PX]) for (const dy of [0, PX, -PX]) { c.beginPath(); c.ellipse(x + dx, y + dy, 30, 9, a, 0, 7); c.fill(); } } },
  gold(c) { c.fillStyle = '#c79a4a'; c.fillRect(0, 0, PX, PX); c.lineWidth = 5; for (let x = 0; x < PX; x += 128) for (let y = 0; y < PX; y += 128) { c.strokeStyle = '#8d5f2b'; c.beginPath(); c.moveTo(x + 64, y); c.lineTo(x + 128, y + 64); c.lineTo(x + 64, y + 128); c.lineTo(x, y + 64); c.closePath(); c.stroke(); c.fillStyle = '#e3c27a'; c.beginPath(); c.arc(x + 64, y + 64, 17, 0, 7); c.fill(); c.fillStyle = '#9c4a30'; c.beginPath(); c.arc(x + 64, y + 64, 8, 0, 7); c.fill(); } },
  // (old newspaper, as the poor papered with: columns of small print, and nothing in it that can be read)
  news(c, r) {
    c.fillStyle = '#cbbd98'; c.fillRect(0, 0, PX, PX);
    for (let i = 0; i < 8; i++) {
      const x = (i % 2) * 256, y = Math.floor(i / 2) * 128, turn = (r() - 0.5) * 0.05; c.save(); c.translate(x + 128, y + 64); c.rotate(turn); c.fillStyle = ['#d8cba6', '#c4b48a', '#d1c39c'][i % 3]; c.fillRect(-130, -66, 260, 132); c.fillStyle = '#4a4438';
      const head = Math.floor(r() * 3); for (let k = 0; k < 7; k++) c.fillRect(-116 + head * 40 + k * 17, -56, 12, 14);
      for (let q = 0; q < 6; q++) { if (q === head + 1) { c.fillStyle = '#7d7460'; c.fillRect(-116 + q * 40, -32, 34, 46); c.fillStyle = '#4a4438'; continue; } for (let l = 0; l < 14; l++) c.fillRect(-116 + q * 40, -32 + l * 6.4, 20 + r() * 14, 2); } c.restore();
    }
  },
};
/** damp from above, a grey hand's height, and a few tears down to the plaster */
function aged(c: Pen, r: () => number): void {
  for (let i = 0; i < 7; i++) { const x = r() * PX, y = r() * PX, q = 40 + r() * 90, g = c.createRadialGradient(x, y, q * 0.2, x, y, q); g.addColorStop(0, `rgba(84,62,34,${0.1 + 0.16 * r()})`); g.addColorStop(0.85, 'rgba(84,62,34,.12)'); g.addColorStop(1, 'rgba(84,62,34,0)'); c.fillStyle = g; c.fillRect(0, 0, PX, PX); }
  for (let i = 0; i < 3; i++) { const x = 40 + r() * (PX - 120), y = 30 + r() * (PX - 130); c.fillStyle = '#8b8172'; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) c.lineTo(x + 12 + 34 * r() + (k < 4 ? k * 6 : (7 - k) * 5), y + 12 * k + 6 * r()); c.lineTo(x - 6, y + 60 * r()); c.closePath(); c.fill(); }
}

/** one piece of papered wall: its two corners, flat along x or along z, in the section's own frame, and the side it looks to */
export interface Sheet { section: string; pattern: Pattern; lo: V3; hi: V3; flat: 0 | 2; side: 1 | -1; /** it has come loose: its foot stands out from the wall by this much (m), and one sees its back too */ hangs?: number }
/** The papers as meshes, for `things` of the place. `follow` puts them where the house is; none of it exists where nothing is drawn (a test) */
export function papers(sheets: readonly Sheet[]): { all: THREE.Mesh[]; follow(h: House | null): void } {
  const all: THREE.Mesh[] = [], of: string[] = []; if (typeof document === 'undefined') return { all, follow() {} };
  const paint = new Map<Pattern, THREE.Material>(), wears = (p: Pattern): THREE.Material => {
    let m = paint.get(p); if (m) return m; const canvas = document.createElement('canvas'), c = canvas.getContext('2d')!, r = rolls(p.length * 97 + p.charCodeAt(0)); canvas.width = canvas.height = PX; INK[p](c, r); aged(c, r);
    const map = new THREE.CanvasTexture(canvas); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; m = new THREE.MeshStandardNodeMaterial({ map, color: 0xd8d2c6, roughness: 0.85, metalness: 0 }); paint.set(p, m); return m;
  };
  for (const key of new Set(sheets.map((s) => `${s.section} ${s.pattern}`))) {
    const [section, pattern] = key.split(' ') as [string, Pattern], pos: number[] = [], normal: number[] = [], uv: number[] = [], index: number[] = [];
    for (const { lo, hi, flat, side, hangs = 0 } of sheets.filter((s) => s.section === section && s.pattern === pattern)) {
      const n = pos.length / 3, along = flat === 0 ? 2 : 0, at = (u: number, y: number): void => { const p = [0, y, 0]; p[flat] = lo[flat] + (y === lo[1] ? side * hangs : 0); p[along] = u; pos.push(...p); normal.push(flat === 0 ? side : 0, 0, flat === 2 ? side : 0); uv.push(u / WIDE, y / WIDE); };
      at(lo[along], lo[1]); at(hi[along], lo[1]); at(hi[along], hi[1]); at(lo[along], hi[1]);
      if ((flat === 2) === (side > 0)) index.push(n, n + 1, n + 2, n, n + 2, n + 3); else index.push(n, n + 2, n + 1, n, n + 3, n + 2);
      if (hangs) index.push(...index.slice(-6).reverse());
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
    const mesh = new THREE.Mesh(g, wears(pattern)); mesh.name = `paper ${key}`; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.position.y = -900; all.push(mesh); of.push(section);
  }
  return { all, follow(h) { all.forEach((m, i) => { const q = h?.apart.section(of[i]); if (!q || q.lost) { m.position.y = -900; return; } const at = q.world({ x: 0, y: 0, z: 0 }); m.position.set(at.x, at.y, at.z); m.quaternion.set(q.rot.x, q.rot.y, q.rot.z, q.rot.w); }); } };
}
