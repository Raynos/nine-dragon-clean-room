// Unified input: keyboard + mouse (pointer lock), touch (fed by the HUD), gamepad.
// Game code reads `move`, consumes look deltas and asks about actions.

import { USUAL, type Deed, type Keys } from './keys';
import { padAction, THUMB_HOLD } from './sheet';
import type { Finder } from '../photos/finder';

export type Action =
  | 'jump' | 'dodge' | 'parry' | 'sprint' | 'attack' | 'heavy' | 'fire' | 'aim' | 'reload' | 'grapple' | 'fly' | 'interact'
  | 'holster' | 'nextMelee' | 'nextRanged' | 'rise' | 'reversal' | 'sweep' | 'ultimate' | 'map' | 'menu' | 'bag' | 'character' | 'log' | 'view' | 'photo';

/** what each deed of the keys is to the game; the four ways to walk are read as they are held */
const DOES: Partial<Record<Deed, Action>> = { jump: 'jump', dodge: 'dodge', parry: 'parry', attack: 'attack', aim: 'aim', grapple: 'grapple', fly: 'fly', interact: 'interact', holster: 'holster', nextMelee: 'nextMelee',
  nextRanged: 'nextRanged', reload: 'reload', rise: 'rise', reversal: 'reversal', sweep: 'sweep', ultimate: 'ultimate',
  map: 'map', bag: 'bag', character: 'character', log: 'log', pause: 'menu', view: 'view', photo: 'photo',
};
const MOUSE = .0023, TOUCH = .0052;

/** How far a drag of (dx, dy) CSS pixels turns the camera (rad): slow drags are precise, fast flicks turn far. */
export function touchTurn(dx: number, dy: number, sens: number): { x: number; y: number } {
  const k = sens * (0.75 + Math.min(1.1, Math.hypot(dx, dy) * 0.035));
  return { x: dx * k, y: dy * k };
}

export class Input {
  move = { x: 0, y: 0 };
  /** Requested radians accumulated since the last picture. */
  private lookX = 0;
  private lookY = 0;
  private carryX = 0;
  private carryY = 0;
  private turnRate = 0;
  private owners = new Map<string, Action>();
  private held = new Set<Action>();
  private pressedAt = new Map<Action, number>();
  private releasedAt = new Map<Action, number>();
  private downAt = new Map<Action, number>();
  /** still held, and used up: `spends` */
  private spent = new Set<Action>();
  private keys = new Set<string>();
  private touchMove = { x: 0, y: 0, active: false };
  now = 0;
  pointerLocked = false;
  /** last device used: decides which HUD to show prompts for. (A phone is one from the start: until his first tap it would tell him keys) */
  device: 'touch' | 'desktop' | 'gamepad' = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 'touch' : 'desktop';
  private paused = false;
  /** When a menu takes control, held presses and buffered look belong to the previous view. */
  get blocked(): boolean { return this.paused; }
  set blocked(on: boolean) {
    if (on && !this.paused) this.letGo();
    this.paused = on;
  }
  /** true while a ranged weapon is drawn: LMB = fire, RMB = aim */
  rangedMode = false;
  finder: Finder | null = null;
  /** Menu, focus and layout changes cancel a draw, even between two ticks. */
  releases = 0;
  mouseSens = MOUSE;
  touchSens = TOUCH;
  private padSens = 1;
  vibration = 1;
  invertY = false;
  /** which key does what; `setKeys` changes it */
  private bound: Keys = USUAL;
  private byKey = new Map<string, Action>();
  onAnyInput?: () => void;
  onLetGo?: () => void;

  /** The settings sheet also calls this when only the volume changed.
   * Keep held buttons unless their bindings really changed. */
  controls({ keys, turn, invert, vibration = 1 }: { keys: Keys; turn: number; invert: boolean; vibration?: number }): void {
    if ((Object.keys(this.bound) as Deed[]).some((k) => this.bound[k] !== keys[k])) this.setKeys(keys);
    this.mouseSens = MOUSE * turn; this.touchSens = TOUCH * turn; this.padSens = turn; this.invertY = invert;
    this.vibration = vibration;
  }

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
    this.releases++;
    this.keys.clear();
    this.owners.clear();
    this.held.clear();
    this.spent.clear();
    this.pressedAt.clear();
    this.releasedAt.clear();
    this.downAt.clear();
    this.setTouchMove(0, 0, false);
    this.lookX = this.lookY = this.move.x = this.move.y = 0;
    this.carryX = this.carryY = this.turnRate = 0;
    this.onLetGo?.();
  }

  /** the last time the mouse went, somebody here had given it back. If not, he pressed Escape, and that is the pause */ gaveBack = false;
  /** The mouse is his, for buttons: at a table, in a window, in a talk. Only this way, never with the browser's own word: the pause can't tell that from Escape */
  frees(): void { if (!document.pointerLockElement) return; this.gaveBack = true; document.exitPointerLock(); }
  /** the mouse looks again, if the browser lets it so soon; else from the first click. Not from a finger: with the mouse caught, no touch reaches the stick any more */
  lock(): void { if (this.device === 'touch') return; try { void (this.el.requestPointerLock?.() as unknown as Promise<void> | undefined)?.catch?.(() => {}); } catch { /* then so */ } }

  constructor(private el: HTMLElement) {
    this.setKeys(USUAL);
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.device = 'desktop';
      const a = this.byKey.get(e.code);
      if (!this.blocked) {
        this.keys.add(e.code);
        if (a) this.press(`key:${e.code}`, this.inHand(a));
      }
      // (in a menu they are the page's own: the next button, and press it)
      if (!this.blocked && (a || e.code === 'Tab' || e.code === 'Space') && !e.metaKey) e.preventDefault();
      this.onAnyInput?.();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      this.release(`key:${e.code}`);
    });
    window.addEventListener('blur', () => this.letGo());
    window.addEventListener('pagehide', () => this.letGo());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.letGo(); });
    el.addEventListener('mousedown', (e) => {
      if ((e as any).sourceCapabilities?.firesTouchEvents) return;
      this.device = 'desktop';
      this.onAnyInput?.();
      if (this.blocked) return;
      if (!this.pointerLocked) {
        this.lock();
        // A left click claiming the pointer is a focus click. A right click is an explicit sights/strike command.
        if (e.button !== 2) return;
      }
      const action = this.inHand(e.button === 0 ? 'attack' : e.button === 2 ? 'aim' : 'parry');
      if (e.button === 0 || e.button === 2 || e.button === 3 || e.button === 4) this.press(`mouse:${e.button}`, action);
      if (e.button === 3 || e.button === 4) e.preventDefault();
    });
    window.addEventListener('mouseup', (e) => {
      this.release(`mouse:${e.button}`);
      if (e.button === 3 || e.button === 4) e.preventDefault();
    });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('mousemove', (e) => {
      if (!this.pointerLocked) return;
      this.lookX += e.movementX * this.mouseSens;
      this.lookY += e.movementY * this.mouseSens;
    });
    document.addEventListener('pointerlockchange', () => {
      if (this.pointerLocked && document.pointerLockElement !== el) {
        for (const owner of this.owners.keys()) if (owner.startsWith('mouse:')) this.release(owner, true);
        this.lookX = this.lookY = 0;
      }
      this.pointerLocked = document.pointerLockElement === el; if (this.pointerLocked) this.gaveBack = false;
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
    const owner = `virtual:${a}`;
    if (!down) this.release(owner); else if (!this.blocked) this.press(owner, a);
  }
  cancel(a: Action): void { this.release(`virtual:${a}`, true); }
  private press(owner: string, a: Action): void {
    if (this.owners.has(owner)) return;
    if (!this.held.has(a)) {
      this.pressedAt.set(a, this.now);
      this.downAt.set(a, this.now);
      this.held.add(a);
    }
    this.owners.set(owner, a);
  }
  private release(owner: string, cancel = false): void {
    const a = this.owners.get(owner);
    if (!a) return;
    this.owners.delete(owner);
    for (const held of this.owners.values()) if (held === a) return;
    this.held.delete(a);
    if (this.spent.delete(a)) return;
    if (cancel) { this.pressedAt.delete(a); this.releasedAt.delete(a); } else this.releasedAt.set(a, this.now);
  }
  tap(a: Action) {
    this.set(a, true);
    this.set(a, false);
  }
  switchView(): void { this.tap('view'); }

  // ---- read by the game
  isHeld(a: Action): boolean {
    return !this.blocked && this.held.has(a) && !this.spent.has(a);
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
  /** That press has done its work: nobody hears of it any more, held or not, until it is let go and he presses again */
  spends(a: Action): void {
    this.pressedAt.delete(a);
    this.releasedAt.delete(a);
    if (this.held.has(a)) this.spent.add(a);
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
  consumeLook(out: { x: number; y: number }, dt = 0) {
    let x = this.blocked ? 0 : this.lookX, y = this.blocked ? 0 : this.lookY;
    this.lookX = this.lookY = 0;
    if (dt > 0 && this.device === 'touch' && !this.pointerLocked && !this.blocked && !this.rangedMode) {
      // A browser can deliver a whole flick between two pictures. Respond
      // on this one, carrying the excess in the original direction. Never
      // make a reversing thumb wait for the old turn to finish.
      if (x * this.carryX + y * this.carryY < 0) this.turnRate = 0;
      if (x * this.carryX >= 0) x += this.carryX;
      if (y * this.carryY >= 0) y += this.carryY;
      // A deliberate about-turn still needs *all* of its angle. Raise
      // the speed to finish even a long flick in 160 ms at 25 Hz or up.
      const arc = Math.hypot(x, y);
      this.turnRate = Math.max(this.turnRate, arc / .16);
      const step = Math.max(Math.min(.164, dt * (Math.PI / .62)), Math.min(.04, dt) * this.turnRate);
      if (arc - step > 1e-10) {
        const take = step / arc, keep = 1 - take;
        this.carryX = x * keep; this.carryY = y * keep;
        x *= take; y *= take;
      } else this.carryX = this.carryY = this.turnRate = 0;
    } else this.carryX = this.carryY = this.turnRate = 0;
    out.x = x;
    out.y = y * (this.invertY ? -1 : 1);
  }

  update(time: number) {
    this.now = time;
    // a thumb kept on the sights asks for a full magazine: there is no disc to spare for it
    if (this.owners.get('virtual:aim') !== 'aim') this.kept = false;
    else if (!this.kept && this.heldFor('aim') >= THUMB_HOLD) { this.kept = true; this.tap('reload'); }
    let x = 0, y = 0;
    const b = this.bound;
    if (this.keys.has(b.forward) || this.keys.has('ArrowUp')) y += 1;
    if (this.keys.has(b.back) || this.keys.has('ArrowDown')) y -= 1;
    if (this.keys.has(b.right) || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has(b.left) || this.keys.has('ArrowLeft')) x -= 1;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    if (this.touchMove.active) { x = this.touchMove.x; y = this.touchMove.y; }
    const p = navigator.getGamepads?.().find((pad) => pad?.connected);
    const pad = p?.index ?? null;
    if (pad !== this.pad) {
      for (const bi of this.padHeld) this.release(`pad:${bi}`, true);
      this.padHeld.clear();
      this.pad = pad;
    }
    if (p) {
      const ax = p.axes[0] ?? 0, ay = p.axes[1] ?? 0;
      const rx = p.axes[2] ?? 0, ry = p.axes[3] ?? 0;
      if (!this.blocked && !document.hidden) {
        if (Math.hypot(ax, ay) > 0.18) { x = ax; y = -ay; this.device = 'gamepad'; }
        if (Math.hypot(rx, ry) > 0.14) { this.lookX += rx * 0.045 * this.padSens; this.lookY += ry * 0.035 * this.padSens; this.device = 'gamepad'; }
      }
      for (let bi = 0; bi < p.buttons.length; bi++) {
        const d = !!p.buttons[bi]?.pressed;
        const was = this.padHeld.has(bi);
        // Hold the left stick button and tap a face button for a technique.
        // Keep the binding from press to release, even across a weapon change.
        if (d && !was) {
          this.padHeld.add(bi);
          if (this.blocked || document.hidden) continue;
          this.device = 'gamepad';
          const action = this.finder && bi === 7 ? 'photo' : this.finder && bi === 6 ? 'aim' :
            padAction(bi, this.rangedMode, !!p.buttons[10]?.pressed);
          if (action) this.press(`pad:${bi}`, action);
        } else if (!d && was) { this.padHeld.delete(bi); this.release(`pad:${bi}`); }
      }
    }
    this.move.x = this.blocked ? 0 : x;
    this.move.y = this.blocked ? 0 : y;
    // sprint: shift held while moving (dodge fires on tap, see player)
  }
  private kept = false;
  private pad: number | null = null;
  private padHeld = new Set<number>();
}
