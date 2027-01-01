import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { Mesh, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { ring } from '../combat/ring';
import type { Extra } from '../../pages/one/types';
import type { Zone } from '../../src/zone/open';
import { alongShelf, eats } from '../../src/zone/open/food';
import { counter } from '../../src/zone/shops/stand';
import { Broth } from '../../src/zone/shops/broth';
import { HeroBody } from '../../src/yard/bodies';
import type { HeadFile } from '../../src/faces/file';
import { atCollar } from '../../src/faces/worn';
import { LOOKS } from '../../src/faces/person';
import { HAT } from '../../src/faces/hat';
import { SWORD } from '../../src/hero/jian';
import { card } from '../../src/districts/dragon-gate/card';
import { PLAN } from '../../src/districts/dragon-gate/plan';
import { dress } from '../../src/look/street/dress';

it('serves tea on the leading edge ahead of the lower glass rail', () => {
  const zone = { ground:{},game:{marks:card.spots} } as unknown as Zone;
  const front = counter(zone,'tea')!;
  const ledge = front.shelf!.at;
  expect(front.at).toEqual(card.spots.tea.at);
  expect(Object.values(card.spots).some(m=>m.at===ledge)).toBe(false);
  const tea = dress(PLAN).pieces.flatMap(p=>p.hung).find(p =>
    p.part==='shop' && p.ask.trade==='tea' && p.ask.open &&
    Math.abs(p.at[0]-ledge.x)<1 && Math.abs(p.at[2]-ledge.z)<1)!;
  expect(tea.turn).toBe(-180);
  // See the worn top and lower rail in look/doors/fronts.ts.
  expect(ledge.y).toBeCloseTo(tea.at[1]+.97,5);
  expect(ledge.z).toBeGreaterThan(tea.at[2]-.12);
  expect(ledge.z+.0685).toBeLessThan(tea.at[2]-.045);
});

it('leaves room for a folded sleeve, a wall or a counter with a named view', () => {
  const at = {x:0,y:0,z:0}, shelf = { at:{ x:.62,y:.98,z:0 },facing:Math.PI/2 };
  const from = {id:'tea',at,by:shelf.at,shelf,reach:1.7,stand:null};
  const clear = () => null;
  const eye = alongShelf(clear,from,at,shelf.facing)!;
  expect(eye.x).toBeGreaterThan(.26);
  expect(eye.x).toBeLessThan(shelf.at.x-.08);
  expect(eye.z).toBeGreaterThan(1.28);
  // A divider under his chin blocks the fingers only. His head has a
  // clear view over it but the close shot would lose the actual cup.
  const divider = (f: {y:number}) => f.y<1.2 ? .73 : null;
  expect(alongShelf(divider,from,at,shelf.facing)).toBeUndefined();
  expect(alongShelf(clear,{...from,lens:eye},at,shelf.facing)).toBeUndefined();
  expect(alongShelf(clear,from,at,shelf.facing+Math.PI)).toBeUndefined();
});

it('keeps the tea level and inside the wall as the ceramic turns, losing volume only at the lips', () => {
  const tea = new Broth();
  let previous = Infinity;
  for (const drunk of [0,.5,1,2,3]) {
    let full = 0;
    for (const lift of [0,.47,1]) {
      const angle = tea.tip(lift,drunk);
      const v = tea.getAttribute('position');
      const h = v.getY(0), y = h*Math.cos(angle);
      let high = 0;
      for (let i=1;i<v.count;i++) {
        const p = new Vector3().fromBufferAttribute(v,i);
        const r = Math.hypot(p.x,p.z);
        expect(r).toBeLessThanOrEqual(.066001);
        expect(p.y).toBeCloseTo(Math.max(.026+.16*r,2*r-.066),6);
        high = Math.max(high,p.y);
        expect(p.applyAxisAngle(new Vector3(1,0,0),-angle).y).toBeCloseTo(y,6);
      }
      if (lift===1) expect(high).toBeCloseTo(.066,4);
      // Independent 0.5 mm grid through the revolved profile. Each unit
      // cell contributes its depth in mm times .25 mm² to volume in mm³.
      let ml = 0;
      for (let i=-132;i<=132;i++) for (let j=-132;j<=132;j++) {
        const r = Math.sqrt(i*i+j*j)*.0005;
        const depth = h - j*.0005*Math.tan(angle) - Math.max(.026+.16*r,2*r-.066);
        if (depth>0) ml += depth*.25;
      }
      if (lift===0) {
        expect(ml).toBeLessThan(previous);
        expect(ml).toBeGreaterThan(30);
        full = previous = ml;
      } else expect(Math.abs(ml-full)).toBeLessThan(.2);
    }
  }
  tea.dispose();
});

it.each([20,24,30,36,60])('takes three drinks from the actual rim after leaving a close sword guard at %i Hz', async hz => {
  const r = await ring();
  try {
    const body = new HeroBody(r.fight,hz===20?'heroPhone':'hero').body;
    const { hero, fight } = r, scene = new Scene(), extras = new Set<Extra>();
    const heard: string[] = [];
    const sound = (id: string,at:Vector3) => {
      heard.push(id);
      if (id==='sip' || id==='bite') expect(body.mouth().distanceTo(at)).toBeLessThan(.001);
      else {
        const dish = scene.getObjectByName('held dish')!;
        expect(at.distanceTo(dish.position)).toBeLessThan(.001);
        expect(Math.abs(at.y-shelf.at.y)).toBeLessThan(.016);
      }
    };
    const game = { scene, extras, hero, him:body, fight, camera:new PerspectiveCamera(), light:{}, sound };
    const zone = { game, fight } as unknown as Zone;
    // The 30 Hz case records an ordinary walk stopping one step early.
    const dt = 1/hz, facing = hz===30 ? -.242834686 : hz===24 ? -.11975 : -.155, { pos } = hero;
    // The service front measured on the way in pushes the left palm
    // 12 cm off the bowl if the old sword limit leaks into this action.
    body.update(dt,{pos,facing,mode:'move',armed:true,grounded:true,vel:{x:0,y:0,z:0},
      elbowRoom:{front:.428,left:Infinity,right:Infinity,gap:Infinity,nx:0,nz:0,
        overFront:false,overLeft:false,overRight:false}});
    expect(body.anim.swordInHand).toBe(true);
    const long=hz===24 || hz===36;
    let hat:Vector3|undefined;
    if (hz===60 || long) {
      const file: HeadFile = JSON.parse(readFileSync('src/faces/heads/ren-tao/head.json','utf8'));
      const top=LOOKS['ren-tao'].hat!;
      hat=atCollar(body,file,1,true).add(new Vector3(0,top.up,top.back))
        .sub(body.rig.restPos[body.rig.id.head]);
      body.lip = atCollar(body,file,1,true).add(new Vector3(...file.lips.seam).multiplyScalar(.001))
        .sub(body.rig.restPos[body.rig.id.head]);
    }
    const by = { x:pos.x+Math.sin(facing)*1.45, y:pos.y, z:pos.z+Math.cos(facing)*1.45 };
    // The filmed side approach stopped 79.4 cm from the tea ledge.
    const shelf = long ? {at:{x:pos.x-.04109, y:pos.y+.98065, z:pos.z+(hz===24 ? .7942:.828)}, facing:0}
      : hz===30 ? { at:{x:pos.x-.24931323,y:pos.y+.981,z:pos.z+.68959062}, facing:0 }
      : { at:{x:pos.x-.25,y:pos.y+.978,z:pos.z+(hz===20?.625:.402)}, facing:0 };
    const from = { id:'tea',at:pos,reach:1.7,by,shelf,stand:null };
    const drink = eats(zone,'herbal-tea',from), dish = scene.getObjectByName('held dish')!;
    const eye=drink.lens!(dt)!.eye;
    expect(eye.x).toBeLessThan(pos.x-1.2);
    expect(eye.z).toBeGreaterThan(pos.z);
    expect(eye.z).toBeLessThan(shelf.at.z-.08);
    scene.add(body.group);
    let bend=0, room=Infinity, tipRoom=Infinity, hiltRoom=Infinity, steelFrames=0;
    let mouthGap=Infinity, speed=0, wristBend=0, offAxis=0, previous:Vector3|undefined;
    let high = 0, contacts = 0, up = false, last: Vector3 | undefined, peak = 0;
    for (let i=0;i<5*hz;i++) {
      if (drink.tick(dt)==='done') break;
      const pose=drink.body!(dt)!;
      body.update(dt,pose);
      if (i*dt>1.27 && i*dt<3.43) {
        expect(pose.lookAt).toBeTruthy();
        expect(pose.gaze?.y).toBeLessThan(pos.y+1.565);
      }
      body.group.updateMatrixWorld(true);
      for (const e of extras) e.draw?.(dt);
      expect(dish.visible).toBe(true);
      if (last) peak = Math.max(peak,dish.position.distanceTo(last)/dt);
      last = dish.position.clone();
      const held = dish.position.y>shelf.at.y+1e-7;
      if (body.anim.swordInHand) {
        // The measured sword used to pass through the lip of the shelf
        // on both halves of the meal, before and after the hand solve.
        const hilt=body.sockets.gripR.matrixWorld;
        const point=new Vector3(0,(SWORD.guard+SWORD.blade)*body.body.s,0).applyMatrix4(hilt);
        tipRoom=Math.min(tipRoom,shelf.at.z-point.z);
        hiltRoom=Math.min(hiltRoom,shelf.at.z-new Vector3().setFromMatrixPosition(hilt).z);
        const a=new Vector3().setFromMatrixPosition(hilt);
        const d=point.clone().sub(a);
        const skull=body.mouth();
        const near=a.clone().addScaledVector(d,Math.max(0,Math.min(1,d.dot(skull.clone().sub(a))/d.lengthSq())));
        mouthGap=Math.min(mouthGap,near.distanceTo(skull));
        const slot=body.sockets.sheath.getWorldPosition(new Vector3()).sub(a);
        offAxis=Math.max(offAxis,slot.cross(d.normalize()).length());
        if(previous)speed=Math.max(speed,point.distanceTo(previous)/dt);
        previous=point;
        const wrist=body.bones[body.rig.id.handR].matrixWorld;
        const elbow=body.bones[body.rig.id.foreR].matrixWorld;
        const from=new Vector3().setFromMatrixPosition(wrist).sub(new Vector3().setFromMatrixPosition(elbow));
        wristBend=Math.max(wristBend,new Vector3(0,1,0).transformDirection(wrist).angleTo(from)*180/Math.PI);
        steelFrames++;
      }
      else previous=undefined;
      if (hat && long) {
        const under=hat.clone().applyMatrix4(body.bones[body.rig.id.head].matrixWorld);
        room=Math.min(room,shelf.at.z+.09-(under.z+HAT.radius));
      }
      if (!held) {
        expect(dish.position.y).toBeCloseTo(shelf.at.y,5);
        expect(dish.position.z).toBeCloseTo(shelf.at.z,4);
        continue;
      }
      expect(body.anim.swordInHand).toBe(false);
      for (const side of ['L','R'] as const) {
        const grip = body.sockets[`grip${side}`].getWorldPosition(new Vector3());
        const at = dish.worldToLocal(grip);
        const hand=body.bones[body.rig.id[`hand${side}`]].matrixWorld;
        const fore=body.bones[body.rig.id[`fore${side}`]].matrixWorld;
        const axis=new Vector3(0,1,0).transformDirection(hand);
        const wrist=new Vector3().setFromMatrixPosition(hand).sub(new Vector3().setFromMatrixPosition(fore));
        bend=Math.max(bend,axis.angleTo(wrist)*180/Math.PI);
        expect(at.distanceTo(new Vector3(side==='L'?.041:-.041,.009,-.013))).toBeLessThan(.003);
      }
      high = Math.max(high,dish.position.y-shelf.at.y);
      const rim = dish.localToWorld(new Vector3(0,.066,-.068));
      const near = rim.distanceTo(body.mouth())<.012;
      if (near && !up) contacts++;
      up = near;
    }
    expect(body.anim.swordInHand).toBe(true);
    // Wrist flexion and the mounted brim through the full pickup arc.
    // Judge the visible axis and wrist as well as the terminal seating.
    expect(mouthGap).toBeGreaterThan(.13);
    expect(speed).toBeLessThan(4);
    expect(wristBend).toBeLessThan(68);
    expect(offAxis).toBeLessThan(.001);
    expect(steelFrames).toBeGreaterThan(5);
    expect(tipRoom).toBeGreaterThan(.042);
    expect(hiltRoom).toBeGreaterThan(.059);
    expect(bend).toBeLessThan(55);
    if (long) expect(room).toBeGreaterThan(.025);
    expect(contacts).toBe(3);
    expect(high).toBeGreaterThan(.42);
    expect(peak).toBeLessThan(2.78);
    expect(heard).toEqual(['dish-lift','sip','sip','sip','dish-down']);
    const mist=dish.getObjectByName('Hot broth') as Mesh;
    expect(mist.visible).toBe(true);
    let released=0;
    mist.geometry.addEventListener('dispose',()=>{ released++; });
    drink.stop();
    expect(released).toBe(1);
    const bite = eats(zone,'egg-tart',from);
    for(let i=0;i<1.6*hz;i++) {
      bite.tick(dt);
      body.update(dt,bite.body!(dt));
      body.group.updateMatrixWorld(true);
      // Drawing twice between ticks must not double a transient.
      for (const e of extras) { e.draw?.(dt); e.draw?.(dt); }
    }
    expect(scene.getObjectByName('Hot broth')).toBeUndefined();
    bite.skip!();
    expect(bite.tick(dt)).toBe('done');
    bite.stop();
    expect(heard.slice(5)).toEqual(['bite']);
    expect(extras.size).toBe(0);
    expect(dish.parent).toBeNull();
  } finally { r.fight.phys.world.free(); }
});

