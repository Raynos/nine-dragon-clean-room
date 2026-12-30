import { describe, expect, it } from 'vitest';
import { Album, EXPOSURES, type Photograph } from '../../src/photos/album';

const frame = (taken: number): Photograph => ({
  id: 'gate-' + taken, taken, place: 'Dragon Gate Square',
  width: 1440, height: 900, blob: new Blob(['frame ' + taken], { type: 'image/jpeg' }),
});

describe('City photographs', () => {
  it('keeps the latest exposures first even if one picture takes longer to develop', async () => {
    const album = new Album(null);
    await Promise.all([31,29,33,32,30].map(i => album.keep(frame(i))));
    expect((await album.read()).map(p => p.taken)).toEqual([33,32,31,30,29]);
  });
  it('a full roll never silently replaces a picture', async () => {
    const album = new Album(null);
    const answers = await Promise.all(Array.from({ length: EXPOSURES + 1 }, (_, i) => album.keep(frame(i))));
    expect(answers.filter(x => x === 'full')).toHaveLength(1);
    expect(await album.read()).toHaveLength(12);
    await album.remove('gate-4');
    expect(await album.keep(frame(77))).toBe('session');
    expect((await album.read()).map(p => p.taken)).toEqual([77,11,10,9,8,7,6,5,3,2,1,0]);
  });
  it('keeps new pictures available to download in a tab that has run out of disk space', async () => {
    const old = frame(1);
    const album = new Album({
      async all() { return [old]; },
      async insert() { throw new Error('QuotaExceededError'); },
      async remove() { throw new Error('Offline'); },
    });
    expect(await album.keep(frame(2))).toBe('session');
    expect((await album.read()).map(p => p.taken)).toEqual([2,1]);
    await expect(album.remove(old.id)).rejects.toThrow('Offline');
    await album.remove('gate-2');
    expect(await album.read()).toEqual([old]);
  });
});
