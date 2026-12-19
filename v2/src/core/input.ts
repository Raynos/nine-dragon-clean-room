// Unified input: keyboard + mouse (pointer lock), touch (fed by the HUD), gamepad.
// Game code reads `move`, consumes look deltas and asks about actions.

export type Action =
  | 'jump' | 'dodge' | 'sprint' | 'attack' | 'heavy' | 'fire' | 'aim' | 'reload' | 'grapple' | 'interact'
  | 'holster' | 'nextMelee' | 'nextRanged' | 'skill' | 'heal' | 'map' | 'menu' | 'bag' | 'quests';

const KEYMAP: Record<string, Action> = {
  Space: 'jump', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyQ: 'grapple', KeyE: 'interact', KeyF: 'holster',
  KeyR: 'reload', KeyX: 'skill', KeyH: 'heal', KeyM: 'map', Tab: 'map', Escape: 'menu', KeyB: 'bag', KeyI: 'bag', KeyJ: 'quests', KeyL: 'quests',
  Digit1: 'nextMelee', Digit2: 'nextRanged', KeyC: 'heavy',
};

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
  onAnyInput?: () => void;

  constructor(private el: HTMLElement) {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.device = 'desktop';
      this.keys.add(e.code);
      const a = KEYMAP[e.code];
      if (a) {
        this.set(a, true);
        if (e.code === 'Tab' || e.code === 'Space') e.preventDefault();
      }
      this.onAnyInput?.();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      const a = KEYMAP[e.code];
      if (a) this.set(a, false);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      for (const a of [...this.held.keys()]) this.set(a, false);
    });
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
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) { this.set('fire', false); this.set('attack', false); }
      if (e.button === 2) { this.set('aim', false); this.set('heavy', false); }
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
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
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
      const map: [number, Action][] = [[0, 'jump'], [1, 'dodge'], [2, 'attack'], [3, 'heavy'], [4, 'grapple'], [5, 'holster'], [6, 'aim'], [7, 'fire'], [9, 'menu'], [8, 'map'], [12, 'heal'], [13, 'interact'], [14, 'nextMelee'], [15, 'nextRanged']];
      for (const [bi, a] of map) {
        const d = !!p.buttons[bi]?.pressed;
        if (d !== (this.padHeld.get(bi) ?? false)) {
          this.padHeld.set(bi, d);
          this.set(a === 'attack' && this.rangedMode ? 'fire' : a, d);
        }
      }
      break;
    }
    this.move.x = this.blocked ? 0 : x;
    this.move.y = this.blocked ? 0 : y;
    // sprint: shift held while moving (dodge fires on tap, see player)
  }
  private padHeld = new Map<number, boolean>();
}
