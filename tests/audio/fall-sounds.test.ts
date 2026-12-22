// A falling building is heard as a few crashes with rubble after them, not as every piece of it.
import { describe, expect, it } from 'vitest';
import { FallSounds } from '../../src/audio/fall-sounds';
import type { PlayOpts, SfxId } from '../../src/audio/types';

const DT = 1 / 60, HERE = { x: 0, y: 0, z: 0 };
function site() { const heard: { id: SfxId; o?: PlayOpts }[] = [], fall = new FallSounds({ play: (id, o) => { heard.push({ id, o }); } }); return { heard, fall, of: (...ids: SfxId[]) => heard.filter((h) => ids.includes(h.id)) }; }

describe('the sound of a fall', () => {
  it('plays the three heaviest of forty pieces', () => {
    const { fall, of } = site();
    for (let i = 0; i < 40; i++) fall.land({ x: i, y: 0, z: 0 }, 100 * (i + 1), 8);
    fall.tick(DT);
    expect(of('block_fall', 'wall_fall').map((h) => h.o!.pos!.x)).toEqual([39, 38, 37]);
  });
  it('is louder and deeper the heavier the block', () => {
    const one = (kg: number): PlayOpts => { const { fall, of } = site(); fall.land(HERE, kg, 12); fall.tick(DT); return of('block_fall', 'wall_fall')[0].o!; };
    const small = one(200), big = one(40_000);
    expect(big.volume!).toBeGreaterThan(small.volume! * 2); expect(big.pitch!).toBeLessThan(small.pitch!);
  });
  it('starts the long crash once a second at most, however much comes down', () => {
    const { fall, of } = site();
    for (let i = 0; i < 180; i++) { fall.land(HERE, 40_000, 14); fall.tick(DT); }
    expect(of('wall_fall').length).toBeLessThanOrEqual(3); expect(of('block_fall').length).toBeGreaterThan(10);
  });
  it('plays a building coming down as some six blocks a second, not every one of them', () => {
    const { fall, of } = site(); let n = 7;
    for (let i = 0; i < 720; i++) { for (let k = 0; k < 6; k++) { n = (n * 16807) % 2147483647; fall.land(HERE, 100 + (n % 9000), 4 + (n % 11)); } fall.tick(DT); }
    expect(of('block_fall', 'wall_fall').length / 12).toBeLessThan(7); expect(of('block_fall', 'wall_fall').length / 12).toBeGreaterThan(2);
  });
  it('says nothing of a pebble', () => { const { fall, heard } = site(); fall.land(HERE, 2, 9); fall.tick(DT); expect(heard).toEqual([]); });
  it('groans once for one place, and cracks before it goes', () => {
    const { fall, of } = site();
    for (let i = 0; i < 12; i++) fall.warn({ x: i * 0.3, y: 3, z: 0 }, 0.8);
    expect(of('groan').length).toBe(1); expect(of('wall_crack')[0].o!.delay!).toBeLessThan(0.8);
    fall.warn({ x: 30, y: 3, z: 0 }, 0.8); expect(of('groan').length).toBe(2);
  });
  it('lets four posts be counted, one beside the other and 0.4 s apart', () => {
    const { fall, of } = site();
    for (let i = 0; i < 4; i++) { fall.snap({ x: i * 3.7, y: 3, z: 0 }, 0.45); for (let k = 0; k < 24; k++) fall.tick(DT); }
    expect(of('steel_snap').map((h) => h.o!.pos!.x)).toEqual([0, 3.7, 7.4, 3.7 * 3]); expect(of('groan', 'wall_crack', 'blast')).toEqual([]);
  });
  it('lets the rubble run out within ten seconds', () => {
    const { fall, of } = site();
    fall.land(HERE, 30_000, 14); for (let i = 0; i < 600; i++) fall.tick(DT);
    const n = of('rubble').length; expect(n).toBeGreaterThan(5);
    for (let i = 0; i < 600; i++) fall.tick(DT); expect(of('rubble').length).toBe(n);
  });
});
