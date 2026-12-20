import { expect, it } from 'vitest';
import { Keeper, settleIn } from '../../src/game/save';
import { freshSave, testSave } from '../../src/game/state';
import { walk } from './walk';

function store() {
  const values = new Map<string,string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
    values,
  };
}

async function atDecision() {
  await walk('stack');
  const save = testSave('forty-thousand')!;
  save.progress.level = 6;
  save.progress.coins = 711;
  save.quests.done.push('borrowed-heat');
  save.quests.flags.push('heat-balanced', 'han-spared', 'hawk-spared');
  save.quests.on['forty-thousand'] = 0;
  return save;
}

it('verifies the fork with a fresh decoder and lets either ending keep its own live save',async()=>{
  const shelf=store(), k=new Keeper(shelf,'first'), s=await atDecision();
  expect(k.markFinale(freshSave())).toBe(false);
  expect(k.markFinale(s)).toBe(true);
  const first = shelf.values.get('first.before-finale');
  for(const decision of ['open-gates','pursue-ma']){
    const play=k.beforeFinale()!;
    const city=await walk('landing',play.save);
    expect(settleIn(play,city.nav)).toMatchObject({x:40,y:190,z:48});
    expect(play.save.quests.flags).toEqual(expect.arrayContaining(['heat-balanced','han-spared','hawk-spared']));
    expect(play.save.progress).toMatchObject({level:6,coins:711});
    expect(play.save.quests.on['forty-thousand']).toBe(0);
    play.save.quests.flags.push(decision,'last-train','last-call','order-broadcast');
    play.save.quests.done.push('forty-thousand');
    delete play.save.quests.on['forty-thousand'];
    play.save.progress.coins += 125;
    expect(k.markFinale(play.save)).toBe(false);
    expect(k.keep(play.save)).toBe(true);
    expect(k.load()!.save.quests.flags).toContain(decision);
    expect(k.load()!.save.progress.coins).toBe(836);
    expect(shelf.values.get('first.before-finale')).toBe(first);
  }
  k.forget();
  expect(k.load()).toBeNull();
  expect(k.beforeFinale()).toBeNull();
});

it('reports blocked, corrupt and newer storage while protecting an existing run',async()=>{
  const s=await atDecision(), shelf=store();
  const disk=new Keeper(shelf,'first');
  expect(disk.keep(s)).toBe(true);
  const previous=shelf.getItem('first');
  const reject=()=>{throw new Error('private browser');};
  expect(new Keeper({...shelf, setItem:reject},'first').markFinale(s)).toBe(false);
  expect(new Keeper({...shelf, getItem:reject},'first').markFinale(s)).toBe(false);
  expect(new Keeper({...shelf, setItem:(key,value)=>shelf.setItem(key,value.slice(1))},'first').markFinale(s)).toBe(false);
  expect(disk.beforeFinale()).toBeNull();
  shelf.setItem('first.before-finale','{"v":999}');
  expect(disk.markFinale(s)).toBe(false);
  expect(shelf.getItem('first.before-finale')).toBe('{"v":999}');
  expect(shelf.getItem('first')).toBe(previous);
});
