// The nine boxes with their drawings, and the letters that wait to go in (sorting.ts). The boxes themselves belong to the place: here hang only the cards on
// them. A card covers the lower half of its box, so that a letter goes in behind it as into a pocket.
import * as THREE from 'three/webgpu';
import { MARKS, type Letter, type MarkName, type SortingAt } from './sorting';

const CARD = [0.215, 0.158] as const, LETTER = [0.235, 0.168] as const, /** s from the heap into its box, and how long it shakes when that was the wrong one */ FLY = 0.24, SHAKE = 0.34, CELL = 256, AT = new THREE.Vector3();
/** a drawing in a square of side 1 round the origin, in thick lines as a child makes them */
const DRAW: Readonly<Record<MarkName, (g: CanvasRenderingContext2D) => void>> = {
  sun: (g) => { g.beginPath(); g.arc(0, 0, 0.17, 0, 7); g.fill(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(Math.cos(a) * 0.25, Math.sin(a) * 0.25); g.lineTo(Math.cos(a) * 0.4, Math.sin(a) * 0.4); g.stroke(); } },
  flower: (g) => { for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 - Math.PI / 2; g.beginPath(); g.arc(Math.cos(a) * 0.16, -0.12 + Math.sin(a) * 0.16, 0.095, 0, 7); g.stroke(); } g.beginPath(); g.arc(0, -0.12, 0.055, 0, 7); g.fill(); g.beginPath(); g.moveTo(0, 0.12); g.lineTo(0, 0.42); g.moveTo(0, 0.34); g.lineTo(0.14, 0.24); g.stroke(); },
  fish: (g) => { g.beginPath(); g.ellipse(-0.06, 0, 0.26, 0.16, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(0.19, 0); g.lineTo(0.4, -0.17); g.lineTo(0.4, 0.17); g.closePath(); g.stroke(); g.beginPath(); g.arc(-0.19, -0.04, 0.035, 0, 7); g.fill(); },
  kite: (g) => { g.beginPath(); g.moveTo(-0.08, -0.42); g.lineTo(0.16, -0.16); g.lineTo(-0.08, 0.18); g.lineTo(-0.32, -0.16); g.closePath(); g.moveTo(-0.32, -0.16); g.lineTo(0.16, -0.16); g.stroke(); g.beginPath(); g.moveTo(-0.08, 0.18); g.bezierCurveTo(0.1, 0.24, -0.02, 0.36, 0.3, 0.42); g.stroke(); },
  boat: (g) => { g.beginPath(); g.moveTo(-0.38, 0.12); g.lineTo(0.38, 0.12); g.quadraticCurveTo(0.24, 0.36, 0, 0.36); g.quadraticCurveTo(-0.24, 0.36, -0.38, 0.12); g.fill(); g.beginPath(); g.moveTo(0, 0.12); g.lineTo(0, -0.4); g.lineTo(0.26, -0.02); g.lineTo(0, -0.02); g.stroke(); },
  umbrella: (g) => { g.beginPath(); g.moveTo(-0.38, -0.08); g.quadraticCurveTo(-0.26, -0.36, 0, -0.36); g.quadraticCurveTo(0.26, -0.36, 0.38, -0.08); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, -0.08); g.lineTo(0, 0.3); g.arc(0.08, 0.3, 0.08, Math.PI, 0, true); g.stroke(); },
  moon: (g) => { g.beginPath(); g.arc(0, 0, 0.34, Math.PI * 0.32, Math.PI * 1.68); g.quadraticCurveTo(-0.16, 0, 0.19, 0.28); g.stroke(); g.beginPath(); g.arc(0.26, 0, 0.05, 0, 7); g.fill(); },
  cat: (g) => { g.beginPath(); g.moveTo(-0.26, -0.36); g.lineTo(-0.1, -0.2); g.lineTo(0.1, -0.2); g.lineTo(0.26, -0.36); g.lineTo(0.28, 0.06); g.quadraticCurveTo(0.2, 0.3, 0, 0.3); g.quadraticCurveTo(-0.2, 0.3, -0.28, 0.06); g.closePath(); g.stroke(); for (const e of [-1, 1]) { g.beginPath(); g.arc(e * 0.12, 0, 0.04, 0, 7); g.fill(); g.beginPath(); g.moveTo(e * 0.16, 0.14); g.lineTo(e * 0.42, 0.1); g.stroke(); } },
  house: (g) => { g.beginPath(); g.moveTo(-0.38, -0.06); g.lineTo(0, -0.38); g.lineTo(0.38, -0.06); g.moveTo(-0.27, -0.12); g.lineTo(-0.27, 0.36); g.lineTo(0.27, 0.36); g.lineTo(0.27, -0.12); g.stroke(); g.fillRect(-0.08, 0.08, 0.17, 0.28); },
};
/** all nine on one sheet, three by three: `ink` for each, on `paper` */
function sheet(paper: string, ink: (i: number) => string, more: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = CELL * 3; const g = c.getContext('2d')!; g.lineCap = g.lineJoin = 'round';
  MARKS.forEach((m, i) => { g.save(); g.translate((i % 3) * CELL, Math.floor(i / 3) * CELL); g.beginPath(); g.rect(0, 0, CELL, CELL); g.clip(); g.fillStyle = paper; g.fillRect(0, 0, CELL, CELL); more(g); /* (the sheet is square, the card is not) */ g.translate(CELL / 2, CELL / 2); g.scale(CELL * 0.9 * CARD[1] / CARD[0], CELL * 0.9); g.lineWidth = 0.062; g.strokeStyle = g.fillStyle = ink(i); DRAW[m](g); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** a flat card that shows drawing `i` of a sheet, its middle at the origin */
function plate([w, h]: readonly [number, number], i: number): THREE.PlaneGeometry { const g = new THREE.PlaneGeometry(w, h), uv = g.getAttribute('uv'); for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) + i % 3) / 3, (uv.getY(k) + 2 - Math.floor(i / 3)) / 3); return g; }
const ease = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

export class SortingLook {
  readonly group = new THREE.Group();
  private readonly cards: THREE.MeshStandardNodeMaterial; private readonly paper: THREE.MeshStandardNodeMaterial; private readonly onBox: readonly THREE.PlaneGeometry[]; private readonly onLetter: readonly THREE.PlaneGeometry[];
  private readonly boxes: readonly THREE.Mesh[]; /** the letter whose turn it is, and the two after it */ private readonly waits: readonly THREE.Mesh[]; private readonly flies: THREE.Mesh; private fly = 1; private to = 0; private shake = 0; private turn = 0;
  constructor(private readonly at: SortingAt) {
    this.group.position.set(at.wall.x, at.wall.y, at.wall.z); this.group.rotation.y = at.turn;
    this.cards = new THREE.MeshStandardNodeMaterial({ map: sheet('#e9dfc4', () => '#1d2a3a', (g) => { g.strokeStyle = '#7d2a1d'; g.lineWidth = 9; g.strokeRect(9, 12, CELL - 18, CELL - 24); }), roughness: 0.55 });
    const crayon = ['#b03a22', '#24598f', '#2b6b3f', '#8a4a12', '#6a2f74'];
    this.paper = new THREE.MeshStandardNodeMaterial({ map: sheet('#efe8d6', (i) => crayon[(i * 2 + 1) % 5]!, (g) => { g.strokeStyle = '#cdbf9c'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(26, 32); g.moveTo(CELL, 0); g.lineTo(CELL - 26, 32); g.stroke(); }), roughness: 0.8 });
    this.onBox = MARKS.map((_, i) => plate(CARD, i)); this.onLetter = MARKS.map((_, i) => plate(LETTER, i));
    this.boxes = MARKS.map((_, n) => { const m = new THREE.Mesh(this.onBox[n], this.cards), p = this.box(n); m.position.set(p.x, p.y, 0.012); m.receiveShadow = true; this.group.add(m); return m; });
    const letter = (): THREE.Mesh => { const m = new THREE.Mesh(this.onLetter[0], this.paper); m.visible = false; this.group.add(m); return m; }; this.waits = [letter(), letter(), letter()]; this.flies = letter();
  }
  /** the middle of a card, in the group's own directions */ private box(n: number): THREE.Vector3 { const [a, b] = this.at.step; return new THREE.Vector3(((n % 3) - 1) * a, (1 - Math.floor(n / 3)) * b - b / 2 + CARD[1] / 2 + 0.008, 0.012); }
  /** the four corners of box `n` in the world: what is touched for it */
  corners(n: number): THREE.Vector3[] { const [a, b] = this.at.step, x = ((n % 3) - 1) * a, y = (1 - Math.floor(n / 3)) * b; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, k]) => this.group.localToWorld(new THREE.Vector3(x + i! * a / 2, y + k! * b / 2, 0.012))); }
  /** these are on the boxes now */
  deals(boxes: readonly MarkName[]): void { boxes.forEach((m, n) => { this.boxes[n]!.geometry = this.onBox[MARKS.indexOf(m)]!; }); }
  /** these wait, the first of them is his; none: the heap is put away */
  heap(all: readonly Letter[]): void {
    this.waits.forEach((m, i) => { const l = all[i]; m.visible = !!l; if (!l) return; m.geometry = this.onLetter[MARKS.indexOf(l.mark)]!; const k = i ? 0.62 : 1; m.scale.setScalar(k); m.position.set(i ? 0.1 + i * 0.19 : 0, this.at.rest - (i ? 0.025 : 0), i ? 0.09 : 0.15); m.rotation.set(-0.16, 0, i ? l.turn * 0.999 : l.turn); if (!i) this.turn = l.turn; });
  }
  /** that letter goes into box `n` */ goes(l: Letter, n: number): void { this.flies.geometry = this.onLetter[MARKS.indexOf(l.mark)]!; this.to = n; this.fly = 0; this.flies.visible = true; this.flies.userData.turn = l.turn; }
  /** it was the wrong one */ no(): void { this.shake = SHAKE; }
  draw(dt: number): void {
    if (this.fly < 1) { this.fly = Math.min(1, this.fly + dt / FLY); const k = ease(this.fly), p = this.box(this.to), m = this.flies; AT.set(0, this.at.rest, 0.15).lerp(p, k); m.position.set(AT.x, AT.y + 0.05 * k, 0.16 - 0.19 * k * k); m.rotation.set(-0.16 * (1 - k), 0, (m.userData.turn as number) * (1 - k)); m.scale.setScalar(1 - 0.28 * k); if (this.fly >= 1) m.visible = false; }
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt); this.waits[0]!.position.x = Math.sin(this.shake * 55) * 0.05 * this.shake / SHAKE; this.waits[0]!.rotation.z = this.turn; }
  }
  stop(): void { this.group.removeFromParent(); for (const g of [...this.onBox, ...this.onLetter]) g.dispose(); for (const m of [this.cards, this.paper]) { m.map?.dispose(); m.dispose(); } }
}
