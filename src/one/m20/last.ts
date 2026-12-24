// Mission 20, the last of it (missions/m16-m20.md, "7. Afterwards"): the end of the ridge, on the deck of engine 4, at nine. All over the city people say goodnight to each other, and the
// New Tower's windows go out in ones and twos, whenever people like. He counts its floors from the top, as before, and nobody counts from the bottom. He gets to forty.
// Then the last picture, one and the same whatever he did with her: ten past nine, floor forty, the sixth window. Black. The title. After it he stands there, and the city is his.
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import { clamp, hash2 } from '../../core/rng';
import type { Vec } from '../../core/hook';
import { FLOOR, highOf, homes, windowAt, type Homes } from '../m16/homes';
import { Counting, TALL } from '../m16/nine';
import { DECK, HERS, HIS, MARKS } from '../m16/ridge';
import { flat, once } from '../m2/talks';
import { shot } from '../standing';
import type { Chose } from './end';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), ease = (k: number): number => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };
export const LAST = {
  /** s after he has come: they say goodnight */ says: 2.2, /** s from forty to the last picture, the same for all three; when the lens leans down, if she is there to be seen, and is there */ forty: 9, leans: 2.4, there: 4.2,
  /** the last picture (s): the lamp comes back on, a shadow crosses, out, a count of three, on; black; the title; over */ on: 1.6, crosses: [4.2, 6.8], out: 7.4, again: 10.4, black: 13.6, title: 15, over: 20,
  /** how much of the tower is lit still when he comes, how much of that goes in a second, and how much is left at ten past */ lit: 0.72, goes: 0.011, least: 0.2, late: 0.07,
} as const;
/** is their lamp on, so long into the last picture; and where the shadow is, from one side of the window (-1) to the other (1). null: nobody crosses */
export const lampAt = (t: number): boolean => (t >= LAST.on && t < LAST.out) || t >= LAST.again;
export const shadowAt = (t: number): number | null => { const [a, b] = LAST.crosses; return t < a || t > b ? null : ((t - a) / (b - a)) * 2 - 1; };

/** the tower's windows, each by itself, and the shadow behind the sixth */
class Tower {
  readonly homes: Homes | null; private readonly was = new Map<number, number>(); private readonly shade: THREE.Mesh | null = null; private since = 9; /** the floor he is at */ eye: number | null = null; /** how much of it is lit; and the one window, whatever the rest does */ lit: number = LAST.lit; theirs = false;
  constructor(game: Game) {
    if (typeof document === 'undefined') { this.homes = null; return; } this.homes = homes({ floor: TALL.hers, window: TALL.window }); game.scene.add(this.homes.group);
    // (a man's shoulders and head, from the sill up)
    const s = new THREE.Shape(); s.moveTo(-0.3, 0); s.bezierCurveTo(-0.33, 0.7, -0.34, 1, -0.26, 1.16); s.bezierCurveTo(-0.16, 1.27, -0.08, 1.24, -0.07, 1.33); s.bezierCurveTo(-0.17, 1.42, -0.15, 1.68, 0, 1.68); s.bezierCurveTo(0.15, 1.68, 0.17, 1.42, 0.07, 1.33); s.bezierCurveTo(0.08, 1.24, 0.16, 1.27, 0.26, 1.16); s.bezierCurveTo(0.34, 1, 0.33, 0.7, 0.3, 0);
    this.shade = new THREE.Mesh(new THREE.ShapeGeometry(s, 10), new THREE.MeshBasicNodeMaterial({ color: 0x120a06, transparent: true, fog: false })); this.shade.visible = false; this.shade.frustumCulled = false; this.shade.renderOrder = 2; this.homes.group.add(this.shade);
  }
  show(yes: boolean): void { if (this.homes) this.homes.group.visible = yes; if (yes) { this.since = 9; this.paint(0); } }
  get window(): Vec { const { x, y, z } = windowAt(TALL.hers, TALL.window); return V(x, y, z); }
  crosses(k: number | null): void { const { shade } = this; if (!shade) return; shade.visible = k !== null; if (k === null) return; const w = windowAt(TALL.hers, TALL.window), x = k * 1.5; shade.position.set(w.x + Math.cos(w.turn) * x + Math.sin(w.turn) * 0.05, w.y - 0.9, w.z - Math.sin(w.turn) * x + Math.cos(w.turn) * 0.05); shade.rotation.y = w.turn; (shade.material as THREE.Material).opacity = clamp((1.42 - Math.abs(x)) / 0.35, 0, 1) * 0.92; }
  paint(dt: number): void {
    const { homes: h, was } = this; this.since += dt; if (!h || this.since < 0.12) return; this.since = 0; let any = false;
    for (let f: number = FLOOR.lowest; f <= FLOOR.highest; f++) for (let w = 1; w <= FLOOR.windows; w++) { const own = f === TALL.hers && w === TALL.window, on = own ? this.theirs : f <= TALL.lit && hash2(f * 3 + 1, w) < this.lit, k = (on ? 1.15 : 0) + (this.eye !== null && f === this.eye ? 0.5 : 0), n = f * 100 + w; if (was.get(n) === k) continue; was.set(n, k); h.set(f, w, k); any = true; }
    if (any) h.paint();
  }
}
export const tower = once((game: Game) => new Tower(game));
/** what one hears of it at nine */ const ROUND = V(120, 380, 0);
/** before the engine's legs and over its deck's edge, as in mission 16 */ const BEHIND = V(181.6, DECK + 4.6, -168.8), upon = (floor: number): Vec => V(126, highOf(floor), 95), part = (a: Vec, b: Vec, k: number): Vec => V(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k);

export interface Leans { /** she is on that stair with her cans down, or no longer */ there(yes: boolean): void; /** seen from very high up, so long */ lens(k: number): Lens | null }
export const lastOf = (chosen: () => Chose, leans: Leans): Beat => ({ game, fresh }) => {
  const turns = chosen() === 'turn', w = tower(game), rule = new Counting(), armed = game.armed, hushes: (() => void)[] = []; let on: 'comes' | 'counts' | 'forty' | 'last' = 'comes', t = 0, whole = 0, said = false, down = false, out = false;
  game.light.reset(); game.armed = false; if (fresh || flat(game.hero.pos, HIS) > 6) game.put({ at: V(181.6, DECK + 0.05, -173), facing: -0.9 }); w.lit = LAST.lit; w.theirs = false; w.eye = null; w.crosses(null); w.show(true);
  const next = (to: typeof on): void => { on = to; t = 0; if (to === 'last') { w.lit = LAST.late; w.eye = null; if (down) { leans.there(false); down = false; } } };
  return {
    get film() { return on === 'forty' || on === 'last'; }, get hands() { return on === 'comes' ? 'walk' as const : 'none' as const; }, get to() { return on === 'comes' ? HIS : null; }, get black() { return on === 'last' && t > LAST.black ? (t > LAST.title ? '九龍  Nine Dragon' : true as const) : undefined; },
    get prompt() { return on === 'counts' ? { text: 'Count down, floor by floor', press: 'interact' as const, hold: 6, far: clamp((TALL.lit - rule.floor) / (TALL.lit - TALL.hers), 0, 1) } : null; }, get count() { return on === 'counts' ? String(Math.ceil(rule.floor)) : null; },
    skip() { if (on === 'comes') game.put('beside'); if (on === 'counts') { rule.begun = true; rule.floor = TALL.hers; } else if (on === 'forty') t = LAST.forty; else if (on === 'last') out = true; },
    tick(dt) {
      t += dt; whole += dt; if (on !== 'last') w.lit = Math.max(LAST.least, LAST.lit - LAST.goes * whole); if (!said && whole > LAST.says) { said = true; hushes.push(game.says('m20/after.goodnight')); game.sound('crowd', ROUND); }
      if (on === 'comes') { if (flat(game.hero.pos, HIS) < 1.1 && game.hero.grounded) { game.put('beside'); next('counts'); } return 'on'; }
      if (on === 'counts') { if (rule.tick(dt, game.hand.isHeld('interact'))) game.sound('table_tap', game.hero.pos); w.eye = Math.ceil(rule.floor); if (rule.over) { w.eye = TALL.hers; next('forty'); } return 'on'; }
      if (on === 'forty') { if (turns && !down && t > LAST.there - 0.4) { down = true; leans.there(true); } if (t >= LAST.forty) next('last'); return 'on'; }
      const lamp = lampAt(t); if (lamp !== w.theirs) { w.theirs = lamp; w.show(true); } w.crosses(lamp ? shadowAt(t) : null); return out || t >= LAST.over ? 'done' : 'on';
    },
    draw(dt) { w.paint(dt); },
    lens() {
      const a = game.camera.aspect; if (on === 'comes') return null; if (on === 'counts') return shot(BEHIND, upon(51 + (rule.floor - 51) * 0.4), 24, a);
      if (on === 'last') return shot(part(HERS, w.window, 0.5), { ...w.window, y: w.window.y - 0.3 }, 5.6 - 0.05 * Math.min(t, LAST.black), a); if (!turns) return shot(BEHIND, upon(46.6 - 0.25 * t), 24 - 0.6 * t, a);
      if (t > LAST.there) return leans.lens(t - LAST.there); const u = ease((t - LAST.leans) / (LAST.there - LAST.leans)), l = shot(BEHIND, upon(46.6), 24, a); return { ...l, look: { ...l.look, pitch: l.look.pitch - 1.35 * u } };
    },
    stop() { for (const h of hushes) h(); if (down) leans.there(false); w.eye = null; w.crosses(null); w.show(false); game.armed = armed; },
  } as Playing;
};
export { HIS, MARKS };
