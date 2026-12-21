import { expect, it } from 'vitest';
import { testSave } from '../../src/game/state';
import { read, write } from '../../src/game/save';
import { walk } from './walk';

type Run = Awaited<ReturnType<typeof walk>>;
const ID = 'empty-shoes', CART = 'eighteen-steps:cart';
const guards = (s:Run) => s.game.fight.foes.filter(f=>f.den===CART && f.alive);
function speak(s:Run, choice?:number) {
  s.hand.tap('interact'); s.tick(3);
  expect(s.game.box).toBeTruthy();
  for (let i=0; i<12 && s.game.box; i++) {
    s.tick(25);
    if (s.game.box?.choices) {
      expect(choice).toBeDefined();
      s.game.choose(choice!);
    } else s.game.press();
  }
  s.tick(34);
}
function use(s:Run, name:string) {
  expect(s.game.prompt?.text).toBe(name);
  s.hand.press('interact'); s.tick(76); s.hand.release('interact'); s.tick(4);
}
async function again(s:Run) {
  const load=read(write(s.game.kept()));
  if (!load||load==='newer') throw Error('failed to read save');
  return walk('returning to the freight stair',load.save);
}
for (const claim of [false,true]) it(claim?'Yee claims the cart after both guards fall':'the family slips through the workshop without combat',async()=>{
  await walk('register city');
  let s=await walk('Mister Yee',testSave('the-surgeon')!);
  s.put('eighteen-steps:fei');
  speak(s);
  s.put('eighteen-steps:scuff');
  expect(s.game.prompt?.text,JSON.stringify({q:s.game.log.step(ID)?.text,p:s.hero.pos,st:s.hero.st,foes:s.game.fight.foes.filter(f=>f.awake).map(f=>f.den)})).toBe('Feel the heavy heel mark');
  s.hand.tap('interact'); s.tick(18);
  s.put('eighteen-steps:workshop');
  speak(s,claim?1:0);
  expect(s.game.chapter?.shoes.public).toBe(claim);
  s=await again(s);
  s.put(claim?CART:'eighteen-steps:workshop-exit');
  if (claim) {
    expect(guards(s)).toHaveLength(2);
    for (const f of guards(s)) f.hit({amount:9900,poise:7,knock:0,heavy:true,dx:0,dz:-1});
    s.tick(76);
  } else expect(guards(s)).toHaveLength(0);
  use(s,claim?'Cut the impound straps':'Unbolt the workshop');
  expect(s.game.log.flag('shoes-returned')).toBe(true);
  s.tick(50);
  expect(s.game.chapter?.shoes.panel).toBe(claim?0:1);
  expect(s.game.chapter?.shoes.people.some(p=>p.person.id==='yee'&&p.walking)).toBe(true);
  s=await again(s);
  expect(s.game.chapter?.shoes.people.some(p=>p.person.id==='yee')).toBe(claim);
  expect(s.game.chapter?.shoes.people.some(p=>p.person.id==='lantern-daughter')).toBe(claim);
  s.put('eighteen-steps:brake');
  use(s,'Repair the goods brake');
  expect(s.game.log.save.done).toContain(ID);
  expect(s.game.chapter?.trolley.repaired).toBe(true);
  s=await again(s);
  expect(s.game.chapter?.trolley.repaired).toBe(true);
  expect(s.game.chapter?.shoes.public).toBe(claim);
});
