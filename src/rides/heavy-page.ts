// The page of the big doors and the pumps (pages/heavy/): ?room=gate | pumps | iron | storm, and what stage.ts takes.
//   ?high=1   the storm doors from 150 m up, as the last mission sees them
import type { Asking } from '../play/ask';
import { crankOf, GATE, HEAVY, openHeavy, type HeavyEvent, type HeavyId } from './heavy';
import { HeavyBot } from './heavy-bot';
import { HeavyView } from './heavy-view';
import { shown, stage, type Lens, type Show } from './stage';

const LENS: Record<HeavyId, Lens> = { gate: { turn: 0.25, pitch: -0.14, boom: 1.2 }, pumps: { turn: -0.75, pitch: -0.2, boom: 1.5 }, iron: { turn: 0.5, pitch: -0.12, boom: 0.95 }, storm: { turn: 0.18, pitch: -0.08, boom: 1.3 } };
const THERE: Record<HeavyId, string> = { gate: 'Shut.', pumps: 'It goes on without him.', iron: 'Shut.', storm: 'Through.' };

shown(stage<HeavyEvent>(async (o, q): Promise<Show<HeavyEvent>> => {
  const id = HEAVY.find((x) => x === q.get('room')) ?? 'gate', run = await openHeavy(id, { seed: o.seed }), wind = crankOf(run), { rides } = run.rides, high = q.get('high') === '1'; let low = 0;
  return {
    name: 'heavy', run: run as unknown as Show<HeavyEvent>['run'], view: new HeavyView(run), bot: o.bot && !high ? new HeavyBot(run, false, o.seed) : null, lens: LENS[id], there: THERE[id], from: high ? { eye: { x: -10, y: 150, z: -52 }, at: { x: 1, y: 0, z: -8 }, fov: 52 } : undefined,
    asks: (): Asking | null => (wind?.reached && wind.asking.on && !wind.asking.done ? wind.asking : null),
    // (his back goes into the wheel, a turn at a time)
    stoop: () => { const on = wind?.reached && wind.asking.on ? wind.asking.down.first : 0; low += (on - low) * 0.12; return low > 0.03 ? { weight: low, bow: 0.5 + 0.22 * Math.sin((wind?.asking.share ?? 0) * 40 * Math.PI), lean: 0.4 } : null; },
    hears: (e, t) => { switch (e.type) {
      case 'tooth': t.play('block', id === 'storm' ? 0.35 : 0.6, 1.5); break; case 'wound': t.play('hit_metal', 0.8, 0.6); break; case 'starts': t.play('squeal', 0.9, 0.45); break; case 'mind': break;
      case 'shut': t.play('hit_metal', 1.3, id === 'iron' ? 0.6 : 0.32); t.play('door', 1.2, 0.4); t.shake(id === 'iron' ? 0.25 : 0.7); break; case 'bell': t.play('hit_metal', 1, 1.9); break; case 'whistle': t.play('squeal', 0.6, 2.2); break;
    } },
    // (a leaf that has come down between him and the lens would press it into his hat: from the other side, then)
    leads: () => (id === 'gate' && run.hero.pos.z > GATE.steel.z + 0.3 && rides[1].s < 2.6 ? { turn: Math.PI - 0.6 } : id === 'gate' && run.hero.pos.z > 3 && wind?.asking.done ? { turn: 0.7 } : id === 'storm' && run.hero.pos.z > 0.3 && rides[0].s < 3 ? { turn: Math.PI - 0.5 } : id === 'pumps' && run.rides.carrying ? { faces: 0, turn: Math.PI + 0.55 } : id === 'iron' && rides[0].at !== 0 ? { turn: 0.75 } : null),
    // what moves is heard, and felt when it is near
    each: (_dt, t) => { let most = 0; for (const r of rides) if (r.at === null && r.v > 0.02) { const { pose } = r.cars[0], d = Math.hypot(pose.x - run.hero.pos.x, pose.z - run.hero.pos.z); most = Math.max(most, 1 - d / 30); } t.loop('monorail', Math.max(0, most) * 0.7, id === 'pumps' ? 0.35 : 0.25); },
  };
}));
