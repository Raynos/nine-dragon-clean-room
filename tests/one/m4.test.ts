// Madam Rain (src/one/m4/rain.ts) for hands that fight as an ordinary player does, and for hands that know only one button. The mission round her: the-show.test.ts, and by keys
// tools/walks/the-show.mjs.
import { describe, expect, it } from 'vitest';
import { Bare, meets, rains } from './m4-bare';
import { masher, ordinary } from './m4-player';

describe('Madam Rain', () => {
  it('is beaten by an ordinary player in about a minute, most of them the first time', async () => {
    const all = []; for (let s = 1; s <= 8; s++) all.push(await rains(ordinary(), s)); console.log('ordinary', JSON.stringify(all)); const won = all.filter((a) => a.won).map((a) => a.t).sort((a, b) => a - b);
    expect(won.length).toBeGreaterThanOrEqual(6); expect(won[won.length >> 1]).toBeGreaterThan(45); expect(won[won.length >> 1]).toBeLessThan(100);
  }, 200_000);
  it('is not beaten by one button, pressed over and over', async () => { const all = []; for (let s = 1; s <= 3; s++) all.push(await rains(masher, s, 120)); console.log('masher', JSON.stringify(all)); expect(all.filter((a) => a.won)).toEqual([]); }, 200_000);
  it('says what it counts, and keeps saying how, till a blow stopped in the dark counts', async () => {
    const g = await Bare.hall(), p = await meets(g), r = p.rain!()!, does = g.fight.moves as unknown as { did(id: string, foe: unknown): void }; r.f.hp = Math.round(r.f.maxHp * 0.35); g.tick(p); p.tick(1 / 60); g.tick(p); p.tick(1 / 60);
    expect(r.stage).toBe(2); expect(r.dark).toBe(false); expect(p.count).toBe('Stopped in the dark 0 of 3'); expect(p.prompt?.text).toBe('Hold it, and listen');
    does.did('listen', r.f); expect(r.listens).toBe(0); expect(p.prompt?.text, 'one stopped under the lamps').toBe('Hold it, and listen');
    r.dark = true; does.did('listen', r.f); expect(p.count).toBe('Stopped in the dark 1 of 3'); expect(p.prompt).toBeNull();
  }, 60_000);
  it('takes no health off her in the last stage but by a blow he stops in the dark, and she says so', async () => {
    const g = await Bare.hall(), said: string[] = []; g.says = (id?: string) => { said.push(id ?? ''); return () => {}; }; const p = await meets(g), r = p.rain!()!; r.f.hp = Math.round(r.f.maxHp * 0.35); g.tick(p); p.tick(1 / 60); g.tick(p); p.tick(1 / 60); expect(r.stage).toBe(2);
    r.gone = -1; const was = r.f.hp; expect(r.blow({})).toMatchObject({ amount: 0 }); expect(said).toEqual(['m4/hall-fight.again']); r.gone = -1; r.blow({}); expect(said, 'not at every cut').toHaveLength(1); expect(r.f.hp).toBe(was);
    r.dark = true; const does = g.fight.moves as unknown as { did(id: string, foe: unknown): void }; does.did('listen', r.f); expect(r.f.hp).toBeLessThan(was); does.did('listen', r.f); expect(r.beaten).toBe(false); does.did('listen', r.f); expect(r.beaten).toBe(true);
  }, 60_000);
});
