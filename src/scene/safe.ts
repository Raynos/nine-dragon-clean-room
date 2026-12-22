// Keeps a shot out of the walls, and finds what is wrong with a scene before anyone plays it. A lens must be in clear air
// and see every subject; when the place, or someone else's back, is in the way the whole shot swings round a little, the same way every time.
import type { Physics } from '../core/physics';
import { bodyBlocked, groundUnder, insideSolidMesh } from '../core/safe-ground';
import { M } from '../metrics';
import type { P3, SceneData, Where } from './data';
import type { Live, Score } from './score';
import { inFrame, wrap } from './shot';

/** Where a body sent to `p` can be: there, or lifted clear of the stair it stands on by a step at most; null when it is in something. */
export function footing(phys: Physics, p: P3): P3 | null {
  if (!groundUnder(phys, p.x, p.y, p.z) || insideSolidMesh(phys, p.x, p.y, p.z)) return null;
  for (let up = 0.02; up <= M.stepHeight + 0.02; up += 0.06) if (!bodyBlocked(phys, p.x, p.y + up, p.z)) return { x: p.x, y: p.y + up, z: p.z };
  return null;
}

/**
 * A scene whose places are all [x, y, z]. Where only [x, z] was given the height is the ground's, found by walking each way step
 * by step from where it starts, as a foot would: up a stair, and not onto a roof over it. `ground`: the height under a point
 * near it, both in the scene's own frame.
 */
export function onGround(data: SceneData, ground: (p: P3) => number): SceneData {
  const tell = (w: Where): P3 & { flat: boolean } => {
    if (typeof w === 'string') { const m = data.marks?.[w]; return { x: m?.x ?? 0, y: m?.y ?? 0, z: m?.z ?? 0, flat: false }; }
    return w.length === 2 ? { x: w[0], y: 0, z: w[1], flat: true } : { x: w[0], y: w[1], z: w[2], flat: false };
  };
  const cast: Record<string, SceneData['cast'][string]> = {}, moves: Record<string, NonNullable<SceneData['moves']>[string]> = {};
  for (const [who, c] of Object.entries(data.cast)) {
    const at = tell(c.at);
    if (at.flat) at.y = ground(at);
    cast[who] = { ...c, at: typeof c.at === 'string' ? c.at : [at.x, at.y, at.z] };
    let p: P3 = at;
    if (data.moves?.[who]) moves[who] = data.moves[who].map((m) => {
      const to = tell(m.to);
      if (to.flat) {
        const n = Math.ceil(Math.hypot(to.x - p.x, to.z - p.z) / 0.15);
        let y = p.y;
        for (let i = 1; i <= n; i++) y = ground({ x: p.x + ((to.x - p.x) * i) / n, y, z: p.z + ((to.z - p.z) * i) / n });
        to.y = y;
      }
      p = to;
      return { ...m, to: typeof m.to === 'string' ? m.to : ([to.x, to.y, to.z] as const) };
    });
  }
  // a flight ends on the ground under its mark, however high it began
  const flights = data.flights && Object.fromEntries(Object.entries(data.flights).map(([who, list]) => [who, list.map((f) => { const to = tell(f.to); return to.flat ? { ...f, to: [to.x, ground(to), to.z] as const } : f; })]));
  return { ...data, cast, moves, ...(flights ? { flights } : {}) };
}

/** tried in turn (degrees) */
const SWINGS = [0, 8, -8, 16, -16, 26, -26, 38, -38, 52, -52];

/** how much of the way from `a` to `b` a lens can go, 0 to 1 */
export function clearWay(phys: Physics, a: P3, b: P3, r: number = M.lensRadius): number {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz);
  return l < 1e-4 ? 1 : phys.sweepBall(r, a.x, a.y, a.z, dx / l, dy / l, dz / l, l) / l;
}

/** a body is this wide to a lens (m), and a lens keeps this far off one */
const BODY = 0.3, ROOMY = 0.5;
/** half a head: all of it must show */
const HEAD = 0.17;
/** does the body standing at `feet` hide `at` from `eye`, or crowd the lens? */
/** closer than this to who is looked at, a body is with them (m) */
const TOUCH = 0.5;
function inTheWay(feet: P3, tall: number, at: P3, eye: P3): boolean {
  const near = (p: P3, r: number) => p.y > feet.y && p.y < feet.y + tall + 0.1 && Math.hypot(p.x - feet.x, p.z - feet.z) < r;
  if (near(eye, ROOMY)) return true;
  const n = Math.ceil(Math.hypot(at.x - eye.x, at.z - eye.z) / 0.1);
  // (who holds him by the collar is beside him, not before him: the last arm's length does not count)
  for (let i = 1; i < n - TOUCH * 10; i++) { const k = i / n; if (near({ x: eye.x + (at.x - eye.x) * k, y: eye.y + (at.y - eye.y) * k, z: eye.z + (at.z - eye.z) * k }, BODY + HEAD * k)) return true; }
  return false;
}

/** the subjects of shot `i` that the lens cannot see, with the shot swung by `swing`: at its start, its middle and its end */
function hidden(phys: Physics, score: Score, i: number, live: Live, swing: number): string[] {
  const s = score.shot(i, live.aspect), at: number[] = [];
  at[i] = swing;
  const out = new Set<string>(), l = { ...live, swing: at };
  for (const t of [s.t, (s.t + s.end) / 2, s.end - 0.02]) {
    const eye = score.lens(t, l).eye;
    const bodies = [...new Set([score.hero, ...score.others])].map((who) => ({ who, feet: score.point(`${who}:feet`, t, l), tall: score.data.cast[who]?.height ?? 1.75 }));
    score.subjects(i, t, l).forEach((q, n) => {
      const name = s.frame[n];
      // (a shoulder over the rest of someone is good staging; over their face it is not)
      if (q.face && typeof name === 'string') for (const b of bodies) if (!name.startsWith(`${b.who}:`) && inTheWay(b.feet, b.tall, q.at, eye)) out.add(`${name} (${b.who})`);
      // (feet stand on the floor: a ball there is always touching something)
      if (typeof name === 'string' && name.endsWith(':feet')) return;
      if (clearWay(phys, q.at, eye, 0.15) < 0.999) out.add(String(name));
    });
  }
  return [...out];
}

/** how far each shot swings, on this screen */
export function swings(phys: Physics, score: Score, live: Live): number[] {
  return score.shots.map((_, i) => {
    if (score.shot(i, live.aspect).from) return 0; // (put there by hand)
    let best = 0, least = Infinity;
    for (const s of SWINGS) {
      const n = hidden(phys, score, i, live, s).length;
      if (n < least) { best = s; least = n; }
      if (!n) break;
    }
    return best;
  });
}

/** Everything wrong with a scene where it stands, people in front of people too, on one shape of screen: for a test to hold every scene to. */
export function faults(phys: Physics, score: Score, live: Live): string[] {
  // (one that gives the hero back before its end is looked at as if he then stood still)
  if (score.liveAt < score.length) { const { pos, facing, vel } = score.actor(score.hero, score.liveAt - 1e-3, live); live = { ...live, hero: { pos, facing, vel } }; }
  const out: string[] = [], turned = swings(phys, score, live), l = { ...live, swing: turned };
  score.shots.forEach((s, i) => {
    const wall = hidden(phys, score, i, live, turned[i]);
    if (wall.length) out.push(`shot "${s.name}": something stands between the lens and ${wall.join(', ')}`);
    // (while the play camera has part of the lens, the shot does not promise its frame)
    for (let t = s.t; t < s.end; t += 0.1) {
      const p = score.lens(t, l), cut = p.play > 0 ? -1 : score.subjects(i, t, l).findIndex((q) => !inFrame(p, q, live.aspect, 1));
      if (cut >= 0) { out.push(`shot "${s.name}": ${String(score.shot(i, live.aspect).frame[cut])} leaves the frame at ${t.toFixed(1)} s`); break; }
    }
  });
  for (const who of Object.keys(score.data.cast)) {
    if (score.data.cast[who].role === 'prop') continue;
    for (const f of score.flown(who)) {
      let was = score.actor(who, f.t, live).pos;
      for (let t = f.t + 0.05; t < f.end; t += 0.05) {
        const at = score.actor(who, t, live).pos, up = (p: P3) => ({ x: p.x, y: p.y + 1, z: p.z });
        if (clearWay(phys, up(was), up(at), 0.25) < 0.999) { out.push(`${who} flies through something at ${t.toFixed(2)} s`); break; }
        was = at;
      }
    }
    for (let t = 0; t <= score.length; t += 0.1) {
      const short = score.short(who, t, live);
      if (short > 0.06) { out.push(`${who}'s hand is ${short.toFixed(2)} m short of what it is put on at ${t.toFixed(1)} s`); break; }
    }
    for (let t = 0; t <= score.length; t += 0.25) {
      if (score.aloft(who, t)) continue;
      const { pos } = score.actor(who, t, live);
      if (!score.data.aboard && !score.data.deck && !footing(phys, pos)) { out.push(`${who} has no clear ground to stand on at ${t.toFixed(2)} s`); break; }
    }
  }
  return out;
}

/** Left stays left: who changes sides from one shot to the next, though both shots have the two of them. */
export function sides(score: Score, live: Live): string[] {
  const out: string[] = [], pair = (i: number) => [...new Set(score.shot(i, live.aspect).frame.flatMap((f) => (typeof f === 'string' ? [f.split(':')[0]] : [])))];
  /** how far right of the middle of the picture, by the way the lens looks (rad) */
  const right = (who: string, t: number) => { const l = score.lens(t, live), p = score.point(`${who}:chest`, t, live); return wrap(l.yaw - Math.atan2(l.eye.x - p.x, l.eye.z - p.z)); };
  for (let i = 1; i < score.shots.length; i++) {
    const s = score.shots[i], both = pair(i - 1).filter((who) => pair(i).includes(who));
    for (const [n, a] of both.entries()) for (const b of both.slice(n + 1)) {
      const was = right(a, s.t - 0.03) - right(b, s.t - 0.03), now = right(a, s.t) - right(b, s.t);
      if (was * now < 0 && Math.min(Math.abs(was), Math.abs(now)) > 0.06) out.push(`${a} and ${b} change sides as "${s.name}" begins`);
    }
  }
  return out;
}
