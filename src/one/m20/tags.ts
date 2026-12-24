// Mission 20: what he can do, hung in the world and not on a menu, each with a red edge and each held (missions/m16-m20.md, M20, "How"; and the two buttons of the switch). Nothing is
// lit until he holds one. Three ways to the same button: its own key, a finger or the mouse on it, or the deed's button (`act`) while he looks at it. What is behind him hangs at the
// picture's edge. In a test there is no page: there `press` and `lets` are his hand.
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { Action } from '../../core/input';
import type { Vec } from '../../core/hook';
import { keyName } from '../../core/keys';
import { settings } from '../../ui/settings';
import { thumbLayout } from '../../ui/thumbs';
import './tags.css';

export interface Tag { readonly id: string; readonly text: string; at(): Vec; /** its own key (KeyboardEvent.code) */ readonly key?: string; /** and the deed that holds it: without a key of its own wherever he looks, with one only if he looks at it */ readonly act?: Action; /** what is written on that deed's button */ readonly says?: string }
const ALL = new Set<Tags>();
/** the ones that hang there now: for whoever plays it by keys in a walk */ export const tagsNow = (): string[] => [...ALL].flatMap((t) => t.tags.map((x) => x.id));
/** so near to the middle of the picture he looks at it (as a part of its half) */ const LOOKS = 0.34;

/** px: how tall one is, with air to the next */ const TALL = 66;
/** Where the signs hang (their middles, px), each as near as can be to where its thing is, and never one over another: a finger that meant "Cut" lay on "Hold out a hand", and that is chosen once and for good.
 *  `half`: half of how wide one is at most. On a phone they keep off the stick and the thumb's buttons as well */
export function apart(at: readonly (readonly [number, number])[], half: number, w: number, h: number, phone: boolean): [number, number][] {
  const wide = w > h, discs = phone ? Object.values(thumbLayout(w, h, { top: 0, right: 0, bottom: 0, left: 0 }, false).buttons).filter((d) => !!d) : [], l = phone && wide ? 160 + half : half, r = phone && wide ? Math.min(...discs.map((d) => d.x - d.r)) - half : w - half, top = 70, low = phone && !wide ? Math.min(...discs.map((d) => d.y - d.r)) - 36 : h - 96, x = (v: number): number => (l > r ? w / 2 : Math.min(r, Math.max(l, v))), y = (v: number): number => Math.min(low, Math.max(top, v));
  const out = at.map(([a, b]): [number, number] => [x(a), y(b)]), meet = (a: readonly number[], b: readonly number[]): boolean => Math.abs(a[0]! - b[0]!) < 2 * half && Math.abs(a[1]! - b[1]!) < TALL; if (!(phone && out.length > 2) && !out.some((a, i) => out.some((b, k) => k > i && meet(a, b)))) return out;
  // (two of them meet, or it is a phone and there are three: then all stand in one column in their own order, round the height they had. By height they changed places as the lens breathed)
  const mid = y(out.reduce((n, a) => n + a[1], 0) / out.length), from = Math.max(top, Math.min(low - (out.length - 1) * TALL, mid - ((out.length - 1) * TALL) / 2)); out.forEach((a, n) => { a[1] = from + n * TALL; }); return out;
}

export class Tags {
  private readonly root: HTMLElement | null; private readonly els = new Map<string, HTMLButtonElement>(); private readonly down = new Set<string>(); private readonly v = new THREE.Vector3(); private near: string | null = null; private readonly off = new AbortController();
  /** how far each is held, 0 to 1 */ readonly full = new Map<string, number>();
  constructor(private readonly game: Game, readonly tags: readonly Tag[], /** s: held so long, it is done */ private readonly secs: number) {
    ALL.add(this); for (const t of tags) this.full.set(t.id, 0); if (typeof document === 'undefined') { this.root = null; return; }
    const root = (this.root = document.createElement('div')), on = { signal: this.off.signal, capture: true }; root.className = 'm20-tags'; document.body.append(root);
    for (const t of tags) {
      const b = document.createElement('button'), k = document.createElement('b'), s = document.createElement('span'); b.type = 'button'; k.textContent = t.key ? keyName(t.key) : t.says ?? ''; s.textContent = t.text; b.append(k, s); root.append(b); this.els.set(t.id, b);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); this.press(t.id); }, { signal: this.off.signal }); for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) b.addEventListener(end, () => { this.lets(t.id); }, { signal: this.off.signal }); b.addEventListener('contextmenu', (e) => { e.preventDefault(); }, { signal: this.off.signal });
    }
    // (those keys choose his blades elsewhere: not while they stand on something here)
    addEventListener('keydown', (e) => { const t = tags.find((x) => x.key === e.code); if (!t) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.press(t.id); }, on); addEventListener('keyup', (e) => { const t = tags.find((x) => x.key === e.code); if (t) this.lets(t.id); }, on); addEventListener('blur', () => { this.down.clear(); }, on);
  }
  press(id: string): void { this.down.add(id); }
  lets(id: string): void { this.down.delete(id); }
  /** is it held now? */
  holds(id: string): boolean { const t = this.tags.find((x) => x.id === id); return !!t && (this.down.has(id) || (!!t.act && this.game.hand.isHeld(t.act) && (!t.key || this.near === id))); }
  /** once a tick: the one that is full, once it is. Two at a time fill neither */
  tick(dt: number): string | null { const held = this.tags.filter((t) => this.holds(t.id)); for (const t of this.tags) this.full.set(t.id, held.length === 1 && held[0] === t ? Math.min(1, this.full.get(t.id)! + dt / this.secs) : 0); return this.tags.find((t) => this.full.get(t.id)! >= 1)?.id ?? null; }
  /** once a picture: where each hangs in it, and how far it is held. `full`: how far, if somebody else counts it */
  draw(full?: number): void {
    const { root, v, game: { camera } } = this; if (!root) return; const { innerWidth: w, innerHeight: h } = window; let best = LOOKS; this.near = null; const placed: [number, number][] = [];
    for (const t of this.tags) {
      const p = t.at(); v.set(p.x, p.y, p.z).applyMatrix4(camera.matrixWorldInverse); const behind = v.z > -0.1; v.applyMatrix4(camera.projectionMatrix); let { x, y } = v; if (behind) { x = -x; y = -1; const l = Math.max(Math.abs(x), 1e-3); if (l > 1) x /= l; } const d = Math.hypot(x, y * 0.7); if (!behind && d < best) { best = d; this.near = t.id; }
      placed.push([((x + 1) / 2) * w, ((1 - y) / 2) * h]);
    }
    const phone = matchMedia('(pointer: coarse)').matches, /* (for a left hand the stick and the buttons have changed sides) */ turned = (at: readonly [number, number][]): [number, number][] => (phone && settings.left ? at.map(([x, y]) => [w - x, y]) : [...at]), where = turned(apart(turned(placed), Math.min(130, w * 0.24), w, h, phone)); this.tags.forEach((t, i) => {
      const b = this.els.get(t.id)!, [X, Y] = where[i]!;
      b.style.transform = `translate(-50%, -50%) translate(${X.toFixed(1)}px, ${Y.toFixed(1)}px)`; b.style.setProperty('--full', String(full !== undefined && this.holds(t.id) ? full : this.full.get(t.id)!)); b.classList.toggle('held', this.holds(t.id));
    });
  }
  shows(yes: boolean): void { if (this.root) this.root.hidden = !yes; }
  stop(): void { ALL.delete(this); this.off.abort(); this.root?.remove(); this.down.clear(); }
}
