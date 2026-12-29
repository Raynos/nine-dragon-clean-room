// A frame can contain lamps, seams and a floating '9' with both steel draws
// missing. Check what WebGPU accepted as well as the in-game measures.
export interface CoachGpu {
  devices: { limit: number }[];
  fragments: { locations: number[]; compiled: boolean }[];
  pipelines: { ready: boolean }[];
  errors: string[];
}

export function checkSteel(gpu: CoachGpu): string[] {
  const errors = [...gpu.errors];
  if (!gpu.devices.length || !gpu.devices.every(d => d.limit >= 16)) errors.push('No WebGPU interstage limit');
  if (!gpu.fragments.length) errors.push('No steel fragment shader');
  const limit = Math.min(16, ...gpu.devices.map(d => d.limit));
  for (const { locations, compiled } of gpu.fragments) {
    if (!compiled) errors.push('Steel fragment did not compile');
    if (!locations.length || locations.length > limit || locations.some(i => i >= limit))
      errors.push(`Steel fragment has ${locations.length} inputs for ${limit} locations`);
  }
  if (!gpu.pipelines.length || !gpu.pipelines.every(p => p.ready)) errors.push('Missing or rejected steel pipeline');
  return errors;
}

interface Frame {
  t: number;
  visible: boolean;
  ready: boolean;
  device: string;
  beat: string;
  player: { dead: boolean; grounded: boolean; y: number };
  support?: { i: number; x: number; y: number; dx: number; dz: number; solid: boolean; joined: boolean };
  foes: { name: string; distance: number; hp: number; max: number }[];
}

interface Ride {
  counts: number[];
  frames: Frame[];
  hits: { name: string; amount: number }[];
}

export function checkRide(ride: Ride, mission: 'm2' | 'm19', touch: boolean) {
  const { counts, frames } = ride, errors: string[] = [];
  if (counts.length !== 2 || !counts.every(n => n === 9)) errors.push('Need nine bodies and nine roofs');
  if (!frames.length) throw new Error('No roof frames');
  const target = mission === 'm2' ? /Rail King/i : /Twin knives/i;
  const enemies = frames.flatMap(f => f.foes.filter(a => target.test(a.name)));
  const start = frames[0]!, end = frames[frames.length - 1]!;
  const measure = {
    frames: frames.length, seconds: end.t - start.t, travel: 0, ungrounded: 0,
    near: Math.min(...enemies.map(e => e.distance)), far: Math.max(...enemies.map(e => e.distance)),
    damage: ride.hits.filter(e => target.test(e.name)).reduce((total, e) => total + e.amount, 0),
    low: Infinity, high: -Infinity,
  };
  if (frames.some(f => f.player.dead || f.beat !== (mission === 'm2' ? 'king' : 'downhill'))) errors.push('Lost the rider or restarted the beat');
  if (frames.some(f => !f.visible || !f.support?.solid || !f.support.joined)) errors.push('Rider lacks matching visible body and roof');
  if (frames.some(f => !f.ready)) errors.push('Coach pipeline pending during play');
  if (frames.some(f => f.device !== (touch ? 'touch' : 'desktop'))) errors.push('Input changed');
  for (const [i, f] of frames.entries()) {
    const s = f.support;
    if (!s) continue;
    const last = i ? frames[i - 1]!.support : undefined;
    if (last && last.i === s.i) measure.travel += Math.abs(last.x - s.x);
    // Surface of a city car in its own metres. Include half the coupling.
    const gap = f.player.y - (s.y + 2.9);
    measure.low = Math.min(measure.low, gap); measure.high = Math.max(measure.high, gap);
    if (!f.player.grounded) measure.ungrounded++;
  }
  if (frames.some(f => f.support && (Math.abs(f.support.dx) > 9.46 || Math.abs(f.support.dz) > 1.75))) errors.push('Left the roof');
  if (measure.low < -.01 || measure.high > .09 || measure.ungrounded) errors.push('Lost foot contact');
  if (measure.travel < 4) errors.push('No substantial train travel');
  if (measure.near > 3 || measure.far < measure.near + 2) errors.push('No pursuit into reach');
  if (!measure.damage || !enemies.some(e => e.hp < e.max)) errors.push('No damaging hit on the opponent');
  return { errors, measure };
}
