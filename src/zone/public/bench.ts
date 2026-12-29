// Reused boards, dyed cord and hardware at the receiving streets.
import { P, type Paint, type Shape } from '../../look/hall/paints';

export type Move = (time: number, hand: number) => void;
const dye = (...tint: [number,number,number]): Paint => ({scan:'plain', tint, grime:.18});
export const cream = dye(.88,.72,.47), jade = dye(.041,.367,.229), blue = dye(.05,.137,.305);
export const chalk = dye(.98,.973,.81), red = dye(.76,.054,.029), ochre = dye(.88,.38,.058);
export const bronze: Paint = {...P.brass,metal:.54}, steel = P.iron;

export function bench(s: Shape, h: number, width: number, edge: Paint): void {
  for (const x of [-width+.05,width-.05]) {
    for (const z of [-.151,.151]) s.box([x-.027,-.016,z-.03],[x+.027,h,z+.03],P.wood);
    s.box([x-.03,.157,-.183],[x+.03,.208,.183],edge);
  }
  s.box([-width+.021,.183,-.05],[width-.021,.238,.05],P.wood);
  s.box([-width,h-.052,-.202],[width,h,.202],P.planks,{bevel:.008});
  s.box([-width+.01,h-.044,.201],[width-.01,h-.015,.21],edge);
}
