import { expect, it } from 'vitest';
import { BufferAttribute, Scene, StaticDrawUsage, Vector3 } from 'three/webgpu';
import { Homing } from '../../src/zone/roosts/flight';
import { LoftView } from '../../src/zone/roosts/view';

const rail = { name:'loft', at:{x:87,y:330,z:90}, yaw:0, feet:[0,1], depth:6 };
it('lays the flight feathers to the sides at rest and turns both wrists on the downstroke', () => {
  const b = new Homing(rail,0);
  b.yaw = 0;
  const flock = new LoftView([b],rail.at), g=flock.mesh.geometry;
  const position = g.getAttribute('position'), array = position.array;
  const size = () => { g.computeBoundingBox(); return g.boundingBox!.getSize(new Vector3()); };
  const folded=size();
  expect(folded.z).toBeGreaterThan(.295);
  expect(folded.z).toBeLessThan(.365);
  expect(folded.y).toBeGreaterThan(.22);
  expect(folded.x).toBeLessThan(.16);
  expect(g.boundingBox!.min.y).toBeGreaterThan(-.014);
  b.spread = b.stroke = b.fan = b.tuck = 1;
  b.phase = 1.97;
  flock.draw();
  expect(size().x).toBeGreaterThan(.55);
  b.phase = 0;
  flock.draw();
  const wingUp = size();
  expect(wingUp.x).toBeLessThan(.44);
  expect(g.boundingBox!.max.y).toBeGreaterThan(.34);
  // The outer feathers reach their lowest point after the shoulder.
  b.phase = Math.PI;
  flock.draw(); size();
  const shoulderLow = g.boundingBox!.min.y;
  b.phase += .51;
  flock.draw(); size();
  expect(g.boundingBox!.min.y).toBeLessThan(shoulderLow-.015);
  expect(g.boundingBox!.min.y).toBeLessThan(-.085);
  expect(g.getAttribute('position').array).toBe(array);
  flock.end();
});

it('turns the collar with the skull without tugging the planted feet', () => {
  const b = new Homing(rail,0), flock = new LoftView([b],rail.at);
  const g = flock.mesh.geometry, p = g.getAttribute('position'), down = g.getAttribute('aQuill');
  const before = p.array.slice();
  b.gaze = .8;
  flock.draw();
  let turned = 0, still = 0;
  for (let i=0;i<p.count;i++) {
    const dx = Math.abs(p.getX(i)-before[3*i]!);
    if (before[3*i+1]! < .045) {
      expect(dx).toBe(0);
      still++;
    } else if (down.getW(i)>.6 && dx>.002) turned++;
  }
  expect(turned).toBeGreaterThan(10);
  expect(still).toBeGreaterThan(20);
  let released=0;
  flock.mesh.material.addEventListener('dispose',()=>{ released++; });
  flock.end();
  expect(released).toBe(1);
});

it('only transfers the banded guest on a held pose, preserving any pending full uploads',()=>{
  const birds=[new Homing(rail,0),new Homing(rail,1)];
  const flock=new LoftView(birds,rail.at), g=flock.mesh.geometry;
  const p=g.getAttribute('position') as BufferAttribute;
  const n=g.getAttribute('normal') as BufferAttribute;
  expect(p.usage).toBe(StaticDrawUsage);
  const full=p.count*3;
  expect(p.updateRanges).toEqual([{start:0,count:full}]);
  birds[0]!.at.y+=.22;
  flock.draw(true);
  expect(p.updateRanges).toEqual([{start:0,count:full}]);
  p.clearUpdateRanges(); n.clearUpdateRanges();
  const before=p.array[1]!;
  birds[0]!.at.y+=.19;
  flock.draw(true);
  expect(p.array[1]!-before).toBeCloseTo(.19);
  expect(p.updateRanges).toEqual(n.updateRanges);
  expect(p.updateRanges[0]!.count).toBeLessThan(full*.56);
  flock.draw();
  expect(p.updateRanges).toEqual([{start:0,count:full}]);
  flock.end();
});

it('keeps the whole flock in a single indexed draw with correct culling through a turn', () => {
  const birds = Array.from({length:12},(_,i)=>new Homing({...rail,feet:[0,1],name:'loft '+i},i%2));
  const flock=new LoftView(birds,rail.at);
  const {geometry:g}=flock.mesh;
  const p=g.getAttribute('position'), n=g.getAttribute('normal');
  expect(g.index!.count/3).toBeLessThan(24000);
  expect(Math.max(...g.index!.array)).toBeLessThan(p.count);
  expect(g.groups).toHaveLength(0);
  const v=new Vector3();
  birds.forEach((b,i)=>{
    b.at.z+=.68*i;
    b.at.y+=.21*i;
    b.roll=i*.31; b.pitch=i*.05; b.spread=i/11;
  });
  flock.draw();
  let normal=Infinity, out=-Infinity;
  for(let i=0;i<p.count;i++) {
    out=Math.max(out,g.boundingSphere!.distanceToPoint(v.fromBufferAttribute(p,i)));
    normal=Math.min(normal,v.fromBufferAttribute(n,i).length());
  }
  expect(out).toBeLessThan(0);
  expect(normal).toBeGreaterThan(.01);
  const scene=new Scene(); scene.add(flock.mesh);
  flock.end();
  expect(flock.mesh.parent).toBeNull();
});

it('wraps one readable band around the right leg only of the returning bird',()=>{
  const lead=new Homing(rail,0),second=new Homing(rail,1);
  for (const bird of [lead,second]) {
    bird.yaw=0;
    const view=new LoftView([bird],bird.at);
    const g=view.mesh.geometry,p=g.getAttribute('position'),down=g.getAttribute('aQuill');
    let lo=1, hi=0, total=0;
    for(let i=0;i<p.count;i++) if(down.getZ(i)<0) {
      lo=Math.min(lo,down.getX(i)); hi=Math.max(hi,down.getX(i));
      expect(p.getX(i)).toBeGreaterThan(.007);
      expect(p.getY(i)).toBeGreaterThan(.011);
      expect(p.getY(i)).toBeLessThan(.031);
      total++;
    }
    if(bird===lead) {
      expect(hi-lo).toBeCloseTo(1);
      expect(total).toBeGreaterThan(12);
    } else expect(total).toBe(0);
    view.end();
  }
});
