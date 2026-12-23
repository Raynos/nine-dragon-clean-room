// Mission 14 in one go, from the three counters to the walk past Ping, on the page's own runner and with every beat's real code: whoever plays goes where the
// drops lead, creeps on the click, cuts his hand, fights Doctor Lin and the guards with the keys, and squeezes the bag. No beat is skipped. How it looks, this doesn't say.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Beat, Cue } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import type { Foe } from '../../src/foes/foe';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m14';
import type { Goes } from '../../src/one/plain';
import { Run } from '../../src/one/run';
import { City, Visit } from '../../src/zone/visit';
import { now, type Now } from './by-keys';
import { type Bare, open } from './m12-bare';
import { aim14, bayOf, hands14 } from './m14-hands';

const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
const NOBODY = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
/** a body that is never drawn: something for the arm to hang on */
const body = (): object => ({ group: new THREE.Group(), sword: new THREE.Mesh(new THREE.BoxGeometry(0.02, 1, 0.02)), sockets: { gripR: new THREE.Object3D(), gripL: new THREE.Object3D() }, update() { /* not drawn */ } });
it('goes from the three counters to the walk past Ping in one go', { timeout: 170_000 }, async () => {
  const visit = new Visit(new City(null), null), marked = new Set<string>(), order: string[] = [], took: Record<string, number> = {}, tries: Record<string, number> = {}; let on: Now | null = null, men: Foe[] = [], beaten = 0;
  const starts = Object.fromEntries(mission.beats.map((b) => [b.id, async (c: { place: Bare; tries: number }) => {
    const p = await (mission.starts[b.id] as Beat)({ ...c, game: c.place } as unknown as Cue), g = c.place, n = now(b.id, g, p, c.tries, g.cam); if (order.at(-1) !== b.id) order.push(b.id); tries[b.id] = c.tries + 1; if (b.id === 'round') men = (p as unknown as { round: { men: Foe[] } }).round.men;
    hands14.begins(n); g.hand = n.hand; on = n; return p;
  }]));
  const run = new Run('m14', mission.beats, { visit, starts: starts as never, places: Object.fromEntries(Object.keys(mission.places).map((id) => { let made: Promise<Bare> | null = null; return [id, () => (made ??= open(mission, id, 14).then((g) => Object.assign(g, { him: body() }) as unknown as Bare)) as never]; })) }); run.on((e) => { if (e.type === 'broken') throw e.error; }); run.begin();
  for (let k = 0; k < 60 * 900 && !run.over; k++) {
    if (run.phase !== 'on') { await new Promise((r) => setTimeout(r)); run.tick(M.tick); continue; }
    const n = on! as Now, { g, p } = n, { hero, cam } = g, h = hero.pos, hands = p.hands ?? 'all'; n.t += M.tick; took[n.id] = +n.t.toFixed(1); hands14.acts(n); const { hand } = n;
    if ((p as Goes).to) marked.add(n.id); if (n.id === 'round') beaten = men.filter((m) => !m.alive).length;
    g.fight.tick(hands === 'none' ? (NOBODY as never) : hand, cam as never); for (const e of [...g.extras]) e.tick?.(M.tick); p.lens?.(M.tick); run.tick(M.tick);
    const at = `${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)}`; if (h.y < g.gone && n.id !== 'hound') throw new Error(`${n.id}: he fell at ${at}`); if (n.t > 200) throw new Error(`${n.id}: still at ${at} (bay ${bayOf(h)}), on his way to ${JSON.stringify(aim14(n))}, try ${tries[n.id]}, prompt ${JSON.stringify(p.prompt)}, ${hands}, ${g.fight.foes.map((f) => `${f.st} ${f.act?.a.id ?? '-'} ${f.alive ? Math.round(f.hp) : 'dead'} at ${f.pos.x.toFixed(1)} ${f.pos.y.toFixed(1)} ${f.pos.z.toFixed(1)}`).join('; ')}`);
  }
  const text = `THROUGH ${JSON.stringify(took)} tries ${JSON.stringify(tries)}, guards beaten ${beaten}`; console.log(text); expect(run.over, text).toBe(true); expect(beaten, 'the guards in the dark wake up, and have to be beaten').toBe(6); expect(order).toEqual(mission.beats.map((b) => b.id)); expect([...marked], 'the way is marked with its metres').toEqual(expect.arrayContaining(['counters', 'round', 'bench'])); expect(visit.quests.done('m14')).toBe(true);
});
