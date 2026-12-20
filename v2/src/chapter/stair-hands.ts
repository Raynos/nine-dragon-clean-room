// Close contacts in the tenement and clinic. The score owns the timing and
// the scene origin. A point with a palm is in the grip, a bare point at the wrist.
import type { SceneId } from '../quests/types';
import type { ActorPose, Score } from '../scene/score';

type Axis = readonly [number, number, number];
const clamp = (...xs: number[]) => Math.max(0, Math.min(1, ...xs));
const ease = (x: number) => x * x * (3 - 2 * x);

export function handoff(id: SceneId, t: number, score: Score, now: Map<string, ActorPose & { talk: number }>): void {
  if (id !== 'the-key-bowl' && id !== 'wet-paint' && id !== 'operating-light' && id !== 'a-sheet-of-carbon') return;
  const at = score.data.origin;
  if (!at) return;
  const point = (x: number, y: number, z: number) => ({ x: at.x + x, y: at.y + y, z: at.z + z });
  const palm = (x: number, y: number, z: number, fingers: Axis, back: Axis, pinch = false) =>
    ({ ...point(x, y, z), palm: { fingers, back }, pinch });
  const when = (key: string, end = false) => {
    const line = score.lines.find(l => l.id === key)!;
    return t - (end ? line.end : line.t);
  };
  const hero = now.get('courier')!;
  if (id === 'the-key-bowl') {
    const tenant = now.get('tenant')!, visor = now.get('visor')!;
    // Fingers open just after the keys strike the bowl. The guard points to the bag.
    const deposit = ease(clamp((t + .27) * 1.7, (2.07 - t) * 1.66)), open = ease(clamp((t - .43) * 5));
    if (deposit) tenant.contact = {
      right: palm(.021, 1.147 - .038 * open, .024, [.98, -.19, -.09], [0, .86, -.4]),
      weight: deposit, lean: .41, bow: .14, curl: .78 - .61 * open,
    };
    const order = ease(clamp(when('visor.keys') * 1.63, -when('tenant.lock') * 1.63));
    if (order) visor.contact = {
      left: palm(.194, 1.129, -.038, [-.97, -.28, -.04], [-.26, .94, .06]),
      weight: order, lean: .29, bow: .08, curl: .16,
    };
  } else if (id === 'wet-paint') {
    const since = when('ling.alike', true), until = -when('you.heat', true);
    hero.low = since > -1.19 && until > .9;
    const reach = ease(clamp((since + .87) * 2.15, (until - .79) * 2.42));
    if (reach) {
      hero.contact = {
        right: palm(-.321, .153, .697, [.42, -.21, 1], [-.08, 1, .19]),
        left: point(-.206, .403, .372), weight: reach, lean: 1.04, tilt: -.54, curl: .16,
      };
      hero.gaze = point(-.28, .15, .79);
    }
  } else if (id === 'operating-light' || id === 'a-sheet-of-carbon') {
    const fong = now.get('fong')!, ling = now.get('ling')!, patient = id === 'operating-light';
    // Keep the cuff against the same place on the padded top in both cuts.
    hero.seat = .499;
    const fist = patient ? ease(clamp(when('fong.pulse') - 1.2, -when('fong.burn'))) : 0;
    hero.contact = {
      left: palm(-.033, 1.062, -.011, [.48, .03, -.88], [-.81, -.58, -.41]),
      right: point(.193, 1.035, .256), weight: 1, lean: .28, curl: .14 + .71 * fist,
    };
    const lift = patient ? when('fong.light', true) : when('ling.ink');
    const hold = ease(clamp(1 - lift * 1.54));
    if (hold) fong.contact = {
      left: palm(-.047, 1.103, .047, [.12, -.47, .89], [.84, .56, .08]),
      right: palm(-.166, 1.06, -.032, [.74, -.15, .69], [-.41, .82, .32]),
      lean: .61, bow: .15, tilt: -.22, weight: hold, curl: .44,
    };
    if (patient) {
      // Ling checks the switch before she turns toward the foot of the ward.
      const press = ease(clamp((lift + .19) * 2.06, (.34 - when('ling.switch', true)) * 2.1));
      if (press) ling.contact = {
        right: palm(1.433, 1.321, -.415, [.44, .03, -.89], [.85, .22, .4]),
        left: point(1.226, .991, -.244), weight: press, lean: .43, curl: .25,
      };
    } else {
      const touch = ease(clamp((lift + .63) * 1.93));
      if (touch) {
        // The carbon starts flat on the bench and pivots up to face the lamp.
        const up = ease(clamp(lift * 1.27)), angle = Math.PI / 2 * up;
        const y = .99 + .35 * up;
        const edge = (x: number, d: number, fingers: Axis, back: Axis) => {
          const z = d * Math.cos(angle);
          return palm(.31 + x - .06 * z, y - d * Math.sin(angle) + .008 * (1 - up),
            -.089 + z + .06 * x, fingers, back, true);
        };
        ling.contact = {
          right: edge(.139, .043, [-1, .08, .2], [.23, 1 - .76 * up, .93 * up]),
          left: edge(.119, .18, [-.89, .15, -.42], [.28, 1 - .79 * up, -.92 * up]),
          lean: .39, weight: touch, curl: .76,
        };
      }
    }
  }
}
