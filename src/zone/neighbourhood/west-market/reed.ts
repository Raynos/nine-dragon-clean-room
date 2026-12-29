import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import { BRASS, WOOD, can, plain, turned } from '../../../look/things/make';

export const rice = plain([.96, .79, .48], { wet: .19 });
export const dyed = plain([1.43, .85, .066], { wet: .32 });
export const pale = plain([.63, .382, .133], { wet: .36 });
export const dark = plain([.208, .083, .034], { wet: .34 });
export const ink = plain([.036, .05, .066], { wet: .61 });
export const lead = plain([.347, .334, .357], { wet: .82 });
export const red = plain([.66, .069, .039], { wet: .43 });
export const blue = plain([.018, .247, .254], { wet: .4 });
export const coal = plain([2.05, 1.02, .3]);

/** A test token wraps through each handle, even the one turned to the wall. */
export function basket(s: Shape, [x, y, z]: V3, kind: 'open' | 'tag' | 'pair' | 'rice'): void {
  const full = kind !== 'open';
  turned(s, [x,y,z], [[0,0],[.166,0],[.233,.204],[.213,.236],[.199,.2],[.15,.035],[0,.035]], pale, 12);
  for (let i = 0; i < 4; i++) {
    const r = .177 + i * .018, up = .035 + i * .057;
    turned(s, [x,y+up,z], [[r,0],[r+.006,.017]], i === 3 ? dark : i % 2 ? rice : dark, 12);
  }
  if (full) turned(s, [x,y+.19,z], [[.201,0],[.124,.049],[0,.066]], rice, 10);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, u = Math.cos(a), v = Math.sin(a);
    s.tube([[x+.173*u,y+.012,z+.173*v],[x+.239*u,y+.218,z+.239*v]], .008, pale, 4);
  }
  for (const sign of [-1,1]) {
    const a = x + .219 * sign;
    s.tube([[a,y+.206,z-.08],[a+.024*sign,y+.331,z-.048],[a+.024*sign,y+.331,z+.048],[a,y+.206,z+.08]],
      .018, sign === 1 ? dark : rice, 5);
    if (kind === 'pair') {
      s.tube([[a,y+.323,z],[a+.035*sign,y+.212,z+.06]], .009, blue, 5);
      can(s, [a+.035*sign,y+.199,z+.06], .036, .029, BRASS, 7);
    }
  }
  if (kind === 'tag') {
    s.box([x-.086,y+.064,z+.225],[x+.086,y+.201,z+.245], BRASS);
    for (let i = 0; i < 3; i++)
      s.box([x-.05+.04*i,y+.087,z+.244],[x-.036+.04*i,y+.141+.02*i,z+.251], ink);
  }
}

export function table(s: Shape, half: number, up: number): void {
  for (const x of [-half+.093, half-.093]) for (const z of [-.18,.18]) {
    s.box([x-.038,0,z-.036],[x+.038,up,z+.036], WOOD);
    s.box([x-.044,.027,z-.043],[x+.044,.109,z+.043], ink);
  }
  s.box([-half+.072,up-.137,-.19],[half-.072,up-.026,.19], dark);
  for (let i = 0; i < 3; i++) {
    const z = -.299 + i * .2;
    s.box([-half,up-.052,z],[half,up,z+.196], i === 1 ? dark : WOOD, { bevel: .007 });
  }
}

export function band(s: Shape, [x,y,z]: V3, radius: number, paint: Paint = dyed): void {
  for (const level of [0,.049,.095])
    can(s, [x,y+level,z], radius+.009, .039, level === .049 ? red : paint, 8);
  s.tube([[x,y+.085,z+radius],[x+.071,y+.075,z+radius+.052],[x+.113,y-.119,z+radius+.089]], .018, paint, 6);
  s.tube([[x,y+.085,z+radius],[x-.061,y+.106,z+radius+.079],[x-.046,y-.04,z+radius+.115]], .015, paint, 6);
}
