import { expect, test } from 'vitest';
import lane from '../../src/zone/neighbourhood/station-road/orders';
import { board, punch, slip } from '../../src/zone/neighbourhood/station-road/jobs';
import { take, turn, settle, type Work } from '../../src/zone/neighbourhood/work';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

function counter(work:Work,shelf=new SaveShelf('after-mission-6')){
  const visit=shelf.visit(), life=streetLife(visit), time=()=>visit.city.clock.now;
  const ticket=()=>turn(life,work,time());
  const use=(act=0)=>take(life,work,ticket()!,act,time());
  let paid=0;
  function finish(){
    expect(settle(life,work,()=>{paid++;})).toBe(true);
    expect(settle(life,work,()=>{paid++;})).toBe(false);
    expect(ticket()).toBeNull();
  }
  return {ticket,use,finish,life,visit,time,total:()=>paid};
}

test('a visitor sees one order of each kind without signing up',()=>{
  const c=counter(slip);
  for(const work of [board,slip,punch]){
    expect(lane.work).toContain(work);
    expect(turn(c.life,work,c.time())?.started).toBe(false);
    expect(c.life.read(work.id)).toBeUndefined();
    for(const t of Object.values(work.turns)){
      expect(lane.stops).toHaveProperty(t.at);
      for(const q of t.later??[])if(q.at)expect(lane.stops).toHaveProperty(q.at);
    }
  }
});

test('the plate goes on the right side, the pay is at the stair, the next shift replaces a pin',()=>{
  const c=counter(board);
  for(let n=1;n<=2;n++){
    expect(c.ticket()?.at).toBe('steps');
    expect(c.use()?.changed).toBe(true);
    expect(c.life.read(board.id)?.load).toBe(n===1?'arrow':'pin');
    expect(c.ticket()?.tool).toMatchObject({start:1,aim:2});
    expect(c.use()?.changed).toBe(true);
    expect(settle(c.life,board,()=>{throw Error('early');})).toBe(false);
    expect(c.ticket()?.at).toBe('back');
    expect(c.use()?.changed).toBe(true);
    expect(c.life.read(board.id)?.choice).toBe('fixed');
    c.finish();
    c.visit.city.tick(board.again!+.1);
  }
  expect(c.total()).toBe(2);
});

test('wrong signs cost nothing, stamps survive title, the third traveller does not repeat the first',()=>{
  const shelf=new SaveShelf('after-mission-6');
  let c=counter(slip,shelf);
  for(const [n,stop] of ['seats','clock','paste','seats'].entries()){
    const t=c.ticket()!;
    expect(t.occurrence).toBe(n+1);
    expect(c.use()?.changed).toBe(true);
    const answer=n%3;
    expect(c.use((answer+1)%3)?.changed).toBe(false);
    expect(c.life.read(slip.id)?.step).toBe('match');
    c.visit.keep();
    c=counter(slip,shelf);
    c.visit.city.tick(900);
    expect(c.ticket()?.at).toBe('point');
    expect(c.use(answer)?.changed).toBe(true);
    expect(c.ticket()?.at).toBe(stop);
    expect(take(c.life,slip,t,0,c.time())).toBeNull();
    expect(c.use()?.changed).toBe(true);
    expect(c.life.read(slip.id)).toMatchObject({choice:stop,pending:n?'repeat':'job'});
    c.finish();
    expect(c.total()).toBe(1);
    c.visit.city.tick(slip.again!+.1);
  }
});

test.each(['cliff','fan','moon'])('the old roof punch keeps %s without replacing either Station roof find',choice=>{
  const shelf=new SaveShelf('all-over'), c=counter(punch,shelf);
  const hint=lane.clues.find(clue=>clue.at==='hook')!;
  expect(hint.read(c.life,10)).toContain('hook');
  c.use(['cliff','fan','moon'].indexOf(choice));
  expect(c.life.read(punch.id)?.choice).toBe(choice);
  expect(settle(c.life,punch,()=>{throw Error('secret payout');})).toBe(false);
  c.visit.keep();
  const loaded=counter(punch,shelf.copy());
  expect(loaded.ticket()).toBeNull();
  expect(hint.read(loaded.life,10)).toBeUndefined();
  expect(loaded.life.read(punch.id)?.choice).toBe(choice);
});
