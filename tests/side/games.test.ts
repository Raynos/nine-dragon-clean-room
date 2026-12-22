import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { alike, gameFaults, gameOf, GAMES, KINDS, make, nameOf, playsAs } from '../../src/side/kinds';
import type { Quest } from '../../src/zone/quest';
import type { LinesData } from '../../src/talk/lines';
import { M } from '../../src/metrics';
import { rng, stand } from './stand';

const read = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
const sides = readdirSync('story/quests').map((f) => read<Quest>(`story/quests/${f}`)).filter((q) => q.kind === 'side');
const cuesIn = (x: unknown): string[] => (Array.isArray(x) ? x.flatMap(cuesIn) : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => (typeof v === 'string' && ['cue', 'opens', 'wrong', 'caught', 'slack', 'round', 'call'].includes(k) ? [v] : k === 'cues' && Array.isArray(v) ? (v as string[]) : k === 'wrong' || typeof v !== 'object' ? [] : cuesIn(v))) : []);

describe('the games of the side stories, as data', () => {
  it('there is a game for every step that is played, and none for a step nobody has', () => {
    const steps = sides.flatMap((q) => q.steps.map((s) => ({ q, s })));
    expect(sides).toHaveLength(30);
    expect(steps.filter(({ q, s }) => s.goal.do === 'play' && !gameOf(q.id, s)).map(({ q, s }) => nameOf(q.id, s))).toEqual([]);
    expect(Object.keys(GAMES).filter((g) => !steps.some(({ q, s }) => nameOf(q.id, s) === g))).toEqual([]);
  });
  it('none of them has a fault, and the check knows one when it sees it', () => {
    expect(Object.entries(GAMES).flatMap(([n, e]) => gameFaults(n, e))).toEqual([]);
    expect(gameFaults('x', { parts: [{ kind: 'juggle' }] })).toEqual(['x: there is no kind of game "juggle"']);
    expect(gameFaults('x', { parts: [{ kind: 'still', pullers: [1, 2], still: 0.4 }] })).toEqual(['x: it has to hang still for 0.9 s or more']);
    expect(gameFaults('x', { parts: [{ kind: 'table', rounds: [{ back: '', spots: [{ id: 'a' }], right: ['b'] }] }] })).toEqual(['x: round 1: there is no "b" to take', 'x: round 1: nothing wrong can be taken']);
  });
  it('every cue a game gives is one somebody answers, in the scenes it names', () => {
    const lost = sides.flatMap((q) => q.steps.flatMap((s) => {
      const e = gameOf(q.id, s); if (!e) return [];
      const { scenes } = read<LinesData>(`story/lines/${q.id}.json`), named = (e.scenes ?? []).map((id) => scenes.find((x) => x.id === id));
      const has = new Set(named.flatMap((x) => x?.lines.flatMap((l) => ('cue' in l && l.cue ? [l.cue] : [])) ?? []));
      return [...named.flatMap((x, i) => (x ? [] : [`${q.id}: no scene ${e.scenes![i]}`])), ...cuesIn(e.parts).filter((c) => !has.has(c)).map((c) => `${q.id}: nobody says "${c}"`)];
    }));
    expect(lost).toEqual([]);
  });
  it('no two next to each other in level play alike', () => {
    expect(alike(sides)).toEqual([]);
    // (the known bad ones: two sneaking stories side by side, and one that is a fight and nothing else)
    const moved = sides.map((q) => (q.id === 'the-dark-tour' ? { ...q, level: 8 } : q));
    expect(alike(moved)).toContain('dead-on-paper and the-dark-tour both play as "unseen"');
    expect(alike([{ id: 'plain', level: 2, steps: [{ id: 'a', goal: { do: 'beat', foes: 'x' } }] }])).toEqual(['plain: nothing says how it plays']);
  });
});

describe('each of them, played on bare ground', () => {
  for (const [name, e] of Object.entries(GAMES)) e.parts.forEach((part, i) => it(`${name}${e.parts.length > 1 ? ` ${i + 1}` : ''} (${part.kind}) can be done by somebody who has understood it`, async () => {
    const game = make(part, rng(name)), s = await stand(game, 6), took = s.run(200);
    expect(game.over, `after ${took.toFixed(0)} s and ${game.tries} tries`).toBe(true);
    expect(game.show().men.every((m) => Number.isFinite(m.at.x + m.at.y + m.at.z + m.facing))).toBe(true);
  }, 60_000));
  it('and hardly any of them is done by doing nothing', async () => {
    const idle: string[] = [];
    for (const [name, e] of Object.entries(GAMES)) { const game = make(e.parts[0], rng(name)), s = await stand(game, 6); s.run(70, false); if (game.over) idle.push(name); }
    // (one only has to sit and hear that one out. At the door he would fall)
    expect(idle.sort()).toEqual(['whos-on-the-stairs-listening']);
  }, 120_000);
  /** presses the button over and over, whatever happens */
  const hammer = async (name: string, secs: number, every = 0.3) => {
    const game = make(GAMES[name].parts[0], rng(name)), s = await stand(game, 6); let n = 0, fresh = false;
    for (let t = 0; t < secs && !game.over; t += M.tick) { fresh = ++n % Math.round(every / M.tick) === 0; s.playing.tick({ held: () => fresh, hit: () => fresh }); s.fight.tick(s.playing.controls(still), { yaw: 0, pitch: 0 }); }
    return game;
  };
  const still = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
  it('whoever hammers the button gets nowhere where it is a matter of the moment', async () => {
    for (const name of ['three-hands-of-cards', 'half-a-house/wire', 'one-sound']) { const g = await hammer(name, 60); expect([name, g.over]).toEqual([name, false]); expect(g.tries).toBeGreaterThan(2); }
  });
  it('the door is a choice: opened it is one answer, held to the third bow the other', async () => {
    const kept = make(GAMES['three-bows/door'].parts[0], rng(1)), a = await stand(kept, 9); a.run(70); expect(kept.answer).toBe('shut'); expect(a.told.cues.slice(0, 4)).toEqual(['winds-up-the-squad', 'first-bow', 'second-bow', 'third-bow']);
    const open = make(GAMES['three-bows/door'].parts[0], rng(1)), b = await stand(open, 9); b.fight.hero.teleport({ x: 0, y: 0, z: -2.3 });
    for (let i = 0; i < 180 && !open.over; i++) { b.playing.tick({ held: () => i > 2, hit: () => false }); b.fight.tick(still, { yaw: 0, pitch: 0 }); }
    expect(open.answer).toBe('open');
  });
  it('a coin is a choice too: he may walk away from it', async () => {
    const game = make(GAMES['one-coin-on-himself'].parts[0], rng(1)), s = await stand(game, 5); s.fight.hero.teleport({ x: 0, y: 0, z: 7 }); s.run(1, false);
    expect(game.over).toBe(true); expect(s.told.sounds).not.toContain('coin');
  });
  it('seen by a lamp he is put back to where he was safe, and heard by them to the door', async () => {
    const lamps = make(GAMES['five-that-dont-fit'].parts[0], rng(1)), a = await stand(lamps, 8); a.fight.hero.teleport({ x: -2.25, y: 0, z: -8 }); a.run(3, false); expect(lamps.tries).toBe(1); expect(a.told.sounds).toContain('whistle');
    const flat = make(GAMES['let-him-sleep/flat'].parts[0], rng(1)), b = await stand(flat, 16);
    // (a run past their backs)
    b.fight.hero.teleport({ x: 0, y: 0, z: -4 });
    for (let i = 0; i < 200 && !flat.tries; i++) { b.playing.tick({ held: (x) => x === 'sprint', hit: () => false }); b.fight.tick(b.playing.controls({ ...still, move: { x: 0, y: 1 } }), { yaw: 0, pitch: 0 }); }
    expect(flat.tries).toBe(1);
  });
});
