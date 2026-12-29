// The public shift in the real Open runner. The test floor isolates offers, real enemies and persistence.
import * as THREE from 'three/webgpu';
import { expect, test, afterEach } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Fight } from '../../src/combat/fight';
import { GridNav } from '../../src/foes/nav';
import { Carrier } from '../../src/kit/carry';
import { Mmo } from '../../src/mmo/state';
import { Shape } from '../../src/look/parts/shape';
import { pattern, switchbox } from '../../src/zone/public/props';
import { Big } from '../../src/zone/big';
import { Haul } from '../../src/zone/haul';
import { type Base, type Offer, Open, type Zone } from '../../src/zone/open';
import events from '../../src/zone/parts/events';
import news from '../../src/zone/parts/news';
import { street } from '../../src/zone/people';
import { Stage, buildEvent } from '../../src/zone/public/stage';
import { publicShift } from '../../src/zone/public/wire';
import { sites, incidents, eventKey, freight, brokenHub, garden, type NewCause } from '../../src/zone/public/sites';
import { advanceAway, aftermath } from '../../src/zone/public/away';
import { carried } from '../../src/zone/public/carried';
import { emergency, hoistStopped } from '../../src/zone/public/circuit';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';
import { rig } from '../bot';
import { Ring } from '../combat/ring';

afterEach(() => { street.event = street.soon = street.runs = null; street.posts.clear(); });

async function scene(id: NewCause, shelf = new SaveShelf(), district = incidents[id].district) {
  const v = shelf.visit(), { level, after } = incidents[id];
  v.earner.person.level = level;
  if (after && !v.quests.done(after)) v.quests.save.over.push({ id: after, how: 'done' });
  if ((id === 'blackout' || id === 'the-knot') && v.city.clock.between(6, 19, v.hour)) v.city.tick(v.city.clock.until(20));
  const route = id === 'blackout' && district !== 'west-market' ? freight : sites[id];
  const a = route[0]!.at, extra = route.filter(s => Math.abs(s.at.y - a.y) > 2);
  const floor = await rig([{ x: a.x, y: a.y - 0.55, z: a.z, hx: 90, hy: 0.5, hz: 90 },
    ...extra.map(({ at: p }) => ({ x: p.x, y: p.y - .15, z: p.z, hx: 1.6, hy: .1, hz: 1.6 }))]);
  const nav = new GridNav(floor.phys, { min: { x: a.x - 55, y: a.y - 1.5, z: a.z - 55 }, max: { x: a.x + 55, y: a.y + 3, z: a.z + 55 } });
  const hero = new Carrier(floor, { ...a, z: a.z + 24 }), r = new Ring(new Fight({ level, seed: 101, place: floor, hero, nav }));
  r.run(0.1);
  const haul = new Haul(v, v.quests.book.get('m3')!), heard: string[] = [];
  let held = false;
  const game = { id: 'city', scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(46, 16 / 9),
    extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, marks: {}, hand: { isHeld: (button: string) => button === 'interact' && held },
    wears() {}, sound(id: string) { heard.push(id); }, put() {} } as unknown as Game;
  const base = { place: district, inside: true, game, visit: v, fight: r.fight, input: { held: () => false }, clock: v.city.clock, mmo: new Mmo(), haul,
    ground: { id: district, name: district }, soon: () => v.keep() } as unknown as Base;
  let stage!: Stage, big!: Big, zone!: Zone;
  const open = await Open.begin(base, [{ id: 'one', async begin(o) {
    zone = o; const event = { ...buildEvent(id), first: 0.2 };
    stage = await event.makes(o, () => big.mends()) as Stage; big = new Big(o, event, stage);
    return { tick: dt => big.tick(dt), draw: dt => big.draw(dt), end: () => big.end() };
  } }]);
  function go(s: number, until?: () => boolean): boolean {
    for (let i = 0; i < s * 60; i++) {
      open.tick(1/60); r.tick(); for (const e of game.extras) e.tick?.(1/60); open.draw(1/60);
      if (until?.()) return true;
    }
    return false;
  }
  const hands = () => (open as unknown as { all: { offers: Offer[] }[] }).all.flatMap(x => x.offers);
  function use(key = 'work') {
    const action = hands().find(h => h.id === id + '-' + key);
    expect(action?.id, hands().map(h => h.id).join(' ')).toBe(id + '-' + key);
    hero.teleport(action!.at, 0); action!.press();
  }
  function handle(key = 'work') {
    const action = hands().find(h => h.id === id + '-' + key);
    expect(action, 'expected ' + key).toBeDefined();
    hero.teleport(action!.at, 0);
    if (action!.hold) {
      expect(open.playing.prompt?.text).toBe(action!.word);
      held = true; go(action!.hold + .06); held = false;
    } else {
      const hand = open.playing.use?.();
      expect(hand?.word).toBe(action!.word);
      hand!.press();
    }
    go(.04);
  }
  return { v, shelf, zone, open, stage, big, go, hero, game, fight: r.fight, hands, use, handle, heard };
}

for (const id of Object.keys(sites) as NewCause[]) test(id + ' becomes a physical incident. On the next street a pass leaves exactly one local report', async () => {
  const s = await scene(id);
  expect(s.go(3, () => s.big.on)).toBe(true);
  expect(s.hands().find(h => h.id === id + '-work')?.at).toEqual(sites[id][0]!.at);
  expect(s.game.scene.children.some(g => g.visible && g.children.some(c => c.visible))).toBe(true);
  const deadline = s.stage.work.due;
  s.open.end();
  expect(s.game.extras.size).toBe(0);
  const back = s.shelf.visit();
  back.earner.person.played = deadline + 4; back.city.tick(deadline + 4);
  advanceAway(back, null, false, 0);
  expect(aftermath(back, id)?.result).toBe('left');
  expect(back.file.mine.get(news).deeds).toHaveLength(1);
  expect(back.file.mine.get(events).been[id]?.won).toBe(0);
}, 60000);

test('Riverside calls hook men onto the floor and retains the line and surviving roles on return', async () => {
  const s = await scene('last-boat-up');
  s.go(3, () => s.big.on); s.use();
  expect(s.go(8, () => s.fight.foes.some(f => String(f.kind.id) === 'hookman'))).toBe(true);
  s.v.keep();
  const box = s.shelf.copy(), key = eventKey('last-boat-up');
  expect(streetLife(box.visit()).read(key)).toMatchObject({ progress: 1, threats: ['hookman'] });
  s.open.end();
  const back = await scene('last-boat-up', box);
  expect(back.go(3, () => back.big.on)).toBe(true);
  expect(back.stage.work.index).toBe(1);
  expect(back.go(8, () => back.fight.foes.some(f => String(f.kind.id) === 'hookman'))).toBe(true);
  back.open.end();
}, 90000);

test('each dark isolator and tag can be felt from both sides, and the lid repeats the same casting', () => {
  for (const id of [0,1,2]) {
    for (const [of,lid] of [[pattern(id),false],[switchbox(id,false),true],[switchbox(id,true),true]] as const) {
      const shape = new Shape(); of(shape);
      const mesh = shape.build(), raw = mesh.getAttribute('position');
      const sides = [[],[],[]] as [number[][],number[][],number[][]];
      for (let i=0; i<raw.count; i++) {
        const x=raw.getX(i), y=raw.getY(i), z=raw.getZ(i);
        if (y>.54 && y<.93 && Math.abs(z)>.186) sides[z>0 ? 1 : 0].push([x,y-.735]);
        if (y>1.114) sides[2].push([x,z]);
      }
      for (const points of sides.slice(0,lid ? 3 : 2)) {
        expect(points.length).toBeGreaterThan(3);
        const wide = Math.max(...points.map(([x])=>Math.abs(x!)));
        const tall = Math.max(...points.map(([,y])=>Math.abs(y!)));
        expect(wide<.055).toBe(id===0);
        expect(tall<.08).toBe(id===1);
        if (id===2) expect(points.every(([x,y])=>Math.hypot(x!,y!)>.07)).toBe(true);
      }
      mesh.dispose();
    }
  }
});

test('the blackout switch pattern, crew option, staged recovery and first award survive two returns', async () => {
  const s = await scene('blackout'); s.go(3, () => s.big.on);
  const before = s.v.earner.person.coins;
  const tag = s.game.scene.getObjectByName('street/blackout/pattern'+s.stage.work.shape)!;
  const post = s.game.scene.getObjectByName('street/blackout/handle0')!;
  expect(tag.position).toEqual(post.position);
  s.handle();
  expect(tag.visible).toBe(true);
  s.handle('feed-' + s.stage.work.shape); s.handle();
  expect(tag.visible).toBe(false);
  expect(s.stage.work.index).toBe(2);
  s.v.keep(); const box = s.shelf.copy(); s.open.end();
  const back = await scene('blackout', box);
  expect(back.go(3, () => back.big.on)).toBe(true);
  back.handle('rally'); back.handle(); back.handle();
  back.go(0.25);
  const paid = back.v.earner.person.coins;
  expect(paid).toBeGreaterThan(before);
  expect(back.v.file.mine.get(events).been.blackout).toMatchObject({ how: 'won', won: 1 });
  back.open.end();
  const last = await scene('blackout', box); last.go(0.5);
  expect(last.v.earner.person.coins).toBe(paid);
  expect(last.v.file.mine.get(news).deeds).toHaveLength(1);
  last.open.end();
}, 90000);

test('both sides of a real blackout fight are enforced even before the arriving toll man has a body', async () => {
  const s = await scene('blackout'); s.go(3, () => s.big.on);
  s.use(); s.use('feed-' + s.stage.work.shape); s.use(); s.use();
  expect(s.stage.work.mode).toBe('guard');
  s.use();
  expect(s.stage.work.index).toBe(2);
  expect(s.go(3, () => s.fight.foes.some(f => String(f.kind.id) === 'docker'))).toBe(true);
  s.open.end();
}, 60000);

test('a broken fuse leaves one lost shift, a paid check after reloading, and the loss remains known', async () => {
  const s = await scene('blackout'); s.go(3, () => s.big.on);
  s.handle();
  const wrong = 'feed-' + ((s.stage.work.shape + 1) % 3);
  for (let i = 0; i < 3; i++) s.handle(wrong);
  s.go(.4);
  expect(aftermath(s.v, 'blackout')).toMatchObject({ result: 'lost' });
  const before = s.v.earner.person.coins;
  s.handle('return');
  s.open.end();
  const back = await scene('blackout', s.shelf); back.go(.3);
  expect(back.hands()[0]?.at).toEqual(sites.blackout.at(-1)?.at);
  back.handle('return'); back.go(.2);
  expect(back.v.earner.person.coins).toBeGreaterThan(before);
  expect(aftermath(back.v, 'blackout')).toMatchObject({ result: 'lost', repaired: 'mend' });
  expect(back.hands()).toHaveLength(0); back.open.end();
}, 60000);

test('the keepers can catch a real slack interval and finish on the hand winch', async () => {
  const s = await scene('runaway'); s.go(3, () => s.big.on);
  s.handle(); s.handle(); s.handle();
  expect(s.stage.work.index).toBe(2);
  expect(s.go(8, () => s.stage.work.catchable)).toBe(true);
  s.handle(); s.handle();
  expect(aftermath(s.v, 'runaway')).toMatchObject({ result: 'won' });
  expect(s.fight.foes).toHaveLength(0);
  s.open.end();
}, 60000);

test('one freight shift survives two real district handoffs, reload, a timed catch and the hall contact', async () => {
  const source = await scene('blackout', new SaveShelf(), 'porters-row');
  expect(source.go(3, () => source.big.on)).toBe(true);
  const pennant = source.game.scene.getObjectByName('street/blackout/pennant')!;
  expect(pennant.visible).toBe(true);
  expect(pennant.position.y).toBeCloseTo(freight[0].at.y+1.14);
  source.handle();
  expect(pennant.position.y).toBeCloseTo(freight[1].at.y+1.14);
  const due = source.stage.work.due;
  expect(emergency()).toBe(true); expect(hoistStopped()).toBe(false);
  source.open.end();
  expect(emergency()).toBe(false);
  const low = await scene('blackout', source.shelf, 'rope-street');
  expect(low.go(3, () => low.big.on)).toBe(true);
  expect(low.stage.work.index).toBe(1);
  low.handle();
  expect(low.go(12, () => low.stage.work.index === 2)).toBe(true);
  expect(low.go(9, () => low.stage.work.catchable)).toBe(true);
  low.handle(); expect(low.stage.work.index).toBe(3); low.open.end();
  const hall = await scene('blackout', source.shelf, 'porters-row');
  expect(hall.go(3, () => hall.big.on)).toBe(true);
  expect(hall.stage.work.due).toBeCloseTo(due);
  hall.handle('rally'); hall.handle();
  expect(aftermath(hall.v, 'blackout')).toMatchObject({ occurrence: 1, result: 'won', who: 'freight' });
  expect(emergency()).toBe(false);
  hall.open.end();
}, 90000);

for (const [id, past, tool, final] of [
  ['last-boat-up','m9','register',/register/],
  ['payday','m19','coats',/lining/],
  ['runaway','m20','coil',/winch/],
] as const) test(id+' has a working visit after its story window without inventing an old result', async () => {
  const box = new SaveShelf(), v = box.visit();
  v.quests.save.over.push({id:past,how:'done'});
  v.keep();
  const s = await scene(id,box);
  s.go(.5);
  const first = publicShift(s.v,id);
  expect(first?.state).toBe('aftermath');
  expect(first?.outcome).toBeUndefined();
  expect(s.game.scene.getObjectByName('street/'+id+'/'+tool)?.visible).toBe(true);
  expect(s.hands().find(h=>h.id===id+'-return')).toMatchObject({ word:first?.next?.action, at:first?.next?.at });
  const purse = s.v.earner.person.coins;
  s.handle('return');
  expect(s.v.earner.person.coins).toBe(purse);
  s.open.end();
  const again = await scene(id,box);
  again.go(.45);
  const next = publicShift(again.v,id);
  expect(next?.next?.action).toMatch(final);
  expect(again.hands().find(h=>h.id===id+'-return')).toMatchObject({ word:next?.next?.action, at:next?.next?.at });
  expect(next?.next?.at).not.toEqual(first?.next?.at);
  again.handle('return');
  expect(again.v.earner.person.coins).toBeGreaterThan(purse);
  expect(again.big.on).toBe(false);
  expect(again.v.file.mine.get(events).been[id]).toBeUndefined();
  expect(again.v.file.mine.get(news).deeds).toHaveLength(0);
  expect(streetLife(again.v).read('visit/'+id)).toMatchObject({ choice:'late', paid:['job'] });
  const kept = carried(box.copy().visit(),id);
  expect(kept.tool).toBe(id==='last-boat-up'?'register':id==='payday'?'lining':'spool');
  expect(kept.entry).toMatchObject({choice:'late',paid:['job']});
  expect(publicShift(again.v,id)).toBeUndefined();
  expect(again.hands()).toHaveLength(0);
  again.open.end();
},60000);

test('the missing hub, the garden sling and the next direction all wait for the first morning', async () => {
  const s = await scene('runaway');
  s.v.city.tick(s.v.city.clock.until(20));
  expect(s.go(3,()=>s.big.on)).toBe(true);
  s.v.earner.person.played = s.stage.work.due+.1;
  s.go(.1);
  expect(aftermath(s.v,'runaway')).toMatchObject({ result:'left' });
  const hub = s.game.scene.getObjectByName('street/runaway/hub')!;
  expect(hub.visible).toBe(false);
  expect(publicShift(s.v,'runaway')?.next).toBeUndefined();
  expect(s.hands()).toHaveLength(0);
  s.v.city.tick(s.v.city.clock.until(5.98)); s.go(.1);
  expect(hub.visible).toBe(false);
  s.v.city.tick(s.v.city.clock.until(6.01)); s.go(.1);
  expect(hub.visible).toBe(true);
  expect(hub.position).toMatchObject(brokenHub);
  expect(publicShift(s.v,'runaway')?.next).toMatchObject(garden);
  expect(s.hands()[0]?.at).toEqual(garden.at);
  s.handle('return'); s.open.end();
  const back = await scene('runaway',s.shelf);
  back.go(.4);
  expect(publicShift(back.v,'runaway')?.next?.landmark).toBe('The west roof cleat');
  expect(back.game.scene.getObjectByName('street/runaway/hub')?.visible).toBe(true);
  back.handle('return');
  expect(back.game.scene.getObjectByName('street/runaway/hub')?.visible).toBe(false);
  expect(aftermath(back.v,'runaway')).toMatchObject({ result:'left',repaired:'mend' });
  expect(back.big.been?.won).toBe(0);
  back.open.end();
},60000);

test('a distant main-story destination keeps a neighbouring incident playable but a shared hand blocks it', async () => {
  const s = await scene('blackout',new SaveShelf(),'porters-row'), at = freight[0].at;
  s.hero.teleport(at,0);
  s.zone.middle({ ...at, x:at.x+18 });
  s.go(2);
  expect(s.big.on).toBe(false);
  const objective = { x:169.44, y:192.05, z:60.25 };
  s.zone.middle(objective);
  expect(s.zone.busy).toBe(true);
  expect(s.zone.step).toBeGreaterThan(400);
  expect(s.go(3,()=>s.big.on)).toBe(true);
  s.zone.middle(at);
  expect(s.open.playing.use?.()).toBeFalsy();
  s.use();
  expect(s.stage.work.index).toBe(0);
  s.zone.middle(objective);
  s.handle();
  expect(s.stage.work.index).toBe(1);
  s.open.end();
  const again = await scene('blackout',s.shelf,'porters-row');
  again.hero.teleport(at,0);
  again.zone.middle(at); again.go(2);
  expect(again.big.on).toBe(false);
  again.zone.middle({ ...at, x:at.x+18 });
  expect(again.go(3,()=>again.big.on)).toBe(true);
  expect(again.stage.work.index).toBe(1);
  again.open.end();
},60000);

for (const second of [false,true]) test('leaving a late visit retires the '+(second?'payment':'first')+' offer before its queued press',async()=>{
  const box=new SaveShelf(), v=box.visit();
  v.quests.save.over.push({id:'m19',how:'done'});v.keep();
  const s=await scene('payday',box), key='visit/payday';
  s.go(.45);
  if(second) s.handle('return');
  const old=s.hands().find(h=>h.id==='payday-return')!;
  s.hero.teleport(old.at,0);
  const purse=s.v.earner.person.coins;
  s.open.end();
  old.press();
  expect(s.v.earner.person.coins).toBe(purse);
  if(second) expect(streetLife(s.v).read(key)).toMatchObject({step:'carry',paid:[]});
  else expect(streetLife(s.v).read(key)).toBeUndefined();
  const again=await scene('payday',box);again.go(.45);
  expect(again.hands().find(h=>h.id==='payday-return')?.word).toBe(old.word);
  again.open.end();
});

test('a fresh event takes back the old hand even before the house can refresh',async()=>{
  const box=new SaveShelf(), v=box.visit();
  v.quests.save.over.push({id:'m19',how:'done'});v.keep();
  const s=await scene('payday',box); s.go(.45);
  const old=s.hands().find(h=>h.id==='payday-return')!;
  const life=streetLife(s.v);
  s.hero.teleport(old.at,0);
  expect(life.start('event/payday',{occurrence:1,step:'warning'})).toBe(true);
  old.press();
  expect(life.read('visit/payday')).toBeUndefined();
  s.open.end();
});

test('a title return retries one interrupted wage without inventing a win or another shift',async()=>{
  const box=new SaveShelf(), v=box.visit(), life=streetLife(v), key='visit/payday';
  v.quests.save.over.push({id:'m19',how:'done'});
  life.start(key,{occurrence:1,step:'carry'});
  life.finish(key,1,{result:'won',choice:'late'});
  const purse=v.earner.person.coins;
  expect(()=>life.pay(key,1,'job',()=>{v.earner.person.coins+=50;throw Error('stopped');})).toThrow('stopped');
  expect(v.earner.person.coins).toBe(purse);
  v.keep();
  const s=await scene('payday',box);s.go(.55);
  const paid=s.v.earner.person.coins;
  expect(paid).toBeGreaterThan(purse);
  expect(streetLife(s.v).read(key)).toMatchObject({paid:['job']});
  expect(streetLife(s.v).read(key)?.pending).toBeUndefined();
  expect(streetLife(s.v).read('event/payday')).toBeUndefined();
  expect(s.hands()).toHaveLength(0);
  s.open.end();
  const again=await scene('payday',box);again.go(.6);
  expect(again.v.earner.person.coins).toBe(paid);again.open.end();
});

