// The best a player can do at each station of the test course: every timing that could matter is tried, so
// "works" means some timing lands it and "fails" means none does.
import type { Place } from '../src/core/place';
import type { Lane } from '../src/course/course';
import { M } from '../src/metrics';
import { Bot } from './bot';

/** hold jump long enough for its full height, let go before the hold opens the umbrella */
const HOLD = 0.27;

const there = (b: Bot, l: Pick<Lane, 'goal'>) => b.hero.grounded && b.hero.pos.y >= l.goal.y && b.hero.pos.z <= l.goal.z;

/** just walk at it */
export function walkAt(place: Place, l: Lane): boolean {
  const b = new Bot(place, l.start);
  b.stick(0, -1);
  const ok = b.run(4, () => there(b, l));
  b.remove();
  return ok;
}

/** one run: jump `at` metres before the edge (negative: past it), and again `second` s later */
export function jumpRun(place: Place, l: Pick<Lane, 'start' | 'edge' | 'goal'>, sprint: boolean, at: number, second: number | null): boolean {
  const b = new Bot(place, l.start);
  b.stick(0, -1);
  if (sprint) { b.pad.tap('dodge'); b.run(M.dodgeTime + 0.1); }
  let ok = false;
  if (b.run(4, () => b.hero.pos.z <= l.edge + at)) {
    b.pad.press('jump');
    const t0 = b.pad.now;
    let again = second === null;
    ok = b.run(3, () => {
      const t = b.pad.now - t0;
      if (t >= HOLD && b.pad.isHeld('jump') && (second === null || t < second)) b.pad.release('jump');
      if (!again && t >= second!) { again = true; b.pad.release('jump'); b.pad.tap('jump'); }
      return there(b, l);
    });
  }
  b.remove();
  return ok;
}

/** some timing of the jump(s) lands it */
export function jumpAt(place: Place, l: Lane, o: { sprint?: boolean; double?: boolean } = {}): boolean {
  const speed = o.sprint ? M.sprintSpeed : M.runSpeed, step = speed * M.tick;
  // from one capsule short of the edge to the end of the coyote time
  const takeoffs: number[] = [];
  for (let at = -(M.coyoteTime + 0.05) * speed; at < M.bodyRadius + 0.6; at += step) takeoffs.push(at);
  const seconds = o.double ? [0.3, 0.36, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7] : [null];
  for (const at of takeoffs) for (const s of seconds) if (jumpRun(place, l, !!o.sprint, at, s)) return true;
  return false;
}

/** look up at the tower and tap the hook, as often as it takes */
export function hookUp(place: Place, l: Lane, taps: number): boolean {
  const b = new Bot(place, l.start);
  b.look.pitch = 0.7;
  let ok = false;
  for (let i = 0; i < taps && !ok; i++) {
    b.run(0.3); // stand, and let the hook's cooldown pass
    b.pad.tap('grapple');
    ok = b.run(3, () => there(b, l));
    if (!ok && i < taps - 1) b.run(0.2);
  }
  b.remove();
  return ok;
}

/** off the deck, umbrella open, up the column in tight circles, and off onto the high ledge */
export function rideUpdraft(place: Place, l: Lane): { ok: boolean; top: number } {
  const b = new Bot(place, l.start);
  const cz = -1 - l.value;
  let top = -Infinity, ok = false, off = false;
  b.stick(0, -1);
  b.run(4, () => b.hero.pos.z <= 0.3);
  b.pad.press('jump');
  ok = b.run(20, () => {
    const p = b.hero.pos;
    if (b.hero.st === 'glide') b.pad.release('jump');
    top = Math.max(top, p.y);
    off ||= p.y > l.goal.y + 2;
    if (off) { b.stick(0, -1); if (b.hero.st === 'glide' && p.z < l.goal.z - 1) b.pad.tap('jump'); } // over it: fold
    else if (b.hero.st === 'glide') {
      // hold the stick far to one side of the heading and the umbrella spins on the spot; ease off
      // whenever the column's middle is ahead, and the circle drifts back to it
      const f = b.hero.facing, dx = l.x - p.x, dz = cz - p.z, d = Math.hypot(dx, dz);
      const ahead = d > 0.5 ? (dx * Math.sin(f) + dz * Math.cos(f)) / d : 0, a = f + (ahead > 0.5 ? 0.6 : 2);
      b.stick(Math.sin(a), Math.cos(a));
    }
    return there(b, l);
  });
  b.remove();
  return { ok, top };
}
