// Every clip of the one format (hero/anim/blows.ts): the blade is on the man when the blow lands, it comes at him across the
// front and not round the back, nothing goes through the floor, a planted foot stays where it is, and no joint jumps.
// The two cuts and the overhead the game had before are kept here as what it has to catch.
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { COUNTER, RULES, WEAPONS, type Move } from '../../src/combat/data';
import { stepPace } from '../../src/combat/fighter';
import { ACTIONS } from '../../src/hero/anim/clips';
import { BLOWS, MORE, phaseOf, type BlowName } from '../../src/hero/anim/blows';
import { LIFT } from '../../src/combat/techniques';
import { M } from '../../src/metrics';
import { aimOf, jumps, lowest, offMan, Stand, type Frame } from './clip-check';

const RADIUS = 0.4;
interface Verdict { off: number; aim: number; low: number; sole: number; slide: number; jumps: ReturnType<typeof jumps>; ahead: number; lifts: number }
/** plays one blow of `move`'s timing over a body at rest and measures it; the man stands where the step in leaves him */
function judge(move: { wind: number; active: number; end: number; reach: number }, at: (stand: Stand, t: number) => void): Verdict {
  const s = new Stand().rest(0.8), gap = RADIUS + move.reach * 0.55, from = s.frames.length - 3; // (with the last of his rest: the way in may not jump either)
  let hit: Frame | null = null;
  const strike: Frame[] = [];
  let lifts = 0; const feet = s.hero.anim.feet, down = { L: true, R: true };
  const watch = () => { for (const sd of ['L', 'R'] as const) { if (down[sd] && !feet[sd].planted) lifts++; down[sd] = feet[sd].planted; } };
  for (let i = 1; i * M.tick < move.end + 1e-6; i++) {
    const t = i * M.tick;
    at(s, t);
    const f = s.tick(); watch();
    if (!hit && t >= move.wind - 1e-6) hit = f;
    // (held up over his head a blade has no way round)
    if (t > move.wind * 0.7 && t < move.wind + move.active + 1e-6 && f.tip.y - f.hilt.y < 0.5) strike.push(f);
  }
  s.st.clip = s.st.action = null;
  for (let i = 0; i < 60; i++) { s.tick(); watch(); }
  const own = s.frames.slice(from);
  return { off: offMan(hit!, gap), aim: Math.abs(aimOf(hit!)), low: lowest(own), sole: Math.min(...own.map((f) => f.sole)), slide: Math.max(...own.map((f) => f.slide)), jumps: jumps(own), ahead: Math.max(...strike.map((f) => Math.abs(aimOf(f)))), lifts };
}
/** what is wrong with a clip, in words; none is a pass */
function faults(v: Verdict): string[] {
  const out: string[] = [];
  if (v.off > RADIUS + 0.25) out.push(`the blade is ${v.off.toFixed(2)} m from the man at the hit`);
  if (v.aim > 20) out.push(`the point is ${v.aim.toFixed(0)} degrees off him at the hit`);
  if (v.ahead > 135) out.push(`the strike goes round the back, ${v.ahead.toFixed(0)} degrees`);
  if (v.low < 0) out.push(`the blade is ${(-v.low).toFixed(2)} m under the floor`);
  if (v.sole < -0.02) out.push(`a sole is ${(-v.sole * 100).toFixed(1)} cm under the floor`);
  if (v.slide > 0.03) out.push(`a planted foot slides ${(v.slide * 100).toFixed(1)} cm`);
  // (two steps in, two back to where he stands: a foot that lifts more often is shuffling, or hovers when it should stand)
  if (v.lifts > 4) out.push(`his feet leave the floor ${v.lifts} times`);
  for (const j of v.jumps) out.push(`the ${j.joint} jumps ${j.m.toFixed(2)} m`);
  return out;
}

/** what is wrong with how he stands when a blow that steps `far` metres in arrives; nothing, if he stands */
function hangs(name: string, m: Move, far: number): string[] {
  const s = new Stand().rest(0.8), late = Math.max(0, far / RULES.stepSpeed - m.wind), over = m.wind + late, hit = Math.round(over / M.tick), out: string[] = [], { feet } = s.hero.anim;
  for (let k = 1; k <= hit; k++) {
    const t = k * M.tick; s.st.vel.z = stepPace(far, t - M.tick, over); s.st.clip = { name, u: phaseOf(t - late, m.wind, m.active, m.end, late) };
    const f = s.tick();
    if (k === hit - 1 && !feet.R.planted) out.push('the front foot is not down before the hit');
    if (k === hit) for (const sd of ['L', 'R'] as const) if (f.up[sd] > (sd === 'R' ? 0.01 : 0.03)) out.push(`his foot ${sd} is ${(f.up[sd] * 100).toFixed(1)} cm over the floor at the hit`);
  }
  return out;
}
/** how high both feet may be over the floor (m), and for how many pictures, of somebody who does not jump */
const HANGS = 0.02, HELD = 3;
/** ... and until one of them is down, of somebody whom the blow finds in the middle of a stride with both in the air */
const LANDS = 5;
/** a blow that steps `far` metres in, `before` pictures into a run at `v` m/s (0: from standing): for how many pictures both feet are up, first until he is down out of his stride, then at any time until the blow has landed */
function flies(name: string, m: Move, far: number, v = 0, before = 0, old = false): [number, number] {
  const s = new Stand().rest(0.5), late = Math.max(0, far / RULES.stepSpeed - m.wind), over = m.wind + late, up: boolean[] = [];
  if (old) { const flow = (s.hero.anim as unknown as { flow: { lower: (...a: unknown[]) => void } }).flow, lower = flow.lower.bind(flow); flow.lower = (...a) => lower(...a.slice(0, 9)); }
  s.st.sprinting = v > 8;
  for (let k = 0; k < before; k++) { s.st.vel.z = v; s.tick(); }
  s.st.sprinting = false;
  for (let k = 1; k * M.tick < over + m.active; k++) { const t = k * M.tick; s.st.vel.z = stepPace(far, t - M.tick, over); s.st.clip = { name, u: phaseOf(t - late, m.wind, m.active, m.end, late) }; const f = s.tick(); up.push(Math.min(f.up.L, f.up.R) > HANGS); }
  const down = before ? Math.max(0, up.indexOf(false)) : 0; let n = 0, most = 0;
  for (const is of up.slice(down)) { n = is ? n + 1 : 0; most = Math.max(most, n); }
  return [down, most];
}
/** At the hit of a blow out of a run: the angle at the knee he pushes off with, how far his trunk leans to the man, how far that heel is up, how far his face is turned off the man (degrees), and how far his hips are before that foot (m). `under`: that foot comes in under him, as it did */
function pushes(name: string, m: Move, far: number, v: number, before: number, under = false): { knee: number; lean: number; heel: number; off: number; before: number } {
  const s = new Stand().rest(0.5), { hero } = s, { anim } = hero, late = Math.max(0, far / RULES.stepSpeed - m.wind), over = m.wind + late, deg = 180 / Math.PI;
  s.st.sprinting = v > 8;
  for (let k = 0; k < before; k++) { s.st.vel.z = v; s.tick(); }
  s.st.sprinting = false;
  for (let k = 1; k <= Math.round(over / M.tick); k++) { const t = k * M.tick; s.st.vel.z = stepPace(far, t - M.tick, over); s.st.clip = { name, u: phaseOf(t - late, m.wind, m.active, m.end, late) }; if (under) for (const f of [anim.feet.L, anim.feet.R]) f.flew = false; s.tick(); }
  const j = s.frames.at(-1)!.joints, sd = j.footL.z < j.footR.z ? 'L' : 'R', at = (n: string) => new Vector3().setFromMatrixPosition(hero.bones[hero.rig.id[n + sd]].matrixWorld), knee = at('shin'), e = hero.bones[hero.rig.id.head].matrixWorld.elements;
  return { knee: at('thigh').sub(knee).angleTo(at('foot').sub(knee)) * deg, lean: Math.atan2(j.chest.z - j.hips.z, j.chest.y - j.hips.y) * deg, heel: anim.feet[sd].pitch * deg, off: Math.acos(e[10] / Math.hypot(e[8], e[9], e[10])) * deg, before: j.hips.z + s.st.pos.z - anim.feet[sd].z };
}
const LIGHT: readonly [BlowName, number][] = [['cut', 0], ['back', 1], ['thrust', 2]];
describe('the sword', () => {
  it.each(LIGHT)('%s passes the clip test', (name, i) => {
    const m = WEAPONS.jian.lights[i];
    expect(faults(judge(m, (s, t) => { s.st.clip = { name, u: phaseOf(t, m.wind, m.active, m.end) }; }))).toEqual([]);
  });
  it.each([['cleave', WEAPONS.jian.heavy], ['rise', LIFT], ['counter', COUNTER]] as const)('and so does %s, one of the heavy ones', (name, m) => {
    expect(faults(judge(m, (s, t) => { s.st.clip = { name, u: phaseOf(t, m.wind, m.active, m.end) }; }))).toEqual([]);
  });
  it('a front foot that is picked up again and again while he stands on it is caught: so it was in the thrust', () => {
    const m = WEAPONS.jian.lights[2], bad = (s: Stand) => { (s.hero.anim as unknown as { reaches: () => number }).reaches = () => 0.3; };
    expect(faults(judge(m, (s, t) => { bad(s); s.st.clip = { name: 'thrust', u: phaseOf(t, m.wind, m.active, m.end) }; })).join()).toMatch(/his feet leave the floor \d+ times/);
  });
  it.each([1.2, 2, 3])('stepping %s m in to him, each still lands, his hips go no lower than the clip has them, and no joint jumps', (far) => {
    for (const [name, i] of LIGHT) {
      const m = WEAPONS.jian.lights[i], s = new Stand().rest(0.8), late = Math.max(0, far / RULES.stepSpeed - m.wind), over = m.wind + late, from = s.frames.length - 3, still = new Stand().rest(0.8);
      const go = (who: Stand, t: number) => { who.st.clip = t < late + m.end ? { name, u: phaseOf(t - late, m.wind, m.active, m.end, late) } : null; }, lower: number[] = [];
      for (let k = 1; k < 80; k++) { const t = k * M.tick; s.st.vel.z = stepPace(far, t - M.tick, over); go(s, t); go(still, t); lower.push(still.tick().joints.hips.y - s.tick().joints.hips.y); }
      const own = s.frames.slice(from);
      expect(jumps(own), `${name}, ${far} m`).toEqual([]);
      expect(Math.max(...lower), `${name}, ${far} m: dragged down (m)`).toBeLessThan(0.1);
      expect(Math.max(...own.map((f) => f.slide)), `${name}, ${far} m: slides`).toBeLessThan(0.03);
    }
  });
  // (three people who did not know which game was which all saw the same fault: at the hit of a light cut both feet hung clear of
  // the floor, and the pause held him there)
  it.each([0.6, 1.5, 3])('stepping %s m in, his front foot is down before the blade is there, and he stands on the floor at the hit', (far) => {
    for (const [name, i] of LIGHT) expect(hangs(name, WEAPONS.jian.lights[i], far), `${name}, ${far} m`).toEqual([]);
    expect(hangs('counter', COUNTER, far), `counter, ${far} m`).toEqual([]);
  });
  // (no joint jumped and no foot slid, and still he hung over the floor in a crouch for a sixth of a second on his way in)
  it.each([[0, [0]], [6.3, [60, 63, 69, 87]], [9.6, [60, 66, 69, 87]]] as const)('he does not hang in the air on his way in, out of a run at %s m/s', (v, stride) => {
    for (const [name, m] of [...LIGHT.map(([n, i]) => [n, WEAPONS.jian.lights[i]] as const), ['cleave', WEAPONS.jian.heavy], ['rise', LIFT], ['counter', COUNTER]] as const) for (const far of [0.6, 1.5, 3]) for (const before of stride) {
      const [down, most] = flies(name, m, far, v, before);
      expect(down, `${name}, ${far} m, ${before} pictures into it: until a foot is down`).toBeLessThanOrEqual(LANDS);
      expect(most, `${name}, ${far} m, ${before} pictures into it: both up`).toBeLessThanOrEqual(HELD);
    }
  });
  it('a rear foot that takes its time to come down is caught', () => { expect(flies('cut', WEAPONS.jian.lights[0], 3, 6.3, 63, true)[0]).toBeGreaterThan(LANDS); });
  it.each([[6.3, 63], [9.6, 63]] as const)('he goes into it off his rear foot, out of a run at %s m/s: that leg all but straight, its heel up, his weight before it and his face to the man', (v, before) => {
    for (const [name, m] of [...LIGHT.map(([n, i]) => [n, WEAPONS.jian.lights[i]] as const), ['cleave', WEAPONS.jian.heavy], ['counter', COUNTER]] as const) {
      const is = pushes(name, m, 3, v, before);
      expect(is.knee, `${name}: the knee`).toBeGreaterThan(136);
      expect(is.heel, `${name}: the heel`).toBeGreaterThan(35);
      expect(is.before, `${name}: his hips before that foot`).toBeGreaterThan(0.6);
      expect(is.lean, `${name}: leans`).toBeGreaterThan(9); expect(is.lean, `${name}: leans`).toBeLessThan(18);
      expect(is.off, `${name}: his face off the man`).toBeLessThan(15);
    }
  });
  it('a rear foot that comes in under him as he strikes is caught', () => { expect(pushes('cut', WEAPONS.jian.lights[0], 3, 6.3, 63, true).knee).toBeLessThan(136); });
  it('the steps he had before are caught: the front foot came down with the blade, and the rear one flew', () => {
    MORE['late cut'] = { ...BLOWS.cut, steps: [{ foot: 'L', from: 0.02, to: 0.5, at: [0.17, -0.23, 0.5], near: 0.26 }, { foot: 'R', from: 0.24, to: 0.96, at: [-0.13, 0.62, -0.05], lift: 0.08 }] };
    try { expect(hangs('late cut', WEAPONS.jian.lights[0], 1.5).join()).toMatch(/the front foot is not down before the hit/); } finally { delete MORE['late cut']; }
  });
  it('so does the whole chain, one out of the other, and the blade is fastest at the hit or just after', () => {
    const s = new Stand().rest(0.8);
    for (let round = 0; round < 2; round++) for (const [name, i] of LIGHT) {
      const m = WEAPONS.jian.lights[i], from = s.frames.length;
      for (let k = 1; k * M.tick < m.next + 1e-6; k++) { s.st.clip = { name, u: phaseOf(k * M.tick, m.wind, m.active, m.end) }; s.tick(); }
      const own = s.frames.slice(from), speed = own.map((f, k) => (k ? f.tip.distanceTo(own[k - 1].tip) : 0)), hit = Math.round(m.wind / M.tick) - 1;
      const fast = speed.slice(Math.floor(hit * 0.6)).reduce((best, v, k, all) => (v > all[best] ? k : best), 0) + Math.floor(hit * 0.6);
      expect(fast - hit, `${name}: fastest ${fast - hit} ticks from the hit`).toBeGreaterThanOrEqual(-1);
      expect(fast - hit).toBeLessThanOrEqual(2);
      expect(aimOf(own[hit]), name).toBeLessThan(20); expect(aimOf(own[hit]), name).toBeGreaterThan(-20);
    }
    s.st.clip = null; s.rest(0.5);
    expect(jumps(s.frames)).toEqual([]);
    expect(lowest(s.frames)).toBeGreaterThan(0);
    expect(Math.max(...s.frames.map((f) => f.slide))).toBeLessThan(0.03);
  });
});

/** how the old clips were fitted to a blow: where the blade was to meet somebody, 0.62 of the way from raised to spent */
function oldTime(name: 'slash1' | 'slash2' | 'slash3', t: number, wind: number, active: number, end: number): number {
  const c = ACTIONS[name], met = c.windup + 0.62 * (c.strike - c.windup), down = Math.min(wind * 0.5, 0.06);
  if (t < wind - down) return (t / (wind - down)) * c.windup;
  if (t < wind) return c.windup + ((t - wind + down) / down) * (met - c.windup);
  if (t < wind + active) return met + ((t - wind) / active) * (c.strike - met);
  return c.strike + ((t - wind - active) / (end - wind - active)) * (c.cancel - c.strike);
}
describe('the old cuts are what this test is for', () => {
  it.each([['slash1', 0.1, 0.07, 0.44, 2.4], ['slash2', 0.1, 0.07, 0.44, 2.4], ['slash3', 0.17, 0.08, 0.6, 3]] as const)('%s fails it', (name, wind, active, end, reach) => {
    const wrong = faults(judge({ wind, active, end, reach }, (s, t) => { s.st.action = { name, t: oldTime(name, t, wind, active, end) }; }));
    expect(wrong.join('; ')).toMatch(/off him at the hit/);
    expect(wrong.join('; ')).toMatch(name === 'slash3' ? /under the floor/ : /from the man at the hit/);
  });
});
