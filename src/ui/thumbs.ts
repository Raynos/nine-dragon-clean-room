// What two thumbs on glass mean: a stick on the left, a drag to look, and buttons on the right (or all of it the other
// way round, for a left hand: ui/settings.ts). The cut is the largest and under the thumb itself, the rest go round it, each in a place of its own, so no button ever moves under a thumb. Plain
// numbers in CSS pixels, no DOM (touch.ts feeds and draws it), so the tests play the course through it.

export type ThumbAction = 'jump' | 'dodge' | 'parry' | 'grapple' | 'attack' | 'fire' | 'aim' | 'holster' | 'nextMelee' | 'nextRanged' | 'draw';
type Press = Exclude<ThumbAction, 'draw'> | 'sprint';
/** The technique wheel keeps its place. A separate disc operates the same
 * draw/stow binding as the keyboard and pad. */
const press = (a: ThumbAction | 'sprint'): Press => a === 'draw' ? 'holster' : a;
export const ALWAYS: readonly ThumbAction[] = ['jump', 'dodge', 'grapple'];
/** never more than this many on the screen */
export const MOST = 7;
/** where the thumbs' wishes go (core/input.ts) */
export interface ThumbSink {
  setTouchMove(x: number, y: number, active: boolean): void;
  addTouchLook(dx: number, dy: number): void;
  set(a: Press, down: boolean): void;
  cancel?(a: Press): void;
  switchView?(): void;
}
export interface Insets { top: number; right: number; bottom: number; left: number }
export interface Disc { x: number; y: number; r: number }
export interface ThumbLayout {
  /** a thumb that lands in here takes the stick; the stick comes to the thumb */
  stickZone: { x0: number; x1: number; y0: number };
  /** the stick is under the right thumb, the buttons are under the left */
  left: boolean;
  /** where the stick waits */
  rest: Disc;
  buttons: Record<ThumbAction, Disc>;
}

/** A tap still switches weapons. A hold or slide opens the techniques inward.
 * The same direction always selects the same technique as more are unlocked. */
export function techniqueDiscs(layout: ThumbLayout): Disc[] {
  const b = layout.buttons.holster, to = layout.left ? 1 : -1;
  return [[37, -83], [86, -31], [86, 31], [37, 83]].map(([dx, dy]) => ({ x: b.x + to * dx, y: b.y + dy, r: 26 }));
}

export class TechniqueGesture {
  private moving = false;
  private x: number;
  private y: number;
  readonly discs: Disc[];
  constructor(readonly id: number, private layout: ThumbLayout, private x0: number, private y0: number, private start: number) {
    this.x = x0; this.y = y0;
    this.discs = techniqueDiscs(layout);
  }
  move(x: number, y: number): void {
    this.x = x; this.y = y;
    if (Math.hypot(x - this.x0, y - this.y0) >= 21) this.moving = true;
  }
  open(now: number): boolean { return this.moving || now - this.start >= 190; }
  /** the finger is on the disc it began on */
  get home(): boolean { const b = this.layout.buttons.holster; return Math.hypot(this.x - b.x, this.y - b.y) <= b.r + 8; }
  get selected(): number {
    if (this.home) return -1;
    let index = -1, distance = 43;
    this.discs.forEach((d, i) => {
      const away = Math.hypot(d.x - this.x, d.y - this.y);
      if (away < distance) { index = i; distance = away; }
    });
    return index;
  }
}

/** thumb travel (px) for a full run */
export const STICK_R = 50;
/** pushed this far past it, the run becomes a sprint */
export const SPRINT_R = STICK_R * 1.45;
/** further, and the stick's base comes along */
const TRAIL_R = STICK_R * 1.7;
const DEAD = 0.14;
/** a button takes a thumb this far outside its rim */
const REACH = 8;
/** a thumb on a button turns the camera only once it has moved this far: a tap never does */
const SLOP = 10;

export function thumbLayout(w: number, h: number, safe: Insets, left = false): ThumbLayout {
  if (left) {
    const l = thumbLayout(w, h, { ...safe, left: safe.right, right: safe.left }), over = (d: Disc): Disc => ({ ...d, x: w - d.x });
    return {
      stickZone: { x0: w - l.stickZone.x1, x1: w, y0: l.stickZone.y0 }, left, rest: over(l.rest),
      buttons: Object.fromEntries(Object.entries(l.buttons).map(([a, d]) => [a, over(d)])) as ThumbLayout['buttons'],
    };
  }
  const tall = w < h, right = w - safe.right, bottom = h - safe.bottom;
  // a small phone gets small buttons (the least is still over Apple's 44 px)
  const k = Math.min(1, Math.min(w, h) / 380), small = w < 380, at = (dx: number, dy: number, r: number): Disc => ({ x: right - dx * k, y: bottom - dy * k, r: r * k });
  // The technique disc stays inward of Cut with either hand. On a short
  // screen the wheel needs room above it for the names, and the centre
  // bottom is reserved for the two-part interaction prompt.
  const art = tall ? at(106, 245, 26.5) : at(216, 170, 26.5);
  const swap = tall && small ? at(52, 306, 26.5) : at(173, 207, 26.5);
  return {
    stickZone: { x0: 0, x1: w * (tall ? 0.5 : 0.42), y0: h * (tall ? 0.42 : 0.25) }, left,
    rest: { x: safe.left + (tall ? Math.min(88, w * 0.228) : 96), y: bottom - (tall ? 104 : 92), r: STICK_R },
    buttons: {
      // a blade's button and a bow's are never out together, so they share a place, and so do the parry and the sights
      attack: at(64, 92, 46), fire: at(64, 92, 46),
      // an arc round it, from the hand up: what is done without looking
      dodge: at(155, 59, 30), parry: at(157, 119.5, 28), aim: at(157, 119.5, 28), jump: at(122.5, 170, 30), grapple: at(63, 189, 30),
      // and past the arc what is wanted once in a fight. On its side a phone has no room up there, and more beside
      holster: art, nextMelee: swap, nextRanged: swap, draw: swap,
    },
  };
}

/** What is not under the resting thumb: the map and the menu in the corner over the buttons, and where the press for something
 *  to use comes up (play/button.ts), wide enough for two. Nothing here lies on a disc of thumbLayout's */
export function edgePlaces(w: number, h: number, safe: Insets, left = false): { map: Disc; menu: Disc; ask: Disc & { wide: number } } {
  const tall = w < h, to = left ? 1 : -1, edge = left ? safe.left : w - safe.right, at = (d: number): Disc => ({ x: edge + to * d, y: safe.top + 32, r: 22 });
  return { menu: at(32), map: at(84), ask: { x: w / 2, y: h - safe.bottom - (tall ? Math.min(400, h * 0.62) : 62), r: 52, wide: 118 } };
}

type Use = { for: 'stick' } | { for: 'look' } | { for: ThumbAction; x0: number; y0: number; turning: boolean };

export class Thumbs {
  layout: ThumbLayout;
  /** the stick's base, and the knob's way from it (px) */
  readonly base = { x: 0, y: 0 };
  readonly knob = { x: 0, y: 0 };
  sprint = false;
  /** the buttons that are there now */
  shown: readonly ThumbAction[] = ALWAYS;
  private fingers = new Map<number, { x: number; y: number; use: Use }>();
  private lookId: number | null = null;
  private still: { x: number; y: number; at: number } | null = null;
  private tapped: { x: number; y: number; at: number } | null = null;

  constructor(private to: ThumbSink, layout: ThumbLayout, private readonly clock = () => performance.now()) {
    this.layout = layout;
    this.rest();
  }

  /** the window turned or changed size: every thumb starts over */
  resize(layout: ThumbLayout): void {
    this.releaseAll();
    this.layout = layout;
    this.rest();
  }
  /** A disappearing button can become a look drag if no other finger is turning the camera. */
  show(list: readonly ThumbAction[]): void {
    this.shown = list;
    for (const [id, f] of this.fingers) {
      const a = f.use.for;
      if (a === 'stick' || a === 'look' || list.includes(a)) continue;
      this.up(id, true);
      if (this.lookId === null) {
        f.use = { for: 'look' };
        this.fingers.set(id, f);
        this.lookId = id;
      }
    }
  }
  uses(a: Use['for']): boolean { return [...this.fingers.values()].some((f) => f.use.for === a); }

  down(id: number, x: number, y: number): void {
    if (this.fingers.has(id)) this.up(id, true);
    const use = this.useAt(x, y);
    if (!use) return;
    this.fingers.set(id, { x, y, use });
    if (use.for === 'stick') { this.base.x = x; this.base.y = y; this.push(x, y); }
    else if (use.for === 'look') {
      this.lookId = id;
      this.still = { x,y,at: this.clock() };
    } else {
      this.tapped = null;
      this.to.set(press(use.for), true);
    }
  }
  private useAt(x: number, y: number): Use | null {
    for (const a of this.shown) {
      const b = this.layout.buttons[a];
      if (Math.hypot(x - b.x, y - b.y) <= b.r + REACH) return this.uses(a) ? null : { for: a, x0: x, y0: y, turning: false };
    }
    const z = this.layout.stickZone;
    if (x >= z.x0 && x < z.x1 && y > z.y0 && !this.uses('stick')) return { for: 'stick' };
    return this.uses('look') ? null : { for: 'look' };
  }

  move(id: number, x: number, y: number): void {
    const f = this.fingers.get(id);
    if (!f) return;
    const u = f.use, dx = x - f.x, dy = y - f.y;
    f.x = x; f.y = y;
    if (u.for === 'stick') return this.push(x, y);
    // Returning to the starting point after a drag is never a tap.
    if (u.for === 'look' && this.still && Math.hypot(x-this.still.x,y-this.still.y) > SLOP) this.still = null;
    // a thumb that stays on a button (jump, held for the umbrella) still turns the camera
    if (u.for !== 'look' && !u.turning) { u.turning = Math.hypot(x - u.x0, y - u.y0) > SLOP; return; }
    if (this.lookId === null) this.lookId = id;
    if (this.lookId === id) this.to.addTouchLook(dx, dy);
  }
  private push(x: number, y: number): void {
    let dx = x - this.base.x, dy = y - this.base.y, l = Math.hypot(dx, dy);
    if (l > TRAIL_R) {
      const k = (l - TRAIL_R) / l;
      this.base.x += dx * k; this.base.y += dy * k;
      dx = x - this.base.x; dy = y - this.base.y; l = TRAIL_R;
    }
    const m = Math.min(1, l / STICK_R), nx = l > 0 ? dx / l : 0, ny = l > 0 ? dy / l : 0;
    this.knob.x = nx * Math.min(l, SPRINT_R); this.knob.y = ny * Math.min(l, SPRINT_R);
    const g = m < DEAD ? 0 : (m - DEAD) / (1 - DEAD);
    this.to.setTouchMove(nx * g, 0 - ny * g, true);
    this.setSprint(l >= SPRINT_R);
  }
  private setSprint(on: boolean): void {
    if (on !== this.sprint) this.to.set('sprint', on);
    this.sprint = on;
  }

  up(id: number, cancelled = false): void {
    const f = this.fingers.get(id);
    if (!f) return;
    this.fingers.delete(id);
    if (this.lookId === id) this.lookId = null;
    if (f.use.for === 'stick') {
      this.to.setTouchMove(0, 0, false);
      this.sprint = false;
      this.release('sprint', cancelled);
      this.rest();
    } else if (f.use.for !== 'look') this.release(f.use.for, cancelled);
    else {
      const start = this.still, last = this.tapped, at = this.clock();
      this.still = this.tapped = null;
      if (cancelled || !start || at-start.at > 200) return;
      if (last && at-last.at <= 340 && Math.hypot(last.x-f.x,last.y-f.y) < 32) this.to.switchView?.();
      else this.tapped = { x:f.x, y:f.y, at };
    }
  }
  releaseAll(): void { for (const id of this.fingers.keys()) this.up(id, true); this.still = this.tapped = null; }
  private release(a: ThumbAction | 'sprint', cancelled: boolean): void {
    if (cancelled && this.to.cancel) this.to.cancel(press(a)); else this.to.set(press(a), false);
  }
  private rest(): void {
    this.base.x = this.layout.rest.x; this.base.y = this.layout.rest.y;
    this.knob.x = this.knob.y = 0;
  }
}
