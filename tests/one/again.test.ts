// Losing, and coming back: every beat of missions 2 to 6, begun, lost, begun again, left and opened again. He is at the same beat (or the one it goes
// back to), well, with a floor under him, the same goal before him and the same foes as the first time.
// One to three minutes a mission, so only when asked for: MISSION=m3 npx vitest run tests/one/again.test.ts --maxWorkers 1 --reporter=verbose
// (or MISSION=all). TELL=1 prints where he stands in each.
import * as THREE from 'three/webgpu';
import { describe, expect, it, vi } from 'vitest';
import type { Mission } from '../../pages/one/types';
import { carAt } from '../../src/rides/train';
import type { Shelf } from '../../src/zone/saves';
import { Desk, pageFor } from './desk';

vi.mock('../../src/crowd/view', () => ({ CrowdView: class { group = new THREE.Group(); async make(): Promise<void> {} drew: unknown[] = []; draw(): void {} } }));
vi.mock('../../src/one/m2/crowd', () => ({ platformCrowd: async () => ({ stop() {} }) }));
vi.mock('../../src/one/fong', () => ({ marketOf: async () => null }));
vi.mock('../../src/one/m2/prints', () => ({ signs: async () => [] }));
vi.mock('../../src/one/m2/heads', () => ({ head: async () => {} }));
vi.mock('../../src/faces/worn', () => ({ Worn: { on: async () => null } }));
vi.mock('../../pages/one/market', async (all) => { const at = (x: number, z: number) => ({ at: { x, y: 0.05, z }, facing: 0 }); return { ...(await all<object>()), market: async () => ({ ground: { solids: [{ tone: 'floor', x: 0, y: -0.5, z: 0, hx: 12, hy: 0.5, hz: 12 }] }, solids: [], lamps: [], marks: { lies: at(0, 0), stair: at(9, 0), pillar: at(-3, 2), lamp: at(2, 2) }, box: { min: { x: -9, y: -1, z: -9 }, max: { x: 9, y: 2, z: 9 } } }) }; });

const ALL: Record<string, () => Promise<{ mission: Mission }>> = { m2: () => import('../../src/one/m2-play'), m3: () => import('../../src/one/m3'), m4: () => import('../../src/one/m4'), m5: () => import('../../src/one/m5-play'), m6: () => import('../../src/one/m6') };
const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } } as unknown as Shelf; };
const r1 = (v: number): number => Math.round(v * 10) / 10;
interface Seen { beat: string; at: number[]; y: number; foes: string; now: string | null; stands: boolean; well: boolean }
/** a second into the beat; and whether he then stays where he is */
async function look(d: Desk): Promise<Seen> {
  await d.until(() => d.run.phase === 'on', 6); const beat = d.run.beat.id; await d.until(() => d.run.beat.id !== beat || d.run.phase !== 'on', 1); const { hero, fight } = d.game!, train = (d.game as unknown as { run?: { ride?: Parameters<typeof carAt>[0] } }).run?.ride;
  // (on the train: his car and the spot on it, for the line goes by underneath)
  let p = { ...hero.pos }; if (train) { const { i, l } = carAt(train, p); p = { ...l, x: l.x + 100 * i }; }
  return { beat, at: [p.x, p.y, p.z].map(r1), y: p.y, foes: fight.foes.filter((f) => f.alive).map((f) => f.kind.id).sort().join(), now: d.run.goals.now, stands: hero.grounded, well: fight.fighter.alive && fight.fighter.hp > fight.fighter.maxHp * 0.6 };
}

/** they are there at once the second time: his wait for her is not played again */
const SOONER = ['exchange'];
/** the falling house has stops of its own, and begins again at the last one */
const STOPS = ['open-room', 'well', 'corridor', 'one-stair', 'old-floors', /* and the wall with Yun on his back */ 'carried', 'burnt', 'fair', 'alone'];
describe('losing and coming back', () => {
  for (const id of Object.keys(ALL)) it.runIf([id, 'all'].includes(process.env.MISSION ?? ''))(`${id}: every beat can be lost, and left`, { timeout: 300_000 }, async () => {
    pageFor(id);
    const { mission } = await ALL[id](), faults: string[] = [], told: string[] = [];
    for (const { id: b, back } of mission.beats as readonly { id: string; back?: string }[]) {
      if (process.env.TELL) process.stderr.write(`${id} ${b}\n`);
      const bad = (what: string): void => { faults.push(`${b}: ${what}`); }, to = back ?? b; let d: Desk | null = null;
      try {
        const s = shelf(); d = new Desk(mission, s); const { events } = d; d.run.begin(b); const one = await look(d); if (one.beat !== b) { told.push(`${b}: gone on to ${one.beat}`); continue; }
        const like = (how: string, is: Seen): void => {
          if (is.beat !== to) bad(`${how}, he is in ${is.beat}`); if (!is.well) bad(`${how}, he is unwell`); if (is.beat !== b) return;
          if (is.now !== one.now) bad(`${how}, the goal is ${is.now}, and it was ${one.now}`);
          if (is.foes !== one.foes && !SOONER.includes(b)) bad(`${how}, there are ${is.foes || 'no foes'}, and there were ${one.foes || 'none'}`);
          if (Math.hypot(...is.at.map((v, i) => v - one.at[i])) > 3) bad(`${how}, he is at ${is.at}, and was at ${one.at}`);
        };
        // left in the middle, and opened again
        d.visit.keep(); d.visit.city.file.keep(); const e = new Desk(mission, s); e.run.begin(); like('opened again', await look(e)); e.run.stop();
        // beaten at its beginning (a film can't be lost)
        if (d.run.phase !== 'on' || d.run.beat.id !== b) { told.push(`${b}: over at once`); continue; } if (!d.loses) { told.push(`${b}: a film; at ${one.at}`); continue; }
        const loses = async (how: string): Promise<boolean> => { const n = events.length, f = d!.game!.fight.fighter; f.hp = 0; f.alive = false; if (!(await d!.until(() => events.slice(n).some((x) => x.type === 'again'), 8))) { bad(`${how}, it does not begin again`); return false; } like(how, await look(d!)); return true; };
        if (!(await loses('beaten'))) continue;
        // (he hangs, rides or is carried in some; whoever only stands there must not sink)
        const on = (): boolean => d!.run.phase === 'on' && d!.run.beat.id === b, low = d.game!.hero.pos.y; await d.until(() => !on(), 2); if (on() && low - d.game!.hero.pos.y > 4) bad(`falls ${r1(low - d.game!.hero.pos.y)} m in two seconds`);
        // a deadly fall: the same try, the same men, and he is well and on his feet
        if (on() && d.falls && !STOPS.includes(b) && !('run' in d.game!)) { const n = events.length, { hero, fight } = d.game!, men = fight.foes.filter((x) => x.alive).length; hero.die(30); /* (their blows don't count here: he only stands there) */ await d.until(() => { if (!hero.dead) fight.fighter.hp = fight.fighter.maxHp; return !on(); }, 3.5); if (events.slice(n).some((x) => x.type === 'lost')) bad('a deadly fall loses the beat'); else if (on() && (hero.dead || fight.foes.filter((x) => x.alive).length < men)) bad(`3.5 s after a deadly fall he is ${hero.dead ? 'still dead' : 'without his men'}`); }
        // and beaten again in the middle of the fight, with the first man down
        const men = d.game!.fight.foes.filter((x) => x.alive); if (on() && men.length > 1) { (men[0] as unknown as { die(by: string): void }).die('hero'); await d.until(() => !on(), 3); if (on() && d.loses && !(await loses('beaten with one man down'))) continue; }
        told.push(`${b}: at ${one.at}${one.stands ? '' : ', in the air'}; ${one.foes || 'nobody'}; ${one.now ?? '-'}`);
      } catch (e) { bad(`throws ${e instanceof Error ? `${e.message} ${(e.stack ?? '').split('\n')[1]?.trim()}` : String(e)}`); } finally { d?.run.stop(); }
    }
    if (process.env.TELL) console.log(`${id}\n  ${told.join('\n  ')}`); expect(faults).toEqual([]);
  });
});
