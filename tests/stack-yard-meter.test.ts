import { expect, it } from 'vitest';
import { Box3, MeshBasicMaterial, Vector3 } from 'three/webgpu';
import { dialAngle } from '../src/cityscape/heat-network';
import { receiverAngle, receiverFrame, YardMeter } from '../src/cityscape/yard-meter';
import { StackCity } from '../src/ground/stack';
import { Geo } from '../src/look/geo';
import { GAUGE, PURGE_SECONDS } from '../src/places/stack/defense';
import { DIAL_SWEEP } from '../src/places/stack/heat-network';

it('mounts the receiver on the mass above the real south passage on both tiers', () => {
  const {at} = GAUGE.entrances.south;
  const yard = new StackCity().drawBuilds().find(b=>b.id==='dragon-vein')!;
  const back = yard.parts.find(p=>p.ghost && p.shade==='mass' &&
    Math.abs(at.x-p.x)<p.hx && Math.abs(at.y+10-p.y)<p.hy && Math.abs(at.z+7.6-p.z)<p.hz)!;
  for(const phone of [true,false]) {
    const g = new Geo();
    receiverFrame(g,phone);
    const frame = g.build();
    frame.computeBoundingBox();
    const {min,max} = frame.boundingBox!;
    expect(min.y).toBeGreaterThan(back.y-back.hy);
    expect(max.y).toBeLessThan(back.y+back.hy);
    expect(min.x).toBeGreaterThan(back.x-back.hx);
    expect(max.x).toBeLessThan(back.x+back.hx);
    expect(max.z).toBeGreaterThan(back.z-back.hz);
    expect(max.z).toBeLessThan(back.z+back.hz);
    expect(g.triangleCount).toBeLessThan(phone ? 4900 : 6900);
    const meter = new YardMeter(new MeshBasicMaterial(),phone);
    for(let i=0;i<=80;i++) {
      const source = DIAL_SWEEP * (i/80-.5);
      meter.update(source,0);
      meter.group.updateMatrixWorld(true);
      expect(meter.hand.rotation.z).toBe(source);
      const hand = new Box3().setFromObject(meter.hand,true);
      expect(hand.min.y).toBeGreaterThan(min.y);
      expect(hand.max.y).toBeLessThan(max.y);
      expect(hand.max.z).toBeLessThan(min.z);
      expect(hand.distanceToPoint(new Vector3(at.x,at.y+1.6,at.z))).toBeGreaterThan(5);
    }
  }
});

it('reads the same pressure as Pipe Gate except while the yard vents and refills',()=>{
  for(const branch of [null,'balanced','cut'] as const) for(const phase of ['idle','active','warning','missed','saved'] as const) {
    const supply = dialAngle(1.764,{branch},{phase});
    expect(receiverAngle(supply,PURGE_SECONDS)).toBe(supply);
    const low = receiverAngle(supply,PURGE_SECONDS-.28);
    expect(low).toBeGreaterThan(1.6);
    let prior = low;
    for(let t=.29;t<PURGE_SECONDS;t+=.1){
      const reading = receiverAngle(supply,PURGE_SECONDS-t);
      expect(reading).toBeLessThan(prior);
      expect(reading).toBeGreaterThan(supply);
      prior = reading;
    }
    expect(receiverAngle(supply,0)).toBe(supply);
    expect(receiverAngle(supply,-.2)).toBe(supply);
  }
});
