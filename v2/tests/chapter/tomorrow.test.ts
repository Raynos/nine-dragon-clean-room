import { bookSheet, leaf } from '../../src/game/delivery-book';
import { describe, expect, it } from 'vitest';
import * as scripts from '../../src/chapter/script';
import { CHAPTER_LINES } from '../../src/chapter/dialogue';
import { streetLog } from '../../src/chapter/ledger';
import { read, write } from '../../src/game/save';
import { walk } from './walk';

type Run = Awaited<ReturnType<typeof walk>>;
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
});
