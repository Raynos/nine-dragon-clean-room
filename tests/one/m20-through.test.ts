// Mission 20 in one go as far as it goes, from the last street to her last tenth, on the page's own runner and with every beat's real code. How it looks,
// this doesn't say.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Beat, Cue } from '../../pages/one/types';
import { Rides } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m20';
import type { Goes } from '../../src/one/plain';
import { Run } from '../../src/one/run';
import { City, Visit } from '../../src/zone/visit';
import { now, type Now } from './by-keys';
import { type Bare, open } from './m12-bare';
import { hands20 } from './m20-hands';

const NOBODY = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
const body = (): object => ({ group: new THREE.Group(), sword: new THREE.Mesh(new THREE.BoxGeometry(0.02, 1, 0.02)), sockets: { gripR: new THREE.Object3D(), gripL: new THREE.Object3D() }, update() { /* not drawn */ } });
async function made(id: string): Promise<Bare> { const g = await open(mission, id, 20), is = mission.places[id]!, { ground } = await (is as { build(d: object): Promise<{ ground: { rides?: never[] } }> }).build({ gone: 0, speed: 0, to: 0 }); return Object.assign(g, { him: body(), rides: new Rides(g.fight.phys, ground.rides ?? []) }) as unknown as Bare; }
/** what comes after it is closed */
const ENDS = 'zhen';
it('goes from the last street to the end of the fight on the roof in one go', { timeout: 170_000 }, async () => {
  const visit = new Visit(new City(null), null), marked = new Set<string>(), order: string[] = [], took: Record<string, number> = {}, tries: Record<string, number> = {}; let on: Now | null = null;
  const starts = Object.fromEntries(mission.beats.map((b) => [b.id, async (c: { place: Bare; tries: number }) => { const g = c.place, p = await (mission.starts[b.id] as Beat)({ ...c, game: g } as unknown as Cue), n = now(b.id, g, p, c.tries, g.cam); if (order.at(-1) !== b.id) order.push(b.id); tries[b.id] = c.tries + 1; hands20.begins(n); g.hand = n.hand; on = n; return p; }]));
  const all = mission.beats, end = all.findIndex((b) => b.id === ENDS), beats = all.slice(0, end), run = new Run('m20', all, { visit, starts: starts as never, places: Object.fromEntries(Object.keys(mission.places).map((id) => { let one: Promise<Bare> | null = null; return [id, () => (one ??= made(id)) as never]; })) }); run.on((e) => { if (e.type === 'broken') throw e.error; }); run.begin();
  for (let k = 0; k < 60 * 900 && order.at(-1) !== ENDS; k++) {
    if (run.phase !== 'on') { await new Promise((r) => setTimeout(r)); run.tick(M.tick); continue; }
    const n = on! as Now, { g, p } = n, { hero, cam } = g, h = hero.pos, hands = p.hands ?? 'all'; n.t += M.tick; took[n.id] = +n.t.toFixed(1); hands20.acts(n); g.hand = n.hand; if ((p as Goes).to) marked.add(n.id);
    g.fight.tick(hands === 'none' ? (NOBODY as never) : n.hand, cam as never); (g as unknown as { rides: Rides }).rides.tick(hero); for (const e of [...g.extras]) e.tick?.(M.tick); p.lens?.(M.tick); p.body?.(M.tick); run.tick(M.tick);
    const at = `${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)}`; if (h.y < g.gone) throw new Error(`${n.id}: he fell at ${at} after ${n.t.toFixed(1)} s`); if (n.t > 200) throw new Error(`${n.id}: still at ${at}, on his way to ${JSON.stringify((p as Goes).to)}, try ${tries[n.id]}, prompt ${JSON.stringify(p.prompt)}, count ${p.count}, ${hands}, ${g.fight.foes.map((f) => `${f.st} ${f.act?.a.id ?? '-'} ${f.alive ? Math.round(f.hp) : 'dead'} at ${f.pos.x.toFixed(1)} ${f.pos.y.toFixed(1)} ${f.pos.z.toFixed(1)}`).join('; ')}`);
  }
  const text = `THROUGH ${JSON.stringify(took)} tries ${JSON.stringify(tries)}`; console.log(text); expect(order).toEqual([...beats.map((b) => b.id), ENDS]);
  expect([...marked], 'the way is marked with its metres').toEqual(expect.arrayContaining(['screen', 'click', 'stairs-one', 'stairs-two', 'students', 'roof-talk', 'last-lamp', 'paper'])); expect(visit.quests.done('m20')).toBe(false);
});
