// Nine o'clock on the ridge (missions/m16-m20.md, M16, steps 7 and 8). He counts the New Tower's floors from the top, she from the bottom, nearly twice as quick,
// and they meet at forty. Then every lamp goes out, and at ten past nothing happens. She goes to knock, as far as the middle of the footbridge.
import type { Beat, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { WALK } from '../../districts/kite-roofs/ridge';
import { clamp } from '../../core/rng';
import { Stands } from '../m10/sister';
import { flat, once } from '../m2/talks';
import { TOWER, type Tower } from '../m5-places';
import { shot } from '../standing';
import { BACK, BRIDGE, DECK, HERS, HIS, TALL, TOWER_NAME, towers } from './ridge';
import { ease, talk16, V } from './talk';

const WEST = -Math.PI / 2;
export const COUNT = {
  /** floors a second: what one can read, how fast it gets while he holds, what it slows down to when he lets go (per s) */ reads: 6.4, gains: 3.4, most: 9, brakes: 7, /** so long he may take and nobody teases him (s) */ slow: 11,
  /** the lamps: top to bottom in so long, and one floor in so long (s) */ sweep: 4, floor: 0.22,
} as const;
/** Two who count towards each other, with no renderer. He goes faster as long as he holds, and too fast his eye skips one */
export class Counting {
  floor: number = TALL.lit; v = 0; t = 0; skipped = 0; ticks = 0; begun = false;
  get over(): boolean { return this.floor <= TALL.hers; } /** how far she is, coming up */ get hers(): number { const { lit, hers } = TALL; return 1 + (hers - 1) * clamp((lit - this.floor) / (lit - hers), 0, 1); }
  /** what she says about it */ get word(): 'skipped' | 'lips' | null { return this.skipped ? 'skipped' : this.t > COUNT.slow ? 'lips' : null; }
  /** says whether his eye has passed a floor */
  tick(dt: number, holds: boolean): boolean { if (this.over) return false; if (holds) this.begun = true; if (!this.begun) return false; this.t += dt; this.v = clamp(this.v + (holds ? COUNT.gains : -COUNT.brakes) * dt, 0, COUNT.most); const was = Math.ceil(this.floor); this.floor = Math.max(TALL.hers, this.floor - this.v * dt); const now = Math.ceil(this.floor); if (now === was) return false; if (this.v > COUNT.reads && now % 3 === 0) { this.skipped++; return false; } this.ticks++; return true; }
}

/** the tower's windows, and what of them is lit; one for all beats of the place */
class Windows {
  readonly tower: Tower | undefined; private readonly was = new Float32Array(TOWER.all * TOWER.wide).fill(-1); /** s since the first floor went, below 0: not yet */ out = -1; eye: number | null = null; hers: number | null = null;
  constructor(game: Game) { const g = game.scene.getObjectByName(TOWER_NAME); this.tower = g ? towers.get(g) : undefined; }
  at(floor: number): number { if (floor > TALL.lit) return 0; const k = this.out < 0 ? 1 : clamp(1 - (this.out - ((TALL.lit - floor) / (TALL.lit - 1)) * (COUNT.sweep - COUNT.floor)) / COUNT.floor, 0, 1); return k * (0.8 + (this.eye !== null && Math.abs(floor - this.eye) < 0.6 ? 1.6 : 0) + (this.hers !== null && Math.abs(floor - this.hers) < 0.6 ? 0.8 : 0)); }
  paint(): void { const { tower } = this; if (!tower) return; let any = false; for (let f = 1; f <= TALL.lit; f++) { const k = this.at(f), i = (f - 1) * TOWER.wide; if (Math.abs(k - this.was[i]!) < 1e-3) continue; any = true; for (let w = 1; w <= TOWER.wide; w++) tower.set(f, w, k); this.was[i] = k; } if (any) tower.paint(); }
  get window(): Vec { return this.tower?.at(TALL.hers, TALL.window) ?? V(TALL.x + 14, TALL.y + 39.5 * 3.03, TALL.z); }
}
export const windows = once((game: Game) => new Windows(game));

/** Her way over the roofs: from her tile down to the deck, out on the footbridge, and as far as its middle */
const MID = Math.floor(BRIDGE.length / 2);
export const KNOCKS: readonly Vec[] = [HERS, V(180.6, WALK, -179.3), V(180.6, DECK, -175.5), V(184.6, DECK, -170.6), ...BRIDGE.slice(0, MID + 1)];
/** where she is, so many metres along it */
export function onWay(m: number, way: readonly Vec[] = KNOCKS): Vec & { facing: number; over: boolean } { let left = Math.max(0, m); for (let i = 0; i + 1 < way.length; i++) { const a = way[i]!, b = way[i + 1]!, l = flat(a, b); if (left <= l || i + 2 === way.length) { const k = Math.min(1, left / l); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, facing: Math.atan2(b.x - a.x, b.z - a.z), over: i + 2 === way.length && left >= l }; } left -= l; } return { ...way[0]!, facing: 0, over: true }; }
const LONG = KNOCKS.slice(1).reduce((n, p, i) => n + flat(p, KNOCKS[i]!), 0);
/** behind the two of them, the tower between their heads */ const BEHIND = V(HERS.x + 5.6, WALK + 2, (HERS.z + HIS.z) / 2);
const stands = (game: Game): Stands => { const her = new Stands(game, HERS, WEST); her.bare = true; return her; };

/** He walks up, or he draws: she doesn't turn round. Then he stands on her left, the side with no sword, and they count */
export const count: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); const w = windows(game); w.out = -1; w.eye = w.hers = null; w.paint(); const her = stands(game), rule = new Counting(), says: (() => void)[] = []; let talk: Playing | null = null, stage: 'comes' | 'talks' | 'counts' | 'met' = 'comes', t = 0, said = 0; her.looks = () => ({ ...w.window, y: w.window.y - 1.5 }); game.armed = false;
  return {
    get hands() { return stage === 'comes' ? 'walk' as const : 'none' as const; }, get to() { return stage === 'comes' ? HIS : null; }, get prompt() { return stage === 'counts' ? { text: 'Count down, floor by floor', press: 'interact' as const, hold: 6, far: clamp((TALL.lit - rule.floor) / (TALL.lit - TALL.hers), 0, 1) } : null; }, get count() { return stage === 'counts' ? String(Math.ceil(rule.floor)) : null; }, skip() { if (stage === 'talks') talk?.skip?.(); else if (stage === 'counts') { rule.begun = true; rule.floor = TALL.hers; } else if (stage === 'met') t = 9; },
    tick(dt) {
      if (stage === 'comes') { if (flat(game.hero.pos, HIS) < 1.1 && game.hero.grounded) { game.put('beside'); stage = 'talks'; talk = talk16(game, 'count', her, 'zhen', { looks: () => ({ ...w.window, y: w.window.y - 1.5 }), lens: () => shot(V(HERS.x - 1.9, WALK + 1.6, HERS.z - 1.5), V(HERS.x + 0.1, WALK + 1.42, HERS.z - 0.25), 44, game.camera.aspect) }); } return 'on'; }
      if (stage === 'talks') { if (talk!.tick(dt) !== 'on') { talk!.stop(); talk = null; stage = 'counts'; her.looks = () => ({ ...w.window, y: w.window.y - 1.5 }); } return 'on'; }
      if (stage === 'counts') { if (rule.tick(dt, game.hand.isHeld('interact'))) game.sound('table_tap', game.hero.pos); w.eye = Math.ceil(rule.floor); w.hers = rule.begun ? Math.floor(rule.hers) : null; if (rule.over) { stage = 'met'; t = 0; w.eye = w.hers = TALL.hers; } return 'on'; }
      t += dt; if (said === 0) { said = 1; says.push(game.says('m16/count-play.forty')); } else if (said === 1 && t > 1.7) { said = 2; const { word } = rule; if (word) says.push(game.says(`m16/count-play.${word}`)); else t = 3.4; } return t > 4.4 ? 'done' : 'on';
    },
    draw(dt, k) { w.paint(); talk?.draw?.(dt, k); },
    lens(dt) { if (talk) return talk.lens?.(dt) ?? null; if (stage === 'comes') return null; const y = TALL.y + (stage === 'counts' ? rule.floor : TALL.hers) * 3.03; return shot(BEHIND, V(TALL.x, WALK + (y - WALK) * 0.55, TALL.z), stage === 'counts' ? 38 : 42, game.camera.aspect); },
    stop() { talk?.stop(); for (const s of says) s(); w.eye = w.hers = null; w.paint(); her.stop(); },
  } as Playing;
};

/** Every lamp, top to bottom, in four seconds. At ten past, nothing. She doesn't knock */
export const nine: Beat = ({ game, fresh }) => {
  if (fresh || flat(game.hero.pos, HIS) > 1) game.put('beside'); const w = windows(game); w.out = -1; w.paint(); const her = stands(game), { sound } = game; let gone = -1, m = 0, back = false, still = 0, last: string | null = null; const dark = (): void => { if (w.out < 0) { w.out = 0; sound.call(game, 'blackout_down', HIS); } };
  // (out she goes quite fast; then her feet stop, and turn round, before the rest of her does)
  her.tick = () => { her.t += 1 / 60; her.facing = WEST; if (gone < 0) { Object.assign(her.pos, HERS); return; } const p = onWay(m); Object.assign(her.pos, { x: p.x, y: p.y, z: p.z }); const v = back ? (still > 0 ? 0 : 1.9) : 3.3, st = (her as unknown as { st: { vel: Vec } }).st, a = p.facing + (back && still <= 0.5 ? Math.PI : 0); her.facing = a; st.vel = V(Math.sin(a) * v, 0, Math.cos(a) * v); };
  const talk = talk16(game, 'nine', her, 'zhen', { looks: () => (gone >= 0 ? null : last === 'where' || last === 'rice' || last === 'once' ? game.hero.pos : { ...w.window, y: w.window.y - 1.5 }), waits: () => gone >= 0, line(l) { if (l === null && last === 'sixth') dark(); if (l && l !== 'sixth') dark(); if (l === null && last === 'knock' && gone < 0) gone = 0; last = l ?? last; },
    lens(l) { if (gone >= 0) { const p = her.pos; return shot(V(HIS.x + 1.4, WALK + 2.3, HIS.z - 1.6), V(p.x * 0.8 + 185 * 0.2, p.y + 0.9, p.z), 48, game.camera.aspect); } if (w.out >= 0 && w.out < 4.6) return shot(BEHIND, V(TALL.x, WALK - 6, TALL.z), 42, game.camera.aspect); if (l === 'sixth') return shot(V(150, WALK + 1.5, -194), { ...w.window, y: w.window.y - 0.5 }, 5.6, game.camera.aspect); if (l === null && (last === 'sunrise' || last === 'always')) return shot(BEHIND, V(TALL.x, WALK - 3, TALL.z), 34, game.camera.aspect); return null; } });
  return {
    ...talk, tick(dt) { if (w.out >= 0) w.out += dt; if (gone >= 0) { gone += dt; if (!back) { m = Math.min(LONG, m + 3.3 * dt); if (m >= LONG) { back = true; still = 1.3; } } else if (still > 0) still -= dt; else { m -= 1.9 * dt; if (m <= 0) { gone = -1; Object.assign(her.pos, HERS); (her as unknown as { st: { vel: Vec } }).st.vel = V(0, 0, 0); } } } const r = talk.tick(dt); if (r === 'done') dark(); return r; }, skip() { if (gone >= 0) { m = 0; back = true; still = 0; } talk.skip?.(); }, draw(dt, k) { w.paint(); talk.draw?.(dt, k); }, stop() { talk.stop(); her.stop(); },
  } as Playing;
};

/** He puts his hat on, and his way goes past her: down to the foot of the rich towers, and up the outside of one. From its first ledge he can look back */
export const goes: Beat = ({ game, fresh }) => {
  if (fresh) game.put('beside'); const w = windows(game); w.out = 99; w.paint(); const her = stands(game), down = V(175.2, DECK, -174.6); let t = -1; her.looks = () => ({ ...w.window, y: w.window.y - 1.5 }); const { hero } = game;
  return {
    get hands() { return t >= 0 && t < 1 ? 'none' as const : 'walk' as const; }, get to() { return t < 0 ? down : null; }, get black() { return t >= 0 && t < 0.7 ? true as const : undefined; }, skip() { t = 99; },
    use: () => (t < 0 && flat(hero.pos, down) < 1.8 && hero.pos.y < WALK - 1 ? { at: V(down.x - 0.8, down.y + 1.1, down.z), word: 'Climb down', press() { t = 0; } } : null),
    tick(dt) { if (t < 0) return 'on'; const was = t; t += dt; if (was < 0.35 && t >= 0.35) { game.put('back'); Object.assign(her.pos, BRIDGE[0]!); her.facing = Math.atan2(BRIDGE[1]!.x - BRIDGE[0]!.x, BRIDGE[1]!.z - BRIDGE[0]!.z); her.looks = null; } return t > 7.5 ? 'done' : 'on'; },
    lens() { if (t < 0.35) return null; const e = ease((t - 0.7) / 6); return shot(V(BACK.x + 2.2 + 1.4 * e, BACK.y + 1.8 - 0.8 * e, BACK.z - 1.4 - e), V(BRIDGE[0]!.x - 0.4, BRIDGE[0]!.y + 1.3, BRIDGE[0]!.z), 34 - 15 * e, game.camera.aspect); },
    stop() { her.stop(); },
  } as Playing;
};
