import { expect, it } from 'vitest';
import type { DataTexture } from 'three/webgpu';
import { Cut } from '../../src/zone/roosts/feathers';
import { coat } from '../../src/zone/roosts/down';

it('keeps both shoulders on the outside of the breast with their lit sides out',()=>{
  const c=new Cut(1,true);
  for(const side of [-1,1]){
    const wing=c.parts.find(q=>q.joint===(side>0 ? 'right' : 'left'))!;
    let shoulder=0;
    for(let i=wing.start;i<wing.end;i+=3) {
      const x=side*c.pos[i]!, y=c.pos[i+1]!, z=c.pos[i+2]!;
      if(z<0) continue;
      // A 37 mm half-section fits inside the breast here. The former
      // shoulder ran right through it, then appeared as a cut in the wing.
      if (z<.045 && y>.087 && y<.13) {
        expect(x).toBeGreaterThan(.037);
        shoulder++;
      }
      expect(side*c.norm[i]!).toBeGreaterThan(0);
      expect(Math.hypot(c.norm[i]!,c.norm[i+1]!,c.norm[i+2]!)).toBeCloseTo(1,5);
    }
    expect(shoulder).toBeGreaterThan(2);
  }
});

it('keeps the two bars and brass stamp apart on one feather sheet',()=>{
  const m=coat();
  const sheets=new Set<DataTexture>();
  type Ink={traverse:(visit:(n:{isTextureNode?:boolean;value:DataTexture})=>void)=>void};
  (m.colorNode as unknown as Ink).traverse(n=>{if(n.isTextureNode) sheets.add(n.value);});
  expect(sheets.size).toBe(1);
  const {width,height,data}=[...sheets][0]!.image;
  if(!data) throw Error('Missing vane pixels');
  expect(width*height*4).toBeLessThanOrEqual(192*192*4);
  const cut=new Cut(1,true), uv=cut.surface;
  let first=1, last=0, band=1;
  for(let i=0;i<uv.length;i+=4) {
    if(uv[i+2]!<0) band=Math.min(band,uv[i+1]!);
    if(uv[i+2]!>1) {
      first=Math.min(first,uv[i+1]!);
      last=Math.max(last,uv[i+1]!);
    }
  }
  expect(last).toBeGreaterThan(first);
  expect(last).toBeLessThan(band);
  for(const t of [.25,.50,.75]) {
    const row=Math.floor(height*(first+(last-first)*t));
    let bars=0, dark=false;
    for(let u=0;u<width;u++) {
      const next=data[4*(row*width+u)+3]!<100;
      if(next && !dark) bars++;
      dark=next;
    }
    expect(bars).toBe(2);
  }
  m.dispose();
});
