// People visiting a workplace because of a saved choice use the street's
// own crowd budget. Their trip is a function of the city clock. No timers,
// invisible walkers or fight listeners survive unloading the scene.
import type { Vec } from '../../core/hook';
import type { Pose } from '../../crowd/poses';
import type { Thing } from '../../crowd/things';
import type { Live } from '../../crowd/view';
import type { RGB } from '../../town/clothes';
import type { StreetVoiceId } from '../../town/lines';
import { brings } from '../people';
import type { Scenery } from './scenery';

export interface Stop {
  at: Vec; wait: number; facing: number; pose: Pose;
  hands?: readonly Thing[];
}
interface Visitor {
  id: string; coat: RGB; voice: StreetVoiceId; child?: boolean;
  pace: number; offset?: number;
  path: Stop[];
  carrying?: { pose: Pose; hands: readonly Thing[] };
  arrives(now: number, hour: number): boolean;
}
export function visitRoute(spec: Visitor) {
  const path = spec.path;
  if (!path.length || spec.pace <= 0) throw new Error('A visitor needs a place and a walking pace');
  let end = 0;
  const legs = path.map((start, i) => {
    const back = path[(i + 1) % path.length], a = start.at, b = back.at;
    const begin = end, dx = b.x - a.x, dz = b.z - a.z, dy = b.y - a.y;
    const time = Math.hypot(dx, dz) / spec.pace;
    end += start.wait + time;
    return { start, begin, end, dx, dy, dz, time };
  });
  if (!(end > 0)) throw new Error('Empty shift at ' + spec.id);
  const seed = [...spec.id].reduce((s, ch) => (s * 31 + ch.charCodeAt(0)) % 32749, 403);
  const empty: Thing[] = [];
  const who: Live & { idle: boolean } = {
    who: { id: 'visitor/' + spec.id, role: 'watcher', voice: spec.child ? null : spec.voice,
      seed, pace: spec.pace, stops: [], walks: [], ...(spec.child ? { kind: 'child' as const } : {}) },
    pos: { ...path[0].at }, vel: { x: 0, y: 0, z: 0 }, facing: 0, doing: 'stand', look: null,
    far: 0, idle: true, act: null, job: null, pose: null, holds: empty,
    wears: { coat: spec.coat, legs: [.074, .057, .054], trim: [.74, .528, .258] },
  };
  return function sample(now: number, hour: number) {
    if (!spec.arrives(now, hour)) return null;
    const t = (now + (spec.offset ?? 0)) % end;
    const l = legs.find(q => q.end > t)!;
    const u = l.time > 0 ? Math.max(0, (t - l.begin - l.start.wait) / l.time) : 0;
    const { at, pose, hands, facing } = l.start;
    who.pos.x = at.x + u * l.dx; who.pos.y = at.y + u * l.dy; who.pos.z = at.z + u * l.dz;
    who.facing = u ? Math.atan2(l.dx, l.dz) : facing;
    who.vel.x = u ? l.dx / l.time : 0; who.vel.z = u ? l.dz / l.time : 0;
    who.doing = u ? 'walk' : 'stand'; who.idle = !u;
    who.pose = u ? spec.carrying?.pose ?? null : pose;
    who.holds = (u ? spec.carrying?.hands : hands) ?? empty;
    return who;
  };
}

export function visitors(street: Scenery, district: string, specs: Visitor[]): void {
  if (!specs.length) return;
  const paths = specs.map(visitRoute), here: Live[] = [];
  const points = specs.flatMap(s => s.path.map(p => p.at));
  const bound = (fn: typeof Math.max): Vec => ({
    x: fn(...points.map(p => p.x)), y: fn(...points.map(p => p.y)), z: fn(...points.map(p => p.z)),
  });
  street.onEnd(brings(street.o.game.scene, {
    on: district, box: { min: bound(Math.min), max: bound(Math.max) }, wakes: 29,
    now() {
      here.length = 0;
      const { visit } = street.o;
      for (const path of paths) {
        const who = path(visit.city.clock.now, visit.hour);
        if (who) here.push(who);
      }
      return here;
    },
  }));
}
