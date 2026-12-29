import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Game } from '../../pages/one/types';
import type { Zone } from '../../src/zone/open';
import { ropeRail } from '../../src/districts/west-market/made';
import { lampsOf } from '../../src/zone/people';
import { HandLamp, worker } from '../../src/zone/public/cast';
import { lamp } from '../../src/zone/public/props';
import { Cast } from '../../src/zone/stories/cast';
import { Props } from '../../src/zone/stories/props';

async function carrier(id: 'blackout'|'lamp-line') {
  const scene = new THREE.Scene(), game = { scene, extras:new Set(), light:{}, hero:{pos:{x:4,y:0,z:2}} } as unknown as Game;
  const cast = new Cast(game), props = new Props(game), light = props.add(lamp(true));
  await cast.makes('porter',worker(id,false),async()=>{});
  const who = cast.put('porter',{x:2,y:0,z:2,facing:0,hangs:true});
  const held = new HandLamp({game} as Zone,who,light,'public-'+id);
  const tick = () => {
    for (const e of game.extras) e.tick?.(1/60);
    for (const e of game.extras) e.draw?.(1/60);
    scene.updateMatrixWorld();
  };
  const lower = () => {
    held.stop(); cast.stop(); props.stop();
    expect(game.extras.size).toBe(0);
    expect(scene.children).toHaveLength(0);
    expect(lampsOf(scene).size).toBe(0);
  };
  return {scene,who,light,props,held,tick,lower};
}

for (const id of ['blackout','lamp-line'] as const) test(id+' holds the bail through the turn and never leaves light on an empty landing', async () => {
  const a = await carrier(id), lamps = lampsOf(a.scene);
  const bail = new THREE.Vector3(), grip = new THREE.Vector3(), key = 'public-'+id;
  const gripItems = a.who.body.sockets.gripR.children.length;
  a.held.hold(); a.held.hold(); a.tick();
  expect(a.who.bears).toBe('reaches');
  expect(a.who.body.sockets.gripR.children).toHaveLength(gripItems+1);
  const source = lamps.get(key)!;
  expect(source).toBeDefined();
  let slip = 0, low = Infinity;
  for (const [x,z,facing] of [[3,2,Math.PI],[3,1,-Math.PI/2],[2,1,0],[2,2,Math.PI/2]] as const) {
    a.who.goes(x,z,facing,1.55);
    for (let i=0;i<59;i++) {
      a.tick();
      a.who.body.sockets.gripR.getWorldPosition(grip);
      bail.set(0,.52,0).applyMatrix4(a.light.matrixWorld);
      slip = Math.max(slip,bail.distanceTo(grip));
      low = Math.min(low,a.light.position.y);
    }
    const p = a.light.position;
    expect(lamps.get(key)).toBe(source);
    expect(source).toMatchObject({x:p.x,y:p.y+.23,z:p.z});
    expect(a.light.rotation.x).toBe(0); expect(a.light.rotation.z).toBe(0);
  }
  expect(slip).toBeLessThan(.001); expect(low).toBeGreaterThan(.08);
  a.who.body.group.visible = false; a.who.facing = Math.PI/2;
  a.held.draw();
  expect(a.light.position.x).toBeCloseTo(a.who.pos.x+.44);
  expect(a.light.position.z).toBeCloseTo(a.who.pos.z+.06);
  a.held.lower(); a.tick();
  expect(a.who.bears).toBeNull();
  expect(a.who.body.sockets.gripR.children).toHaveLength(gripItems);
  expect(lamps.size).toBe(0); expect(a.light.visible).toBe(false);
  a.held.hold(); a.tick(); expect(lamps.get(key)).toBe(source);
  a.lower();
});

test('the solid rail hides the lamp at eye level, and a sidestep clears it from either direction', async () => {
  const a = await carrier('blackout');
  a.held.hold(); a.tick();
  const light = a.light.children[0] as THREE.Mesh<THREE.BufferGeometry,THREE.Material>;
  expect(light.material.depthTest).toBe(true);
  const glass = a.light.position.clone(); glass.y += .23;
  const eye = new THREE.Vector3(), rail = new THREE.Mesh(new THREE.BoxGeometry(.9,.1,.1),new THREE.MeshBasicMaterial());
  const first = () => new THREE.Raycaster(eye,glass.clone().sub(eye).normalize()).intersectObjects([rail,light])[0]?.object;
  for (const side of [-1,1]) {
    eye.set(glass.x,1.6,glass.z+side*4);
    // Put a 1.05 m rail at the intersection with the eye-to-glass line.
    rail.position.set(glass.x,1.05,glass.z+side*4*(1.05-glass.y)/(1.6-glass.y));
    rail.updateMatrixWorld();
    expect(first()===rail).toBe(true);
    eye.x += 2;
    expect(first()===light).toBe(true);
  }
  rail.geometry.dispose(); rail.material.dispose(); a.lower();
});

test('the bridge post blocks the carrier but the gap over its sagging rope admits the lamp from both sides', async () => {
  const a = await carrier('blackout');
  a.held.hold(); a.tick();
  const bridge = a.props.add(s => ropeRail(s,4.8,6));
  bridge.visible = true;
  const timber = bridge.children[0]!, lamp = a.light.children[0]!;
  const glass = a.light.position.clone(); glass.y += .23;
  const eye = new THREE.Vector3();
  const front = () => new THREE.Raycaster(eye,glass.clone().sub(eye).normalize()).intersectObjects([timber,lamp])[0]?.object;
  for (const side of [-1,1]) {
    // Centre the line of sight on the first upright, below the iron cap.
    eye.set(glass.x,1.6,glass.z+side*4);
    const along = (1.05-glass.y)/(eye.y-glass.y);
    bridge.position.set(glass.x,0,glass.z+(eye.z-glass.z)*along);
    bridge.updateMatrixWorld();
    expect(front()===timber).toBe(true);
    eye.x += 2;
    expect(front()===lamp).toBe(true);
  }
  a.lower();
});
