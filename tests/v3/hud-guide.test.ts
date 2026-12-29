import { expect, test } from 'vitest';
import { touch, type Box } from '../../src/mmo/hud/city-map';
import { pointerBox } from '../../src/mmo/hud/over';
import { besideGoals, mayName, slid, underThumb, type Hung } from '../../src/mmo/hud/signs';
import { thumbLayout } from '../../src/ui/thumbs';

const stairs: Hung = {x:659,y:570,scale:1,name:'Below the beams',art:0,had:true};
const goal = pointerBox(635,570,'830 m',1280);
const line = (s: Hung, dy=0): Box => ({
  x:s.x+(s.slid??0), foot:s.y+dy, half:(s.name.length*4+6)*s.scale, high:20*s.scale,
});

test('the stair directions clear the tracked 830 m without moving the pointer or suppressing any name', () => {
  const stop: Hung = {x:694,y:486,scale:.9,name:'Travel stop',art:34,had:true};
  const all = [stairs,stop], names = mayName(all);
  const pointers = [{...goal}];
  const delta = besideGoals(all,names,pointers,b=>underThumb(b,1280,720,false));
  expect(touch(goal,line(stairs))).toBe(true);
  expect(delta[0]).toBeLessThan(0);
  expect(touch(goal,line(stairs,delta[0]),6)).toBe(false);
  expect(touch({x:694,foot:486,half:17,high:34},line(stairs,delta[0]),3)).toBe(false);
  expect(delta[1]).toBeUndefined();
  expect(names).toEqual([true,true]);
  expect(pointers).toEqual([goal]);
  expect(besideGoals(all,names,[],()=>false)).toEqual([]);
});

test('a second pointer, a name, a banner or speech can occupy the first space', () => {
  const above = {x:stairs.x,y:529,scale:1,art:0,had:true,name:'Wait here'};
  const side = pointerBox(635,499,'12 m',1280);
  for (const [all,pointers,blocked] of [
    [[stairs],[goal,side],()=>false],
    [[stairs,above],[goal],()=>false],
    [[stairs],[goal],(b:Box)=>b.foot<540],
  ] as const) {
    const delta = besideGoals(all,mayName(all),pointers,blocked);
    expect(delta[0]).toBeGreaterThan(0);
    for (const g of pointers) expect(touch(g,line(stairs,delta[0]),6)).toBe(false);
    expect(delta[1]).toBeUndefined();
  }
  expect(besideGoals([stairs],[true],[goal],()=>true)).toEqual([]);
  expect(besideGoals([stairs],[false],[goal],()=>false)).toEqual([]);
});

for (const [w,h] of [[320,650],[393,852],[874,402]] as const) for (const left of [false,true]) {
  test('shifted labels stay on both edges and clear of controls at '+w+' × '+h+', left '+left, () => {
    const cover = (b:Box) => underThumb(b,w,h,left);
    const {rest,buttons} = thumbLayout(w,h,{left:0,right:0,top:0,bottom:0},left);
    for (const d of [rest,...Object.values(buttons)]) {
      expect(cover({x:d.x,foot:d.y,half:15,high:18})).toBe(true);
    }
    for (const x of [26,w-26]) {
      const name = 'Round the counter';
      const turn: Hung = {...stairs,x,y:158,name,slid:slid(x,name,1,w)};
      const pointer = pointerBox(x,158,'1120 m',w);
      const delta = besideGoals([turn],[true],[pointer],cover);
      expect(delta[0]).toBeDefined();
      const b = line(turn,delta[0]);
      expect(touch(pointer,b,6)).toBe(false);
      expect(cover(b)).toBe(false);
    }
  });
}
