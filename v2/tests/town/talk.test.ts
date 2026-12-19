// What the street says, with nobody to hear it but the test.
import { describe, expect, it } from 'vitest';
import { Shelf } from '../../src/audio/voices/shelf';
import { Teller } from '../../src/audio/voices/teller';
import { written } from '../../src/scene/subtitles';
import type { Doing, Live } from '../../src/town/crowd';
import { STREET_LINES, TALK, type StreetLineId, type StreetVoiceId } from '../../src/town/lines';
import type { Role } from '../../src/town/plan';
import { StreetTalk, type Street } from '../../src/town/talk';

const DT = 1 / 60, hero = { x: 0, y: 0, z: 0 };
const gone = async () => { throw new Error('404'); };
function person(voice: StreetVoiceId, role: Role, x: number, doing: Doing = 'stand'): Live {
  return { who: { id: `dragon-gate-square/${role}-${voice}`, role, voice, seed: 1, pace: 1, stops: [], walks: [] }, pos: { x, y: 0, z: 0 }, vel: { ...hero }, facing: 0, doing, look: null, far: Math.abs(x), idle: doing !== 'walk', act: null, job: null };
}
async function listen(all: Live[], secs: number, over: Partial<Street> = {}, t = new StreetTalk(new Teller(new Shelf({ clip: gone, track: gone }, gone))), each?: (s: number) => void) {
  const said: { id: StreetLineId; by: Live | null; at: number }[] = [], w: Street = { hero, rain: 0, done: () => false, hush: false, ...over };
  let n = 0;
  for (let s = 0; s < secs; s += DT) {
    each?.(s);
    t.tick(DT, all, w);
    const now = t.said(hero)[0];
    if (now && now.id !== `street/${n}`) { n = Number(now.id.split('/')[1]); said.push({ id: now.s.id as StreetLineId, by: t.speaker, at: s }); }
    if (Math.round(s / DT) % 30 === 0) await Promise.resolve();
  }
  return { said, t };
}
const circle = () => [person('granny', 'sitter', 4), person('tiles', 'sitter', 5), person('shop', 'sitter', 6)];

describe('what the street says', () => {
  it('people who are together talk in turn, each line by its own voice', async () => {
    const { said } = await listen(circle(), 120);
    expect(said.length).toBeGreaterThan(3);
    for (const s of said) expect(s.by?.who.voice, s.id).toBe(STREET_LINES[s.id].who);
    const i = said.findIndex((s) => s.id === 'granny.cup');
    if (i >= 0) expect(said[i + 1].id).toBe('tiles.paper');
  });
  it('gossip follows the quests: nothing before its time, nothing that is over', async () => {
    const all = [...circle(), person('porter', 'sitter', 7)], gated = (ids: StreetLineId[]) => TALK.filter((t) => t.say.some((id) => ids.includes(id)));
    const before = (await listen(all, 400)).said.map((s) => s.id);
    expect(gated(before).filter((t) => t.after)).toEqual([]);
    const after = (await listen(all, 400, { done: (q) => ['every-lantern-leans', 'the-nineteenth-step', 'rats-go-up'].includes(q) })).said.map((s) => s.id);
    expect(after).toContain('porter.rats');
    expect(after).not.toContain('shop.lanterns');
    expect(after).not.toContain('granny.cup');
  });
  it('the same thing is not said again for minutes', async () => {
    const { said } = await listen(circle(), 190), ids = said.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('nothing while the story speaks, and it stops when the story begins', async () => {
    expect((await listen(circle(), 60, { hush: true })).said).toEqual([]);
    const { t } = await listen(circle(), 60);
    await listen(circle(), DT, { hush: true }, t);
    expect(t.said(hero)).toEqual([]);
    expect(t.speaker).toBeNull();
  });
  it('something falls: somebody says so within two seconds, over the gossip', async () => {
    const { t } = await listen(circle(), 5), { said } = await listen(circle(), 2, {}, t, (s) => { if (s === 0) t.tell('falling'); });
    expect(said.map((s) => s.id).some((id) => id === 'shop.falling' || id === 'granny.heads')).toBe(true);
  });
  it('who waves from a rail calls down at once, in the quiet between two things; and only they do', async () => {
    const up = person('granny', 'watcher', 12), all = [...circle(), up], { said } = await listen(all, 12, {}, undefined, (s) => { (up as { job: string | null }).job = s > 0.5 && s < 3.7 ? 'wave' : null; });
    expect(said[0]).toMatchObject({ id: 'granny.thin', by: up }); expect(said[0].at).toBeLessThan(2.6);
    const on = person('granny', 'stroller', 12); (on as { job: string | null }).job = 'wave';
    expect((await listen([on], 2.5)).said).toEqual([]);
  });
  it('nobody complains of the rain in the sun', async () => { expect((await listen(circle(), 400)).said.map((s) => s.id)).not.toContain('granny.quilt'); });
  it('nobody near, nobody talks; and from across the street it is not written', async () => {
    expect((await listen(circle().map((a) => ({ ...a, far: 30 })), 60)).said).toEqual([]);
    const call = person('bun', 'vendor', 12), { t } = await listen([call], 5);
    const now = t.said(hero);
    expect(now).toHaveLength(1);
    expect(written(now)).toEqual([]);
  });
});
