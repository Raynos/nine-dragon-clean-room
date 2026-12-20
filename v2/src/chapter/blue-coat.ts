// The order names the colour of the coat before the Courier understands
// who was supposed to die. He finds that scrap of blue by feel, holds it
// through the reply and only lets go when Hawk insists Shan chose.
import type { ActorPose, Score } from '../scene/score';

const ease = (v: number) => {
  const a = Math.min(1, Math.max(0, v));
  return a * a * (3 - 2 * a);
};

export function blueCoat(t: number, score: Score, now: Map<string, ActorPose & { talk: number }>) {
  const hawk = now.get('hawk')!,
    hero = now.get('courier')!;
  const cue = (id: string) => score.lines.find(l => l.id === id)!;
  const rise = t - cue('hawk.ma').t + 0.68,
    order = t - cue('hawk.client').t,
    heard = t - cue('hawk.chose').t;
  if (rise < 0) hawk.low = true;
  else {
    const heavy = ease((order + 0.66) * 1.5) * (1 - ease((t - cue('hawk.coat').t + 0.43) * 0.78));
    const turn = ease((heard + 0.54) * 1.35);
    hawk.contact = {
      weight: 1,
      bow: 0.137 + 0.194 * (1 - ease(rise)) + 0.073 * heavy - 0.082 * turn + 0.009 * Math.sin(2.4 * t),
      tilt: 0.072 * heavy - 0.037 * turn,
      turn: 0.027 * Math.sin(2.1 * t) - 0.045 * turn,
      curl: 0.27 + 0.21 * heavy,
    };
  }
  const insert = t - score.shots.find(s => s.name === 'Blue')!.t;
  const hold = ease((insert + 0.73) * 1.92) * (1 - ease((heard - 0.25) * 1.65));
  if (!hold) return;
  const word = t - cue('you.blue').t;
  const close = ease((insert + 0.21) * 1.68) * (1 - ease((heard + 0.35) * 1.93));
  const tighten = ease((insert - 0.28) * 2.16) * (1 - ease((heard + 0.38) * 2.6));
  const recoil = ease((word + 0.38) * 2.25) * (1 - ease((word - 0.44) * 1.6));
  const lift = 0.017 * tighten + 0.004 * recoil;
  const point = (x: number, y: number, z: number) => ({ x: hero.pos.x + x, y: hero.pos.y + y, z: hero.pos.z + z });
  hero.contact = {
    leftSleeve: { radius: 0.086 + 0.074 * (1 - close), weight: ease((close - 0.4) * 2.8) },
    weight: hold,
    steady: 0.84,
    bow: 0.046 + 0.042 * tighten,
    tilt: -0.09 - 0.085 * recoil,
    turn: -0.05,
    left: { ...point(0.333, 0.938 + lift, -0.276), elbow: [-0.66, -0.54, -0.19], curl: 0.29 + 0.43 * tighten },
    right: {
      ...point(0.158 + 0.085 * (1 - close) - 0.009 * recoil, 1.256 + lift, -0.242 + 0.218 * (1 - close)),
      palm: { fingers: [-0.32, 0.4, -1], back: [1, 0.164, -0.32] },
      elbow: [1, -0.85, 0.16],
      curl: 0.21 + 0.611 * close + 0.07 * tighten,
    },
  };
}
