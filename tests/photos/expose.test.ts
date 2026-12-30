import { expect, it } from 'vitest';
import { Album } from '../../src/photos/album';
import { CameraBack, filename, inscription } from '../../src/photos/expose';

it('tracks the journey on a swallow negative only', () => {
  expect(inscription({})).toBe('');
  expect(inscription({subject:'swallows'})).toContain('West Market');
  expect(inscription({subject:'swallows',paper:{exposure:.61}})).toContain('kite seller');
  expect(inscription({subject:'swallows',paper:{exposure:.61,given:371}})).toContain('Given');
});

const jpg = (value: string) => new Blob([value], { type:'image/jpeg' });

it('requests the current renderer frame immediately and records the size before a resize', async () => {
  let develop: BlobCallback | undefined;
  const reel = new Album(null), back = new CameraBack(reel);
  const canvas = { width:1440, height:900, toBlob(done: BlobCallback, type?: string, quality?: number) {
    expect(type).toBe('image/jpeg');
    expect(quality).toBeGreaterThan(.9);
    develop = done;
  } };
  const result = back.expose(canvas,'Dragon Gate Square');
  expect(develop).toBeDefined();
  canvas.width = 500;
  develop!(jpg('Before'));
  expect((await result)?.status).toBe('session');
  const [p] = await reel.read();
  expect(p).toMatchObject({ width:1440,height:900,place:'Dragon Gate Square' });
  expect(await p.blob.text()).toBe('Before');
  expect(filename(p)).toMatch(/^nine-dragon-dragon-gate-square-.*\.jpg$/);
});

it('bounds simultaneous encodes, lets the contact sheet wait, and recovers from an empty or blocked frame', async () => {
  const back = new CameraBack(new Album(null)), develop: BlobCallback[] = [];
  const canvas = { width:300, height:500, toBlob: (f: BlobCallback) => { develop.push(f); } };
  const first = back.expose(canvas,'Temple'), second = back.expose(canvas,'Temple');
  expect(back.expose(canvas,'Temple')).toBeNull();
  const rows = back.roll();
  develop[1](jpg('second'));
  develop[0](null);
  expect((await first)?.status).toBe('failed');
  expect((await second)?.status).toBe('session');
  expect(await rows).toHaveLength(1);
  expect((await back.expose({ ...canvas,toBlob() { throw new Error('security'); } },'Temple'))?.status).toBe('failed');
  const last = back.expose(canvas,'West Market');
  develop[2](jpg('third'));
  await last;
  expect(await back.roll()).toHaveLength(2);
});
