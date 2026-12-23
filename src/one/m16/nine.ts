// Nine o'clock at the end of the ridge, on the deck of engine 4, from where one sees the New Tower whole (missions/m16-m20.md, M16, steps 7 and 8). He counts the New Tower's floors from the top, she from the bottom, nearly twice as quick,
// and they meet at forty. Then every lamp goes out, and at ten past nothing happens. She goes to knock, as far as the middle of the footbridge.
import type { Beat, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import { Stands } from '../m10/sister';
import { flat, once } from '../m2/talks';
import { shot } from '../standing';
import { FLOOR, highOf, homes, windowAt, type Homes } from './homes';
import { BRIDGE, DECK, HERS, HIS } from './ridge';
import { ease, talk16, V } from './talk';

/** the New Tower: lit to there that evening; the floor and the window she looks at */ export const TALL = { lit: 61, hers: 40, window: 23 } as const;
/** the tower's middle */ const THERE = V(120, 0, 140);
/** the way she looks */ const SOUTH = Math.atan2(THERE.x - HERS.x, THERE.z - HERS.z);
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
  readonly homes: Homes | null; private readonly was = new Float32Array(FLOOR.highest + 1).fill(-1); /** s since the first floor went, below 0: not yet */ out = -1; eye: number | null = null; hers: number | null = null;
  constructor(game: Game) { this.homes = typeof document === 'undefined' ? null : homes({ floor: TALL.hers, window: TALL.window }); if (this.homes) game.scene.add(this.homes.group); }
  /** that side of the tower as the story has it, or as the city draws it */ show(yes: boolean): void { if (this.homes) this.homes.group.visible = yes; if (yes) this.paint(); }
  at(floor: number): number { if (floor > TALL.lit) return 0; const k = this.out < 0 ? 1 : clamp(1 - (this.out - ((TALL.lit - floor) / (TALL.lit - FLOOR.lowest)) * (COUNT.sweep - COUNT.floor)) / COUNT.floor, 0, 1); return k * (1.15 + (this.eye !== null && Math.abs(floor - this.eye) < 0.6 ? 1.6 : 0) + (this.hers !== null && Math.abs(floor - this.hers) < 0.6 ? 0.8 : 0)); }
  paint(): void { const { homes: h } = this; if (!h) return; let any = false; for (let f: number = FLOOR.lowest; f <= FLOOR.highest; f++) { const k = this.at(f); if (Math.abs(k - this.was[f]!) < 1e-3) continue; any = true; for (let w = 1; w <= FLOOR.windows; w++) h.set(f, w, k); this.was[f] = k; } if (any) h.paint(); }
  get window(): Vec { const { x, y, z } = windowAt(TALL.hers, TALL.window); return V(x, y, z); }
}
export const windows = once((game: Game) => new Windows(game));
/** between two places, `k` of the way */ const part = (a: Vec, b: Vec, k: number): Vec => V(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k);

/** Her way: round behind him, out on the footbridge, and as far as its middle */
const MID = Math.floor(BRIDGE.length / 2);
export const KNOCKS: readonly Vec[] = [HERS, V(179.3, DECK, -172.9), V(181.6, DECK, -173), V(183.1, DECK, -171.4), V(184.1, DECK, -170.4), ...BRIDGE.slice(0, MID + 1)];
/** where she is, so many metres along it */
export function onWay(m: number, way: readonly Vec[] = KNOCKS): Vec & { facing: number; over: boolean } { let left = Math.max(0, m); for (let i = 0; i + 1 < way.length; i++) { const a = way[i]!, b = way[i + 1]!, l = flat(a, b); if (left <= l || i + 2 === way.length) { const k = Math.min(1, left / l); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, facing: Math.atan2(b.x - a.x, b.z - a.z), over: i + 2 === way.length && left >= l }; } left -= l; } return { ...way[0]!, facing: 0, over: true }; }
const LONG = KNOCKS.slice(1).reduce((n, p, i) => n + flat(p, KNOCKS[i]!), 0);
/** before the engine's legs and over its deck's edge: from here the red bridge lies under the fortieth floor */ const BEHIND = V(181.6, DECK + 4.6, -168.8);
/** that high in the middle of the tower */ const upon = (floor: number): Vec => V(THERE.x + 6, highOf(floor), THERE.z - 45);
const stands = (game: Game): Stands => { const her = new Stands(game, HERS, SOUTH); her.bare = true; return her; };

/** He walks up, or he draws: she doesn't turn round. Then he stands on her left, the side with no sword, and they count */
export const count: Beat = ({ game, fresh }) => {
  /* (he has come to her by himself, or begins it again near by) */ if (fresh && flat(game.hero.pos, HIS) > 3) game.put('beside'); const w = windows(game), armed = game.armed; w.out = -1; w.eye = w.hers = null; w.show(true); const her = stands(game), rule = new Counting(), says: (() => void)[] = []; let talk: Playing | null = null, stage: 'comes' | 'talks' | 'counts' | 'met' = 'comes', t = 0, said = 0; her.looks = () => ({ ...w.window, y: w.window.y - 1.5 }); game.armed = false;
  return {
    get hands() { return stage === 'comes' ? 'walk' as const : 'none' as const; }, get to() { return stage === 'comes' ? HIS : null; }, get prompt() { return stage === 'counts' ? { text: 'Count down, floor by floor', press: 'interact' as const, hold: 6, far: clamp((TALL.lit - rule.floor) / (TALL.lit - TALL.hers), 0, 1) } : null; }, get count() { return stage === 'counts' ? String(Math.ceil(rule.floor)) : null; }, skip() { if (stage === 'talks') talk?.skip?.(); else if (stage === 'counts') { rule.begun = true; rule.floor = TALL.hers; } else if (stage === 'met') t = 9; },
    tick(dt) {
      if (stage === 'comes') { if (flat(game.hero.pos, HIS) < 1.1 && game.hero.grounded) { game.put('beside'); stage = 'talks'; talk = talk16(game, 'count', her, 'zhen', { looks: () => ({ ...w.window, y: w.window.y - 1.5 }), lens: () => shot(V(HERS.x - 1.5, DECK + 1.6, HERS.z + 1.9), V(HERS.x + 0.25, DECK + 1.42, HERS.z - 0.1), 44, game.camera.aspect) }); } return 'on'; }
      if (stage === 'talks') { if (talk!.tick(dt) !== 'on') { talk!.stop(); talk = null; stage = 'counts'; her.looks = () => ({ ...w.window, y: w.window.y - 1.5 }); } return 'on'; }
      if (stage === 'counts') { if (rule.tick(dt, game.hand.isHeld('interact'))) game.sound('table_tap', game.hero.pos); w.eye = Math.ceil(rule.floor); w.hers = rule.begun ? Math.floor(rule.hers) : null; if (rule.over) { stage = 'met'; t = 0; w.eye = w.hers = TALL.hers; } return 'on'; }
      t += dt; if (said === 0) { said = 1; says.push(game.says('m16/count-play.forty')); } else if (said === 1 && t > 1.7) { said = 2; const { word } = rule; if (word) says.push(game.says(`m16/count-play.${word}`)); else t = 3.4; } return t > 4.4 ? 'done' : 'on';
    },
    draw(dt, k) { w.paint(); talk?.draw?.(dt, k); },
    lens(dt) { if (talk) return talk.lens?.(dt) ?? null; if (stage === 'comes') return null; return shot(BEHIND, upon(stage === 'counts' ? 51 + (rule.floor - 51) * 0.4 : 46), stage === 'counts' ? 24 : 27, game.camera.aspect); },
    stop() { talk?.stop(); for (const s of says) s(); w.eye = w.hers = null; w.paint(); game.armed = armed; her.stop(); },
  } as Playing;
};

/** Every lamp, top to bottom, in four seconds. At ten past, nothing. She doesn't knock */
export const nine: Beat = ({ game, fresh }) => {
  if (fresh || flat(game.hero.pos, HIS) > 1) game.put('beside'); const w = windows(game); w.out = -1; w.show(true); const her = stands(game), { sound } = game; let gone = -1, m = 0, back = false, still = 0, last: string | null = null; const dark = (): void => { if (w.out < 0) { w.out = 0; sound.call(game, 'blackout_down', HIS); } };
  // (out she goes quite fast; then her feet stop, and turn round, before the rest of her does)
  her.tick = () => { her.t += 1 / 60; her.facing = SOUTH; if (gone < 0) { Object.assign(her.pos, HERS); return; } const p = onWay(m); Object.assign(her.pos, { x: p.x, y: p.y, z: p.z }); const v = back ? (still > 0 ? 0 : 1.9) : 3.3, st = (her as unknown as { st: { vel: Vec } }).st, a = p.facing + (back && still <= 0.5 ? Math.PI : 0); her.facing = a; st.vel = V(Math.sin(a) * v, 0, Math.cos(a) * v); };
  const talk = talk16(game, 'nine', her, 'zhen', { looks: () => (gone >= 0 ? null : last === 'where' || last === 'rice' || last === 'once' ? game.hero.pos : { ...w.window, y: w.window.y - 1.5 }), waits: () => gone >= 0, line(l) { if (l === null && last === 'sixth') dark(); if (l && l !== 'sixth') dark(); if (l === null && last === 'knock' && gone < 0) gone = 0; last = l ?? last; },
    lens(l) { if (gone >= 0) { const p = her.pos; /* (from beside the hoop, over his shoulder) */ return shot(V(HIS.x + 1.5, DECK + 2.2, HIS.z - 2.3), V(p.x * 0.8 + 186 * 0.2, p.y + 0.9, p.z), 48, game.camera.aspect); } if (w.out >= 0 && w.out < 4.6) return shot(BEHIND, upon(46), 27, game.camera.aspect); if (l === 'sixth') return shot(part(HERS, w.window, 0.5), { ...w.window, y: w.window.y - 0.3 }, 5.6, game.camera.aspect); if (l === null && (last === 'sunrise' || last === 'always')) return shot(BEHIND, upon(44), 20, game.camera.aspect); return null; } });
  return {
    ...talk, tick(dt) { if (w.out >= 0) w.out += dt; if (gone >= 0) { gone += dt; if (!back) { m = Math.min(LONG, m + 3.3 * dt); if (m >= LONG) { back = true; still = 1.3; } } else if (still > 0) still -= dt; else { m -= 1.9 * dt; if (m <= 0) { gone = -1; Object.assign(her.pos, HERS); (her as unknown as { st: { vel: Vec } }).st.vel = V(0, 0, 0); } } } const r = talk.tick(dt); if (r === 'done') dark(); return r; }, skip() { if (gone >= 0) { m = 0; back = true; still = 0; } talk.skip?.(); }, draw(dt, k) { w.paint(); talk.draw?.(dt, k); }, stop() { talk.stop(); her.stop(); },
  } as Playing;
};

/** where the footbridge ends, on the high roof before the gardens: from there one looks back */ const LAST = BRIDGE.at(-1)!;
/** He puts his hat on, and his way goes past her: over the footbridge, towards the rich towers. From its other end he can look back */
export const goes: Beat = ({ game, fresh }) => {
  if (fresh) game.put('beside'); const w = windows(game); w.out = 99; w.show(true); const her = stands(game); let t = -1, m = 0; her.looks = () => ({ ...w.window, y: w.window.y - 1.5 }); const { hero } = game, RAIL = LONG - BRIDGE.slice(1, MID + 1).reduce((n, p, i) => n + flat(p, BRIDGE[i]!), 0) + 0.6, st = (her as unknown as { st: { vel: Vec } }).st, tick = her.tick.bind(her);
  // (as soon as he is well on his way she goes as far as the footbridge again)
  her.tick = () => { if (flat(hero.pos, HERS) < 12 || m >= RAIL) { st.vel = V(0, 0, 0); if (m >= RAIL) { her.t += 1 / 60; her.facing = Math.atan2(LAST.x - her.pos.x, LAST.z - her.pos.z); } else tick(); return; } her.t += 1 / 60; m = Math.min(RAIL, m + 2.2 / 60); const p = onWay(m); Object.assign(her.pos, { x: p.x, y: p.y, z: p.z }); her.facing = p.facing; st.vel = V(Math.sin(p.facing) * 2.2, 0, Math.cos(p.facing) * 2.2); };
  return {
    get hands() { return t >= 0 ? 'none' as const : 'walk' as const; }, get to() { return t < 0 ? LAST : null; }, skip() { t = 99; },
    tick(dt) { if (t < 0) { if (flat(hero.pos, LAST) < 1.6 && hero.pos.y < LAST.y + 1.5 && hero.grounded) { t = 0; m = RAIL; const p = onWay(m); Object.assign(her.pos, { x: p.x, y: p.y, z: p.z }); her.looks = () => hero.pos; } return 'on'; } t += dt; return t > 6.5 ? 'done' : 'on'; },
    draw() { w.paint(); },
    lens() { if (t < 0) return null; const e = ease(t / 6), p = her.pos; return shot(V(LAST.x + 0.9 - 0.5 * e, LAST.y + 1.9, LAST.z + 1.6 - 0.9 * e), V(p.x, p.y + 1.1, p.z), 30 - 21 * e, game.camera.aspect); },
    stop() { her.stop(); },
  } as Playing;
};
