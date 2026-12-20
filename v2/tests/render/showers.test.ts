import { expect, it } from 'vitest';
import { Group, Quaternion, Vector3 } from 'three/webgpu';
import { CarRoof, catchment, Showers } from '../../src/look/showers';
import { Listener } from '../../src/audio/place';
import { ears } from '../../src/ground/ears';
import { CARRIAGE } from '../../src/course/cars';
import { StackCity, STREET } from '../../src/ground/stack';
import { PLATFORMS } from '../../src/ground/stack-rail';
import { shopApron } from '../../src/look/street-plan';
import { rainfall } from '../../src/world/weather';

function reader(bytes: Uint8Array) {
  return (x: number, z: number) => {
    const k = (Math.floor(z*4+512) * 1024 + Math.floor(x*4+512)) * 2;
    return (bytes[k]*256 + bytes[k+1])/100;
  };
}

it('shelters the noodle stall, the Covered Road, the stair and each platform, leaving the gutter open', () => {
  const top = reader(catchment([...new StackCity().drawBuilds(), {parts: STREET.boxes}]));
  expect(top(-104,-28.5)).toBe(250);
  expect(top(-104,-31.5)).toBeGreaterThan(253);
  expect(top(-109,-28.5)).toBeCloseTo(256.2);
  expect(top(-77,-28.5)).toBe(264);
  for (const {id,x,y,wall,out,operator} of STREET.shops) {
    expect(top(x,wall+out*(shopApron(id)-.4))).toBeGreaterThan(y+2.5);
    expect(top(operator.x,operator.z)).toBeGreaterThan(y+2.5);
  }
  // The laundry's landing extends past its short awning.
  expect(top(-103.4,-32.15)).toBe(253.5);
  for (const stop of PLATFORMS) {
    const [x,y,z] = stop.towards(stop.edge + stop.canopy.width/2);
    expect(top(x,z)).toBeGreaterThan(y+4);
  }
});

it('intersects the rotated face itself, leaves its corners open and ignores ghost walls', () => {
  const slab = {shade:'slab',x:0,y:250,z:0,hx:4,hy:.25,hz:1};
  const rot = new Quaternion().setFromAxisAngle(new Vector3(0,1,0), Math.PI/4);
  const a = reader(catchment([{parts:[{...slab,rot},{...slab,y:258,hz:4,ghost:true}]}]));
  expect(a(2,-2)).toBe(250.25);
  expect(a(2,2)).toBe(0);
  rot.setFromAxisAngle(new Vector3(0,0,1), Math.PI/4);
  const b = reader(catchment([{parts:[{...slab,rot}]}]));
  expect(b(1.125,0)-b(-1.125,0)).toBeCloseTo(2.25);
});

it('moves the dry area with the car including pitch and a change of direction', () => {
  const car = new Group(), roof = new CarRoof(), lid = CARRIAGE.lid!;
  for (const yaw of [0,1.25,-3.05]) {
    car.rotation.set(.2, yaw, 0, 'YXZ');
    car.position.set(7,261,-28+5*yaw);
    roof.follow(car);
    for (const x of [-1.3,0,1.3]) for (const z of [-4,0,4]) {
      const p = new Vector3(x,lid.y+lid.hy,z).applyQuaternion(car.quaternion).add(car.position);
      const d = p.clone().sub(roof.centre.value), a = roof.basis.value;
      expect(a.x*d.x+a.y*d.z).toBeCloseTo(x);
      expect(a.z*d.x+a.w*d.z).toBeCloseTo(z);
      expect(x*roof.slope.value.x+z*roof.slope.value.y).toBeCloseTo(d.y);
      expect(roof.at(p.x, p.z)).toBeCloseTo(p.y);
    }
  }
  roof.follow();
  expect(roof.centre.value.y).toBeLessThan(0);
});

it('hears the same roof as the image, even before physics streams it in', () => {
  const city = new StackCity();
  const weather = new Showers([...city.drawBuilds(), {parts:STREET.boxes}]);
  const ear = new Listener(ears(city,weather.at.bind(weather)), () => null);
  const at = (x:number, y:number, z:number) => ear.tick({x,y,z},1);
  expect(at(-104,252,-28.5).rain).toBeGreaterThan(.8);
  expect(at(-104,252,-31.5).rain).toBe(0);
  expect(at(-104,252,-31.5).roof).toBeGreaterThan(.8);
  expect(at(-77,252,-28).rain).toBe(0);
  expect(at(-77,266,-28).rain).toBeGreaterThan(.8);
  const group = new Group();
  group.position.set(-77,264,-28);
  weather.cars = [{ group }];
  weather.follow();
  expect(at(-77,266,-28).roof).toBeGreaterThan(.8);
  expect(at(-77,266,-28).rain).toBe(0);
  group.position.x += 5;
  weather.follow();
  expect(at(-77,266,-28).rain).toBeGreaterThan(.8);
  expect(at(-77,266,-28).roof).toBe(0);
});

it('opens dry, crosses the shelter threshold twice per shower and eases out without a discontinuity', () => {
  expect(rainfall(164)).toBe(0);
  expect(rainfall(202)).toBeGreaterThan(.85);
  expect(rainfall(340)).toBe(0);
  expect(rainfall(660)).toBeGreaterThan(.4);
  let changes = 0, biggestStep = 0, last = 0;
  for (let i=0; i<=900*60; i++) {
    const r = rainfall(i/60);
    if ((last > .35) !== (r > .35)) changes++;
    biggestStep = Math.max(biggestStep, Math.abs(r-last));
    last = r;
  }
  expect(changes).toBe(4);
  expect(biggestStep).toBeLessThan(.002);
  expect(rainfall(1102)).toBe(rainfall(202));
});
