import { expect, it } from 'vitest';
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
