import { expect, it, vi } from 'vitest';
import { Group } from 'three/webgpu';
import { Album, type Photograph } from '../../src/photos/album';
import { KitePrints } from '../../src/zone/neighbourhood/dragon-gate/kite-prints';

const frame = (id: string, taken = 11): Photograph => ({
  id, taken, width:1440, height:900, place:'Dragon Gate', subject:'swallows',
  blob: new Blob(['*'],{type:'image/jpeg'}),
});
function clip(p: Photograph) {
  const root = new Group();
  root.name = p.id;
  return {root, drawn:true, step:vi.fn(), stop:vi.fn(() => root.removeFromParent())};
}
it('only reads an active stall once per roll change and only offers a lifted pair', async () => {
  const shelf = new Album(null), scene = new Group(), read = vi.spyOn(shelf,'read');
  const prints = new KitePrints(scene,shelf,vi.fn(),async p => clip(p));
  await shelf.keep(frame('a'));
  await prints.step(.01,false);
  expect(read).not.toHaveBeenCalled();
  await prints.step(.01,true);
  await prints.step(.01,true);
  expect(read).toHaveBeenCalledTimes(1);
  expect(prints.waiting).toBeNull();
  await shelf.wash('a',.72);
  await prints.step(.01,true);
  expect(prints.waiting).toBe('a');
  const take = prints.give('a');
  expect(await prints.give('a')).toBe(false);
  expect(await take).toBe(true);
  expect(prints.waiting).toBeNull();
  expect(prints.shown?.id).toBe('a');
  expect(scene.children.map(c => c.name)).toEqual(['a']);
  prints.clear();
  expect(scene.children).toHaveLength(0);
  await prints.step(.01,true);
  expect(scene.children[0].name).toBe('a');
  await shelf.remove('a');
  await prints.step(.01,true);
  expect(scene.children).toHaveLength(0);
  expect(prints.shown).toBeNull();
});

it('chooses the last lift from the line, then swaps the keeper when another is given', async () => {
  const shelf = new Album(null), scene = new Group();
  const prints = new KitePrints(scene,shelf,vi.fn(),async p => clip(p));
  await shelf.keep({...frame('b',30),paper:{exposure:.59,lifted:71}});
  await shelf.keep({...frame('a',22),paper:{exposure:.63,lifted:120}});
  await prints.step(.01,true);
  expect(prints.waiting).toBe('a');
  expect(await prints.give('b')).toBe(false);
  await prints.give('a');
  expect(prints.waiting).toBe('b');
  await prints.give('b');
  expect(scene.children.map(c => c.name)).toEqual(['b']);
  await shelf.remove('b');
  await prints.step(.01,true);
  expect(scene.children.map(c => c.name)).toEqual(['a']);
  prints.clear();
});

it('uses approach time to prepare the next gift once without hanging it or changing the roll', async () => {
  const shelf = new Album(null), scene = new Group();
  await shelf.keep(frame('pair')); await shelf.wash('pair',.71);
  const make = vi.fn(async (p: Photograph) => clip(p)), prepare = vi.fn(async () => {});
  const prints = new KitePrints(scene,shelf,vi.fn(),make,prepare);
  await prints.step(.01,true);
  expect(make).not.toHaveBeenCalled();
  for (let i = 0; i < 8; i++) await prints.step(.1,true);
  expect(prepare).toHaveBeenCalledOnce();
  expect(scene.children).toHaveLength(0);
  expect((await shelf.read())[0].paper?.given).toBeUndefined();
  expect(await prints.give('pair')).toBe(true);
  expect(make).toHaveBeenCalledOnce();
  expect(prepare).toHaveBeenCalledOnce();
  expect(scene.children[0].name).toBe('pair');
  prints.clear();
});

it('releases the old stock on a second wash and on departure during preparation', async () => {
  const shelf = new Album(null), scene = new Group(), stock: ReturnType<typeof clip>[] = [];
  await shelf.keep(frame('pair')); await shelf.wash('pair',.58);
  let finish!: () => void;
  const hold = new Promise<void>(r => { finish = r; });
  const prints = new KitePrints(scene,shelf,vi.fn(),async p => {
    const card = clip(p); stock.push(card);
    return card;
  },async () => hold);
  await prints.step(.01,true); await prints.step(.8,true);
  await shelf.wash('pair',.67);
  await prints.step(.01,true); await prints.step(.8,true);
  expect(stock).toHaveLength(2);
  await prints.step(.01,false);
  finish();
  await vi.waitFor(() => {
    for (const card of stock) expect(card.stop).toHaveBeenCalledOnce();
  });
  expect(scene.children).toHaveLength(0);
  expect(prints.waiting).toBeNull();
});

it('retires an unsubmitted proof even when the view never produces a colour draw', async () => {
  const shelf = new Album(null), scene = new Group();
  await shelf.keep(frame('pair')); await shelf.wash('pair',.71);
  const card = { ...clip(frame('pair')), drawn:false, proof:vi.fn(), unpack:vi.fn() };
  const prints = new KitePrints(scene,shelf,vi.fn(),async () => card);
  await prints.step(.01,true); await prints.step(.4,true);
  await vi.waitFor(() => expect(card.proof).toHaveBeenCalledOnce());
  for (let i = 0; i < 50; i++) await prints.step(.1,true);
  expect(card.unpack).toHaveBeenCalledOnce();
  expect(scene.children).toHaveLength(0);
  expect(prints.waiting).toBe('pair');
  prints.clear();
});

it('retries an unsuccessful preview once when the player gives the print', async () => {
  const shelf = new Album(null), scene = new Group();
  await shelf.keep(frame('pair')); await shelf.wash('pair',.67);
  const warm = vi.fn(async () => {}).mockRejectedValueOnce(new Error('workshop busy'));
  const prints = new KitePrints(scene,shelf,vi.fn(),async p => clip(p),warm);
  await prints.step(.01,true); await prints.step(.8,true);
  expect(await prints.give('pair')).toBe(true);
  expect(warm).toHaveBeenCalledTimes(2);
  expect(scene.children).toHaveLength(1);
  prints.clear();
});

it('waits for both materials to compile before framing the present', async () => {
  const shelf = new Album(null), scene = new Group();
  await shelf.keep(frame('gift'));
  await shelf.wash('gift',.71);
  let finish!: () => void, building!: () => void;
  const start = new Promise<void>(r => { building = r; });
  const shader = new Promise<void>(r => { finish = r; });
  const prints = new KitePrints(scene,shelf,vi.fn(),async p => clip(p),async () => {
    building(); await shader;
  });
  await prints.step(.01,true);
  const accepted = prints.give('gift');
  await Promise.race([start,accepted]);
  expect(prints.shown).toBeNull();
  expect(scene.children).toHaveLength(0);
  finish();
  expect(await accepted).toBe(true);
  expect(scene.children).toHaveLength(1);
  prints.clear();
});

it('disposes a slow image if the player leaves between read and decode', async () => {
  const shelf = new Album(null), scene = new Group();
  const frameA = frame('a'), result = clip(frameA);
  await shelf.keep(frameA);
  await shelf.wash('a',.71); await shelf.present('a');
  let started!: () => void, finish!: () => void;
  const queue = new Promise<void>(r => { started = r; });
  const pending = new Promise<void>(r => { finish = r; });
  const prints = new KitePrints(scene,shelf,vi.fn(),async () => {
    started(); await pending; return result;
  });
  const action = prints.step(.01,true);
  await queue;
  prints.clear();
  finish(); await action;
  expect(result.stop).toHaveBeenCalledOnce();
  expect(scene.children).toHaveLength(0);
  expect(prints.shown).toBeNull();
});
