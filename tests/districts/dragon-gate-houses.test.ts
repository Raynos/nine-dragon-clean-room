import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import { POSTS, stops } from '../../src/districts/dragon-gate/square';
import { floor, Hands, yard } from '../move/hands';
import { card } from '../../src/districts/dragon-gate/card';
import { FLOOR, HOUSES } from '../../src/districts/dragon-gate/plan';
import type { Packed } from '../../src/page/city-file';
import { solidsOf, type CityPiece } from '../../src/page/pieces';
import { undress } from '../../src/zone/city/undress';

it('a blade meets iron on all four lamps and stone on the gate plinths', async () => {
  const { phys } = await yard(stops());
  try {
    phys.step();
    // The recorded cut at the west lamp reached (-9.476, 251.469, 103.660).
    for (const [x, z] of POSTS) {
      const strike = phys.cast(x + .024, 251.469, z + .5, 0, 0, -1, .6);
      expect(strike?.t).toBeCloseTo(.34, 3);
      expect(strike?.floor).toBe('metal');
    }
    for (const x of [-12.8, -5.3]) {
      const stone = phys.cast(x, FLOOR + .22, 84.85, 0, 0, -1, .8);
      expect(stone?.t).toBeCloseTo(.5, 3);
      expect(stone?.floor ?? 'stone').toBe('stone');
    }
  } finally { phys.world.free(); }
});

it('keeps the tea house position, height and facing while seating its footprint, once', () => {
  const house: CityPiece = { id:'3390', kind:'shell', g:'463', dist:0, shape:'homes',
    c:[-14.2,254.8,94.4], size:[7.4,9.6,6.6], yaw:-90, mat:'timber' };
  const other = { ...house, c:[-14.2,279.8,94.4] }, square = { ...house, yaw:0 };
  const file = { city:{ pieces:[house,other,square], land:{}, counts:{ pieces:3 } },
    drawn:{ rows:[], bars:[] } } as unknown as Packed;
  const plain = { ...card, carved:[] };
  undress(file,[plain]);
  const [tea,above,straight] = file.city.pieces;
  expect(tea).toEqual({ ...house, size:[6.6,9.6,7.4] });
  expect(above).toBe(other);
  expect(straight).toBe(square);
  undress(file,[plain]);
  expect(file.city.pieces[0]).toBe(tea);
});

const film = `.vite/films/${now.file.split('/').pop()!}`;
it.skipIf(!existsSync(film))('feels all four sides of every original house against the street plan', async () => {
  const file = JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
  const fronts = Object.entries(HOUSES).filter(([id]) => !id.startsWith('south'));
  const homes = new Set(file.city.pieces.filter(p => p.shape==='homes' && fronts.some(([,b]) =>
    Math.abs(2*p.c[0]-b[0]-b[1])<.01 && Math.abs(2*p.c[2]-b[2]-b[3])<.01 && Math.abs(p.c[1]-p.size[1]/2-FLOOR)<.01)).map(p=>p.id));
  expect(homes.size).toBe(14);
  undress(file,[card]);
  const built = file.city.pieces.filter(p => homes.has(p.id.split('.')[0]!));
  const place = await yard([floor(FLOOR,40,0,111), ...built.flatMap(solidsOf)]), { phys } = place;
  try {
    phys.step();
    for (const [id,[x0,x1,z0,z1,roof]] of fronts) {
      const x = (x0+x1)/2, z = (z0+z1)/2;
      for (const y of [FLOOR+1.14,roof-.12]) for (const side of [-1,1]) {
        const along = phys.cast(x+side*((x1-x0)/2+.17),y,z,-side,0,0,1);
        const across = phys.cast(x,y,z+side*((z1-z0)/2+.17),0,0,-side,1);
        expect(along?.t,`${id} x face`).toBeCloseTo(.17,3);
        expect(across?.t,`${id} z face`).toBeCloseTo(.17,3);
      }
    }
    // A sighted cut at the cake shop hit empty air 40 cm before its wall.
    expect(phys.cast(-17,251.55,98.45,0,0,-1,1)?.t).toBeCloseTo(.75,3);
    // The tea shop corner sits on the approach to the cable car.
    phys.addStatic(stops());
    phys.step();
    // Walk the tea house recess. The side jambs, transom and staff
    // gate stay shut. A step on the mosaic should sound like tile.
    for (const x of [-12.33,-11.07]) expect(phys.cast(x,251.55,98.45,0,0,-1,1)?.t).toBeCloseTo(.75,3);
    expect(phys.cast(-11.7,252.65,98.45,0,0,-1,1)?.t).toBeCloseTo(.75,3);
    expect(phys.cast(-11.7,251.55,98.45,0,0,-1,2)?.t).toBeCloseTo(1.92,3);
    expect(phys.cast(-11.7,251,96.9,0,-1,0,1)?.floor).toBe('tile');
    const guest = new Hands(place, { x:-11.7, y:FLOOR+.03, z:99.2 });
    guest.stick(0,-1);
    guest.run(.75);
    expect(guest.hero.pos.z).toBeCloseTo(96.88,2);
    expect(guest.hero.grounded).toBe(true);
    guest.stick(0,1);
    expect(guest.run(.9,()=>guest.hero.pos.z>99)).toBe(true);
    guest.remove();
    const h = new Hands(place, { ...card.spots.first!.at, y:FLOOR+.03 });
    h.stick(0,-1);
    expect(h.run(5.65,()=>h.hero.pos.z<88),JSON.stringify(h.hero.pos)).toBe(true);
    expect(h.hero.grounded).toBe(true);
    expect(h.hero.pos.x).toBeLessThan(-9.8);
  } finally { phys.world.free(); }
});
