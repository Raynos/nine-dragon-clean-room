// The coffin sledge (missions/m06-m10.md, M9, 1): two greased rails down the burial stair, round and round inside the rock, one lamp and a hand brake. Roots to
// duck under, bends to brake for, two places where a rail is missing. The line is the one of the ride's own page (src/rides/six.ts); here are its rules for
// the mission, the rock round it with the names cut in it, and the lens behind him.
import * as THREE from 'three/webgpu';
import type { Beat, BuildPlace, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp, vnoise } from '../../core/rng';
import { dice } from '../../look/stand/street';
import { SLEDGE, sledgeLine } from '../../rides/six';
import { Set4 } from '../../look/hall/build';
import { P, type Paint, type V3 } from '../../look/hall/paints';
import { shot } from '../standing';

const LINE = sledgeLine(), { track, things, bends } = LINE, G = 9.81;
export const RIDE = {
  /** the brake, held: it takes so much (m/s2), and never to a stand (m/s) */ brake: 6.5, slow: 2.4, /** down under the roots for so long (s) */ ducks: 0.75, /** off the rails with a jump for so long (s), and so high (m) */ hop: 0.62, high: 0.55,
  /** what a root, a gap and a bend taken too fast cost: share of his health, and what is left of his pace */ costs: { root: [0.05, 0.6], gap: [0.05, 0.45], bend: [0.04, 0.7] } as const,
  /** the word is there so long before he meets it (s) */ warns: { root: 1.15, gap: 1.15, bend: 2.4 }, near: 0.75,
} as const;
export type Met = 'root' | 'gap' | 'bend';
export interface Does { brake: boolean; duck: boolean; jump: boolean }

/** Down the line, with no renderer. `duck` and `jump` are presses, the brake is held */
export class SledgeRun {
  /** along the line, and how it was a tick ago (m) */ s: number = SLEDGE.start; was: number = SLEDGE.start; v = 0; off = false; t = 0; /** s that he is down yet, and in the air */ ducks = 0; air = 0; braking = false; hits = 0; clean = 0; private seen = -1;
  constructor(private readonly on: (what: Met, clean: boolean) => void = () => { /* nobody listens */ }) {}
  get over(): boolean { return this.s >= LINE.end; }
  /** m over the rails */ get up(): number { const u = 1 - this.air / RIDE.hop; return this.air > 0 ? 4 * RIDE.high * u * (1 - u) : 0; }
  go(): void { this.off = true; this.v = 0.8; }
  /** what he is coming to, and in how many seconds */
  get next(): { what: Met; t: number; s: number } | null {
    return this.coming()[0] ?? null; }
  /** the next thing in his way, and the next bend, the nearer first */
  private coming(): { what: Met; t: number; s: number }[] {
    if (!this.off) return []; const all: { what: Met; s: number }[] = [], t = things.find((x) => x.s > this.s), b = bends.find((x) => x.from + 1 > this.s); if (t) all.push(t); if (b) all.push({ what: 'bend', s: b.from + 1 });
    return all.sort((x, y) => x.s - y.s).map((x) => ({ ...x, t: (x.s - this.s) / Math.max(1, this.v) }));
  }
  /** The word for it, in time; none for a bend that he is slow enough for. With a root close before a bend he brakes first, and ducks then */
  get says(): Met | null {
    const now = this.coming().filter((n) => n.t <= RIDE.warns[n.what] && (n.what !== 'bend' || this.v > SLEDGE.bend)), [first, then] = now;
    return !first ? null : then?.what === 'bend' && first.t > RIDE.near ? 'bend' : first.what;
  }
  tick(dt: number, does: Does): void {
    if (!this.off || this.over) { this.was = this.s; return; } this.t += dt; this.braking = does.brake; if (does.duck && this.ducks <= 0 && this.air <= 0) this.ducks = RIDE.ducks; if (does.jump && this.air <= 0 && this.ducks <= 0) this.air = RIDE.hop;
    this.ducks = Math.max(0, this.ducks - dt); this.air = Math.max(0, this.air - dt);
    this.v = clamp(this.v + (G * SLEDGE.fall - SLEDGE.drag - SLEDGE.air * this.v ** 2 - (does.brake && this.air <= 0 ? RIDE.brake : 0)) * dt, does.brake ? Math.min(this.v, RIDE.slow) : 0.8, 16); this.was = this.s; this.s = Math.min(LINE.end, this.s + this.v * dt);
    for (const t of things) if (this.was < t.s && this.s >= t.s) this.met(t.what, t.what === 'root' ? this.ducks > 0 : this.air > 0); const i = bends.findIndex((b) => this.s > b.from + 1 && this.s < b.to); if (i >= 0 && i !== this.seen) { this.seen = i; this.met('bend', this.v <= SLEDGE.bend + 1); }
  }
  private met(what: Met, clean: boolean): void { if (clean) this.clean++; else { this.hits++; this.v *= RIDE.costs[what][1]; } this.on(what, clean); }
}

/** a point `x` to his left and `y` over the boards, so far down the line; and which way it goes there */
export function along(s: number, x = 0, y = 0): Vec & { yaw: number; pitch: number } { const p = track.at(clamp(s, 0, track.length)), l = Math.hypot(p.dx, p.dz) || 1; return { x: p.x + (p.dz / l) * x, y: p.y + y, z: p.z - (p.dx / l) * x, yaw: Math.atan2(p.dx, p.dz), pitch: -Math.asin(clamp(p.dy, -1, 1)) }; }
export const SLED = 'the coffin sledge', FLAME = 'the lamp on the sledge';
function sledge(): THREE.Group {
  const g = new THREE.Group(), board = new THREE.MeshStandardNodeMaterial({ color: 0x5f4327, roughness: 0.8 }), iron = new THREE.MeshStandardNodeMaterial({ color: 0x6d7072, roughness: 0.45, metalness: 0.8 }), glass = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(5, 3, 1.3) }), { hx, hz } = SLEDGE;
  const add = (o: THREE.BufferGeometry, m: THREE.Material): void => { const it = new THREE.Mesh(o, m); it.castShadow = it.receiveShadow = m !== glass; it.frustumCulled = false; g.add(it); };
  for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(hx / 2.5 - 0.016, 0.05, 2 * hz).translate(-hx + (i + 0.5) * (hx / 2.5), -0.04, 0), board); for (const x of [-0.42, 0.42]) add(new THREE.BoxGeometry(0.1, 0.12, 2 * hz + 0.2).translate(x, -0.13, 0), board); add(new THREE.BoxGeometry(2 * hx, 0.3, 0.06).translate(0, 0.13, hz - 0.05), board);
  add(new THREE.CylinderGeometry(0.02, 0.026, 0.85, 10).rotateX(0.25).translate(0.42, 0.4, 0.42), iron); add(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 10).translate(0.42, 0.84, 0.53), board); add(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 8).translate(-hx + 0.08, 0.55, hz - 0.06), iron); add(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 12).translate(-hx + 0.08, 0.98, hz + 0.06), glass); add(new THREE.ConeGeometry(0.11, 0.08, 12).translate(-hx + 0.08, 1.12, hz + 0.06), iron);
  const l = new THREE.PointLight(0xffb878, 26, 22, 1.5); l.name = FLAME; l.castShadow = false; l.position.set(-0.2, 1.25, hz + 0.7); g.add(l); g.name = SLED; return g;
}
const place = (o: THREE.Object3D, s: number, up: number): void => { const p = along(s, 0, up); o.position.set(p.x, p.y, p.z); o.rotation.set(p.pitch, p.yaw, 0, 'YXZ'); };

export const rock: BuildPlace = async () => {
  const s4 = new Set4(), { shape } = s4, r = dice(431), N = 14, STEP = 1.1, ROCK: Paint = { ...P.stone, tint: [0.42, 0.4, 0.38], wet: 0.55 }, OLD: Paint = { ...P.planks, tint: [0.5, 0.36, 0.24] }, CUT: Paint = { scan: 'plain', tint: [0.03, 0.026, 0.022], wet: 0 }, SLAB: Paint = { ...P.cast, tint: [0.5, 0.48, 0.44], wet: 0.2 }, ROOT: Paint = { ...P.wood, tint: [0.42, 0.29, 0.19] };
  // the rock, hewn round the line; and the stair the sledge goes down over
  const wide = (s: number, i: number): number => (2.25 - vnoise(s * 0.6, i * 0.7) * 0.42 - vnoise(s * 1.9 + 30, i * 1.6) * 0.16) * (1 + 0.12 * vnoise(s * 0.2, 7));
  const row = (s: number): V3[] => Array.from({ length: N + 1 }, (_, i) => { const a = -0.62 + (i / N) * (Math.PI + 1.24), l = vnoise(s * 0.6, i * 0.7) * 0.42 + vnoise(s * 1.9 + 30, i * 1.6) * 0.16, big = 1 + 0.12 * vnoise(s * 0.2, 7), p = along(s, Math.cos(a) * wide(s, i), Math.max(-0.65, 0.85 + Math.sin(a) * (2.6 - l) * big)); return [p.x, p.y, p.z]; });
  let last = row(0); for (let s = STEP; s < track.length; s += STEP) { const now = row(s); for (let i = 0; i < N; i++) shape.quad(last[i]!, now[i]!, now[i + 1]!, last[i + 1]!, ROCK, { u0: s, v0: i * 0.5 }); last = now; }
  const here = (s: number, draw: () => void): void => { const p = along(s); shape.at([p.x, p.y, p.z], (p.yaw * 180) / Math.PI, draw, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), p.pitch)); }, gap = (s: number): boolean => things.some((t) => t.what === 'gap' && Math.abs(t.s - s) < 1.3);
  for (let s = 0.4; s < track.length; s += 0.8) here(s, () => { shape.box([-1.9, -0.75, -0.36], [1.9, -0.48 + r() * 0.03, 0.36], SLAB); for (const x of [-0.42, 0.42]) if (!gap(s) || x < 0) shape.box([x - 0.06, -0.3, -0.42], [x + 0.06, -0.19, 0.42], OLD); });
  for (const t of things) here(t.s, () => {
    if (t.what === 'root') for (let i = 0; i < 7; i++) { const y = SLEDGE.root + 0.1 + r() * 0.5, z = (r() - 0.5) * 0.8; shape.tube([[-2.2, y + r() * 0.7, z], [-0.7, y, z * 0.6], [0.6, y - 0.05 + r() * 0.1, -z * 0.4], [2.2, y + r() * 0.8, -z]], 0.04 + r() * 0.05, ROOT, 7); }
    // (where a rail is missing two red lamps stand, before it)
    else for (const x of [-1.35, 1.35]) { shape.box([x - 0.07, -0.48, -1.9], [x + 0.07, 0, -1.76], P.black); shape.box([x - 0.06, 0, -1.89], [x + 0.06, 0.16, -1.77], { scan: 'plain', tint: [1, 0.12, 0.05], glow: 0.8 }); shape.lamp({ at: [x * 0.8, 0.3, -1.8], colour: [1, 0.25, 0.1], power: 6, reach: 5, kind: 'lamp' }); }
  });
  // the names of the dead, cut into slabs that are let into the rock on both sides: too fast to read
  for (let s = 3, n = 0; s < track.length - 3; s += 2.6, n++) if (!things.some((t) => Math.abs(t.s - s) < 1.2)) here(s, () => {
    const side = n % 2 ? 1 : -1, x = side * (wide(s, side > 0 ? 2 : N - 2) - 0.1), inside = x - side * 0.02; shape.box([Math.min(x, x + side * 0.4), 0.15, -0.42], [Math.max(x, x + side * 0.4), 1.75, 0.42], SLAB, { bevel: 0.02 });
    for (let c = 0; c < 2; c++) for (let k = 0; k < 5; k++) for (let i = 0; i < 4; i++) { const z = -0.2 + c * 0.4 + (r() - 0.5) * 0.18, y = 1.5 - k * 0.27 + (r() - 0.5) * 0.18, flat = r() < 0.55, w = flat ? 0.05 + r() * 0.05 : 0.011, h = flat ? 0.011 : 0.05 + r() * 0.05; shape.box([Math.min(inside, inside + side * 0.03), y - h, z - w], [Math.max(inside, inside + side * 0.03), y + h, z + w], CUT, { skip: side > 0 ? 'XyYzZ' : 'xyYzZ' }); }
  });
  for (let s = 8; s < track.length; s += 19) { const p = along(s, (s % 38 < 19 ? 1 : -1) * 1.6, 1.9); s4.lamp([p.x, p.y, p.z], [1, 0.6, 0.28], 7, 7); }
  // (under him, so that nobody falls: the steps themselves)
  const solids = [...s4.solids]; for (let s = 0; s < track.length - 0.5; s += 1.5) { const p = along(s, 0, -0.65); solids.push({ tone: 'floor', x: p.x, y: p.y, z: p.z, hx: 2.2, hy: 0.2, hz: 1, rot: { x: 0, y: Math.sin(p.yaw / 2), z: 0, w: Math.cos(p.yaw / 2) } }); }
  const a = along(SLEDGE.start), it = sledge(); place(it, SLEDGE.start, 0);
  return { look: { shapes: { all: shape }, wet: s4.wet }, ground: { solids }, solids: s4.light, lamps: shape.lamps, lights: { clock: 22, open: 0, faces: 1 }, things: [it], marks: { start: { at: { x: a.x, y: a.y, z: a.z }, facing: a.yaw } }, box: { min: { x: a.x - 2, y: a.y - 1, z: a.z - 2 }, max: { x: a.x + 2, y: a.y + 2, z: a.z + 2 } } };
};

/** He lets the brake off, and is carried down to the river streets */
export const ride: Beat = ({ game }) => {
  game.put('start'); const { hero, scene } = game, it = scene.getObjectByName(SLED), held = { dodge: true, jump: true, interact: true }; let shake = 0, scrape = 0;
  const run = new SledgeRun((what, clean) => { const p = along(run.s); if (clean) { if (what === 'gap') game.sound('hit_wood', p); return; } shake = 1; const { fighter } = game.fight; fighter.hp = Math.max(1, Math.round(fighter.hp - fighter.maxHp * RIDE.costs[what][0])); game.sound(what === 'bend' ? 'scrape' : 'hit_wood', p); });
  const pressed = (a: 'dodge' | 'jump' | 'interact'): boolean => { const tap = game.hand.consume(a), now = game.hand.isHeld(a), is = tap || (now && !held[a]); held[a] = now; return is; };
  let k = 1; const at = (): number => run.was + (run.s - run.was) * k;
  const playing: Playing = {
    hands: 'walk',
    get prompt() { const n = run.says; return !run.off ? { press: 'interact' as const, text: 'Let the brake off' } : n === 'root' ? { press: 'dodge' as const, text: 'Duck' } : n === 'gap' ? { press: 'jump' as const, text: 'Jump' } : n === 'bend' ? { press: 'interact' as const, text: 'Hold the brake' } : null; },
    tick(dt) {
      const go = pressed('interact'), duck = pressed('dodge'), jump = pressed('jump'); if (!run.off && go) { run.go(); game.sound('lever', hero.pos); }
      run.tick(dt, { brake: run.off && run.t > 0.4 && game.hand.isHeld('interact'), duck, jump }); shake = Math.max(0, shake - dt * 2.4); if (run.braking && (scrape -= dt) <= 0) { scrape = 0.5; game.sound('scrape', hero.pos); }
      const p = along(run.s, 0, run.up); /* (put there, and told that he stands: carried down with nothing under his feet he was taken for falling, and 33 s down the line the game went into the slow last moment before his death, for 70 s) */ hero.teleport(p, p.yaw); return run.over ? 'done' : 'on';
    },
    draw(_dt, between) { k = between; if (it) place(it, at(), run.up); },
    body() { const s = at(), p = along(s, 0, run.up), to = along(s + 9, 0, 0.4), low = run.ducks > 0; return { pos: { x: p.x, y: p.y, z: p.z }, facing: p.yaw, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: low ? 'cower' : 'sit', seat: 0.24, armed: false, action: null, clip: null, blow: null, lookAt: { x: to.x, y: to.y + 1, z: to.z } }; },
    lens() {
      const s = at(), tall = game.camera.aspect < 1, far = tall ? 3.1 : 2.7, eye = along(s - far, 0.35, 1.75 + run.up * 0.4), to = along(s + 4.5, 0, 0.55 + run.up * 0.5), w = Math.sin(run.t * 47) * 0.05 * shake + Math.sin(run.t * 31) * 0.006 * Math.min(1, run.v / 9);
      return shot({ x: eye.x, y: eye.y + w, z: eye.z }, { x: to.x, y: to.y - w * 0.5, z: to.z }, (tall ? 62 : 54) + run.v * 0.7, game.camera.aspect);
    },
    stop() { if (it) place(it, SLEDGE.start, 0); },
  };
  return Object.assign(playing, { sledge: run });
};
