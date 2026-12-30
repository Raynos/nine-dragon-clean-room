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
  it('keeps the paper with the right negative, even on a full roll with no disk', async () => {
    const album = new Album(null);
    const photo = { ...frame(1), subject:'swallows' as const };
    await album.keep(photo);
    for (let i = 2; i <= EXPOSURES; i++) await album.keep(frame(i));
    const version = album.revision;
    expect(await album.present(photo.id)).toBeNull();
    expect(await album.wash('gate-2', .72)).toBeNull();
    expect(await album.wash(photo.id, NaN)).toBeNull();
    expect(album.revision).toBe(version);
    expect((await album.wash(photo.id,.28))?.paper).toEqual({ exposure:.28, lifted:expect.any(Number) });
    // The photographer tries a second time, then hands over this print exactly once.
    const [better,hung,again] = await Promise.all([
      album.wash(photo.id,.68), album.present(photo.id), album.present(photo.id),
    ]);
    expect(better?.paper?.exposure).toBe(.68);
    expect(hung?.paper?.given).toBeGreaterThan(0);
    expect(hung?.blob).toBe(photo.blob);
    expect(again).toBeNull();
    expect(await album.wash(photo.id,.9)).toBeNull();
    expect(album.revision).toBe(version+3);
    const roll = await album.read();
    expect(roll).toHaveLength(EXPOSURES);
    expect(roll.at(-1)).toBe(hung);
    await album.remove(photo.id);
    expect(album.revision).toBe(version+4);
    expect(await album.wash(photo.id,.63)).toBeNull();
    expect(await album.present(photo.id)).toBeNull();
  });
  it('does not use a stale tab to restore a deleted negative', async () => {
    let disk: Photograph | undefined = { ...frame(4), subject:'swallows' };
    const album = new Album({
      async all() { return disk ? [disk] : []; },
      async insert() { return false; },
      async remove() { disk = undefined; },
      async change(_, edit) {
        if (!disk) return null;
        const next = edit(disk);
        if (next) disk = next;
        return next;
      },
    });
    await album.read();
    expect(await album.wash('gate-4',.69)).toBe(disk);
    disk = undefined;
    expect(await album.present('gate-4')).toBeNull();
    expect(await album.read()).toEqual([]);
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
      async change() { throw new Error('Offline'); },
    });
    expect(await album.keep(frame(2))).toBe('session');
    expect((await album.read()).map(p => p.taken)).toEqual([2,1]);
    await expect(album.remove(old.id)).rejects.toThrow('Offline');
    await album.remove('gate-2');
    expect(await album.read()).toEqual([old]);
  });
});
