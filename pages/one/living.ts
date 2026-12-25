// The city itself behind the title: he stands where he stood last with his back to us, and the lens lies low behind him and creeps forward. The first picture
// (first/title-*.avif) was taken through this very lens, so the living one comes in over it and nothing jumps; and at Play the same lens goes over into his own, without a cut.
// Only numbers and a lens here: page.ts asks for it once the place stands, and nothing of the game waits for it.
import type { Lens, Playing } from './types';

type V = { x: number; y: number; z: number };
/** as much of a game as this needs */
export interface Stage { readonly cam: { readonly eye: V; readonly look: { readonly yaw: number; readonly pitch: number }; readonly roll?: number; readonly fov: number; readonly near?: number; readonly heroShown?: boolean } }
/** Where the lens stands, seen from him: m behind him, to his left and over the ground, tilted up and turned to its left (rad), and how high its picture is (degrees). `shape`: the width of the first picture by its height */
export interface Shot { readonly back: number; readonly left: number; readonly up: number; readonly tilt: number; readonly turn: number; readonly fov: number; readonly shape: number }
/** a wide screen: the name and the buttons on the left, he on the right */
export const WIDE: Shot = { back: 3.1, left: 1.85, up: 0.55, tilt: 0.34, turn: -0.02, fov: 68, shape: 16 / 9 };
/** an upright one: the name over him, the buttons under him */
export const TALL: Shot = { back: 3.62, left: 1.16, up: 0.3, tilt: 0.245, turn: -0.38, fov: 72, shape: 1290 / 2796 };
export const shotFor = (aspect: number): Shot => (aspect < 1 ? TALL : WIDE);

const RAD = Math.PI / 180, smooth = (k: number): number => { const x = Math.min(1, Math.max(0, k)); return x * x * x * (x * (x * 6 - 15) + 10); }, mix = (a: number, b: number, k: number): number => a + (b - a) * k;
/** the short way round */ const turn = (a: number, b: number, k: number): number => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/** The first picture fills the screen and is cut at whichever edges stand over (background-size: cover). The lens does the same: on a wider screen it shows less above and below, never more at the sides */
export const fovOf = (s: Shot, aspect: number, scale = 1): number => 2 * Math.atan(Math.tan(s.fov * RAD / 2) * Math.min(1, s.shape / aspect) / scale) / RAD;
/** (his boots stay whole in the picture all the while: tests/page/one-living.test.ts) m and s: how far it goes to the side and up, and how long each takes; and in, towards him and back again, never behind where it began (a lamp's post stands there). It sets out from rest, for it comes over a picture that stands still, but one sees within the first seconds that it goes */
export const SWAY = { side: [0.16, 43], up: [0.06, 31], into: [0.45, 40], rests: 3 } as const;
export function swayAt(t: number): { side: number; up: number; into: number } {
  const on = smooth(t / SWAY.rests), wave = ([m, s]: readonly [number, number]): number => m * Math.sin(2 * Math.PI * t / s) * on; return { side: wave(SWAY.side), up: wave(SWAY.up), into: SWAY.into[0] * (1 - Math.cos(2 * Math.PI * t / SWAY.into[1])) / 2 };
}
/** The lens for him who stands there, t s after it came in. `by`: where the mouse is, -1 to 1 each way: it looks a little after it. `scale`: how large the first picture was drawn at that moment */
export function lensAt(s: Shot, feet: V, facing: number, aspect: number, t: number, by: { x: number; y: number } = { x: 0, y: 0 }, scale = 1): Lens {
  const f = { x: Math.sin(facing), z: Math.cos(facing) }, l = { x: f.z, z: -f.x }, w = swayAt(t), back = s.back - w.into, left = s.left + w.side, up = s.up + Math.max(-0.12, w.up);
  /* (it goes on looking at the same spot far before him: what is near goes by, what is far stands) */ const off = Math.atan2(w.side, 34);
  return { eye: { x: feet.x - f.x * back + l.x * left, y: feet.y + up, z: feet.z - f.z * back + l.z * left }, look: { yaw: facing + Math.PI + s.turn - off - by.x * 0.022, pitch: s.tilt - w.up / 34 - by.y * 0.012 }, fov: fovOf(s, aspect, scale), near: 0.1, hero: true };
}
/** from one lens to another, k of the way */
export const between = (a: Lens, b: Lens, k: number): Lens => ({ eye: { x: mix(a.eye.x, b.eye.x, k), y: mix(a.eye.y, b.eye.y, k), z: mix(a.eye.z, b.eye.z, k) }, look: { yaw: turn(a.look.yaw, b.look.yaw, k), pitch: mix(a.look.pitch, b.look.pitch, k) }, roll: mix(a.roll ?? 0, b.roll ?? 0, k), fov: mix(a.fov, b.fov, k), near: 0.1, hero: b.hero });

/** what the ground knows of walls: m to the first one that way, null for none within `most` */
export type Cast = (x: number, y: number, z: number, dx: number, dy: number, dz: number, most: number) => { t: number } | null;
/** m: as far as this he sees "far"; and nothing stands so near before the lens */ const FAR = 120, CLEAR = 2.4; /** so much of the best way's worth is enough for his own */ const OWN = 0.6;
/** Which way he looks, so that the city lies open before him and nothing stands between him and the lens. His own way as long as it's good enough beside the best; null: no way does (a narrow room) */
export function looksOut(cast: Cast, feet: V, facing: number, s: Shot, ways = 16): number | null {
  let best: number | null = null, most = 0, own = 0;
  for (let i = 0; i < ways; i++) {
    const to = facing + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 2 * Math.PI / ways, { eye, look } = lensAt(s, feet, to, 16 / 9, 0), chest = { x: feet.x, y: feet.y + 1.2, z: feet.z }, dx = eye.x - chest.x, dy = eye.y - chest.y, dz = eye.z - chest.z, long = Math.hypot(dx, dy, dz);
    if (cast(chest.x, chest.y, chest.z, dx / long, dy / long, dz / long, long + 0.35)) continue;
    let deep = 0, n = 0; for (const across of [-0.55, -0.28, 0, 0.28, 0.55]) for (const up of [0, 0.16, 0.34]) {
      const yaw = look.yaw + across, c = Math.cos(up), hit = cast(eye.x, eye.y, eye.z, -Math.sin(yaw) * c, Math.sin(up), -Math.cos(yaw) * c, FAR), m = hit?.t ?? FAR * 0.7; if (m < CLEAR) deep -= 12; /* (nothing but sky isn't the city: a wall far off counts for more) */ deep += Math.sqrt(m); n++;
    }
    const worth = deep / n; if (!i) own = worth; if (worth > most) { most = worth; best = to; }
  }
  return own > 0 && own >= most * OWN ? facing : best;
}

/** s: from the title's lens into his own; and so many times as fast once he does something */
export const FLOWS = 1.7, HURRY = 2.6, /** and the title's haze is gone after so long, however he hurries */ CLEARS = 2;
export class Living {
  /** s since it came in */ private t = 0; private shown = false; private gone = -1; private since = 0; private hurry = false; private readonly by = { x: 0, y: 0 }; private readonly to = { x: 0, y: 0 }; private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches; private from: Lens | null = null;
  private readonly moves = (e: PointerEvent): void => { if (e.pointerType !== 'mouse') return; this.to.x = (e.clientX / innerWidth) * 2 - 1; this.to.y = (e.clientY / innerHeight) * 2 - 1; };
  constructor(private readonly game: Stage, private readonly feet: V, private readonly facing: number, private readonly aspect: () => number) { addEventListener('pointermove', this.moves); }
  /** The first picture begins to fade: only now does it set out, from the rest in which that picture was taken. It went on under the cover, and he stood there twice while the one faded into the other */ comes(): void { this.shown = true; }
  /** it stands there covered: he rests on the leg he rests on in the first picture (page.ts) */ get waits(): boolean { return !this.shown && this.gone < 0; }
  /** how much of the title's haze lies in the city: all of it, and none 2 s after Play */ get mist(): number { return this.gone < 0 ? 1 : 1 - smooth(this.since / CLEARS); }
  /** it has his own lens now, and this is over */ get over(): boolean { return this.gone >= FLOWS; }
  /** Play: it goes over into his own lens from here */ leaves(): void { if (this.gone < 0) this.gone = 0; removeEventListener('pointermove', this.moves); }
  /** he moves already: he need not wait for the lens */ hurries(): void { this.hurry = true; }
  private lens(dt: number, own: Lens | null): Lens | null {
    if (this.shown) this.t += dt; const k = Math.min(1, dt * 2.2), on = smooth(this.t / SWAY.rests); this.by.x += (this.to.x * on - this.by.x) * k; this.by.y += (this.to.y * on - this.by.y) * k;
    if (this.gone < 0) { const a = this.aspect(); return (this.from = lensAt(shotFor(a), this.feet, this.facing, a, this.calm ? 0 : this.t, this.calm ? undefined : this.by)); }
    this.since += dt; this.gone += dt * (this.hurry ? HURRY : 1); if (this.over) return own; const { cam } = this.game, his: Lens = own ?? { eye: cam.eye, look: cam.look, roll: cam.roll, fov: cam.fov, near: cam.near, hero: cam.heroShown };
    const a = this.aspect(); this.from ??= lensAt(shotFor(a), this.feet, this.facing, a, 0); return between(this.from, his, smooth(this.gone / FLOWS));
  }
  /** what is played, seen through this lens. His hands lie still until he has pressed Play */
  through(p: Playing | null): Playing {
    return Object.create(p ?? {}, { lens: { value: (dt: number) => this.lens(dt, p?.lens?.(dt) ?? null) }, hands: { value: this.gone < 0 ? 'none' : p?.hands ?? 'all' } }) as Playing;
  }
}
