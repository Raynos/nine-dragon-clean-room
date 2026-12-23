// The cards on the table (cards.ts deals them): three before him, open to him alone, and three before whoever sits across, their backs up until they are turned.
// They are drawn half as large again as real ones, so that he can read them from his stool.
import * as THREE from 'three/webgpu';
import type { Dealt, Hand } from './cards';
import { TOP } from './table-look';

const WIDE = 0.092, LONG = 0.132, THICK = 0.0016, /** s from the pack to its place, and between two cards */ FLY = 0.32, GAP = 0.13, /** s to turn over */ TURN = 0.45;
/** (the lamp hangs close over them: white paper would glare) */
const PAPER = 0x8e8a82;
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const;
const NAMES = ['twos', 'threes', 'fours', 'fives', 'sixes', 'sevens', 'eights', 'nines', 'tens', 'jacks', 'queens', 'kings', 'aces'] as const;
const HIGH = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king', 'ace'] as const;
/** what a hand is called; `strength` (cards.ts) is its order */
export function called(h: Hand, strength: number): string {
  const f = h.map((c) => c % 13).sort((a, b) => b - a), pair = f[0] === f[1] ? f[0]! : f[1]!;
  return [`${HIGH[f[0]!]} high`, `a pair of ${NAMES[pair]}`, 'a run', 'one suit', 'a run in one suit', `three ${NAMES[f[0]!]}`][Math.floor(strength / 1e6)]!;
}
/** a suit in a square of side 1 round the origin: spades, hearts, clubs, diamonds */
function suit(g: CanvasRenderingContext2D, n: number, x: number, y: number, s: number): void {
  g.save(); g.translate(x, y); g.scale(s, s); g.beginPath();
  if (n === 3) { g.moveTo(0, -0.5); g.lineTo(0.36, 0); g.lineTo(0, 0.5); g.lineTo(-0.36, 0); }
  else if (n === 1) { g.moveTo(0, 0.46); g.bezierCurveTo(-0.75, -0.05, -0.42, -0.62, 0, -0.22); g.bezierCurveTo(0.42, -0.62, 0.75, -0.05, 0, 0.46); }
  else if (n === 0) { g.moveTo(0, -0.5); g.bezierCurveTo(-0.78, 0.08, -0.36, 0.5, -0.05, 0.18); g.lineTo(-0.16, 0.48); g.lineTo(0.16, 0.48); g.lineTo(0.05, 0.18); g.bezierCurveTo(0.36, 0.5, 0.78, 0.08, 0, -0.5); }
  else { for (const [a, b] of [[0, -0.24], [-0.24, 0.1], [0.24, 0.1]] as const) { g.moveTo(a + 0.22, b); g.arc(a, b, 0.22, 0, Math.PI * 2); } g.moveTo(-0.05, 0); g.lineTo(-0.16, 0.48); g.lineTo(0.16, 0.48); g.lineTo(0.05, 0); }
  g.fill(); g.restore();
}
function picture(draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 184; c.height = 264; const g = c.getContext('2d')!; g.fillStyle = '#f3ecdb'; g.fillRect(0, 0, 184, 264); draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const face = (card: number): THREE.CanvasTexture => picture((g) => {
  const s = Math.floor(card / 13), r = RANKS[card % 13]!; g.fillStyle = s % 2 ? '#b3201a' : '#17120f'; g.font = '700 74px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  for (const turned of [false, true]) { g.save(); if (turned) { g.translate(184, 264); g.rotate(Math.PI); } g.fillText(r, r === '10' ? 46 : 36, 68, 76); suit(g, s, 36, 100, 46); g.restore(); }
  suit(g, s, 100, 140, 104);
});
const back = (): THREE.CanvasTexture => picture((g) => {
  g.fillStyle = '#7d1713'; g.fillRect(12, 12, 160, 240); g.strokeStyle = '#d9a86a'; g.lineWidth = 3; g.strokeRect(19, 19, 146, 226); g.lineWidth = 2; g.beginPath(); g.rect(22, 22, 140, 220); g.clip();
  for (let i = -14; i < 22; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + 264, 264); g.moveTo(i * 16 + 264, 0); g.lineTo(i * 16, 264); g.stroke(); }
});
const ease = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

interface Card { mesh: THREE.Mesh; mat: THREE.MeshStandardNodeMaterial; to: readonly [x: number, z: number]; from: number; mine: boolean }
export class CardLook {
  private readonly cards: Card[] = []; private t = 0; private turned = -1; private readonly pack: THREE.Mesh;
  private readonly box = new THREE.BoxGeometry(WIDE, THICK, LONG); private readonly edge = new THREE.MeshStandardNodeMaterial({ color: 0x9a9384, roughness: 0.7 }); private readonly behind = new THREE.MeshStandardNodeMaterial({ map: back(), color: PAPER, roughness: 0.6 });
  /** `group`: the table's own */
  constructor(private readonly group: THREE.Group) {
    this.pack = new THREE.Mesh(new THREE.BoxGeometry(WIDE, 0.017, LONG), [this.edge, this.edge, this.behind, this.behind, this.edge, this.edge]); this.pack.position.set(-0.14, TOP + 0.0085, -0.33); this.pack.rotation.y = 1.45; this.pack.castShadow = true; group.add(this.pack);
  }
  /** one card after the other flies from the pack. `lie`: they lie there already */
  deals(d: Dealt, lie = false): void {
    this.clears(); this.t = lie ? 9 : 0; this.turned = -1;
    for (let i = 0; i < 6; i++) {
      const mine = i % 2 === 0, n = Math.floor(i / 2), mat = new THREE.MeshStandardNodeMaterial({ map: face((mine ? d.mine : d.theirs)[n]!), color: PAPER, roughness: 0.6 }), mesh = new THREE.Mesh(this.box, [this.edge, this.edge, mat, this.behind, this.edge, this.edge]);
      mesh.castShadow = true; this.group.add(mesh); this.cards.push({ mesh, mat, to: [mine ? 0.13 : -0.17, (1 - n) * (mine ? 0.108 : 0.101)], from: i * GAP, mine });
    }
    this.draw(0);
  }
  /** all six lie there, his own open */
  get lies(): boolean { return this.t >= GAP * 5 + FLY + TURN; }
  /** the other three are turned over */
  turns(): void { if (this.turned < 0) this.turned = this.t; }
  get open(): boolean { return this.turned >= 0 && this.t >= this.turned + TURN + 0.24; }
  draw(dt: number): void {
    this.t += dt;
    this.cards.forEach((c, i) => {
      const k = ease((this.t - c.from) / FLY), at = c.mine ? GAP * 5 + FLY : this.turned < 0 ? Infinity : this.turned + (i >> 1) * 0.12, open = ease((this.t - at) / TURN), [x, z] = c.to;
      c.mesh.visible = this.t >= c.from; c.mesh.position.set(-0.14 + (x + 0.14) * k, TOP + 0.002 + Math.sin(Math.PI * k) * 0.05 + Math.sin(Math.PI * open) * 0.055, -0.33 + (z + 0.33) * k);
      // (its upper end away from him)
      c.mesh.rotation.set(0, Math.PI / 2 + (1 - k) * 2.2 + (i * 7 % 5 - 2) * 0.012, (1 - open) * Math.PI, 'YXZ');
    });
  }
  clears(): void { for (const c of this.cards) { c.mesh.removeFromParent(); c.mat.map?.dispose(); c.mat.dispose(); } this.cards.length = 0; }
  stop(): void { this.clears(); this.pack.removeFromParent(); this.pack.geometry.dispose(); this.box.dispose(); this.edge.dispose(); this.behind.map?.dispose(); this.behind.dispose(); }
}
