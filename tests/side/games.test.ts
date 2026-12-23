import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { alike, gameFaults, gameOf, GAMES, KINDS, make, nameOf, playsAs } from '../../src/side/kinds';
import type { Quest } from '../../src/zone/quest';
import type { LinesData } from '../../src/talk/lines';
import { M } from '../../src/metrics';
import type { World } from '../../src/side/game';
import type { Unseen } from '../../src/side/games/unseen';
import { rng, stand } from './stand';

const read = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
const sides = readdirSync('story/quests').map((f) => read<Quest>(`story/quests/${f}`)).filter((q) => q.kind === 'side');
const cuesIn = (x: unknown): string[] => (Array.isArray(x) ? x.flatMap(cuesIn) : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => (typeof v === 'string' && ['cue', 'opens', 'wrong', 'caught', 'slack', 'round', 'call', 'heavy', 'end', 'corner', 'first'].includes(k) ? [v] : (k === 'cues' || k === 'begins') && Array.isArray(v) ? (v as string[]) : k === 'wrong' || typeof v !== 'object' ? [] : cuesIn(v))) : []);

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
    expect(gameFaults('x', { parts: [{ kind: 'above', men: 2, high: 2 }] })).toEqual(['x: three men or more: the last two stand back to back', 'x: the beams have to be over their heads']);
    expect(gameFaults('x', { parts: [{ kind: 'find', spots: [{ right: true }] }] })).toEqual(['x: all of them are right, so there is nothing to find']);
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
    const moved = sides.map((q) => (q.id === 'dead-on-paper' ? { ...q, level: sides.find((x) => x.id === 'put-out-that-light')!.level } : q));
    expect(alike(moved)).toContain('dead-on-paper and put-out-that-light both play as "unseen"');
    expect(alike([{ id: 'plain', level: 2, steps: [{ id: 'a', goal: { do: 'beat', foes: 'x' } }] }])).toEqual(['plain: nothing says how it plays']);
  });
});

describe('each of them, played on bare ground', () => {
  for (const [name, e] of Object.entries(GAMES)) e.parts.forEach((part, i) => it(`${name}${e.parts.length > 1 ? ` ${i + 1}` : ''} (${part.kind}) can be done by somebody who has understood it`, async () => {
    const own = sides.find((q) => q.steps.some((x) => nameOf(q.id, x) === name))!.level, game = make(part, rng(name)), s = await stand(game, own), took = s.run(200);
    expect(game.over, `after ${took.toFixed(0)} s and ${game.tries} tries`).toBe(true);
    expect(game.show().men.every((m) => Number.isFinite(m.at.x + m.at.y + m.at.z + m.facing))).toBe(true);
  }, 60_000));
  it('and hardly any of them is done by doing nothing', async () => {
    const idle: string[] = [];
    for (const [name, e] of Object.entries(GAMES)) { const game = make(e.parts[0], rng(name)), s = await stand(game, 6); s.run(70, false); if (game.over) idle.push(name); }
    // (one only has to sit and hear that one out. At the door he would fall)
    expect(idle.sort()).toEqual(['whos-on-the-stairs-listening']);
  }, 120_000);
  it('lesson: on a small deck he is taught as well, and never lies nearer to its railing than 1.5 m', async () => {
    const name = 'jun-moves-too-soon', room = 3.7, game = make({ ...GAMES[name]!.parts[0]!, room }, rng(name)), s = await stand(game, 6); let far = 0;
    for (let i = 0; i < 90 && !game.over; i++) { s.run(1); const { x, z } = game.show().men[0]!.at; far = Math.max(far, Math.abs(x), Math.abs(z)); }
    expect(game.over).toBe(true); expect(far).toBeGreaterThan(1); expect(far).toBeLessThanOrEqual(room - 1.5 + 1e-6);
  }, 60_000);
  it('unseen: a man may be put out of it by name, and lies down or stays standing without his lamp', () => {
    const name = 'put-out-that-light/lamps', cues: string[] = [], w = { dt: 1 / 60, him: { x: 0, y: 0, z: 60 }, cue: (n: string) => cues.push(n), sound() {}, put() {}, hands: { held: () => false, hit: () => false } } as unknown as World;
    for (const stays of [undefined, true] as const) {
      const game = make({ ...GAMES[name]!.parts[0]!, ...(stays && { stays }) }, rng(name)) as Unseen; cues.length = 0; game.blind('guard 1'); game.blind('nobody'); game.tick(w);
      const [a, b, c] = game.show().men; expect([a!.lie, b!.lie, c!.lie]).toEqual([0, stays ? 0 : 1, 0]); expect([!!a!.lamp, !!b!.lamp, b!.ahead]).toEqual([true, false, 0]); expect(cues).toEqual(['first-lamp-out']);
      const at = { ...b!.at }; for (let i = 0; i < 60; i++) game.tick(w); expect(game.show().men[1]!.at).toEqual(at); expect(game.over).toBe(false);
      game.blind('guard 0'); game.blind('guard 2'); game.tick(w); expect([game.over, cues.length]).toEqual([true, 1]);
    }
  });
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
  it('on narrow ground the men come out of a narrow way, and he can still do it behind a short row', async () => {
    const part = { ...GAMES['three-swings'].parts[0], row: 4.6, abreast: 2 }, game = make(part, rng(1)), s = await stand(game, 10), wide: number[] = [];
    for (let i = 0; i < 400 && !game.over; i++) { s.run(0.5); for (const m of game.show().men) if (m.at.z < -8.5) wide.push(Math.abs(m.at.x)); }
    expect(game.over).toBe(true); expect(Math.max(...wide)).toBeLessThan(1); const men = game.show().men.slice(1); expect(men.map((m) => [m.id, m.lie])).toEqual([0, 1, 2, 3].map((i) => [`man ${i}`, 1])); for (const [i, m] of men.entries()) for (const o of men.slice(i + 1)) expect(Math.hypot(m.at.x - o.at.x, m.at.z - o.at.z)).toBeGreaterThan(0.6); expect(gameFaults('x', { parts: [{ ...part, row: 4 }] })).toHaveLength(2);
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
  it('three noises on the climb, and the story keeps that he was heard; then they do not wait', async () => {
    const climb = make(GAMES['the-goddess-wants-duck/climb'].parts[0], rng(1)), s = await stand(climb, 5), at: number[] = [];
    // (he runs up and down, on the bad boards too)
    for (let i = 0; i < 1800 && !climb.over; i++) { const n = climb.tries; s.playing.tick({ held: (x) => x === 'sprint', hit: () => false }); s.fight.tick(s.playing.controls({ ...still, move: { x: 0, y: i % 240 < 120 ? 1 : -1 } }), { yaw: 0, pitch: 0 }); if (climb.tries > n) at.push(i); }
    expect(at).toHaveLength(3); expect(climb.mark).toEqual({ id: 'noise', option: 'heard' }); expect(s.told.cues).toEqual(['first-noise']);
    const here = async (chose: Record<string, string>) => { const x = await stand(make(GAMES['the-goddess-wants-duck/fight'].parts[0], rng(1)), 5, 3, chose); x.run(2, false); return x.fight.foes.length; };
    expect([await here({}), await here({ noise: 'heard' })]).toEqual([0, 2]);
  });
  it('the net is lost when nobody stops the knife, and seven men come for it', async () => {
    const part = GAMES['the-goddess-wants-duck/fight'].parts[0] as unknown as { waves: string[][] };
    expect(part.waves.flat().length + 1).toBe(7);
    const game = make({ ...GAMES['the-goddess-wants-duck/fight'].parts[0], waves: [[], []] }, rng(1)), s = await stand(game, 5); s.run(60, false);
    expect(game.tries).toBeGreaterThan(0); expect(game.over).toBe(false); expect(s.told.cues.filter((c) => c === 'a-corner-is-cut').length).toBeGreaterThan(3);
  });
  it('from above: whoever walks on while they look up is seen, and whoever falls off is put back up', async () => {
    const game = make(GAMES['one-lamp-at-a-time'].parts[0], rng(1)), s = await stand(game, 14); s.fight.hero.teleport({ x: 0, y: 0, z: 0 }); s.run(0.5, false);
    expect(game.tries).toBe(1); expect(s.fight.hero.pos.y).toBeGreaterThan(2.5); expect(s.told.sounds).not.toContain('whistle');
    // the first lamp goes out, and he paces up and down over the next man
    for (let t = 0; t < 60 && !s.told.cues.includes('first-lamp-gone'); t += M.tick) s.run(M.tick);
    for (let i = 0; i < 200; i++) { s.playing.tick({ held: () => false, hit: () => false }); s.fight.tick(s.playing.controls({ ...still, move: { x: 0, y: i % 60 < 30 ? 1 : -1 } }), { yaw: 0, pitch: 0 }); }
    expect(s.told.sounds).toContain('whistle'); expect(game.tries).toBe(2);
  });
  it('a door is kicked down only by somebody near it, and not twice in a breath', async () => {
    const game = make(GAMES['seven-doors/stair'].parts[0], rng(1)), s = await stand(game, 2); s.run(1.5, false);
    const press = () => { s.playing.tick({ held: () => true, hit: () => true }); s.fight.tick(still, { yaw: 0, pitch: 0 }); s.playing.tick({ held: () => false, hit: () => false }); s.fight.tick(still, { yaw: 0, pitch: 0 }); };
    press(); expect(s.told.sounds).not.toContain('bang');
    const f = s.fight.foes[0]; s.fight.hero.teleport({ x: f.pos.x, y: f.pos.y, z: f.pos.z + 1.4 }); for (let i = 0; i < 8; i++) press();
    expect(s.told.sounds.filter((x) => x === 'bang')).toHaveLength(1);
  });
});
