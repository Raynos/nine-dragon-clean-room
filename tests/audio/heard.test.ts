// Nobody draws him in a fight (HeroBody) without his sounds and does not notice (row S8): every page's source is read. Whoever has
// none stands here with the reason; so does whoever still runs his steps by hand. Take a page off the list when it has moved.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HisSounds, type Heard } from '../../src/audio/his-sounds';

/** who has no HisSounds, and why. A page goes by its folder */
const SILENT: Record<string, string> = {
  'pages/home': 'runs his steps by hand; moves in its next commit',
  'pages/water': 'not moved yet',
  'src/duel/main.ts': 'not moved yet',
  'src/yard/play.ts': 'not moved yet',
  'src/kit/bout-page.ts': 'the kit has steps of its own, slower and heavier under a load; to be joined with these',
  'src/moves/page/main.ts': 'has an audio engine of its own; to be joined with these',
  'src/rides/page.ts': 'has an audio engine of its own; to be joined with these',
  'src/rides/six-page.ts': 'has an audio engine of its own; to be joined with these',
  'src/rides/stage.ts': 'has an audio engine of its own; to be joined with these',
};
/** who runs his steps by hand until it has moved */
const BY_HAND = ['pages/arena', 'pages/fall', 'pages/guards', 'pages/home', 'pages/walk'];
const sources = ['src', 'pages'].flatMap((d) => (readdirSync(d, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts')).map((f) => `${d}/${f}`)).map((f) => ({ f: f.replace(/^(pages\/\w+)\/page\.ts$/, '$1'), text: readFileSync(f, 'utf8') }));

describe('him, heard', () => {
  it('on every page that draws him in a fight, or it is written here why not', () => {
    const makers = sources.filter((s) => /new HeroBody\(/.test(s.text)), without = makers.filter((s) => !/HisSounds/.test(s.text)).map((s) => s.f);
    expect(makers.length).toBeGreaterThan(5);
    expect(without.filter((f) => !SILENT[f])).toEqual([]);
  });
  it('and nobody new runs his steps by hand', () => {
    expect(sources.filter((s) => /new BodySounds\(/.test(s.text)).map((s) => s.f).filter((f) => f !== 'src/audio/his-sounds.ts' && !BY_HAND.includes(f))).toEqual([]);
  });
  it('from where the picture is taken, once a frame', () => {
    const ears: number[][] = [], heard: string[] = []; let ran = 0;
    const audio: Heard = { play: (id) => { heard.push(id); }, loop: () => {}, setListener: (p, f) => { ears.push([p.x, p.y, p.z, f.x, f.z]); }, update: () => { ran++; } };
    const his = new HisSounds({ st: 'move', grounded: true, vel: { x: 4, y: 0, z: 0 }, pos: { x: 0, y: 0, z: 0 } }, audio);
    for (let i = 0; i < 60; i++) his.update(1 / 60, { eye: { x: 1, y: 2, z: 3 }, look: { yaw: Math.PI / 2 } });
    expect(ran).toBe(60); expect(heard).toContain('step_stone');
    for (const [i, v] of [1, 2, 3, -1, 0].entries()) expect(ears[59][i]).toBeCloseTo(v, 9);
  });
});
