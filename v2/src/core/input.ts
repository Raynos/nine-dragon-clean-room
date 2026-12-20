// Unified input: keyboard + mouse (pointer lock), touch (fed by the HUD), gamepad.
// Game code reads `move`, consumes look deltas and asks about actions.

import { USUAL, type Deed, type Keys } from './keys';

export type Action =
  | 'jump' | 'dodge' | 'parry' | 'sprint' | 'attack' | 'heavy' | 'fire' | 'aim' | 'reload' | 'grapple' | 'interact'
  | 'holster' | 'nextMelee' | 'nextRanged' | 'rise' | 'reversal' | 'sweep' | 'ultimate' | 'skill' | 'heal' | 'map' | 'menu' | 'bag' | 'quests';

/** what each deed of the keys is to the game; the four ways to walk are read as they are held */
const DOES: Partial<Record<Deed, Action>> = { jump: 'jump', dodge: 'dodge', parry: 'parry', attack: 'attack', aim: 'aim', grapple: 'grapple', interact: 'interact', holster: 'holster', nextMelee: 'nextMelee',
  nextRanged: 'nextRanged', reload: 'reload', rise: 'rise', reversal: 'reversal', sweep: 'sweep', ultimate: 'ultimate',
};
const PAD_SKILLS: readonly Action[] = ['rise', 'reversal', 'sweep', 'ultimate'];

/** How far a drag of (dx, dy) CSS pixels turns the camera (rad): slow drags are precise, fast flicks turn far. */
export function touchTurn(dx: number, dy: number, sens: number): { x: number; y: number } {
  const k = sens * (0.75 + Math.min(1.1, Math.hypot(dx, dy) * 0.035));
  return { x: dx * k, y: dy * k };
}

export class Input {
  move = { x: 0, y: 0 };
  /** raw look delta in "pixels" accumulated since last consumeLook() */
  private lookX = 0;
  private lookY = 0;
  private held = new Map<Action, boolean>();
  private pressedAt = new Map<Action, number>();
  private releasedAt = new Map<Action, number>();
  private downAt = new Map<Action, number>();
  private keys = new Set<string>();
  private touchMove = { x: 0, y: 0, active: false };
  now = 0;
  pointerLocked = false;
  /** last device used: decides which HUD to show prompts for */
  device: 'touch' | 'desktop' | 'gamepad' = 'desktop';
  /** when true (a menu is open) gameplay actions are swallowed */
  blocked = false;
  /** true while a ranged weapon is drawn: LMB = fire, RMB = aim */
  rangedMode = false;
  mouseSens = 0.0023;
  touchSens = 0.0052;
  invertY = false;
  /** which key does what; `setKeys` changes it */
  private bound: Keys = USUAL;
  private byKey = new Map<string, Action>();
  onAnyInput?: () => void;

  setKeys(keys: Keys): void {
    this.letGo();
    this.bound = { ...keys };
    this.byKey = new Map(Object.entries(DOES).map(([d, a]) => [keys[d as Deed], a]));
    // (either Shift, as long as the other has no work of its own)
    const shift = keys.dodge.startsWith('Shift') && (keys.dodge === 'ShiftLeft' ? 'ShiftRight' : 'ShiftLeft');
    if (shift && !Object.values(keys).includes(shift)) this.byKey.set(shift, 'dodge');
  }
  /** a blade's press is a bow's when that is in the hand */
  private inHand(a: Action): Action { return this.rangedMode ? (a === 'attack' ? 'fire' : a) : a === 'aim' ? 'heavy' : a; }
  /** everything held is let go, and what was pressed is forgotten: a menu comes or goes */
  letGo(): void {
    this.keys.clear();
    for (const a of [...this.held.keys()]) this.set(a, false);
    this.pressedAt.clear();
  }

  /** the mouse looks again, if the browser lets it so soon; else from the first click */
  lock(): void { try { void (this.el.requestPointerLock?.() as unknown as Promise<void> | undefined)?.catch?.(() => {}); } catch { /* then so */ } }

  constructor(private el: HTMLElement) {
    this.setKeys(USUAL);
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.device = 'desktop';
      this.keys.add(e.code);
      const a = this.byKey.get(e.code);
      if (a) this.set(this.inHand(a), true);
      // (in a menu they are the page's own: the next button, and press it)
      if (!this.blocked && (a || e.code === 'Tab' || e.code === 'Space') && !e.metaKey) e.preventDefault();
      this.onAnyInput?.();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      const a = this.byKey.get(e.code);
      if (a) for (const x of a === 'attack' ? ['attack', 'fire'] as const : a === 'aim' ? ['aim', 'heavy'] as const : [a]) this.set(x, false);
    });
    window.addEventListener('blur', () => this.letGo());
    el.addEventListener('mousedown', (e) => {
      if ((e as any).sourceCapabilities?.firesTouchEvents) return;
      this.device = 'desktop';
      this.onAnyInput?.();
      if (!this.pointerLocked && !this.blocked) {
        el.requestPointerLock?.();
        return;
      }
      if (e.button === 0) this.set(this.rangedMode ? 'fire' : 'attack', true);
      if (e.button === 2) this.set(this.rangedMode ? 'aim' : 'heavy', true);
      if (e.button === 3 || e.button === 4) { e.preventDefault(); this.set('parry', true); }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) { this.set('fire', false); this.set('attack', false); }
      if (e.button === 2) { this.set('aim', false); this.set('heavy', false); }
      if (e.button === 3 || e.button === 4) { e.preventDefault(); this.set('parry', false); }
    });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('mousemove', (e) => {
      if (!this.pointerLocked) return;
      this.lookX += e.movementX * this.mouseSens;
      this.lookY += e.movementY * this.mouseSens;
    });
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === el;
    });
    window.addEventListener('wheel', (e) => {
      if (!this.pointerLocked) return;
      this.set(e.deltaY > 0 ? 'nextRanged' : 'nextMelee', true);
      this.set(e.deltaY > 0 ? 'nextRanged' : 'nextMelee', false);
    }, { passive: true });
  }

  // ---- fed by the touch HUD
  setTouchMove(x: number, y: number, active: boolean) {
    this.touchMove.x = x; this.touchMove.y = y; this.touchMove.active = active;
    if (active) this.device = 'touch';
  }
  /** dx, dy in CSS pixels */
  addTouchLook(dx: number, dy: number) {
    const t = touchTurn(dx, dy, this.touchSens);
    this.lookX += t.x;
    this.lookY += t.y;
    this.device = 'touch';
  }
  addLookRadians(dx: number, dy: number) {
    this.lookX += dx;
    this.lookY += dy;
  }
  set(a: Action, down: boolean) {
    const was = this.held.get(a) ?? false;
    if (down && !was) {
      this.pressedAt.set(a, this.now);
      this.downAt.set(a, this.now);
    }
    if (!down && was) this.releasedAt.set(a, this.now);
    this.held.set(a, down);
  }
  tap(a: Action) {
    this.set(a, true);
    this.set(a, false);
  }

  // ---- read by the game
  isHeld(a: Action): boolean {
    return !this.blocked && (this.held.get(a) ?? false);
  }
  /** seconds the action has been held, 0 if not held */
  heldFor(a: Action): number {
    return this.isHeld(a) ? this.now - (this.downAt.get(a) ?? this.now) : 0;
  }
  /** true once if the action was pressed within `buffer` seconds; consumes it */
  consume(a: Action, buffer = 0.16): boolean {
    if (this.blocked) return false;
    const t = this.pressedAt.get(a);
    if (t === undefined || this.now - t > buffer) return false;
    this.pressedAt.delete(a);
    return true;
  }
  /** like consume but ignores `blocked` (menus) */
  consumeUi(a: Action): boolean {
    const t = this.pressedAt.get(a);
    if (t === undefined || this.now - t > 0.3) return false;
    this.pressedAt.delete(a);
    return true;
  }
  /** true once when released; gives how long it was held */
  consumeRelease(a: Action): number {
    const t = this.releasedAt.get(a);
    if (t === undefined) return -1;
    this.releasedAt.delete(a);
    return t - (this.downAt.get(a) ?? t);
  }
  consumeLook(out: { x: number; y: number }) {
    out.x = this.blocked ? 0 : this.lookX;
    out.y = this.blocked ? 0 : this.lookY * (this.invertY ? -1 : 1);
    this.lookX = 0;
    this.lookY = 0;
  }

  update(time: number) {
    this.now = time;
    let x = 0, y = 0;
    const b = this.bound;
    if (this.keys.has(b.forward) || this.keys.has('ArrowUp')) y += 1;
    if (this.keys.has(b.back) || this.keys.has('ArrowDown')) y -= 1;
    if (this.keys.has(b.right) || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has(b.left) || this.keys.has('ArrowLeft')) x -= 1;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    if (this.touchMove.active) { x = this.touchMove.x; y = this.touchMove.y; }
    // gamepad
    const pads = navigator.getGamepads?.() ?? [];
    for (const p of pads) {
      if (!p) continue;
      const ax = p.axes[0] ?? 0, ay = p.axes[1] ?? 0;
      if (Math.hypot(ax, ay) > 0.18) { x = ax; y = -ay; this.device = 'gamepad'; }
      const rx = p.axes[2] ?? 0, ry = p.axes[3] ?? 0;
      if (Math.hypot(rx, ry) > 0.14) { this.lookX += rx * 0.045; this.lookY += ry * 0.035; }
      const map: [number, Action][] = [[0, 'jump'], [1, 'dodge'], [2, 'attack'], [3, 'heavy'], [4, 'grapple'], [5, 'holster'], [6, this.rangedMode ? 'aim' : 'parry'], [7, 'fire'], [9, 'menu'], [8, 'map'], [12, 'heal'], [13, 'interact'], [14, 'nextMelee'], [15, 'nextRanged']];
      for (const [bi, a] of map) {
        const d = !!p.buttons[bi]?.pressed;
        const was = this.padHeld.get(bi);
        // Hold the left stick button and tap a face button for a technique.
        // Keep the binding from press to release, even across a weapon change.
        if (d && !was) {
          const action = bi < 4 && p.buttons[10]?.pressed ? PAD_SKILLS[bi] : a === 'attack' && this.rangedMode ? 'fire' : a;
          this.padHeld.set(bi, action);
          this.set(action, true);
        } else if (!d && was) { this.padHeld.delete(bi); this.set(was, false); }
      }
      break;
    }
    this.move.x = this.blocked ? 0 : x;
    this.move.y = this.blocked ? 0 : y;
    // sprint: shift held while moving (dodge fires on tap, see player)
  }
  private padHeld = new Map<number, Action>();
}
