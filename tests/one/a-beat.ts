// One beat of a mission by itself, without a picture: for the tests that say one thing about each beat (m18-beats.test.ts, m20-beats.test.ts).
//
//   const start = starts(mission, 18), s = await start('lift');   s.run(5);   s.end   s.cues   s.p (what the beat gave back)   s.g (the bare game)
import * as THREE from 'three/webgpu';
import type { Beat, Cue, Mission, Playing } from '../../pages/one/types';
import { Rides } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { open } from './m12-bare';

const body = (): object => ({ group: new THREE.Group(), sword: null, sockets: { gripR: new THREE.Object3D(), gripL: new THREE.Object3D() }, update() { /* not drawn */ } });
/** a beat as whoever opens the page there has it; `run` plays so many seconds, or until it is over */
export const starts = (mission: Mission, level: number) => async (id: string) => {
  const place = mission.beats.find((b) => b.id === id)!.place, is = mission.places[place] as unknown as { build(d: object): Promise<{ ground: { rides?: never[] } }> }, bare = await open(mission, place, level), { ground } = await is.build({ gone: 0, speed: 0, to: 0 }), cues: string[] = [], g = Object.assign(bare, { him: body(), rides: new Rides(bare.fight.phys, ground.rides ?? []), cue: (n: string) => { cues.push(n); } });
  const p = await (mission.starts[id] as Beat)({ game: g, place: g, fresh: true, tries: 0 } as unknown as Cue) as Playing & Record<string, never>, s = { g, p, cues, t: 0, end: 'on' as string, run(secs: number, each?: () => void) { for (let i = 0; i < secs * 60 && s.end === 'on'; i++) { each?.(); g.hand.now += M.tick; s.t += M.tick; g.fight.tick(g.hand, g.cam as never); g.rides.tick(g.hero); for (const e of [...g.extras]) e.tick?.(M.tick); s.end = p.tick(M.tick); } return s; } }; return s;
};
