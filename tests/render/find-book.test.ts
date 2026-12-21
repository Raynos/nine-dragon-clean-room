import { expect, it } from 'vitest';
import { CACHES } from '../../src/chapter/finds';
import { byDiscovery, SLIPS } from '../../src/chapter/red-tags';
import { cacheModel } from '../../src/cityscape/street-finds';
import { findPage } from '../../src/game/find-book';
import { modelPreview } from '../../src/game/model-preview';

it('uses the most recent discovery first and keeps uncollected tags out of the log', () => {
  const keys = CACHES.map(c=>c.id);
  expect(byDiscovery(['second-latch'])).toEqual([]);
  expect(findPage([],0)).toBe('');
  const all = byDiscovery([...keys,'tea-room',keys[0]]);
  expect(all).toEqual(CACHES.slice().reverse());
  for (const item of CACHES) {
    const mate = CACHES.find(c=>c.place===item.place && c!==item)!;
    const one = findPage(byDiscovery(['green-key',item.id]),0);
    expect(one).toContain(item.title);
    expect(one).toContain(SLIPS[item.id].note);
    expect(one).toContain('id="other-tag" hidden');
    expect(one).toContain(SLIPS[mate.id].hint);
    expect(one).not.toContain(mate.title);
    expect(one).not.toContain('data-page="prev"');
    const pair = findPage(all,all.indexOf(item));
    expect(pair).not.toContain('id="other-tag"');
    expect(pair).toContain('data-index="'+all.indexOf(mate)+'"');
    expect(pair).toContain(mate.title);
  }
});

it('shows the street models from both sides, leaves a clear margin and clears the previous turn', () => {
  const w=180,h=136;
  for (const c of CACHES) {
    const draw=modelPreview(cacheModel(c.id),w,h);
    const out=new Uint8ClampedArray(w*h*4);
    draw(out,.43);
    const first=out.slice();
    for (let i=0;i<12;i++) {
      const yaw=i*Math.PI/6;
      draw(out,yaw);
      let solid=0, edge=0;
      for(let j=3;j<out.length;j+=4) if (out[j]) {
        solid++;
        const pixel=(j-3)/4;
        if (pixel<w || pixel>=w*(h-1) || pixel%w===0 || pixel%w===w-1) edge++;
      }
      expect(edge,c.id).toBe(0);
      expect(solid,c.id).toBeGreaterThan(.08*w*h);
    }
    expect(out.some((n,i)=>n!==first[i]),c.id).toBe(true);
    draw(out,.43);
    expect(out.every((n,i)=>n===first[i]),c.id).toBe(true);
  }
});
