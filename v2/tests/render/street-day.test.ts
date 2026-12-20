import { Box3, Vector3 } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { citySky } from '../../src/look/street-day';
import { LampField } from '../../src/look/lamps';

// A low awning over half a street, with a single opening to its right.
// Keep the direct sun colour black to measure just the redirected skylight.
function underAwning(blocked: boolean, k: number) {
  const nx = 11, ny = 4, nz = 9, n = nx * ny * nz;
  const solid = new Uint8Array(8 * n), sky = new Float32Array(n);
  const acc = new Float32Array(n * 3), direction = new Float32Array(n * 4);
  const at = (x: number, y: number, z: number) => (z * 2 * ny + y) * 2 * nx + x;
  for (let z = 0; z < 2 * nz; z++) {
    for (let x = 0; x <= 11; x++) solid[at(x, 4, z)] = 1;
    if (blocked) solid[at(10, 3, z)] = 1;
  }
  citySky({ nx, ny, nz }, solid, sky, { dir: new Vector3(0, 1, 0), color: [0, 0, 0], k }, acc, direction);
  const i = (4 * ny + 1) * nx + 4;
  return { open: sky[i], red: acc[3 * i], blue: acc[3 * i + 2], court: acc[3 * (i + 3) + 2] };
}

it('allows cool daylight into a covered bay only through an unblocked side', () => {
  const day = underAwning(false, 1);
  expect(day.open).toBe(0);
  expect(day.blue).toBeGreaterThan(day.red);
  expect(day.red).toBeGreaterThan(0);
  expect(day.court).toBe(0);
  expect(underAwning(true, 1).blue).toBe(0);
  expect(underAwning(false, 0).blue).toBe(0);
});

it('reuses daylight through every Feed 08 state and produces the full bake in both textures', () => {
  const bounds = new Box3(new Vector3(2.3,-1,1.3),new Vector3(17.7,9.6,12.8));
  function street(cache: boolean) {
    const field = new LampField(new Vector3(), new Vector3(23,12,16), 1.25);
    field.owner = 'roof';
    field.occlude(0,6,0, 13,6.35,16);
    field.occlude(5,0,1, 5.3,7,11);
    field.owner = null;
    field.daylight = { dir: new Vector3(-.47,.866,.171), k:.76, city:true, color:[1,.87,.59], left:.36,
      circuit: cache ? bounds : undefined };
    for(const [x,y] of [[8,2],[12,5],[20,3]]) {
      field.add({x,y,z:7,r:1,g:.36,b:.1,power:8,radius:4.5});
    }
    return field;
  }
  const quick = street(true), full = street(false);
  const spy = vi.spyOn(quick as unknown as { bakeDay(): void },'bakeDay');
  quick.bake(); full.bake();
  const compare = () => {
    expect(quick.texture.image.data).toEqual(full.texture.image.data);
    expect(quick.dirTexture.image.data).toEqual(full.dirTexture.image.data);
    expect(quick.sky).toEqual(full.sky);
  };
  compare();
  const original = (quick.texture.image.data as Uint16Array).slice();
  for (const bits of [0,1,3,2,0,3]) {
    for(const f of [quick,full]) for(let i=0;i<2;i++) f.lamps[i].power = bits & (1<<i) ? 8 : .128;
    quick.bake(bounds.clone()); full.bake();
    compare();
    if (bits === 3) expect(quick.texture.image.data).toEqual(original);
    else expect(quick.texture.image.data).not.toEqual(original);
  }
  expect(spy).toHaveBeenCalledTimes(1);
  // Each invalidation is followed by a repeated circuit change. Compare
  // partial updates here because the shadow outside the patch stays baked.
  const sunChanges = [
    (f:LampField) => { f.daylight!.k = .27; },
    (f:LampField) => { f.daylight!.dir.x = -.67; },
    (f:LampField) => { f.daylight!.color[1] = .63; },
    (f:LampField) => f.occlude(9,3,7, 11,5,8),
    (f:LampField) => f.drop('roof'),
  ];
  for(const [i,change] of sunChanges.entries()){
    for(const f of [quick,full]) { change(f); f.bake(bounds); f.bake(bounds); }
    compare();
    expect(spy).toHaveBeenCalledTimes(i+2);
  }
  for(const f of [quick,full]){ f.move(new Vector3(2.5,0,-1.25)); f.bake(bounds); }
  compare();
});
