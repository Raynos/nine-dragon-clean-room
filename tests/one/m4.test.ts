// The fourth mission (src/one/m4) from its first beat to its last, in its own places with their real ground, and nobody looking: hands that walk,
// press the one button there is, and fight as an ordinary player does. And Madam Rain, for those hands and for hands that know only one button.
import { describe, expect, it } from 'vitest';
import type { Cue, Playing } from '../../pages/one/types';
import { M } from '../../src/metrics';
import { M4, mission, type M4Beat } from '../../src/one/m4';
import { BRIDGES, DEEP, WARD } from '../../src/look/hall/ward';
import { Run } from '../../src/one/run';
import { Haul, type HaulEvent } from '../../src/zone/haul';
import storyPart from '../../src/zone/parts/story';
import { City, Visit } from '../../src/zone/visit';
import { Bare, rains } from './m4-bare';
import { masher, ordinary, player, to as goesTo, type Plays } from './m4-player';

const DT = M.tick;
interface Story { log: { beat: string; t: number; lost: number }[]; over: boolean; games: Map<string, Bare>; visit: Visit; stuck: string | null; /** what his fights brought him: in which beat, and what */ haul: { beat: string; e: HaulEvent }[] }
async function story(o: { late?: 'yes' | 'go-in'; stair?: 'kept' | 'lost'; at?: M4Beat; most?: number } = {}): Promise<Story> {
  const visit = new Visit(new City(null), null), games = new Map<string, Bare>(), log: Story['log'] = [], hands = player(o); visit.file.mine.get(storyPart).over.push(...['m1', 'm2', 'm3'].map((id) => ({ id, how: 'done' as const })));
  let playing: Plays | null = null, game: Bare | null = null; /* (he comes with the level that missions 1 to 3 have given him. Whoever comes without is lent it, and that counts as this mission's pay: earn.ts) */ visit.earner.person.level = 4; const got: Story['haul'] = [], haul = new Haul(visit, visit.quests.book.get('m4')!);
  const run = new Run<Bare>('m4', mission.beats, { visit, places: Object.fromEntries(Object.keys(mission.places).map((id) => [id, async () => { const g = await Bare.open(id); games.set(id, g); return g; }])),
    starts: Object.fromEntries(M4.map((b) => [b.id, async (c) => { game = c.place; if (c.fresh) game.clean(); if (o.late) game.told.set('late', o.late); const p = await mission.starts[b.id]({ ...c, game } as unknown as Cue); playing = p as unknown as Plays; const tick = p.tick.bind(p), g = game; return Object.assign(p, { tick: (dt: number) => { const is = tick(dt); return is === 'on' && g.lost ? 'lost' as const : is; } }); }])) });
  run.on((e) => { if (e.type === 'broken') throw e.error; if (e.type === 'beat') log.push({ beat: e.id, t: 0, lost: 0 }); if (e.type === 'lost') log.at(-1)!.lost++; });
  haul.on((e) => got.push({ beat: run.beat.id, e })); run.begin(o.at); let stuck: string | null = null; for (let i = 0; !run.over && i < (o.most ?? 900) / DT; i++) {
    if (run.phase === 'opens') { await new Promise((r) => setTimeout(r)); continue; } const p = run.phase === 'on' ? playing : null; if (p && game) hands(run.beat.id as M4Beat, game, p, i * DT); (game as Bare | null)?.tick(p as unknown as Playing); if (game) { haul.joins((game as Bare).fight); haul.tick(DT, (p as unknown as Playing | null)?.hands === 'none'); } run.tick(DT); const now = log.at(-1); if (now) { now.t += DT; if (now.t > 240) { const h = game!.hero.pos; stuck = `${now.beat} at ${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)}`; break; } }
  }
  return { log, over: run.over, games, visit, stuck, haul: got };
}
describe('The Show', () => {
  it('can be played from its first beat to its last, in order, and the next mission is open', async () => {
    const s = await story({ late: 'go-in', stair: 'kept' }); console.log(s.log.map((l) => `${l.beat} ${l.t.toFixed(0)} s${l.lost ? ` (lost ${l.lost})` : ''}`).join(', ')); expect(s.stuck).toBeNull(); expect(s.over).toBe(true);
    expect([...new Set(s.log.map((l) => l.beat))]).toEqual(M4.map((b) => b.id)); expect(s.visit.quests.done('m4')).toBe(true); expect(s.games.get('door')!.cues).toEqual(expect.arrayContaining(['kang-clicked', 'ho-at-the-door', 'squad-leaves', 'doors-open', 'eighty-seven']));
    expect(s.games.get('roofs')!.told.get('stair')).toBe('kept');
    // (everybody he beats pays, Madam Rain too, who only gives up; and the end pays the rest of a level)
    const men = (beat: string): number => s.haul.filter((x) => x.beat === beat && x.e.type === 'paid').length; console.log(s.haul.filter((x) => x.e.type !== 'took').map(({ beat, e }) => `${beat} ${e.type}${'foe' in e ? ` ${e.foe}` : ''}${'xp' in e ? ` ${e.xp}` : ''}`).join(', '));
    expect([men('queue'), men('rain'), men('squad'), men('backstage')]).toEqual([4, 1, 1, 6]); expect(s.haul.filter((x) => x.e.type === 'end')).toHaveLength(1); expect(s.visit.earner.person.level).toBe(5);
  }, 300_000);
  it('goes on as well for whoever fights on the stair, and lets the late man wait', async () => {
    const s = await story({ late: 'yes', stair: 'lost' }); console.log(s.log.map((l) => `${l.beat} ${l.t.toFixed(0)} s${l.lost ? ` (lost ${l.lost})` : ''}`).join(', ')); expect(s.stuck).toBeNull(); expect(s.over).toBe(true); expect(s.games.get('roofs')!.told.get('stair')).toBe('lost');
  }, 300_000);
});

// ---------------------------------------------------------------- Madam Rain by herself
describe('Madam Rain', () => {
  it('is beaten by an ordinary player in about a minute, most of them the first time', async () => {
    const all = []; for (let s = 1; s <= 8; s++) all.push(await rains(ordinary(), s)); console.log('ordinary', JSON.stringify(all)); const won = all.filter((a) => a.won).map((a) => a.t).sort((a, b) => a - b);
    expect(won.length).toBeGreaterThanOrEqual(6); expect(won[won.length >> 1]).toBeGreaterThan(45); expect(won[won.length >> 1]).toBeLessThan(100);
  }, 200_000);
  it('is not beaten by one button, pressed over and over', async () => { const all = []; for (let s = 1; s <= 3; s++) all.push(await rains(masher, s, 120)); console.log('masher', JSON.stringify(all)); expect(all.filter((a) => a.won)).toEqual([]); }, 200_000);
});

// ---------------------------------------------------------------- the glide by itself
/** off every edge in one way, the umbrella held from then on: where he came down, and whether he lived */
async function fly(jump: 'steps off' | 'jumps' | 'jumps twice' | 'holds it all the way'): Promise<number[]> {
  const g = await Bare.open('roofs'), p = await mission.starts.glide({ game: g, place: g, fresh: true, tries: 0, other: () => null } as unknown as Cue), { hero, hand } = g, downs: number[] = []; let was = true, air = 0, off = false;
  for (let t = 0, is = 'on'; t < 40 && is === 'on'; t += DT) {
    hand.move.y = 1; g.cam.yaw = Math.PI; const on = hero.grounded, z = hero.pos.z;
    if (jump === 'holds it all the way') { if (!hand.isHeld('jump')) hand.press('jump'); }
    else if (on) { hand.release('jump'); air = 0; off = false; if (jump !== 'steps off' && [0, ...BRIDGES.map((b) => b.z + DEEP)].some((e) => z > e - 0.9 && z < e)) hand.press('jump'); }
    else { air += DT; if (jump === 'jumps twice' && !off && air > 0.3) { hand.release('jump'); off = true; } else if (air > 0.3 && !hand.isHeld('jump')) hand.press('jump'); }
    g.tick(p); is = p.tick(DT); expect(hero.dead).toBe(false); if (hero.grounded && !was) downs.push(Math.round(hero.pos.z)); was = hero.grounded;
  }
  return downs;
}
describe('the glide', () => {
  it('sets him down on each of the three bridges and then in the ward, however he left the edge', async () => {
    for (const how of ['steps off', 'jumps', 'jumps twice', 'holds it all the way'] as const) { const downs = await fly(how); expect(downs.length, `${how}: ${downs.join()}`).toBe(4); for (const [i, { z }] of BRIDGES.entries()) expect(Math.abs(downs[i] - z), `${how}: ${downs.join()}`).toBeLessThan(DEEP); expect(downs[3], how).toBeGreaterThan(WARD.from); }
  }, 60_000);
});
describe('the way to the grille', () => {
  it('is found by whoever goes straight at the mark, from the mat, from the street and from inside the house', async () => {
    for (const [x, y, z] of [[-1.5, 0, 0.8], [4, -0.5, 7], [-6, -0.5, 9], [5, 0, -2], [7.6, 0, -2.6]] as const) {
      const g = await Bare.open('door'); g.put({ at: { x, y, z }, facing: 0 }); const p = (await mission.starts.passage({ game: g, fresh: false } as unknown as Cue)) as Playing & { to: { x: number; z: number } }; let t = 0;
      for (; t < 20 && !p.use?.(); t += DT) { goesTo(g, p.to, 0.1); g.tick(p); } expect(p.use?.()?.word, `from ${x}, ${z} he stands at ${JSON.stringify(g.hero.pos)}`).toBe('Go in by the grille');
    }
  }, 60_000);
});
