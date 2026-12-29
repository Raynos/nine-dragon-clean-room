// A route has one spawn and no resets. The "first" time is measured from
// contact until the hook catches or he makes progress towards the first turn.
// Include the landing stun and any slow motion in both return times.
import type { Vec } from '../../src/core/hook';
import { gustOf } from '../../src/districts/kite-roofs/air';
import { M } from '../../src/metrics';
import type { Scene } from './edges-city';
import { under } from './edges';
import { Walk, apart, at, show, type Point } from './edges-walk';

type Start = 'run' | 'sprint' | 'release' | 'jump' | 'two' | 'dodge' | 'shove' | 'hook' | 'wind';
export interface Drop {
  from: Point;
  direction: readonly [number, number];
  start: Start;
  /** Floor underfoot after falling, independently of the expected recovery. */
  y: number;
  out: string | readonly Point[];
  wind?: { gust: 'lip' | 'bend'; hold: number; steer: number };
}

function fall(w: Walk, { start, direction: [dx, dz], wind, out }: Drop) {
  const { pad, h } = w;
  let peak = h.pos.y, air = 0, lift = 0;
  if (start === 'sprint') pad.press('sprint');
  if (start === 'hook' && (typeof out !== 'string' || !w.line(out, .217))) throw Error('missed the release');
  const jumping = start === 'jump' || start === 'two' || start === 'wind';
  const steer = wind?.steer ?? (start === 'release' ? 17 : start === 'dodge' ? 7 : 40);
  const gust = wind && gustOf(wind.gust);
  for (let n = 0; w.safe && n * M.tick < 12; n++) {
    if (start === 'shove' && n < 10) h.drive(dx * 10, dz * 10);
    if (start === 'dodge' && n === 3) pad.press('dodge');
    if (start === 'dodge' && n === 7) pad.release('dodge');
    if (jumping && n === 10 || start === 'two' && n === 28) pad.press('jump');
    if (jumping && n === 15 && !wind || start === 'two' && n === 33) pad.release('jump');
    if (wind) {
      if (n === 10 + wind.hold || n === 16 + wind.hold) pad.release('jump');
      if (n === 12 + wind.hold) pad.press('jump');
    }
    if (!h.grounded) air++;
    const on = start !== 'hook' && start !== 'shove' && n < steer && (air < 5 || jumping);
    w.step(on ? dx : 0, on ? dz : 0);
    peak = Math.max(peak, w.pos.y);
    if (gust && h.st === 'glide' && h.vel.y > 2 && apart(h.pos, gust) < gust.r) lift += M.tick;
    if (h.grounded && air > 5 && (w.from.y - h.pos.y > 1.75 || start === 'hook' && peak - h.pos.y > 2.5)) break;
    if (h.st === 'hang' || h.st === 'swim' || h.grounded && n > 100 && !wind) break;
  }
  pad.release('jump');
  pad.release('sprint');
  const landed = { ...w.pos };
  if (!w.safe || !h.grounded || air <= 5 || peak - landed.y < 1.75) throw Error('no unassisted drop');
  if (wind && lift < .15) throw Error('missed the updraft');
  if (start === 'two' && h.jumps < 2) throw Error('the second jump did not fire');
  return { landed, down: peak - landed.y, lift };
}

function walkOut(w: Walk, out: readonly Point[]) {
  let began = Infinity;
  for (const pt of out) {
    const next = at(pt);
    const towards = (p: Vec) => Math.hypot(apart(p, next), p.y - next.y);
    const d = towards(w.pos);
    if (!w.go(pt, .35, 7, () => {
      if (towards(w.pos) < d - .22) began = Math.min(began, w.elapsed);
    })) throw Error('cannot reach ' + pt.join(','));
  }
  return { began, goal: at(out.at(-1)!), hop: false };
}

function hookOut(w: Walk, id: string) {
  const goal = w.scene.place.anchors.near(w.pos, w.h.hookReach + 2).find(a => a.id === id)?.land;
  const began = w.elapsed + M.tick;
  if (!goal || !w.line(id)) throw Error('missed ' + id + ' (caught ' + w.hooks.join(',') + ')');
  for (let i = 0; i < 120 && w.safe && (!w.h.grounded || w.h.st === 'vault'); i++) w.step();
  // He can vault onto the top bar or land just outside it. Get both feet
  // onto the street, jumping the rail if he caught it from the net.
  const deck: Point = [goal.x, goal.y, goal.z];
  const hop = !w.go(deck, .57, .8);
  if (hop) {
    if (!w.safe || !w.h.grounded || !id.startsWith('kite-roofs/lip')) throw Error('stuck at the lip');
    const d = Math.max(.1, apart(w.pos, goal));
    w.pad.press('jump');
    w.step((goal.x - w.pos.x) / d, (goal.z - w.pos.z) / d);
    w.pad.release('jump');
    if (!w.go(deck, .57, 2)) throw Error('failed to clear the rail');
  }
  return { began, goal, hop };
}

export function trip(s: Scene, route: Drop) {
  const { from, direction: [dx, dz], out } = route;
  const origin = under(s, at(from));
  if (!origin) throw Error('no floor at ' + from.join(','));
  const w = new Walk(s, origin);
  try {
    w.look.yaw = Math.atan2(dx, dz) + Math.PI;
    w.stand();
    if (!w.h.grounded || apart(origin, w.pos) > .2) throw Error('bad approach');
    const { landed, down, lift } = fall(w, route), t = w.elapsed;
    if (Math.abs(landed.y - route.y) > .56) throw Error('missed the expected level at ' + route.y);
    const net = w.events.some(e => e.type === 'land' && e.on === 'net');
    w.stand(16);
    if (w.h.st === 'stun') w.stand(40);
    if (route.start === 'hook') w.stand(24);
    const { began, goal, hop } = typeof out === 'string' ? hookOut(w, out) : walkOut(w, out);
    w.stand(20);
    if (!w.safe || !w.h.grounded || apart(goal, w.pos) > .93 || Math.abs(goal.y - w.pos.y) > .52) throw Error('no secure footing after return');
    return { landed, down, net, lift, hop, first: began - t, time: w.elapsed - t, end: { ...w.pos } };
  } catch (e) {
    throw Error(String(e) + ' from ' + show(origin) + ', ' + route.start + ', at ' + show(w.pos) + ' ' + w.h.st + ' ' + w.trace.slice(-8).join(' '));
  } finally { w.end(); }
}
