import { expect, it, vi } from 'vitest';
import { Group, type Mesh } from 'three/webgpu';
import { indoors } from '../../src/districts/west-market/indoors';
import { into } from '../../src/zone/rooms/card';
import { Album } from '../../src/photos/album';
import { onLine } from '../../src/zone/rooms/line';
import { dryingLine } from '../../src/zone/rooms/shell';
import { Darkroom } from '../../src/zone/rooms/darkroom';

const card = indoors.find(c => c.id === 'darkroom')!;
const { pegs } = dryingLine(card)!;
const pictures = Array.from({length:12},(_,i) => ({ id: 'p' + i, blob: new Blob([String(i)]) }));

it('offers a finger exit on a single drying print and lets the player walk away on idle', () => {
  let tap = false;
  const read = () => onLine(card,pegs.slice(0,1),{
    device: 'touch', move: { x: 0, y: 0 }, consume: () => tap,
  }, () => 390/844);
  const p = read();
  expect(p.tick(.23)).toBe('on');
  expect(p.prompt).toMatchObject({ press: 'interact', text: 'Step back' });
  tap = true;
  expect(p.tick(.01)).toBe('done');
  p.stop();
  tap = false;
  const unattended = read();
  expect(unattended.tick(18.01)).toBe('done');
  unattended.stop();
});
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

it('uses the negative chosen on the line and never changes the tray on a skip', async () => {
  const {room, replace, decode} = stage();
  replace([pictures[0], pictures[3], pictures[1]]); // the middle negative is damaged
  await room.refresh();
  expect(room.negative?.id).toBe('p0');
  let tapped = false;
  const move = {x:0,y:0};
  const choose = () => room.look(card,{
    device: 'touch', move, consume: () => tapped,
  }, () => .46)!;
  const first = choose();
  first.tick(.26);
  move.x = Math.sign(pegs[1].x - pegs[0].x);
  first.tick(.02);
  move.x = 0;
  first.tick(.36);
  expect(first.prompt?.text).toBe('Use in tray');
  tapped = true;
  expect(first.tick(.01)).toBe('done');
  first.stop();
  await room.refresh();
  expect(room.negative?.id).toBe('p1');
  expect(decode.mock.calls.slice(-3)[0][0]).toBe(pictures[1].blob);
  tapped = false;
  const second = choose();
  expect(into(card,second.lens!(0)!.eye).x).toBeCloseTo(pegs[1].x);
  move.x = Math.sign(pegs[0].x - pegs[1].x);
  second.tick(.39);
  second.skip!();
  tapped = true;
  second.tick(.01);
  second.stop();
  await room.refresh();
  expect(room.negative?.id).toBe('p1');
  replace([pictures[3],pictures[0]]);
  await room.refresh();
  expect(room.negative?.id).toBe('p0');
  room.stop();
  expect(room.negative).toBeUndefined();
});

it('carries the real tray density to the seller only for a fully lifted, readable pair', async () => {
  const { room, replace, paper } = stage();
  const store = new Album(null);
  const negative = { id:'two', taken:17, place:'Dragon Gate Square', subject:'swallows' as const,
    width:300,height:200,blob:new Blob(['two birds'], {type:'image/jpeg'}) };
  await store.keep(negative);
  const lift = {paper, exposure:.69, lift:1};
  await room.refresh();
  expect(room.finish(lift,store)).toBeNull();
  replace([pictures[3],negative]);
  await room.refresh();
  expect(room.finish({...lift,lift:.97},store)).toBeNull();
  expect(room.finish({...lift,paper:null},store)).toBeNull();
  expect((await store.read())[0].paper).toBeUndefined();
  expect(await room.finish(lift,store)).toMatch(/kite seller/i);
  expect((await store.read())[0].paper?.exposure).toBe(.69);
  await store.remove(negative.id);
  expect(await room.finish(lift,store)).not.toMatch(/kite seller/i);
  room.stop();
  expect(room.finish(lift,store)).toBeNull();
});

it('reads the actual clips from the newest out, without framing damaged negatives', async () => {
  const { room, replace } = stage(), move = { x: 0, y: 0 };
  let press = false;
  const input = { device: 'desktop' as const, move, consume() { const was = press; press = false; return was; } };
  const look = () => room.look(card, input, () => 390/844);
  expect(look()).toBeNull();
  replace(pictures.slice(0,4)); // one unreadable
  await room.refresh();
  const p = look()!;
  const here = () => into(card,p.lens!(1/60)!.eye);
  expect(here().x).toBeCloseTo(pegs[0]!.x);
  expect(p.lens!(0)!.hero).toBe(false);
  expect(p.lens!(0)!.fov).toBeLessThan(80);
  press = true;
  expect(p.tick(.01)).toBe('on');
  move.x = -1;
  p.tick(.1);
  expect(here().x).toBeLessThan(pegs[0]!.x);
  expect(here().x).toBeGreaterThan(pegs[2]!.x);
  for (let n = 0; n < 75; n++) p.tick(1/60);
  expect(here().x).toBeCloseTo(pegs[2]!.x);
  move.x = 1;
  for (let n = 0; n < 75; n++) p.tick(1/60);
  expect(here().x).toBeCloseTo(pegs[1]!.x);
  press = true;
  expect(p.tick(.01)).toBe('done');
  p.stop();
  const still = onLine(card,pegs,input,() => 16/9,true);
  still.tick(.01);
  expect(into(card,still.lens!(0)!.eye).x).toBeCloseTo(pegs[1]!.x);
  still.skip!();
  expect(still.tick(.01)).toBe('done');
  still.stop();
  room.stop();
  expect(look()).toBeNull();
});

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
  expect(tray.geometry.index?.count).toBe(24*12*6);
  const picture = tray.geometry.getAttribute('position');
  expect(picture.getX(12) - picture.getX(0)).toBeCloseTo(.10);
  expect(picture.getZ(0) - picture.getZ(picture.count-1)).toBeCloseTo(.188);
  expect(drawImage.mock.calls[1][4]).toBeGreaterThan(510);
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
