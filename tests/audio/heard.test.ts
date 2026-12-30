// Nobody draws him in a fight (HeroBody) without his sounds and does not notice (row S8): every page's source is read. Whoever has
// none stands here with the reason; so does whoever still runs his steps by hand. Take a page off the list when it has moved.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HisSounds, type Heard } from '../../src/audio/his-sounds';

/** who has no HisSounds, and why. A page goes by its folder */
const SILENT: Record<string, string> = {};
/** who runs his steps by hand until it has moved */
const BY_HAND: string[] = [];
const sources = ['src', 'pages'].flatMap((d) => (readdirSync(d, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts')).map((f) => `${d}/${f}`)).map((f) => ({ f: f.replace(/^(pages\/\w+)\/page\.ts$/, '$1'), text: readFileSync(f, 'utf8') }));

describe('him, heard', () => {
  it('on every page that draws him in a fight, or it is written here why not', () => {
    const makers = sources.filter((s) => /new HeroBody\(/.test(s.text)), without = makers.filter((s) => !/HisSounds/.test(s.text)).map((s) => s.f);
    // The single game must actually construct and advance its sound, even
    // after the last separate fight test page has gone.
    const game = makers.find(s => s.f === 'pages/one/game.ts');
    expect(game?.text).toMatch(/this\.sounds\s*=\s*new HisSounds\(this\.hero,\s*told\.audio/);
    expect(game?.text).toMatch(/this\.sounds\.update\(/);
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
