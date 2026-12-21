import { bookSheet, leaf } from '../../src/game/delivery-book';
import { NOODLE_PENCIL, SHOE_REST } from '../../src/places/stack/shan';
import { describe, expect, it } from 'vitest';
import * as scripts from '../../src/chapter/script';
import { CHAPTER_LINES } from '../../src/chapter/dialogue';
import { streetLog } from '../../src/chapter/ledger';
import { read, settleIn, write } from '../../src/game/save';
import { walk } from './walk';

type Run = Awaited<ReturnType<typeof walk>>;
it('keeps the roof on Continue when a quiet detour passes the unchallenged loft', async () => {
  const { game, hero, hand, look, tick, nav } = await walk('continue past the loft');
  hero.teleport({x:-88.47, y:264.08, z:-34.36});
  tick(30);
  look.yaw = Math.PI;
  hand.move.y = 1;
  tick(90);
  hand.move.y = 0;
  tick(100);
  const saved = read(write(game.kept()));
  if (!saved || saved === 'newer') throw new Error('Lost the rooftop save');
  const spot = settleIn(saved, nav);
  expect(spot.y).toBeCloseTo(264, 0);
  expect(game.fight.dens.inside(spot, 3)).toBe(false);
  expect(game.fight.dens.inside(spot, 8)).toBe(true);
  expect(game.fight.fighting).toBe(false);
  expect(game.fight.dens.inside(game.wakeAt(spot), 8)).toBe(false);
  expect(game.fight.dens.inside({x:-81,y:264,z:-30},8,3)).toBe(true);
  saved.save.spot.at = spot;
  const again = await walk('quiet rooftop reload', saved.save);
  again.tick(75);
  expect(again.hero.pos.y).toBeCloseTo(264,0);
  expect(again.game.fight.fighting).toBe(false);
  expect(again.game.log.flag('shot')).toBe(false);
});
const qiao='dragon-gate-square:qiao';
const answer=(run:Run,pick=0)=>{
  const {game,tick}=run,spoken=[];
  for(let n=0;n<35 && game.box;n++) {
    if (game.box.choices) { game.choose(pick); continue; }
    spoken.push(game.box.now?.id);
    tick(20); game.press();
  }
  return spoken;
};
function saved({game}:Run){
  const kept=read(write(game.kept()));
  if(!kept || kept==='newer') throw Error('unreadable journal');
  return kept.save;
}

describe('Shan’s day off',()=>{
  it('never lets one performance replace a line in a different scene',()=>{
    const seen=new Set<string>();
    for(const group of Object.values(scripts)) for(const id of Object.keys(group)){
      expect(seen.has(id),id).toBe(false);
      seen.add(id);
    }
    expect(Object.keys(CHAPTER_LINES).sort()).toEqual([...seen].sort());
    expect(CHAPTER_LINES['you.call'].text).toContain('channel');
  });
  it('can talk anywhere, remember the answer on reload and go straight to the table next time',async()=>{
    const run=await walk('tomorrow'),g=run.game;
    run.tick(16);
    expect(leaf(g.chapter!)).toContain('04317');
    expect(bookSheet(g.chapter!)).not.toMatch(/Tomorrow|fishing|knock|pencil|towel/);
    expect(g.prompt?.text).toBe('Talk to Shan');
    g.prompt!.act();
    const lines=answer(run);
    expect(lines).toContain('shan.deal');
    expect(lines).toContain('shan.bucket');
    expect(g.log.flag('day-off')).toBe(true);
    expect(g.log.save.on['dead-drop']).toBe(0);
    const after=await walk('tomorrow',saved(run));
    expect(streetLog(after.game.chapter!)).toContain('pickle bucket');
    expect(leaf(after.game.chapter!)).toContain('04318');
    expect(bookSheet(after.game.chapter!)).toContain('fish');
    expect(bookSheet(after.game.chapter!)).not.toContain('red pencil');
    after.put(qiao);
    expect(after.game.prompt?.text).toBe('Sit down with Shan');
    after.game.prompt!.act();
    expect(after.game.log.save.on['dead-drop']).toBe(1);
    expect(after.game.box?.now?.id).not.toBe('shan.book');
  });
  it('gives a direct delivery the same promise and keeps the spoken refusal through interruption',async()=>{
    const run=await walk('door'),g=run.game;
    run.put(qiao);run.tick(135);
    expect(g.log.flag('day-off')).toBe(false);
    g.prompt!.act();
    expect(g.box?.now?.id).toBe('shan.book');
    for(let i=0;i<20&&!g.box?.choices;i++){run.tick(19);g.press();}
    expect(g.box?.choices).toHaveLength(2);
    g.choose(1);
    const back=await walk('door',saved(run));
    back.put(qiao);
    back.game.prompt!.act();
    const lines=answer(back,0);
    expect(lines.slice(0,2)).toEqual(['you.nothing','shan.again']);
    expect(lines).not.toContain('shan.bucket');
    expect(back.game.log.flag('day-fishing')).toBe(false);
    expect(streetLog(back.game.chapter!)).toContain('NO.');
    expect(leaf(back.game.chapter!)).toContain('NO twice');
    expect(bookSheet(back.game.chapter!)).not.toMatch(/fishing|bucket/);
    expect(back.game.log.save.on['dead-drop']).toBe(1);
  });
  it('keeps a story on the roofs for a player who took the long route, and lets the Courier return alone',async()=>{
    const run=await walk('shoes'),g=run.game;
    g.log.raise('day-off');g.log.raise('day-fishing');
    run.put('dragon-gate-square:radio');
    expect(g.chapter!.shan.conversation(false)?.lines).toContain('shan.fare');
    g.log.raise('day-shoe');g.log.raise('shot');g.log.raise('bounty');
    run.tick(5);
    expect(g.chapter!.shan.conversation(false)).toBeNull();
    const offered=new Map<string,()=>void>();
    g.chapter!.shan.offer((_at,_reach,text,act)=>offered.set(text,act));
    offered.get('Look for the blue towel')!();
    offered.get('Pick up Shan’s pencil')!();
    expect(streetLog(g.chapter!)).toContain('blue towel');
    expect(streetLog(g.chapter!)).toContain('short stub');
    expect(leaf(g.chapter!)).toContain('red pencil');
    expect(bookSheet(g.chapter!)).toContain('towel');
    expect(g.folk.of('shan').pos.y).toBeLessThan(0);
  });
  it('continues with Shan on the roof before the lunch delivery', async () => {
    const start = await walk('quiet rooftop'), { game, nav } = start;
    start.tick(18);
    const stand = nav.nearest({ x: -89, y: 264, z: -28 }, .65)!;
    expect(stand.y).toBeCloseTo(264);
    const on = start.city.streetAt(stand)!;
    game.save.spot = { on, at: stand };
    const again = await walk('quiet rooftop', saved(start));
    again.look.yaw = -Math.PI / 2;
    again.tick(48);
    const p = again.game.folk.of('shan').pos, h = again.hero.pos;
    expect(p.y, JSON.stringify(p)).toBeCloseTo(h.y, 0);
    expect(Math.hypot(p.x - h.x, p.z - h.z)).toBeLessThan(2.4);
    expect(Math.hypot(p.x - h.x, p.z - h.z)).toBeGreaterThan(.9);
    expect(again.game.log.step('dead-drop')?.text).toBe('Meet Qiao at the noodle house');
    expect(again.game.log.flag('shot')).toBe(false);
    expect(again.game.fight.fighting).toBe(false);
    again.look.yaw = Math.atan2(h.x - p.x, h.z - p.z);
    again.tick(2);
    expect(again.game.prompt?.text).toBe('Talk to Shan');
    again.hand.tap('interact'); again.tick(2);
    expect(again.game.box?.now?.id).toBe('shan.book');
  });
  it.each([
    { x: -96, y: 250, z: -28.5 },
    { x: -85, y: 264, z: -34 },
  ])('lets a moving resident pass Shan at $y while the Courier keeps walking', async at => {
    const { game, hero, hand, tick } = await walk('crossing');
    const shan = game.chapter!.shan;
    hero.teleport(at);
    const start = { x: at.x - 3, y: at.y, z: at.z };
    game.folk.put('shan', start, Math.PI / 2);
    const person = { pos: { x: start.x + 1.35, y: at.y, z: start.z - 1.25 }, vel: { x: 0, y: 0, z: 3.4 }, doing: 'walk' as const };
    shan.traffic = [person];
    hand.move.y = .45;
    const timer = () => { person.pos.z += person.vel.z / 60; tick(); };
    for (let i = 0; i < 18 && !shan.yielding; i++) timer();
    expect(shan.yielding, JSON.stringify({ hero: hero.pos, shan: game.folk.of('shan').pos, person: person.pos })).toBe(true);
    const before = { ...hero.pos }, waited = { ...game.folk.of('shan').pos };
    for (let i = 0; i < 18; i++) timer();
    expect(hero.pos.x - before.x).toBeGreaterThan(.5);
    expect(game.folk.of('shan').pos).toEqual(waited);
    expect(game.folk.of('shan').walking).toBe(false);
    hand.move.y = 0;
    for (let i = 0; i < 80; i++) timer();
    expect(shan.yielding).toBe(false);
    expect(game.folk.of('shan').pos.x - waited.x).toBeGreaterThan(1);
    expect(game.log.save.on['dead-drop']).toBe(0);
    expect(game.fight.fighting).toBe(false);
  });
  it('keeps the pencil in shot, then stows it in the spine when you move away',async()=>{
    const {game:g,hero,tick,phys}=await walk('red-pencil'), shan=g.chapter!.shan;
    for(const flag of ['day-off','day-no','shot','bounty'])g.log.raise(flag);
    hero.teleport({x:NOODLE_PENCIL.x,y:250.12,z:-56.18},Math.PI);
    tick(15);
    expect(shan.pencilVisible).toBe(true);
    expect(g.prompt?.text).toBe('Pick up Shan’s pencil');
    g.prompt!.act();
    for(let i=0;i<420 && g.saying?.id!=='you.pencil';i++) {
      expect(shan.detail(402/874)).toBeNull();
      tick(1);
    }
    expect(g.saying?.id).toBe('you.pencil');
    const lens=shan.detail(402/874)!;
    expect(phys.holds(.05,lens.eye)).toBe(false);
    expect(shan.pencilVisible).toBe(true);
    hero.teleport({x:-27,y:250.12,z:-56.18});
    expect(shan.detail(402/874)).toBeNull();
    expect(shan.pencilVisible).toBe(false);
    expect(leaf(g.chapter!)).toContain('red pencil');
  });
  it('lets you find the third light after the delivery without taking the radio prompt',async()=>{
    const {game:g,hero,tick,phys}=await walk('blue-towel'), shan=g.chapter!.shan;
    for(const flag of ['day-off','day-no','day-shoe','shot','bounty']) g.log.raise(flag);
    hero.teleport({...SHOE_REST,y:264.12},Math.PI/2);
    tick(15);
    expect(g.prompt?.text).toBe('Look for the blue towel');
    g.prompt!.act();
    for(let i=0;i<420 && g.saying?.id!=='you.empty';i++) {
      expect(shan.detail(16/9)).toBeNull();
      tick(1);
    }
    expect(g.saying?.id).toBe('you.empty');
    const lens=shan.detail(16/9)!;
    expect(phys.holds(.05,lens.eye)).toBe(false);
    expect(lens.look.pitch).toBeGreaterThan(0);
    hero.teleport({...g.at('dragon-gate-square:radio'),y:264.12});
    tick(12);
    expect(shan.detail(16/9)).toBeNull();
    expect(g.prompt?.text).toBe('Tune the rooftop set');
  });
});
