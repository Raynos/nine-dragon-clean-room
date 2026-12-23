// Mission 18 in one go, from the two men at the front door to the black tower in the street, on the page's own runner and with every beat's real code: whoever
// plays takes both men from behind, climbs, catches the counterweight, lets men down by the collar, and beats Zhen part by part. How it looks, this doesn't say.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Beat, Cue } from '../../pages/one/types';
import { Rides } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m18';
import type { Goes } from '../../src/one/plain';
import { Run } from '../../src/one/run';
import { City, Visit } from '../../src/zone/visit';
import { now, type Now } from './by-keys';
import { type Bare, open } from './m12-bare';
import { hands18 } from './m18-hands';

const NOBODY = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
const body = (): object => ({ group: new THREE.Group(), sword: new THREE.Mesh(new THREE.BoxGeometry(0.02, 1, 0.02)), sockets: { gripR: new THREE.Object3D(), gripL: new THREE.Object3D() }, update() { /* not drawn */ } });
async function made(id: string): Promise<Bare> { const g = await open(mission, id, 18), is = mission.places[id]!, { ground } = await (is as { build(d: object): Promise<{ ground: { rides?: never[] } }> }).build({ gone: 0, speed: 0, to: 0 }); return Object.assign(g, { him: body(), rides: new Rides(g.fight.phys, ground.rides ?? []) }) as unknown as Bare; }
const only = process.env.M18;
it('goes from the front door to the black tower in one go', { timeout: 170_000 }, async () => {
  const visit = new Visit(new City(null), null), marked = new Set<string>(), order: string[] = [], took: Record<string, number> = {}, tries: Record<string, number> = {}; let on: Now | null = null;
  const starts = Object.fromEntries(mission.beats.map((b) => [b.id, async (c: { place: Bare; tries: number }) => { const g = c.place, p = await (mission.starts[b.id] as Beat)({ ...c, game: g } as unknown as Cue), n = now(b.id, g, p, c.tries, g.cam); if (order.at(-1) !== b.id) order.push(b.id); tries[b.id] = c.tries + 1; hands18.begins(n); g.hand = n.hand; on = n; return p; }]));
  const beats = only ? mission.beats.slice(mission.beats.findIndex((b) => b.id === only)) : mission.beats, run = new Run('m18', beats, { visit, starts: starts as never, places: Object.fromEntries(Object.keys(mission.places).map((id) => { let one: Promise<Bare> | null = null; return [id, () => (one ??= made(id)) as never]; })) }); run.on((e) => { if (e.type === 'broken') throw e.error; }); run.begin();
  for (let k = 0; k < 60 * 900 && !run.over; k++) {
    if (run.phase !== 'on') { await new Promise((r) => setTimeout(r)); run.tick(M.tick); continue; }
    const n = on! as Now, { g, p } = n, { hero, cam } = g, h = hero.pos, hands = p.hands ?? 'all'; n.t += M.tick; took[n.id] = +n.t.toFixed(1); hands18.acts(n); g.hand = n.hand; if ((p as Goes).to) marked.add(n.id);
    g.fight.tick(hands === 'none' ? (NOBODY as never) : n.hand, cam as never); (g as unknown as { rides: Rides }).rides.tick(hero); for (const e of [...g.extras]) e.tick?.(M.tick); p.lens?.(M.tick); p.body?.(M.tick); run.tick(M.tick);
    const at = `${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)}`; if (h.y < g.gone) throw new Error(`${n.id}: he fell at ${at} after ${n.t.toFixed(1)} s`); if (n.t > 200) throw new Error(`${n.id}: still at ${at}, on his way to ${JSON.stringify((p as Goes).to)}, try ${tries[n.id]}, prompt ${JSON.stringify(p.prompt)}, count ${p.count}, ${hands}, ${g.fight.foes.map((f) => `${f.st} ${f.act?.a.id ?? '-'} ${f.alive ? Math.round(f.hp) : 'dead'} at ${f.pos.x.toFixed(1)} ${f.pos.y.toFixed(1)} ${f.pos.z.toFixed(1)}`).join('; ')}`);
  }
  const text = `THROUGH ${JSON.stringify(took)} tries ${JSON.stringify(tries)}`; console.log(text); expect(run.over, text).toBe(true); expect(order).toEqual(beats.map((b) => b.id)); if (only) return;
  expect([...marked], 'the way is marked with its metres').toEqual(expect.arrayContaining(['door', 'climb', 'lift', 'door-talk', 'knock', 'next', 'street'])); expect(visit.quests.done('m18')).toBe(true);
});
