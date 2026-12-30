import { expect, it } from 'vitest';
import { RECIPES } from '../../src/audio/sfx';
import type { S } from '../../src/audio/synth';
import { SFX_IDS } from '../../src/audio/types';

it('keeps the ceramic contacts close and separates each swallow from the next mouthful', () => {
  const calls:{kind:string;f:number;t?:number;dur:number;peak:number}[]=[];
  const add=(kind:string)=>(c:typeof calls[number])=>calls.push({...c,kind});
  const voice={tone:add('tone'),noise:add('noise'),ring:add('ring')} as unknown as S;
  for (const id of ['dish-lift','dish-down','sip','bite'] as const) {
    const fx=RECIPES[id];
    expect(SFX_IDS).toContain(id);
    expect(fx.ref).toBeLessThan(3);
    expect(fx.ui).toBeFalsy();
    calls.length=0;
    fx.fn(voice);
    expect(Math.max(...calls.map(c=>(c.t ?? 0)+c.dur))).toBeLessThan(.4);
    expect(Math.max(...calls.map(c=>c.peak))).toBeLessThan(.3);
    if (id==='sip') {
      expect(calls.some(c=>(c.t??0)>.17&&c.f<320)).toBe(true);
      expect(calls.some(c=>c.kind==='noise'&&c.f>1500)).toBe(true);
    } else if (id==='bite') {
      expect(calls.filter(c=>c.kind==='noise'&&c.f>2000)).toHaveLength(5);
    } else {
      const rings=calls.filter(c=>c.kind==='ring');
      expect(rings).toHaveLength(id==='dish-lift'?1:2);
      expect(rings.every(c=>c.f>1800)).toBe(true);
    }
  }
});
