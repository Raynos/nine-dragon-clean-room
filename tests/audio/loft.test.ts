import { expect, it } from 'vitest';
import { RECIPES } from '../../src/audio/sfx';
import type { S } from '../../src/audio/synth';
import { SFX_IDS } from '../../src/audio/types';

it('keeps individual pigeons local with two separate feet and a short rolling call', () => {
  const calls:{f:number;t?:number;dur:number;peak:number}[]=[];
  const add=(c:typeof calls[number])=>calls.push(c);
  const voice={tone:add,noise:add,ring:add} as unknown as S;
  for (const id of ['pigeon-clap','pigeon-feet','pigeon-coo'] as const) {
    calls.length=0;
    const fx=RECIPES[id];
    expect(SFX_IDS).toContain(id);
    expect(fx.ref).toBeLessThan(4);
    expect(fx.ui).toBeFalsy();
    fx.fn(voice);
    expect(calls.length).toBeGreaterThan(1);
    const end=Math.max(...calls.map(c=>(c.t ?? 0)+c.dur));
    if (id==='pigeon-coo') {
      expect(calls.filter(c=>c.f<295).length).toBeGreaterThan(3);
      expect(end).toBeGreaterThan(.5);
      expect(end).toBeLessThan(.7);
    } else if (id==='pigeon-feet') {
      const starts=[...new Set(calls.map(c=>c.t??0))];
      expect(starts).toHaveLength(2);
      expect(starts[1]).toBeGreaterThan(.01);
      expect(starts[1]).toBeLessThan(.03);
    } else expect(end).toBeLessThan(.11);
    for (const c of calls) expect(c.peak).toBeLessThan(.35);
  }
});
