import { expect, it } from 'vitest';
import * as T from 'three/webgpu';
import type { Ride } from '../src/core/rides';
import type { Look } from '../src/look';
import { Geo, V3 } from '../src/look/geo';
import { SHED } from '../src/places/stack/trestle';
import { concourse } from '../src/cityscape/concourse';
import { depots } from '../src/cityscape/depots';
import { parcelMatrix, PostTrain } from '../src/cityscape/post-train';
import { legs } from '../src/ground/atlas';
import { stackRail } from '../src/ground/stack-rail';

function staticShed(phone: boolean) {
  const g = new Geo();
  concourse(g, { tier: { name: phone ? 'phone' : 'desktop' }, lamp() {} } as unknown as Look);
  return g;
}

it('holds the open staircase view to the face of the station clock', () => {
  // Spring-arm eyes from Train Street, its stair approach and two landings.
  const eyes = [[12.382,251.532,-13.3], [12.38,251.383,-3.255], [11.511,251.383,9.815],
    [8.49,252.616,19.493], [13.673,255.149,28.25]];
  for (const phone of [true,false]) {
    const g = staticShed(phone);
    depots(g, { lamp() {} } as unknown as Look, phone);
    const mesh = new T.Mesh(g.build(),new T.MeshBasicMaterial({side:T.DoubleSide}));
    const ray = new T.Raycaster();
    for (const [x,y,z] of eyes) for (const [dx,dy] of [[0,0],[-2,0],[2,0],[0,-2],[0,2]]) {
      const eye = V3(x,y,z), aim = V3(17.5+dx,272.5+dy,73.83).sub(eye);
      ray.far = aim.length();
      ray.set(eye,aim.normalize());
      expect(ray.intersectObject(mesh), 'clock from '+eye.toArray()).toHaveLength(0);
    }
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
});

it('leaves the fighting height clear in all four railway courts with a pool of working light at each', () => {
  for(const phone of [true,false]) {
    const g = new Geo();
    const lamps: { x:number; y:number; z:number; radius:number }[] = [];
    depots(g,{ lamp: (l:typeof lamps[number])=>lamps.push(l) } as unknown as Look,phone);
    expect(g.triangleCount).toBeLessThan(phone ? 8900 : 12000);
    for(const id of ['T-a','T-b','T-c','T-e']) {
      const [{floor:[a,b,c,d],y:[y]}]=legs(id);
      const clear = new T.Box3(V3(a+.1,y+.06,c+.1),V3(b-.1,y+3,d-.1));
      const v = (k:number) => new T.Vector3().fromArray(g.pos,g.idx[k]*3);
      let blocked = false;
      for (let i=0;i<g.idx.length && !blocked;i+=3)
        blocked = clear.intersectsTriangle(new T.Triangle(v(i),v(i+1),v(i+2)));
      expect(blocked,id).toBe(false);
      const centre = clear.getCenter(new T.Vector3());
      expect(lamps.some(l=>l.x>a&&l.x<b&&l.z>c&&l.z<d&&centre.distanceTo(V3(l.x,l.y,l.z))<l.radius),id).toBe(true);
    }
  }
});

it('keeps parcels on the rails, clear of the shed, above the Steps crossing and continuous through the seam', () => {
  const { deck, rail, radius, west, east, z } = SHED;
  const trackY = deck + rail;
  const out = new T.Matrix4(), p = new T.Vector3(), prev = new T.Vector3();
  // Cull everything except the volume of the two straight runs and both
  // returns. Test actual triangles of supports, signs, rims, and braces.
  const all = staticShed(false);
  const tri: T.Triangle[] = [];
  const belt = new T.Box3(V3(west-2,trackY-1.48,z-1.88), V3(east+2,trackY-.263,z+1.88));
  for (let i=0;i<all.idx.length;i+=3) {
    const v = (k:number) => new T.Vector3().fromArray(all.pos,all.idx[i+k]*3);
    const t = new T.Triangle(v(0),v(1),v(2));
    if (belt.intersectsTriangle(t)) tri.push(t);
  }
  const unit = new T.Box3(V3(-.55,-1.444,-.361),V3(.55,-.284,.361));
  const cargo = new T.Box3();
  const inverse = new T.Matrix4(), local = new T.Triangle();
  for (let i=-1;i<=800;i++) {
    parcelMatrix(out,i/800);
    p.setFromMatrixPosition(out);
    const dx = p.x - Math.max(west,Math.min(east,p.x));
    expect(Math.hypot(dx,p.z-z)).toBeCloseTo(radius,5);
    expect(p.y).toBeCloseTo(trackY,5);
    if (i>=0) expect(p.distanceTo(prev)).toBeLessThan(.093);
    cargo.copy(unit).applyMatrix4(out);
    if(cargo.min.x<28 && cargo.max.x>24) expect(cargo.min.y-deck).toBeGreaterThan(3.3);
    // On a bend the axis-aligned box sweeps into the hub. Check each
    // candidate against the same box in the actual rotating carrier frame.
    inverse.copy(out).invert();
    expect(tri.find(t=>{
      if (!cargo.intersectsTriangle(t)) return false;
      local.copy(t);
      local.a.applyMatrix4(inverse);
      local.b.applyMatrix4(inverse);
      local.c.applyMatrix4(inverse);
      return unit.intersectsTriangle(local);
    }),'at '+p.toArray()).toBeUndefined();
    prev.copy(p);
  }
});

it('drives both the mail and aspects from real train travel and platform side', () => {
  const spec = stackRail();
  const station = spec.platforms.findIndex(p=>p.district==='station'), door = spec.platforms[station].door;
  const eye = V3(39,257,38);
  for(const phone of [false,true]) {
    const scene = new T.Scene(), post = new PostTrain(scene,new T.MeshBasicMaterial(),phone,station,door);
    const doors = [0,0];
    const ride = { s:0,v:0,track:{length:531},doorAt:[doors],at:null,to:station } as unknown as Ride;
    post.update(eye,ride,.5);
    const group = scene.children[0];
    const carriers = group.children.filter(m => m instanceof T.InstancedMesh);
    const lit = () => group.children.slice(2).map(m=>m.visible);
    expect(lit()).toEqual([false,true,false]);
    const parcel = carriers[0];
    const first = new T.Matrix4(), second = new T.Matrix4();
    parcel.getMatrixAt(0,first);
    ride.s=36;ride.at=station;ride.to=null;
    doors[1-door] = 1;
    post.update(eye,ride,.5);
    expect(lit()).toEqual([true,false,false]);
    parcel.getMatrixAt(0,second);
    expect(second.equals(first)).toBe(false);
    doors[door] = 1;
    post.update(eye,ride,1);
    expect(lit()).toEqual([false,false,true]);
    parcel.getMatrixAt(0,first);
    expect(second.equals(first)).toBe(true);
    const actual = staticShed(phone).triangleCount + carriers.reduce((t,m)=>t + m.count*m.geometry.index!.count/3,0);
    expect(actual).toBeLessThan(phone ? 13500 : 21000);
    post.update(V3(-116,190,37),ride,1);
    expect(group.visible).toBe(false);
  }
});
