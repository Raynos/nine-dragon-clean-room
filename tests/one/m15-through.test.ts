// Mission 15 in one go on the page's own runner and with every beat's real code, in two halves so that neither takes long: from the square to the vote on the cliff,
// and from the door of the palace to the last click. Whoever plays walks, jumps, fights and winds with the keys. How it looks, this doesn't say.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Beat, Cue } from '../../pages/one/types';
import type { Foe } from '../../src/foes/foe';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m15';
import { BLADES } from '../../src/one/m15/palace';
import type { Goes } from '../../src/one/plain';
import { Run } from '../../src/one/run';
import { City, Visit } from '../../src/zone/visit';
import { now, type Now } from './by-keys';
import { type Bare, open } from './m12-bare';
import { hands15 } from './m15-hands';

const NOBODY = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
/** a body that is never drawn */
const body = (): object => ({ group: new THREE.Group(), sword: new THREE.Mesh(new THREE.BoxGeometry(0.02, 1, 0.02)), sockets: { gripR: new THREE.Object3D(), gripL: new THREE.Object3D() }, update() { /* not drawn */ } });
async function through(from: string, to: string | null): Promise<void> {
  const visit = new Visit(new City(null), null), marked = new Set<string>(), order: string[] = [], took: Record<string, number> = {}, tries: Record<string, number> = {}; let on: Now | null = null, men: Foe[] = [], ended = false;
  const starts = Object.fromEntries(mission.beats.map((b) => [b.id, async (c: { place: Bare; tries: number }) => {
    if (b.id === to) { ended = true; return { tick: () => 'on', stop() { /* nothing */ } }; }
    const p = await (mission.starts[b.id] as Beat)({ ...c, game: c.place } as unknown as Cue), g = c.place, n = now(b.id, g, p, c.tries, g.cam); if (order.at(-1) !== b.id) order.push(b.id); tries[b.id] = c.tries + 1;
    if (b.id === 'dining-room') men = (p as unknown as { men: Foe[] }).men; hands15.begins(n); g.hand = n.hand; on = n; return p;
  }]));
  const place = (id: string): (() => Promise<Bare>) => { let made: Promise<Bare> | null = null; return () => (made ??= open(mission, id, 15).then((g) => Object.assign(g, { him: body() }) as unknown as Bare)); };
  const run = new Run('m15', mission.beats, { visit, starts: starts as never, places: Object.fromEntries(Object.keys(mission.places).map((id) => [id, place(id) as never])) }); run.on((e) => { if (e.type === 'broken') throw e.error; }); run.begin(from);
  for (let k = 0; k < 60 * 700 && !run.over && !ended; k++) {
    if (run.phase !== 'on') { await new Promise((r) => setTimeout(r)); run.tick(M.tick); continue; }
    const n = on! as Now, { g, p, id } = n, { hero, cam } = g, h = hero.pos, hands = p.hands ?? 'all'; n.t += M.tick; took[id] = +n.t.toFixed(1); hands15.acts(n); const { hand } = n;
    if ((p as Goes).to) marked.add(id); g.fight.shield = hands !== 'all'; g.fight.tick(hands === 'none' ? (NOBODY as never) : hand, cam as never); for (const e of [...g.extras]) e.tick?.(M.tick); p.lens?.(M.tick); p.body?.(M.tick); run.tick(M.tick);
    const at = `${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)}`; if (h.y < g.gone && id !== 'out' && id !== 'sze') throw new Error(`${id}: he fell at ${at}`);
    if (n.t > 200) throw new Error(`${id}: still at ${at}, try ${tries[id]}, prompt ${JSON.stringify(p.prompt)}, ${hands}, ${g.fight.foes.map((f) => `${f.st} ${Math.round(f.hp)}`).join(' ')}`);
  }
  const ids = mission.beats.map((b) => b.id as string), text = `THROUGH ${JSON.stringify(took)} tries ${JSON.stringify(tries)}`; if (process.env.TELL) throw new Error(text);
  expect(ended || run.over, text).toBe(true); expect(order).toEqual(ids.slice(ids.indexOf(from), to ? ids.indexOf(to) : undefined)); expect([...marked], 'the way is marked with its metres').toEqual(expect.arrayContaining(['path', 'under', 'supper', 'out'].filter((b) => order.includes(b))));
  if (!to) { expect(men, 'both halves of the eight have come').toHaveLength(2 * BLADES.each); expect(visit.quests.done('m15')).toBe(true); }
}
it('goes from the square to the vote on the cliff in one go', { timeout: 118_000 }, () => through('square', 'supper'));
it('goes from the door of the palace to the last click in one go', { timeout: 118_000 }, () => through('supper', null));
