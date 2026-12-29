// Mission 20's three actions hang where their things are. The switch goes under both thumbs.
// Nothing starts selected. A hold or two separate presses confirm an action. Pull times the lever itself.
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import { Input } from '../../core/input';
import { press as binding } from '../../core/sheet';
import type { Vec } from '../../core/hook';
import { keyName, type Deed } from '../../core/keys';
import { settings } from '../../ui/settings';
import { thumbLayout, type Insets } from '../../ui/thumbs';
import { safeArea } from '../../ui/touch';
import './tags.css';

export interface Tag {
  readonly id: string; readonly text: string; at(): Vec;
  /** The choice borrows a remappable key. Its ordinary action also works while looking at it. */
  readonly key?: Deed;
  /** On the lever the action always works, wherever the camera looks. */
  readonly act?: 'interact' | 'attack';
}
const ALL = new Set<Tags>();
/** the ones that hang there now: for whoever plays it by keys in a walk */ export const tagsNow = (): string[] => [...ALL].flatMap((t) => t.tags.map((x) => x.id));
/** so near to the middle of the picture he looks at it (as a part of its half) */ const LOOKS = 0.34;

/** px: how tall one is, with air to the next */ const TALL = 66;
const NONE: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
/** Where the signs hang (their middles, px), each as near as can be to where its thing is, and never one over another: a finger that meant "Cut" lay on "Hold out a hand", and that is chosen once and for good.
 *  `half`: half of how wide one is at most. On a phone they keep off the stick and the thumb's buttons as well */
export function apart(at: readonly (readonly [number, number])[], half: number, w: number, h: number, phone: boolean, safe = NONE): [number, number][] {
  const wide = w > h, discs = phone ? Object.values(thumbLayout(w, h, safe).buttons) : [];
  const l = safe.left + half + (phone && wide ? 160 : 0);
  const r = (phone && wide ? Math.min(...discs.map(d => d.x - d.r)) : w - safe.right) - half;
  const top = safe.top + (phone && !wide ? 226 : 106);
  const low = phone && !wide ? Math.min(...discs.map(d => d.y - d.r)) - 36 : h - safe.bottom - 96;
  // A short portrait has room for the last sign beside the buttons, on the stick side.
  const alongside = phone && !wide && low < top + (at.length - 1) * TALL;
  const x = (v: number): number => alongside ? l : l > r ? (l + r) / 2 : Math.min(r, Math.max(l, v));
  const y = (v: number): number => Math.max(top, Math.min(low, v));
  const out = at.map(([a, b]): [number, number] => [x(a), y(b)]), meet = (a: readonly number[], b: readonly number[]): boolean => Math.abs(a[0]! - b[0]!) < 2 * half && Math.abs(a[1]! - b[1]!) < TALL; if (!(phone && out.length > 2) && !out.some((a, i) => out.some((b, k) => k > i && meet(a, b)))) return out;
  // (two of them meet, or it is a phone and there are three: then all stand in one column in their own order, round the height they had. By height they changed places as the lens breathed)
  const mid = y(out.reduce((n, a) => n + a[1], 0) / out.length), from = Math.max(top, Math.min(low - (out.length - 1) * TALL, mid - ((out.length - 1) * TALL) / 2)); out.forEach((a, n) => { a[1] = from + n * TALL; }); return out;
}

/** When the controls leave and the camera cuts to the paper, keep the grips in reach and the pen clear. */
export function grips(w: number, h: number, safe: Insets, shared: boolean, left: boolean): [number, number][] {
  const { rest } = thumbLayout(w, h, safe);
  const a: [number, number] = [rest.x, rest.y], b: [number, number] = [w - safe.right - (rest.x - safe.left), rest.y];
  return shared ? [left ? a : b] : [a, b];
}

export class Tags {
  private readonly root: HTMLElement | null;
  private readonly els = new Map<string, HTMLButtonElement>();
  private readonly off = new AbortController();
  private readonly v = new THREE.Vector3();
  private safe = NONE;
  private near: string | null = null;
  private visible = true;
  /** A finger, a physical key or a game action owns its press until release. */
  private readonly down = new Map<string, string>();
  private readonly previous = new Set<NonNullable<Tag['act']>>();
  private readonly acts = new Set<NonNullable<Tag['act']>>();
  private tapping = false;
  private armed: string | null = null;
  private confirmed: string | null = null;
  private readonly latched = new Set<string>();
  private dropped = false;
  readonly full = new Map<string, number>();

  constructor(private readonly game: Pick<Game, 'camera' | 'hand'>, readonly tags: readonly Tag[], /** No duration on the lever. Pull keeps its own time. */ private readonly secs?: number) {
    ALL.add(this);
    for (const t of tags) { this.full.set(t.id, 0); if (t.act) this.acts.add(t.act); }
    this.cancel();
    if (typeof document === 'undefined') { this.root = null; return; }
    const root = (this.root = document.createElement('div')), { signal } = this.off;
    this.safe = safeArea();
    const { hand } = game;
    if (hand instanceof Input) {
      hand.frees();
      // The bag, pause and key editor stop simulation. Release with the rest of the controls,
      // even if the whole interruption happens between ticks.
      const before = hand.onLetGo, release = () => { before?.(); this.cancel(); };
      hand.onLetGo = release;
      signal.addEventListener('abort', () => { if (hand.onLetGo === release) hand.onLetGo = before; });
    }
    root.className = 'm20-tags';
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', secs ? 'Choose an action' : 'Pull the lever');
    const help = document.createElement('div'), words = document.createElement('span'), mode = document.createElement('button');
    help.className = 'm20-help';
    words.id = 'm20-instruction';
    words.setAttribute('role', 'status');
    mode.type = 'button';
    mode.addEventListener('click', () => {
      if (this.armed || this.latched.size) this.cancel(); else this.switchMode();
      this.instructions();
    });
    for (const t of tags) {
      const b = document.createElement('button'), s = document.createElement('span');
      b.type = 'button'; b.className = 'm20-tag'; b.setAttribute('aria-describedby', words.id);
      s.textContent = t.text; b.append(document.createElement('b'), s); root.append(b); this.els.set(t.id, b);
      const source = (e: PointerEvent) => 'finger' + e.pointerId;
      const outside = (e: PointerEvent) => {
        const r = b.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      b.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || !this.live) return;
        e.preventDefault(); e.stopPropagation();
        // Touch has implicit capture. A phone may already have withdrawn that contact.
        if (e.pointerType !== 'touch') b.setPointerCapture(e.pointerId);
        this.press(t.id, source(e));
      });
      b.addEventListener('pointermove', (e) => {
        if (this.down.has(source(e)) && outside(e)) this.cancel();
      });
      let lifted = false;
      b.addEventListener('pointerup', e => {
        // Some touch adapters send a click immediately after lifting the same finger.
        lifted = true; queueMicrotask(() => { lifted = false; });
        if (this.down.has(source(e)) && outside(e)) this.cancel();
        else this.lets(t.id, source(e));
      });
      for (const end of ['pointercancel', 'lostpointercapture'] as const) b.addEventListener(end, e => { if (this.down.has(source(e))) this.cancel(); });
      b.addEventListener('contextmenu', e => e.preventDefault());
      b.addEventListener('blur', () => { if (this.down.has('Enter') || this.down.has('Space')) this.cancel(); });
      // Activation by an accessibility switch has no down/up interval. Always ask again.
      b.addEventListener('click', e => {
        if (lifted || e.detail !== 0 || !this.live) return;
        if (!this.tapping) this.switchMode();
        this.press(t.id); this.lets(t.id);
      });
    }
    help.append(words, mode); root.append(help); document.body.append(root); this.instructions();
    const buttons = [...this.els.values(), mode];
    addEventListener('keydown', e => {
      if (!this.live || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Escape') { this.cancel(); return; }
      const focused = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (e.code === 'Tab') {
        e.preventDefault(); e.stopImmediatePropagation();
        const n = focused < 0 ? (e.shiftKey ? buttons.length - 1 : 0) : (focused + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
        buttons[n]!.focus({ preventScroll: true }); return;
      }
      const select = focused >= 0 && (e.code === 'Enter' || e.code === 'Space');
      const aim = !select && this.secs && e.code === settings.keys.interact;
      const t = select ? tags[focused] : tags.find(x => {
        const deed = x.key ?? x.act;
        return aim ? x.act === 'interact' && x.id === this.near : deed && settings.keys[deed] === e.code;
      });
      if (!(t || select)) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) { if (t) this.press(t.id, aim ? 'aimed' : e.code); else mode.click(); }
    }, { signal, capture: true });
    addEventListener('keyup', e => {
      const owner = e.code === settings.keys.interact && this.down.has('aimed') ? 'aimed' : e.code;
      const id = this.down.get(owner);
      if (id) { e.preventDefault(); this.lets(id, owner); }
    }, { signal, capture: true });
    const interrupt = () => this.cancel();
    addEventListener('blur', interrupt, { signal });
    addEventListener('pagehide', interrupt, { signal });
    addEventListener('resize', () => { this.cancel(); this.safe = safeArea(); }, { signal });
    document.addEventListener('visibilitychange', interrupt, { signal });
  }

  private get live(): boolean {
    return this.visible && !this.off.signal.aborted && !(this.game.hand instanceof Input && this.game.hand.blocked)
      && (typeof document === 'undefined' || !(document.hidden || document.body.matches('.paused, .over, .loading, .titled')));
  }
  private instructions(): void {
    if (!this.root) return;
    const help = this.root.lastElementChild!, words = help.firstElementChild!, mode = help.lastElementChild!;
    const touch = matchMedia('(pointer: coarse)').matches, use = touch ? 'Tap' : 'Press';
    const selected = this.tags.find(t => t.id === this.armed);
    const text = this.secs
      ? !this.tapping ? `Hold for ${this.secs} s · Release to cancel` : selected ? `${use} “${selected.text}” again to confirm` : `${use} once, then again to confirm`
      : this.tapping ? `${use} ${this.tags.length > 1 ? 'each hand once' : 'once to pull'} · Again to release` : `Hold ${this.tags.length > 1 ? 'both together' : 'until it catches'} · Release to cancel`;
    const toggle = selected || this.latched.size ? 'Cancel' : this.tapping ? 'Use holds' : this.secs ? touch ? 'Use two taps' : 'Use two presses' : touch ? 'Use taps' : 'Use presses';
    if (text !== words.textContent) words.textContent = text;
    if (toggle !== mode.textContent) mode.textContent = toggle;
  }
  switchMode(): void { this.cancel(); this.tapping = !this.tapping; }
  cancel(): void {
    if (!this.secs && (this.down.size || this.latched.size)) this.dropped = true;
    this.down.clear(); this.latched.clear(); this.confirmed = this.armed = null;
    for (const t of this.tags) this.full.set(t.id, 0);
    for (const a of this.acts) if (this.game.hand.isHeld(a)) this.previous.add(a);
  }
  press(id: string, owner = id): void {
    if (!this.live || !this.full.has(id) || this.down.has(owner)) return;
    if (this.secs && this.down.size) { this.cancel(); return; }
    this.down.set(owner, id);
  }
  lets(id: string, owner = id): void {
    if (this.down.get(owner) !== id) return;
    this.down.delete(owner); this.full.set(id, 0);
    if (!this.live) { this.cancel(); return; }
    if (!this.secs) {
      if (this.tapping) {
        if (this.latched.has(id)) this.latched.delete(id);
        else this.latched.add(id);
      }
      if (!this.holds(id)) this.dropped = true;
    } else if (this.tapping) {
      if (this.armed === id) this.confirmed = id;
      else this.armed = id;
    }
  }
  holds(id: string): boolean {
    if (this.tapping) return this.latched.has(id);
    for (const pressed of this.down.values()) if (pressed === id) return true;
    return false;
  }
  /** Let the weight take the lever back even if a hand fell away and returned between ticks. */
  pulling(): boolean {
    if (!this.live) this.cancel(); else this.actions();
    const held = !this.dropped && this.tags.every(t => this.holds(t.id));
    this.dropped = false;
    return held;
  }
  /** The use button takes the choice he was looking at on first press. Turning away cancels it. */
  private actions(): void {
    // The physical Use key can also go up and down between two polls.
    const gaze = this.down.get('aimed');
    if (gaze && gaze !== this.near) this.cancel();
    for (const a of this.acts) {
      const owner = 'action-' + a, pressed = this.down.get(owner);
      const target = this.tags.find(t => t.act === a && (!t.key || t.id === this.near));
      if (pressed && pressed !== target?.id) { this.cancel(); continue; }
      if (!this.game.hand.isHeld(a)) {
        this.previous.delete(a);
        if (pressed) this.lets(pressed, owner);
      } else if (!this.previous.has(a)) {
        this.previous.add(a);
        if (target) this.press(target.id, owner);
      }
    }
  }
  tick(dt: number): string | null {
    if (!this.live) { this.cancel(); return null; }
    this.actions();
    if (!this.secs) return null;
    if (this.tapping) return this.confirmed;
    for (const t of this.tags) {
      const k = this.holds(t.id) ? Math.min(1, this.full.get(t.id)! + dt / this.secs) : 0;
      this.full.set(t.id, k);
      if (k >= 1) return t.id;
    }
    return null;
  }
  /** Once a picture, using the mission camera. During a pull the lens cuts away to the paper. Leave both targets under the fingers. */
  draw(full?: number): void {
    const { root, v, game: { camera, hand } } = this;
    if (!root || !this.visible) return;
    const { innerWidth: w, innerHeight: h } = window;
    let best = LOOKS; this.near = null;
    const placed: [number, number][] = [];
    for (const t of this.tags) {
      const p = t.at(); v.set(p.x, p.y, p.z).applyMatrix4(camera.matrixWorldInverse); const behind = v.z > -0.1; v.applyMatrix4(camera.projectionMatrix); let { x, y } = v; if (behind) { x = -x; y = -1; const l = Math.max(Math.abs(x), 1e-3); if (l > 1) x /= l; } const d = Math.hypot(x, y * 0.7); if (!behind && d < best) { best = d; this.near = t.id; }
      const px = ((x + 1) / 2) * w;
      placed.push([w >= 960 ? (px < w / 2 ? Math.min(px, w * 0.32) : Math.max(px, w * 0.68)) : px, ((1 - y) / 2) * h]);
    }
    const phone = matchMedia('(pointer: coarse)').matches, pad = hand instanceof Input && hand.device === 'gamepad';
    const turned = (at: readonly [number, number][]): [number, number][] => (phone && settings.left ? at.map(([x, y]) => [w - x, y]) : [...at]);
    const safe = phone && settings.left ? { ...this.safe, left: this.safe.right, right: this.safe.left } : this.safe;
    const where = phone && !this.secs ? grips(w, h, this.safe, this.tags.length === 1, settings.left)
      : turned(apart(turned(placed), Math.min(130, w * 0.24), w, h, phone, safe));
    this.instructions();
    this.tags.forEach((t, i) => {
      const b = this.els.get(t.id)!, [X, Y] = where[i]!, key = t.key ?? t.act;
      const cap = pad && t.act ? (!t.key || this.near === t.id ? binding(t.act, 'gamepad', settings.keys).caps.join(' + ') : '') : phone || !key ? '' : keyName(settings.keys[key]);
      if (b.firstElementChild!.textContent !== cap) b.firstElementChild!.textContent = cap;
      if (!b.style.transform || !(this.down.size || this.latched.size)) b.style.transform = `translate(-50%, -50%) translate(${X.toFixed(1)}px, ${Y.toFixed(1)}px)`;
      const held = this.holds(t.id), selected = this.armed === t.id;
      b.style.setProperty('--full', String(full !== undefined && held ? full : this.full.get(t.id)!));
      b.classList.toggle('held', held || selected);
      if (b.getAttribute('aria-pressed') !== String(held || selected)) b.setAttribute('aria-pressed', String(held || selected));
    });
  }
  shows(yes: boolean): void { this.visible = yes; if (!yes) this.cancel(); if (this.root) this.root.hidden = !yes; }
  stop(): void { ALL.delete(this); this.off.abort(); this.root?.remove(); this.cancel(); }
}
