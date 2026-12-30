import { expect, it, vi } from 'vitest';
import { Group, type Mesh } from 'three/webgpu';
import { indoors } from '../../src/districts/west-market/indoors';
import { dryingLine } from '../../src/zone/rooms/shell';
import { Darkroom } from '../../src/zone/rooms/darkroom';

const { pegs } = dryingLine(indoors.find(c => c.id === 'darkroom')!)!;
const pictures = Array.from({length:12},(_,i) => ({ id: 'p' + i, blob: new Blob([String(i)]) }));
function stage() {
  const wall = new Group(), close = vi.fn(), drawImage = vi.fn(), paper = new Group();
  const canvas = vi.fn(() => ({
    getContext: () => ({ fillRect() {}, drawImage, fillText() {} })
  }) as unknown as HTMLCanvasElement);
  const decode = vi.fn(async (blob: Blob) => {
    if (blob === pictures[3].blob) throw Error('truncated');
    const tall = blob === pictures[0].blob;
    return {width:tall ? 360 : 960, height:tall ? 780 : 600, close} as unknown as ImageBitmap;
  });
  let roll = pictures.slice();
  const room = new Darkroom(wall, pegs, () => Promise.resolve(roll), { canvas, decode });
  return { wall, close, drawImage, canvas, decode, paper, room, replace: (p: typeof pictures) => { roll = p; } };
}

it('keeps the keeper’s original door pictures until a readable local photograph exists', async () => {
  const {wall, paper, room, replace, canvas} = stage();
  replace([]);
  await room.refresh();
  room.draw({ paper, exposure: .62 });
  expect(wall.children).toHaveLength(0);
  expect(paper.children).toHaveLength(0);
  expect(canvas).not.toHaveBeenCalled();
  replace([pictures[3]]);
  await room.refresh();
  room.draw({ paper, exposure: .62 });
  expect(wall.children).toHaveLength(0);
  expect(paper.children).toHaveLength(0);
});

it('decodes each negative once, keeps both orientations and develops the newest on the moving sheet', async () => {
  const {wall, paper, room, close, drawImage, canvas, decode} = stage();
  await room.refresh();
  room.draw({ paper, exposure: .62 });
  expect(decode).toHaveBeenCalledTimes(12);
  expect(close).toHaveBeenCalledTimes(11);
  expect(drawImage).toHaveBeenCalledTimes(12);
  for (const [photo,x,y,w,h] of drawImage.mock.calls) {
    expect(w/h).toBeCloseTo(photo.width / photo.height, 5);
    expect(x).toBeGreaterThan(0);
    expect(y).toBeGreaterThan(0);
    expect(x+w).toBeLessThan(canvas.mock.results[0].value.width);
    expect(y+h).toBeLessThan(canvas.mock.results[0].value.height);
  }
  expect(drawImage.mock.calls[0][0]).toBe(drawImage.mock.calls[1][0]);
  expect(wall.children).toHaveLength(1);
  const line = wall.children[0] as Mesh, tray = paper.children[0] as Mesh;
  expect(line.geometry.index?.count).toBe(11*6);
  expect(tray.geometry.index?.count).toBe(6);
  expect(line.material).toBe(tray.material);
  const next = new Group();
  room.draw({paper: next, exposure: .91});
  expect(next.children[0]).toBe(tray);
  expect(paper.children).toHaveLength(0);
  const released = vi.spyOn(line.geometry,'dispose');
  room.stop();
  expect(released).toHaveBeenCalledOnce();
  expect(wall.children).toHaveLength(0);
  expect(next.children).toHaveLength(0);
});

it('replaces the roll in place on review, releases removed pictures and ignores a late decode after exit', async () => {
  const {wall, paper, room, close, replace, canvas, decode} = stage();
  replace(pictures.slice(0,2));
  await room.refresh();
  await room.refresh();
  expect(decode).toHaveBeenCalledTimes(2);
  replace([pictures[1]]);
  await room.refresh();
  expect(wall.children).toHaveLength(1);
  expect((wall.children[0] as Mesh).geometry.index?.count).toBe(6);
  replace([]);
  await room.refresh();
  room.draw({paper, exposure: .72});
  expect(wall.children).toHaveLength(0);
  expect(paper.children).toHaveLength(0);
  replace(pictures);
  decode.mockImplementationOnce(async () => {
    room.stop();
    return {width: 600, height:400, close} as unknown as ImageBitmap;
  });
  await room.refresh();
  expect(close).toHaveBeenCalledTimes(4);
  expect(wall.children).toHaveLength(0);
  expect(canvas.mock.results.every(r => r.value.width <= 1)).toBe(true);
});
