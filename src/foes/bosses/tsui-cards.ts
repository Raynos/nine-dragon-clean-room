// What Tsui has on him: three cards on the wall behind her, each with a thing he does and how often he has done it, and the same three at the edge of his picture, for whoever stands
// with the wall behind him. Off the book the edge shows what she has just seen, and in the last round his five in their order. Nothing of it can be pressed.
import * as THREE from 'three/webgpu';
import { called } from '../../combat/habits';
import type { Tsui } from './tsui';

/** m: the three side by side, as large as the wall has room for; and how far they stand off it */
const CARD = { wide: 1.06, high: 1.16, gap: 0.16, off: 0.03 } as const, PX = 384;
const INK = '#1d2b44', RED = '#b3261e', PAPER = '#ece4cf';

function written(word: string, times: number, n: number): THREE.CanvasTexture {
  const c = document.createElement('canvas'), w = PX, h = Math.round((PX * CARD.high) / CARD.wide); c.width = w; c.height = h; const g = c.getContext('2d')!; g.fillStyle = PAPER; g.fillRect(0, 0, w, h);
  // (an index card: a red line under its head and blue ones below, written on with a thick pen)
  g.strokeStyle = '#d98d86'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, h * 0.4); g.lineTo(w, h * 0.4); g.stroke(); g.strokeStyle = '#b3c4cf'; g.lineWidth = 2; for (let y = h * 0.52; y < h; y += h * 0.12) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h / 2); g.rotate([-0.025, 0.012, 0.03][n % 3]!); const fits = (text: string, most: number, y: number, weight: number): void => { g.font = `${weight} ${most}px system-ui, sans-serif`; const is = g.measureText(text).width, px = Math.min(most, (most * (w - 44)) / is); g.font = `${weight} ${px}px system-ui, sans-serif`; g.fillText(text, 0, y); };
  g.fillStyle = INK; fits(word, 92, -h * 0.28, 800); g.fillStyle = RED; fits(times ? String(times) : '?', 176, h * 0.17, 800); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** The three on the wall. The group stands in the middle of them and faces +z. One that is struck in vain shakes on its pin */
export class Board {
  readonly group = new THREE.Group(); private readonly all: { mesh: THREE.Mesh; shake: number }[] = []; private key = ''; private pin: THREE.MeshStandardNodeMaterial | null = null; private t = 0;
  shows(cards: readonly string[], did: Readonly<Record<string, number>>): void {
    const key = cards.map((c) => `${c} ${did[c] ?? 0}`).join(); if (key === this.key || typeof document === 'undefined') return; this.clears(); this.key = key; const pin = this.pin = new THREE.MeshStandardNodeMaterial({ color: 0xb3261e, roughness: 0.35 });
    cards.forEach((c, i) => {
      const map = written(called(c), did[c] ?? 0, i), mesh = new THREE.Mesh(new THREE.PlaneGeometry(CARD.wide, CARD.high).translate(0, -CARD.high / 2, 0), new THREE.MeshStandardNodeMaterial({ map, roughness: 0.9 })), dot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), pin);
      mesh.position.set((i - (cards.length - 1) / 2) * (CARD.wide + CARD.gap), CARD.high / 2, CARD.off); mesh.receiveShadow = true; dot.position.set(0, -0.05, 0.015); mesh.add(dot); this.group.add(mesh); this.all.push({ mesh, shake: 0 });
    });
  }
  struck(i: number): void { const c = this.all[i]; if (c) c.shake = 1; }
  draw(dt: number): void { this.t += dt; for (const c of this.all) { c.shake = Math.max(0, c.shake - dt * 1.6); c.mesh.rotation.z = Math.sin(this.t * 26) * 0.12 * c.shake * c.shake; } }
  private clears(): void { for (const { mesh } of this.all) { const m = mesh.material as THREE.MeshStandardNodeMaterial; m.map?.dispose(); m.dispose(); mesh.geometry.dispose(); mesh.children.forEach((d) => { (d as THREE.Mesh).geometry.dispose(); }); this.group.remove(mesh); } this.all.length = 0; this.pin?.dispose(); this.pin = null; }
  end(): void { this.clears(); this.key = ''; this.group.removeFromParent(); }
}

const CSS = `.tsui-cards { position: fixed; z-index: 10; left: calc(env(safe-area-inset-left, 0px) + 26px); bottom: calc(env(safe-area-inset-bottom, 0px) + 210px); pointer-events: none; user-select: none; -webkit-user-select: none; opacity: 0; transition: opacity .3s; font: 700 13px/1.2 system-ui, sans-serif; color: #f4ead2; text-shadow: 0 1px 3px #000, 0 0 2px #000; }
.tsui-cards.on { opacity: 1; } .tsui-cards ol { list-style: none; margin: 6px 0 0; padding: 0; display: flex; gap: 6px; } .tsui-cards li { min-width: 58px; max-width: 92px; box-sizing: border-box; padding: 6px 7px 5px; border-top: 4px solid #c0392b; border-radius: 3px; background: #ece4cf; color: #1d2b44; text-align: center; text-shadow: none; box-shadow: 0 3px 8px #0009; }
.tsui-cards li b { display: block; margin-top: 2px; font-size: 17px; line-height: 1; color: #a3231b; } .tsui-cards li.past { opacity: .42; } .tsui-cards li.now { transform: translateY(-5px); box-shadow: 0 0 0 3px #ffb13d, 0 5px 12px #000b; } .tsui-cards li.hit { animation: tsui-hit .45s ease-out; }
@keyframes tsui-hit { 0%, 40% { transform: rotate(-5deg) scale(1.12); box-shadow: 0 0 0 3px #ff5a45; } 70% { transform: rotate(4deg); } 100% { transform: none; } }
@media (pointer: coarse), (max-width: 700px), (max-height: 500px) { .tsui-cards { left: calc(env(safe-area-inset-left, 0px) + 12px); bottom: calc(env(safe-area-inset-bottom, 0px) + 272px); font-size: 11px; } .tsui-cards ol { gap: 4px; } .tsui-cards li { min-width: 46px; max-width: 66px; padding: 4px 4px 3px; } .tsui-cards li b { font-size: 14px; } }
@media (max-height: 500px) { .tsui-cards { left: 50%; translate: -50% 0; bottom: calc(env(safe-area-inset-bottom, 0px) + 10px); text-align: center; } }`;
interface One { word: string; more?: string; how?: 'past' | 'now' }
/** what stands at the edge now: a line and its cards */
export function edge(t: Tsui, did: Readonly<Record<string, number>>): { line: string; all: One[] } {
  if (t.round === 1) return { line: 'She has an answer to these', all: t.cards.map((c) => ({ word: called(c), more: did[c] ? String(did[c]) : '?' })) };
  if (t.round === 2) { const all = [...t.debt].filter(([, n]) => n > 0).map(([c, n]) => ({ word: called(c), more: `${n} more` })); return { line: all.length ? 'She has just seen these' : 'She watches what you do', all }; }
  if (t.asksNew) return { line: 'Something new. These she has seen', all: [...t.landed].map((c) => ({ word: called(c), how: 'past' as const })) };
  return { line: 'Your last five, back at you', all: t.plays.map((c, i) => ({ word: called(c), ...(i < t.at ? { how: 'past' as const } : i === t.at ? { how: 'now' as const } : {}) })) };
}
export class Edge {
  private readonly el = typeof document === 'undefined' ? null : document.createElement('div'); private readonly line: HTMLElement | null = null; private readonly list: HTMLElement | null = null; private key = '';
  constructor() { if (!this.el) return; this.el.className = 'tsui-cards'; const style = document.createElement('style'), line = document.createElement('div'), list = document.createElement('ol'); style.textContent = CSS; this.el.append(style, line, list); this.line = line; this.list = list; document.body.append(this.el); }
  draw(now: ReturnType<typeof edge>): void {
    if (!this.line || !this.list) return; const key = JSON.stringify(now); if (key === this.key) return; this.key = key; this.line.textContent = now.line;
    this.list.replaceChildren(...now.all.map(({ word, more, how }) => { const li = document.createElement('li'); li.textContent = word; if (how) li.className = how; if (more) { const b = document.createElement('b'); b.textContent = more; li.append(b); } li.dataset.word = word; return li; }));
  }
  /** she knew that one */
  struck(habit: string): void { const word = called(habit); for (const li of this.list?.children ?? []) if ((li as HTMLElement).dataset.word === word) { li.classList.remove('hit'); void (li as HTMLElement).offsetWidth; li.classList.add('hit'); } }
  shows(yes: boolean): void { this.el?.classList.toggle('on', yes); }
  end(): void { this.el?.remove(); }
}
