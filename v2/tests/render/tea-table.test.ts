import { expect, it } from 'vitest';
import { servingCounter, teaGrille, brassKey } from '../../src/cityscape/tea-shutter';
import { teaCounter } from '../../src/cityscape/tea-wall';
import { FACES, east, south } from '../../src/chapter/tea-layout';
import { PROBLEMS } from '../../src/chapter/xiangqi';
import { letteredTops, teaSetting } from '../../src/cityscape/tea-table';

it('fits the cups, case, board and playing men on the original table',()=>{
  for(const {board} of PROBLEMS) {
    const g=teaSetting(board);
    let extent=0;
    for(let i=0;i<g.pos.length;i+=3)
      extent=Math.max(extent,Math.hypot(g.pos[i],g.pos[i+2]));
    expect(extent).toBeLessThan(.62);
    expect(g.pos.every(Number.isFinite) && g.nor.every(Number.isFinite)).toBe(true);
    expect(g.triangleCount).toBeLessThan(5000);
    expect(Math.max(...g.idx)).toBeLessThan(g.vertexCount);
  }
});

it('sets the correct colour and piece face on every intersection used by the puzzle',()=>{
  for(const {board} of PROBLEMS) {
    const geo=letteredTops(board);
    const pos=geo.getAttribute('position'), uv=geo.getAttribute('uv'), normals=geo.getAttribute('normal');
    expect(pos.count).toBe(8+26*board.length);
    for(let i=0;i<pos.count;i++) expect(normals.getY(i)).toBeCloseTo(1);
    for(const [i,man] of board.entries()) {
      const j=8+i*26, [col,row]=FACES[man.kind];
      expect(pos.getX(j)).toBeCloseTo(east(man.at),6);
      expect(pos.getZ(j)).toBeCloseTo(south(man.at),6);
      expect(pos.getY(j)).toBeCloseTo(.0245+.0138,6);
      expect(uv.getX(j)*7).toBeCloseTo(col+.5,5);
      expect((1-uv.getY(j))*9).toBeCloseTo(row+7.5,5);
    }
    geo.dispose();
  }
});

it('keeps the hob on the counter and the kettle on its brass ring',()=>{
  const g=teaCounter();
  expect(g.pos.every(Number.isFinite) && g.nor.every(Number.isFinite)).toBe(true);
  expect(Math.max(...g.idx)).toBeLessThan(g.vertexCount);
  expect(g.triangleCount).toBeLessThan(9000);
  const centre:number[]=[], feet=new Set<string>();
  for(let i=0;i<g.pos.length;i+=3) {
    const dx=g.pos[i]+.25, dz=g.pos[i+2]-.46, y=g.pos[i+1];
    if (Math.abs(y-.9)<.0001 && Math.abs(Math.abs(dx)-.345)<.0001 && Math.abs(Math.abs(dz)-.325)<.0001)
      feet.add(Math.sign(dx)+'/'+Math.sign(dz));
    if (Math.hypot(dx,dz)<.28) centre.push(y);
  }
  expect(feet.size).toBe(4);
  expect(Math.min(...centre)).toBeCloseTo(.994,4);
  expect(centre.filter(y=>Math.abs(y-1.035)<.0001).length).toBeGreaterThanOrEqual(96);
});

it('lifts the display behind the counter and keeps both inside the guides',()=>{
  const edge=(g:ReturnType<typeof servingCounter>,axis:number)=>g.pos.filter((_,i)=>i%3===axis);
  const grille=teaGrille(), counter=servingCounter(), key=brassKey();
  for(const g of [grille,counter,key]){
    expect(g.pos.every(Number.isFinite) && g.nor.every(Number.isFinite)).toBe(true);
    expect(Math.max(...g.idx)).toBeLessThan(g.vertexCount);
    expect(Math.max(...edge(g,0).map(Math.abs))).toBeLessThan(1.115);
  }
  expect(Math.max(...edge(grille,2))).toBeLessThan(Math.min(...edge(counter,2)));
  expect(Math.max(...edge(counter,2))).toBeLessThan(.395);
  expect(Math.min(...edge(counter,1))+2.54).toBeGreaterThan(2.5);
  expect(Math.min(...edge(grille,1))+1.38).toBeGreaterThan(2.5);
  expect(grille.triangleCount+counter.triangleCount+key.triangleCount).toBeLessThan(7600);
});
