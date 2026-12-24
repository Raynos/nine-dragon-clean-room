// The painted sea on the stage. When she has her red (zone.ts) it runs out of the sun over the whole cloth, and what it reaches moves: the sun rises, waves roll, clouds and three birds go by, and a junk
// with a red sail crosses. All of it in the flat colours of scenery.ts, for it stays a painting. It goes on as long as the yard stands.
//
// Cost: one draw, one sheet before the cloth, painted by the shader; none before she has the red, nor from further than SEEN.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { abs, float, floor, fwidth, mix, mod, positionGeometry, sin, smoothstep, sqrt, uniform, vec2, vec3 } from '../../look/tsl';
import { stage, STAGE, Y } from './where';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any; const { cos } = TSL as unknown as Record<string, N>;
/** the cloth, m */ export const WIDE = 7.5, HIGH = 6.7; /** before the wall: every painted line of scenery.ts lies nearer to it */ export const BEFORE = .42;
/** s until the red has run to the cloth's corners, and until the sun is up */ export const RUNS = 7, RISES = 26; /** m */ const SEEN = 60; const SUN = { x: 1.15, y: 3.35, up: 1.25, r: 1.25 } as const;

/** 1 under `a`, 0 over `b` */ const falls = (a: N, b: N, x: N): N => float(1).sub(smoothstep(a, b, x));
/** what is painted at that place of the cloth, `t` s in; `up` 0 to 1, how far the sun is up */
function painting(x: N, y: N, t: N, up: N): N {
  const soft: N = fwidth(y).max(.004), w: N = fwidth(x).max(.004), under = (line: N): N => falls(line.sub(soft), line.add(soft), y), c = (...rgb: readonly number[]): N => vec3(...rgb), over = (a: N, b: N, k: N): N => mix(a, b, k);
  const round = (px: N, py: N, r: N, wide = 1): N => { const d: N = sqrt(x.sub(px).div(wide).pow(2).add(y.sub(py).pow(2))); return falls(r.sub(soft), r.add(soft), d); }, sy: N = up.mul(SUN.up).add(SUN.y).add(sin(t.mul(.25)).mul(.05).mul(up));
  // the sky, five bands of it, redder the higher the sun; and rings round the sun as a stage painter does them
  let q: N = c(.95, .5, .2); const bands: readonly (readonly [number, number, number])[] = [[.9, .33, .13], [.68, .17, .12], [.36, .1, .17], [.13, .08, .2]];
  bands.forEach((b, i) => { const line: N = sin(x.mul(1.3).add((i + 1) * 2).add(t.mul(.22))).mul(.09).add(2.1 + (HIGH - 2.1) * (i + 1) / 5).add(up.mul(.35)); q = over(c(...b), q, under(line)); });
  const d: N = sqrt(x.sub(SUN.x).pow(2).add(y.sub(sy).pow(2))); for (const [r, a] of [[2.3, .3], [1.75, .5]] as const) { const e: N = sin(t.mul(.7).add(r * 3)).mul(.07).add(r); q = over(q, c(1, .55, .16), falls(e.sub(soft), e.add(soft), d).mul(a).mul(up)); } q = over(q, c(.95, .07, .03), round(float(SUN.x), sy, float(SUN.r)));
  // clouds, from right to left, each a stroke with its own pace
  for (const [px, py, r, wide, v] of [[-2.2, 5.2, .22, 4.2, .1], [-1.4, 5.5, .18, 3.4, .14], [2.4, 4.75, .2, 3.6, .08], [-.4, 4.2, .14, 4, .17]] as const) { const cx: N = mod(t.mul(-v).add(px + 6), 12).sub(6); q = over(q, c(.97, .78, .54), round(cx, float(py).add(sin(t.mul(.4).add(px)).mul(.03)), float(r), wide)); }
  // three birds, a stroke for each wing
  for (const [k, gap, py] of [[0, 0, 4.9], [1, .62, 5.12], [2, .74, 4.66]] as const) { const bx: N = mod(t.mul(.42).sub(gap), 13).sub(6.5), flap: N = sin(t.mul(4.4).sub(k * .9)).mul(.42).add(.25), a: N = abs(x.sub(bx)), line: N = a.mul(flap).add(py).add(sin(t.mul(.6).add(k)).mul(.08)), thick: N = float(.036).mul(float(1).sub(a.div(.34))); q = over(q, c(.96, .93, .84), falls(thick.sub(soft), thick.add(soft), abs(y.sub(line))).mul(falls(float(.34).sub(w), float(.34).add(w), a))); }
  const hill = (base: number, high: number, k: number, p: number): N => abs(sin(x.mul(k).add(p))).pow(1.6).mul(high).add(base).add(sin(x.mul(4.1).add(p)).mul(.1)); q = over(q, c(.42, .16, .2), under(hill(2.35, 1.15, .72, 1.9))); q = over(q, c(.16, .13, .22), under(hill(2.15, .72, 1.05, .5)));
  // the junk behind the first wave: hull, three red sails, each a little lower
  const jx: N = mod(t.mul(.24).add(3), 11).sub(5.5), jy: N = sin(t.mul(1.1)).mul(.05).add(2.1), u: N = x.sub(jx), v: N = y.sub(jy).add(u.mul(sin(t.mul(.9)).mul(.05)));
  const box = (a: N, half: N): N => falls(half.sub(w), half.add(w), abs(a)); for (const [m, tall, half] of [[-.42, .72, .2], [.02, 1.02, .27], [.44, .64, .17]] as const) { const h: N = v.sub(.12).div(tall), belly: N = float(half).mul(float(1).sub(h.pow(2).mul(.55))), k: N = box(u.sub(m).sub(h.mul(.07)), belly).mul(smoothstep(0, .03, h)).mul(falls(.99, 1.02, h)); q = over(q, mix(c(.9, .1, .05), c(.55, .04, .04), smoothstep(.72, .86, mod(h.mul(5), 1))), k); }
  q = over(q, c(.2, .08, .05), box(u, v.mul(.6).add(.74)).mul(smoothstep(-.3, -.27, v)).mul(falls(.11, .14, v)));
  // three rows of waves with white combs, each quicker than the one behind it; the sun's red lies in strokes on them
  ([[1.95, [.12, .44, .48], 0, .34, 9], [1.25, [.05, .28, .39], 1.1, .55, 7], [.6, [.03, .16, .27], 2.3, .85, 5]] as const).forEach(([base, b, p, v2, n], i) => {
    const s: N = x.add(t.mul(v2 * (i === 1 ? -1 : 1))), top: N = abs(sin(s.mul(1.75).add(p))).pow(.65).mul(.3).add(base).add(sin(t.mul(1.3).add(p * 2)).mul(.09)); let sheet: N = c(...b); const row: N = y.sub(top).mul(n), stroke: N = smoothstep(.55, .62, mod(row, 1)).mul(falls(.9, .98, mod(row, 1))).mul(falls(.5, .62, abs(x.sub(SUN.x).add(sin(floor(row).mul(2.4).add(t.mul(1.6))).mul(.32))))); sheet = over(sheet, c(.98, .36, .12), stroke.mul(up)); q = over(q, sheet, under(top)); q = over(q, c(.92, .93, .84), under(top).mul(smoothstep(top.sub(.085).sub(soft), top.sub(.085).add(soft), y)));
  });
  return q;
}

export class LivingSea {
  readonly mesh: THREE.Mesh; /** s since she had her red; null: not yet */ since: number | null = null; private him: Vec | null = null;
  private readonly clock: N = uniform(0); private readonly run: N = uniform(0); private readonly up: N = uniform(0);
  constructor() {
    const g = new THREE.PlaneGeometry(WIDE, HIGH, 50, 1), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setXYZ(i, x, p.getY(i) + HIGH / 2, .05 * Math.sin(x * 2.3) + .025 * Math.sin(x * 5.1 + 1)); }
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, fog: false }), x: N = positionGeometry.x, y: N = positionGeometry.y, t: N = this.clock; m.name = 'living sea';
    // (the red runs outward from the sun, with fingers, and is brightest at its edge)
    const to: N = vec2(x.sub(SUN.x), y.sub(SUN.y)), a: N = to.x.atan(to.y), d: N = to.length().add(sin(a.mul(7)).mul(.22)).add(sin(a.mul(17).add(1)).mul(.12)).add(cos(a.mul(3)).mul(.2)), in_: N = falls(this.run.sub(.12), this.run, d), wet: N = smoothstep(this.run.sub(.7), this.run.sub(.1), d);
    m.colorNode = mix(painting(x, y, t, this.up).mul(.62), vec3(1.5, .16, .05), wet); m.opacityNode = in_;
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'the living sea'; const [px, pz] = stage(0, BEFORE); this.mesh.position.set(px, Y + STAGE.high + .12, pz); this.mesh.rotation.y = STAGE.turn * Math.PI / 180; this.mesh.visible = false;
  }
  /** how far the contract is: 2 she has the red. `now`: just now */
  tells(have: number, now: boolean): void { if (now) this.since = 0; else if (have === 2) this.since ??= RISES; }
  tick(dt: number): void { if (this.since !== null) this.since += dt; }
  begin(game: Game): Extra { this.him = game.hero.pos; return { tick: (dt) => { this.tick(dt); }, stop: () => { this.him = null; } }; }
  draw(): void {
    const h = this.him, s = this.since; this.mesh.visible = !!h && s !== null && Math.hypot(h.x - STAGE.x, h.y - Y, h.z - STAGE.z) < SEEN; if (!this.mesh.visible || s === null) return;
    const k = Math.min(1, s / RISES); this.clock.value = s; this.run.value = Math.min(1, s / RUNS) ** 1.3 * 8.5; this.up.value = k * k * (3 - 2 * k);
  }
  end(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); if (SEA.is === this) SEA.is = null; }
}
/** the one on this stage, for who brings the red (zone.ts) */ export const SEA: { is: LivingSea | null } = { is: null };
