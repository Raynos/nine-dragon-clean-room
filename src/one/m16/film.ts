// What has been running on that painted sky all afternoon, where nobody could see it with the sun up (missions/m16-m20.md, M16, step 6): a long table, a
// supper, Uncle Shing with a glass in his hand. Dark shapes before a lit wall, as an old film that is thrown on to paint would show them. It has no sound.
import * as THREE from 'three/webgpu';

/** `stands`: s since he stood up, below 0 while he sits. For four seconds nothing comes; then he says something else, and the table falls about */
export const HOLDS = { rise: 0.9, silent: 4.9, laughs: 9 } as const;
type Pen = CanvasRenderingContext2D;
const grey = (v: number): string => `rgb(${v * 1.05 | 0},${v | 0},${v * 0.86 | 0})`, ease = (k: number): number => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
function guest(g: Pen, x: number, y: number, size: number, dark: number, lean: number, turn: number, hair = 0): void {
  const way = Math.sign(turn), far = Math.min(1, Math.abs(turn)); g.save(); g.translate(x, y); g.rotate(lean); g.scale(size, size); g.fillStyle = grey(dark); g.beginPath(); g.moveTo(-35, 2); g.bezierCurveTo(-39, -26, -37, -47, -25, -53); g.bezierCurveTo(-15, -58, -8, -58, -7, -68); g.lineTo(7, -68); g.bezierCurveTo(8, -58, 15, -58, 25, -53); g.bezierCurveTo(37, -47, 39, -26, 35, 2); g.fill();
  g.beginPath(); g.ellipse(turn * 3, -82, 13.5, 17, way * far * 0.12, 0, 7); g.fill(); if (way) { g.beginPath(); g.moveTo(way * (9 + 5 * far), -90); g.lineTo(way * (12 + 9 * far), -80); g.lineTo(way * (8 + 6 * far), -76); g.fill(); }
  if (hair === 1) { g.beginPath(); g.ellipse(-way * 9, -99, 8.5, 7.5, 0, 0, 7); g.fill(); } else if (hair === 2) { g.beginPath(); g.ellipse(-way * 4, -74, 16.5, 23, 0, 0, 7); g.fill(); } else if (hair === 3) { g.beginPath(); g.ellipse(turn * 3, -94, 21, 4.5, 0, 0, 7); g.fill(); g.fillRect(turn * 3 - 12, -107, 24, 14); } g.restore();
}
export class SupperFilm {
  private t = 0; private due = 0; stands = -1; private readonly g: Pen | null; private readonly map: THREE.CanvasTexture | null;
  constructor(private readonly mesh: THREE.Mesh | undefined) { if (typeof document === 'undefined' || !mesh) { this.g = this.map = null; return; } const c = document.createElement('canvas'); c.width = 800; c.height = 448; this.g = c.getContext('2d'); this.map = new THREE.CanvasTexture(c); this.map.colorSpace = THREE.SRGBColorSpace; const m = mesh.material as THREE.MeshBasicNodeMaterial; m.map = this.map; m.needsUpdate = true; this.paint(); }
  show(on: boolean): void { if (this.mesh) this.mesh.visible = on; }
  draw(dt: number): void { this.t += dt; if (this.stands >= 0) this.stands += dt; if ((this.due -= dt) > 0) return; this.due = 1 / 16; this.paint(); }
  private paint(): void {
    const { g, t, stands } = this; if (!g || !this.map) return; const flick = 0.92 + 0.08 * Math.sin(t * 37) * Math.sin(t * 11), up = stands < 0 ? 0 : ease(stands / HOLDS.rise), laugh = stands > HOLDS.silent ? Math.min(1, (stands - HOLDS.silent) / 0.4) : 0, jolt = (i: number): number => laugh * 0.13 * Math.sin(t * 9 + i * 1.7);
    g.setTransform(1, 0, 0, 1, Math.sin(t * 23) * 1.2, Math.sin(t * 17) * 1.4); const wall = g.createRadialGradient(400, 150, 30, 400, 190, 470); wall.addColorStop(0, grey(196 * flick)); wall.addColorStop(0.6, grey(96 * flick)); wall.addColorStop(1, grey(10)); g.fillStyle = wall; g.fillRect(-9, -9, 820, 470);
    // paper lamps over the table, and the row that sits behind it
    for (const x of [190, 400, 610]) { g.fillStyle = grey(235 * flick); g.beginPath(); g.ellipse(x, 62, 33, 25, 0, 0, 7); g.fill(); } for (let i = 0; i < 9; i++) if (i !== 4) guest(g, 72 + i * 82, 292, 0.92, 40 + (i % 3) * 13, jolt(i) + 0.03 * Math.sin(t * 0.9 + i), (i < 4 ? 1 : -1) * (0.5 + up * 0.6), [1, 0, 2, 0, 0, 1, 3, 0, 2][i]);
    // he, in the middle: up, with his glass over all of them; his mouth opens, and he looks round at his friends
    { const y = 292 - 74 * up, look = stands > HOLDS.rise && stands < HOLDS.silent ? Math.sin((stands - HOLDS.rise) * 1.7) : 0, open = stands > 1.1 && stands < HOLDS.silent ? 5 : laugh ? 3 + 3 * Math.sin(t * 12) : 1; g.fillStyle = grey(24); g.fillRect(366, y - 6, 68, 100); guest(g, 400, y, 1.18, 24, jolt(4) * 0.4, look * 1.6); g.fillStyle = grey(176); g.beginPath(); g.ellipse(400 + look * 10, y - 90, 6, open, 0, 0, 7); g.fill(); g.strokeStyle = grey(24); g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(430, y - 52); g.lineTo(462, y - 62 - 46 * up); g.stroke(); g.fillStyle = grey(238); g.fillRect(455, y - 88 - 50 * up, 15, 23); }
    g.fillStyle = grey(168 * flick); g.fillRect(24, 290, 752, 34); g.fillStyle = grey(70); g.fillRect(24, 324, 752, 60); for (let i = 0; i < 16; i++) { g.fillStyle = grey(i % 3 ? 225 : 120); g.beginPath(); g.ellipse(60 + i * 45, 296, i % 3 ? 15 : 8, i % 3 ? 5 : 12, 0, 0, 7); g.fill(); } for (let i = 0; i < 6; i++) guest(g, 92 + i * 124, 452, 1.35, 9, -jolt(i + 9) + 0.02 * Math.sin(t * 0.7 + i * 2), Math.sin(i * 2.3) * 0.7, [0, 1, 0, 3, 2, 1][i]);
    // scratches and dust; and the edges of the light, soft
    g.fillStyle = 'rgba(255,250,230,.5)'; const n = Math.floor(t * 16); for (let i = 0; i < 5; i++) g.fillRect((n * 97 * (i + 3)) % 800, (n * 53 * (i + 1)) % 448, 2, 2 + ((n * i) % 14)); g.globalCompositeOperation = 'destination-in'; const edge = g.createRadialGradient(400, 224, 190, 400, 224, 450); edge.addColorStop(0, '#000'); edge.addColorStop(0.72, 'rgba(0,0,0,.8)'); edge.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = edge; g.fillRect(-9, -9, 820, 470); g.globalCompositeOperation = 'source-over'; this.map.needsUpdate = true;
  }
}
