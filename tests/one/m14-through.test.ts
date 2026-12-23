// Mission 14 in one go, from the three counters to the walk past Ping, on the page's own runner and with every beat's real code: whoever plays goes where the
// drops lead, creeps on the click, cuts his hand, fights Doctor Lin and the guards with the keys, and squeezes the bag. No beat is skipped. How it looks, this doesn't say.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Beat, Cue, Playing } from '../../pages/one/types';
import { Bot, ORDINARY, type Hand } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import { card } from '../../src/districts/white-wards/card';
import { AT, on } from '../../src/districts/white-wards/where';
import { HUSH } from '../../src/kit/hush';
import { rooms } from '../../src/kit/rooms/ward';
import type { Foe } from '../../src/foes/foe';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m14';
import type { LinFight } from '../../src/one/m14/lin';
import { WINDOWS, type Chase } from '../../src/one/m14/long';
import { ward } from '../../src/one/m14/night';
import { WARD, type Trail } from '../../src/one/m14/trail';
import type { Goes } from '../../src/one/plain';
import { Run } from '../../src/one/run';
import { City, Visit } from '../../src/zone/visit';
import { type Bare, open } from './m12-bare';
import { player, WHO, type Plays } from './m14-player';

const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z), V = (x: number, z: number, y = 0): Vec => ({ x, y, z });
const NOBODY = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
const spot = (n: string): Vec => { const { at } = (card.spots as Readonly<Record<string, { at: Vec }>>)[n]; return V(at.x - AT.x, at.z - AT.z, at.y - AT.y); }, lane = (bay: number): Vec => { const [x, y, z] = on(bay, -1.2, 0.05, 2.3); return V(x, z, y); };
const bayOf = (p: Vec): number => { let best = 0, d = Infinity; for (let b = 0; b <= 14; b++) { const q = lane(b), e = flat(p, q) + 2 * Math.abs(p.y - q.y); if (e < d) { d = e; best = b; } } return best; };
/** along the street of the ring, bay by bay, and at the end to the thing itself; out of a room by the way he came in */
const round = (g: Bare, to: Vec): Vec => { const p = g.hero.pos; const a = bayOf(p), b = bayOf(to); return a === b ? (g.ways.path(p, to) ?? [to]).find((q) => flat(p, q) > 0.35) ?? to : Math.hypot(p.x, p.z) > 19.8 ? lane(a) : lane(a + Math.sign(b - a)); };

/** a body that is never drawn: something for the arm to hang on */
const body = (): object => ({ group: new THREE.Group(), sword: new THREE.Mesh(new THREE.BoxGeometry(0.02, 1, 0.02)), sockets: { gripR: new THREE.Object3D(), gripL: new THREE.Object3D() }, update() { /* not drawn */ } });
interface Now { id: string; g: Bare; p: Playing; t: number; bot: Bot | null; think: (() => void) | null; pressed: number }
/** what he does in the beats that are no fight: where he goes, and by which way */
const goes: Record<string, (n: Now) => Vec | null> = {
  counters: ({ g, p }) => { const { asked } = p as unknown as { asked: Set<string> }, left = (['midwife', 'ward-sister', 'dentist'] as const).find((c) => !asked.has(c)); return left ? round(g, spot(left === 'ward-sister' ? 'sister' : left)) : null; },
  hound: ({ g, p }) => { const { chase } = p as unknown as { chase: Chase }, h = g.hero.pos; if (chase.state === 'runs' || chase.state === 'turns') return V(0, h.z - 3); const w = WINDOWS.reduce((a, b) => (Math.abs(b - h.z) < Math.abs(a - h.z) ? b : a)); return h.x < 1.4 && Math.abs(h.z - w) > 0.3 ? V(0, w) : V(4.4, w); },
  room: () => V(0, 1.9), round: ({ g }) => { const [x, y, z] = on(0, -1.7, 0.05, 1.5); return round(g, V(x, z, y)); }, bench: ({ g }) => round(g, spot('ward-door')), yes: ({ g }) => lane(Math.max(0, bayOf(g.hero.pos) - 1)),
};
it('goes from the three counters to the walk past Ping in one go', { timeout: 170_000 }, async () => {
  const visit = new Visit(new City(null), null), marked = new Set<string>(), order: string[] = [], took: Record<string, number> = {}, tries: Record<string, number> = {}; let on: Now | null = null, men: Foe[] = [], beaten = 0;
  const starts = Object.fromEntries(mission.beats.map((b) => [b.id, async (c: { place: Bare; tries: number }) => {
    const p = await (mission.starts[b.id] as Beat)({ ...c, game: c.place } as unknown as Cue), g = c.place, now: Now = { id: b.id, g, p, t: 0, bot: null, think: null, pressed: -9 }; if (order.at(-1) !== b.id) order.push(b.id); tries[b.id] = c.tries + 1; const { hand } = g; if (b.id === 'round') men = (p as unknown as { round: { men: Foe[] } }).round.men;
    if (b.id === 'lin') now.think = player({ rng: new Rng(20 + c.tries), w: (p as unknown as { lin: LinFight }).lin, hand, hero: g.hero, look: g.cam, fight: g.fight, get t() { return now.t; } } as Plays, WHO.knows);
    if (b.id === 'hound' || b.id === 'round') now.bot = new Bot(g.fight, ORDINARY, `m14 ${b.id} ${c.tries}`, { ranged: false, hook: false }, hand);
    if (b.id === 'trail') { const { trail } = p as unknown as { trail: Trail }, own = rooms[0].bot(trail as never, g.hero, 'well'), { pad } = own; g.hand = pad as unknown as Hand; now.think = () => {
      const taken = trail.hush.watches.filter((w) => w !== trail.man).every((w) => !w.up); if (!taken || trail.hush.held) { own.think(g.cam as never); return; } const h = g.hero.pos; pad.release('sprint'); pad.move.x = pad.move.y = 0; if (trail.there && Math.abs(h.z - WARD.last.z) < 0.3) return;
      const edge = WARD.glass.z + WARD.glass.hz, left = HUSH.every - trail.hush.t; if (h.z > edge && h.z < edge + 0.3 && (left > 0.24 || left < 0.12)) return; pad.to(h, Math.abs(h.z - WARD.last.z) < 2 ? WARD.last.x : -2.6, WARD.last.z, g.cam as never);
    }; }
    on = now; return p;
  }]));
  const run = new Run('m14', mission.beats, { visit, starts: starts as never, places: Object.fromEntries(Object.keys(mission.places).map((id) => { let made: Promise<Bare> | null = null; return [id, () => (made ??= open(mission, id, 14).then((g) => Object.assign(g, { him: body() }) as unknown as Bare)) as never]; })) }); run.on((e) => { if (e.type === 'broken') throw e.error; }); run.begin();
  for (let k = 0; k < 60 * 900 && !run.over; k++) {
    if (run.phase !== 'on') { await new Promise((r) => setTimeout(r)); run.tick(M.tick); continue; }
    const now = on! as Now, { g, p } = now, { hero, hand, cam } = g, h = hero.pos; hand.now += M.tick; now.t += M.tick; took[now.id] = +now.t.toFixed(1);
    const hands = p.hands ?? 'all', prompt = p.prompt, to = goes[now.id]?.(now) ?? null, foes = g.fight.foes.some((f) => f.alive && !f.gone && f.st !== 'idle' && flat(f.pos, h) < 9 && Math.abs(f.pos.y - h.y) < 2.5), out = now.id !== 'hound' || (p as unknown as { chase: Chase }).chase.out;
    if (now.think) now.think();
    else {
      hand.move.x = hand.move.y = 0; const press = prompt?.press; for (const a of ['interact', 'attack'] as const) if (prompt?.hold && press === a) hand.press(a); else if (hand.isHeld(a)) hand.release(a);
      if (hands === 'all' && foes && out && now.bot) { hand.now -= M.tick; now.bot.think(); cam.yaw = now.bot.look.yaw; cam.pitch = now.bot.look.pitch; }
      else if (press === 'interact' && !prompt?.hold && now.t - now.pressed > 0.4 && (now.id !== 'bags' || ward(g as never).t < 0.25)) { now.pressed = now.t; hand.tap('interact'); }
      else if (hands !== 'none' && to && flat(h, to) > 0.15 && !prompt?.hold) { cam.yaw = Math.atan2(h.x - to.x, h.z - to.z); hand.move.y = 1; }
    }
    if ((p as Goes).to) marked.add(now.id); if (now.id === 'round') beaten = men.filter((m) => !m.alive).length;
    g.fight.tick(hands === 'none' ? (NOBODY as never) : hand, cam as never); for (const e of [...g.extras]) e.tick?.(M.tick); p.lens?.(M.tick); run.tick(M.tick);
    const at = `${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)}`; if (h.y < g.gone && now.id !== 'hound') throw new Error(`${now.id}: he fell at ${at}`); if (now.t > 200) throw new Error(`${now.id}: still at ${at} (bay ${bayOf(h)}), on his way to ${JSON.stringify(to)}, try ${tries[now.id]}, prompt ${JSON.stringify(prompt)}, ${hands}, ${g.fight.foes.map((f) => `${f.st} ${f.act?.a.id ?? '-'} ${f.alive ? Math.round(f.hp) : 'dead'} at ${f.pos.x.toFixed(1)} ${f.pos.y.toFixed(1)} ${f.pos.z.toFixed(1)}`).join('; ')}`);
  }
  const text = `THROUGH ${JSON.stringify(took)} tries ${JSON.stringify(tries)}, guards beaten ${beaten}`; console.log(text); expect(run.over, text).toBe(true); expect(beaten, 'the guards in the dark wake up, and have to be beaten').toBe(6); expect(order).toEqual(mission.beats.map((b) => b.id)); expect([...marked], 'the way is marked with its metres').toEqual(expect.arrayContaining(['counters', 'round', 'bench'])); expect(visit.quests.done('m14')).toBe(true);
});
