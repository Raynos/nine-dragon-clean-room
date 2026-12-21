import { describe, it, expect } from 'vitest';
import type { WorkSound } from '../../src/audio/work-sounds';
import { Workshops } from '../../src/chapter/workshops';
import type { Vec } from '../../src/core/hook';
import type { Game } from '../../src/game/game';
import { ORDER, type District } from '../../src/ground/atlas';

function listen([x,y,z]:number[], last?:string, advance=6, locked?:District) {
  const sound=new Workshops(), heard:{id:WorkSound;at:Vec;t:number}[]=[];
  const g={time:0,hero:{pos:{x,y:y+250,z}},fight:{fighter:{}},connections:{isOpen:(d:District)=>!locked||ORDER.indexOf(d)<ORDER.indexOf(locked)},
    log:{flag:()=>false,isDone:()=>false}, chapter:{
      blackout:{state:{flatsOn:!last||last==='crew',last}},station:{jam:false},
      fishPump:{state:{oxygen:1}},stepsFire:{state:{phase:'idle'}},
      battery:{state:{theatreLit:last!=='dark'}},surge:{state:{phase:'idle'}},
    },
  } as unknown as Game;
  const tick=()=>sound.update(g,{work:(id,at)=>heard.push({id,at,t:g.time})});
  for(let i=0;i<advance*60;i++){g.time=i/60;tick();}
  return {g,tick,heard,ids:heard.map(s=>s.id)};
}
describe('the sound behind each door',()=>{
  it('lets the player hear three separate machines upstairs and a fourth by hand',()=>{
    const {heard,ids}=listen([-82,0,-31]);
    expect(new Set(heard.filter(s=>s.id==='stitch').map(s=>s.at.x)).size).toBe(3);
    expect(ids).toContain('crank');
    expect(new Set(listen([-82,0,-31],'cable').ids)).toEqual(new Set(['crank']));
    expect(new Set(listen([-82,0,-31],'crew').ids)).toEqual(new Set(['stitch']));
  });
  it('respects the current circuit and the closed floors across the ceiling',()=>{
    expect(listen([42,-30,-57]).ids).toContain('bur');
    expect(listen([42,-30,-57],'dark').ids).not.toContain('bur');
    expect(listen([42,-30,-57],undefined,6,'ward').ids).not.toContain('bur');
    expect(listen([42,0,-57]).ids).not.toContain('bur');
  });
  it('ties platform shutters, pump, cobbler and pressure to their places, and never catches up missed beats',()=>{
    expect(listen([50,11,12]).ids).toContain('shutter');
    expect(listen([-58,6,56]).ids).toContain('bubbles');
    expect(listen([-81,0,84]).ids).toContain('hammer');
    const {g,tick,heard,ids}=listen([46,-60,48],undefined,12);
    expect(ids).toContain('pipe');
    expect(ids.length).toBeGreaterThan(listen([18,-60,48],undefined,12).ids.length);
    const n=heard.length;g.time=300;tick();tick();tick();
    expect(heard.length-n).toBe(1);
  });
});
