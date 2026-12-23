// Mission 15 in one go on the page's own runner and with every beat's real code, in two halves so that neither takes long: from the square to the vote on the cliff,
// and from the door of the palace to the last click. Whoever plays walks, jumps, fights and winds with the keys. How it looks, this doesn't say.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Beat, Cue, Playing } from '../../pages/one/types';
import { Bot, ORDINARY } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import type { Foe } from '../../src/foes/foe';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m15';
import { BLADES, PALACE } from '../../src/one/m15/palace';
import type { SzeFight } from '../../src/one/m15/sze';
import { BOARDS } from '../../src/one/m15/under';
import type { Goes } from '../../src/one/plain';
import { Run } from '../../src/one/run';
import { City, Visit } from '../../src/zone/visit';
import { type Bare, open } from './m12-bare';
import { player, WHO } from './m15-player';

const V = (x: number, z: number, y = 0): Vec => ({ x, y, z }), flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
const NOBODY = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
/** a body that is never drawn */
const body = (): object => ({ group: new THREE.Group(), sword: new THREE.Mesh(new THREE.BoxGeometry(0.02, 1, 0.02)), sockets: { gripR: new THREE.Object3D(), gripL: new THREE.Object3D() }, update() { /* not drawn */ } });
interface Now { id: string; g: Bare; p: Playing; t: number; bot: Bot | null; think: (() => void) | null; pressed: number }
const { hatch, kitchen, ledge, seat } = PALACE;
/** where he goes in the beats that are no fight */
const goes: Record<string, (n: Now) => Vec | null> = {
  square: () => V(0, 1), path: () => V(0.75, 0), under: ({ g }) => V(0.7, g.hero.pos.z - 2), anchor: ({ p }) => (p as unknown as { tail(): Vec }).tail(),
  supper: ({ g, p }) => (p.prompt?.text === 'Click' ? null : g.hero.pos.z > -7 ? V(1.8, -7.6) : seat),
  out: ({ g }) => { const { z } = g.hero.pos; return V(z > kitchen.far ? hatch.x : ledge.x1 - 0.6, z - 2); },
};
/** over the gaps in the boards, and off the end of the ledge */
const jumps = ({ id, g }: Now): boolean => { const { z } = g.hero.pos; return id === 'under' ? BOARDS.some(([, e]) => z - e < 0.75 && z - e > 0) : id === 'out' && z < ledge.end + 1.2; };

async function through(from: string, to: string | null): Promise<void> {
  const visit = new Visit(new City(null), null), marked = new Set<string>(), order: string[] = [], took: Record<string, number> = {}, tries: Record<string, number> = {}; let on: Now | null = null, men: Foe[] = [], ended = false;
  const starts = Object.fromEntries(mission.beats.map((b) => [b.id, async (c: { place: Bare; tries: number }) => {
    if (b.id === to) { ended = true; return { tick: () => 'on', stop() { /* nothing */ } }; }
    const p = await (mission.starts[b.id] as Beat)({ ...c, game: c.place } as unknown as Cue), g = c.place, now: Now = { id: b.id, g, p, t: 0, bot: null, think: null, pressed: -9 }; if (order.at(-1) !== b.id) order.push(b.id); tries[b.id] = c.tries + 1;
    if (b.id === 'sze') now.think = player({ w: (p as unknown as { sze: SzeFight }).sze, hand: g.hand, hero: g.hero, look: g.cam, rng: new Rng(11 + c.tries), fight: g.fight, get t() { return now.t; } }, WHO.knows);
    if (b.id === 'dining-room') { men = (p as unknown as { men: Foe[] }).men; now.bot = new Bot(g.fight, ORDINARY, `m15 ${c.tries}`, { ranged: false, hook: false }, g.hand); }
    on = now; return p;
  }]));
  const place = (id: string): (() => Promise<Bare>) => { let made: Promise<Bare> | null = null; return () => (made ??= open(mission, id, 15).then((g) => Object.assign(g, { him: body() }) as unknown as Bare)); };
  const run = new Run('m15', mission.beats, { visit, starts: starts as never, places: Object.fromEntries(Object.keys(mission.places).map((id) => [id, place(id) as never])) }); run.on((e) => { if (e.type === 'broken') throw e.error; }); run.begin(from);
  for (let k = 0; k < 60 * 700 && !run.over && !ended; k++) {
    if (run.phase !== 'on') { await new Promise((r) => setTimeout(r)); run.tick(M.tick); continue; }
    const now = on! as Now, { g, p, id } = now, { hero, hand, cam } = g, h = hero.pos; hand.now += M.tick; now.t += M.tick; took[id] = +now.t.toFixed(1); const hands = p.hands ?? 'all', prompt = p.prompt, aim = goes[id]?.(now) ?? null;
    if (now.think && hands === 'all') now.think();
    else {
      hand.move.x = hand.move.y = 0; if (prompt?.hold && prompt.press === 'interact') hand.press('interact'); else if (hand.isHeld('interact')) hand.release('interact');
      if (now.bot && hands === 'all') { hand.now -= M.tick; now.bot.think(); cam.yaw = now.bot.look.yaw; cam.pitch = now.bot.look.pitch; }
      else if (prompt?.press === 'interact' && !prompt.hold && now.t - now.pressed > 0.4) { now.pressed = now.t; hand.tap('interact'); }
      else if (hands !== 'none' && aim && flat(h, aim) > 0.15 && !prompt?.hold) { cam.yaw = Math.atan2(h.x - aim.x, h.z - aim.z); hand.move.y = 1; if (hero.grounded && jumps(now)) hand.press('jump'); else if (hero.vel.y < 0 && hand.isHeld('jump')) hand.release('jump'); }
    }
    if ((p as Goes).to) marked.add(id); g.fight.shield = hands !== 'all'; g.fight.tick(hands === 'none' ? (NOBODY as never) : hand, cam as never); for (const e of [...g.extras]) e.tick?.(M.tick); p.lens?.(M.tick); p.body?.(M.tick); run.tick(M.tick);
    const at = `${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)}`; if (h.y < g.gone && id !== 'out' && id !== 'sze') throw new Error(`${id}: he fell at ${at}`);
    if (now.t > 200) throw new Error(`${id}: still at ${at}, try ${tries[id]}, prompt ${JSON.stringify(prompt)}, ${hands}, ${g.fight.foes.map((f) => `${f.st} ${Math.round(f.hp)}`).join(' ')}`);
  }
  const ids = mission.beats.map((b) => b.id as string), text = `THROUGH ${JSON.stringify(took)} tries ${JSON.stringify(tries)}`; if (process.env.TELL) throw new Error(text);
  expect(ended || run.over, text).toBe(true); expect(order).toEqual(ids.slice(ids.indexOf(from), to ? ids.indexOf(to) : undefined)); expect([...marked], 'the way is marked with its metres').toEqual(expect.arrayContaining(['path', 'under', 'supper', 'out'].filter((b) => order.includes(b))));
  if (!to) { expect(men, 'both halves of the eight have come').toHaveLength(2 * BLADES.each); expect(visit.quests.done('m15')).toBe(true); }
}
it('goes from the square to the vote on the cliff in one go', { timeout: 118_000 }, () => through('square', 'supper'));
it('goes from the door of the palace to the last click in one go', { timeout: 118_000 }, () => through('supper', null));
