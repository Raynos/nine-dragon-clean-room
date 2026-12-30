import { expect, it } from 'vitest';
import { coast, waterfront } from '../../../src/look/light/harbour';
import { pavement, WATERFRONT } from '../../../src/look/light/kowloon/pavement';
import { FLATS, PODIUM } from '../../../src/look/light/kowloon/podium';

it.each([false,true])('keeps the upper floors on a continuous commercial plinth, phone %s',phone => {
  const blocks = waterfront(phone);
  const repeats = new Set<number>();
  let bases = 0, ledge = 0;
  for (let i = 0; i<blocks.length; i++) {
    const b = blocks[i]!;
    if (b.part === FLATS && blocks[i-1]?.part !== PODIUM) throw Error('Floating flats');
    if (b.part !== PODIUM) continue;
    const t = blocks[i+1]!;
    if (t.part !== FLATS || t.x!==b.x || t.z!==b.z || t.turn!==b.turn || b.base!==0 || t.base!==b.high) throw Error('Disconnected support');
    if (b.wide<t.wide+1.9 || b.deep<t.deep+1.9) throw Error('Overhanging apartments');
    const next = blocks[i+2];
    if (next?.x===b.x && next?.z===b.z) {
      expect(b.high+t.high).toBeCloseTo(next.base,5);
      expect(next.deep).toBeLessThan(t.deep);
      expect(next.wide).toBeLessThan(t.wide);
    }
    ledge+=b.wide*b.deep-t.wide*t.deep;
    repeats.add(b.high);
    bases++;
  }
  expect(repeats.size).toBeGreaterThanOrEqual(3);
  expect(bases).toBeGreaterThan(330);
  expect(ledge/bases).toBeGreaterThan(240);
});

it.each([false,true])('lets the shop throw light from the street and the tower cast its full shadow, phone %s',phone=>{
  const b={x:-800,z:60,base:0,high:10.2,wide:50,deep:50,part:PODIUM,turn:0,seed:.2,pier:-1};
  const t={...b,base:b.high,high:102,deep:18,wide:20,part:FLATS};
  const map=pavement([b,t],phone,coast);
  const {data,width:n}=map.image;
  if (!data) throw Error("The pavement lost its shadow map");
  const value=(offset:number,channel:number)=>data[(Math.floor(n*(.5+b.z/WATERFRONT))*n+Math.floor(n*(.5+(b.x+offset)/WATERFRONT)))*4+channel]!;
  try {
    expect(value(0,1)).toBe(112);
    expect(value(18,1)).toBe(10);
    expect(value(29,1)).toBe(0);
    expect(value(29,2)+value(29,3)).toBeGreaterThan(0);
  } finally { map.dispose(); }
});
