import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { float, vec3, vec4 } from 'three/tsl';
import { slabs } from '../../src/districts/dragon-gate/slabs';
import { filmOf } from '../../src/look/light/reflections';
import { ROWS, REPEAT } from '../../src/look/scans/flagstones';
import { scanMaterial, weather } from '../../src/look/scans/material';
import { SCANS } from '../../src/look/scans/scans';

it('uses the measured joints across repeats and the separate terracotta inlays', () => {
  const scan = SCANS.find(s => s.id==='paving-slabs')!;
  expect(scan.grid).toBe(true);
  expect(REPEAT).toBe(scan.metres);
  expect(ROWS[0].from+REPEAT).toBeCloseTo(ROWS.at(-1)!.to,6);
  for (const [i,row] of ROWS.entries()) {
    if (i) expect(row.from).toEqual(ROWS[i-1]!.to);
    expect(row.joints[0]+REPEAT).toBeCloseTo(row.joints[3],6);
  }
  const plates = slabs();
  expect(plates.length).toBeGreaterThan(3);
  for (const { x0,x1,z0,z1 } of plates) {
    const v = Math.floor((-z1-ROWS[0].from+.0001)/REPEAT)*REPEAT;
    const course = ROWS.find(row => Math.abs(row.from+v+z1)<.0001)!;
    expect(course.to+v).toBeCloseTo(-z0,5);
    const u = Math.floor((x0-course.joints[0]+.0001)/REPEAT)*REPEAT;
    const col = course.joints.findIndex(x => Math.abs(x+u-x0)<.0001);
    expect(course.joints[col+1]!+u).toBeCloseTo(x1,5);
  }
});

it('carries the same settlement into the grain and the water without another texture', () => {
  const canvas = { width: 8, height: 8, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null };
  const renderer = new THREE.WebGPURenderer({canvas: canvas as unknown as HTMLCanvasElement}) as unknown as Record<string,any>;
  renderer.hasFeature = () => true;
  renderer._bindings = undefined;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const tile = new THREE.PlaneGeometry(1,1), t = new THREE.Texture(), a = new THREE.DataArrayTexture(new Uint8Array(4),1,1,1);
  for (const [key,n] of [['aSurf',4],['aTint',4],['aRun',2]] as const)
    tile.setAttribute(key,new THREE.Float32BufferAttribute(new Float32Array(4*n),n));
  const program = (gate: boolean, rain = true): string => {
    const damp = Object.assign(() => vec3(0),gate ? {stone:1.38} : {});
    const sky = weather();
    if (rain) { sky.seconds = float(12); sky.runoff = vec4(1); }
    const mat = scanMaterial({colour:a,relief:a} as never,{streaks:t,noise:t},sky,{damp});
    const m = new THREE.MeshBasicNodeMaterial();
    m.colorNode = vec4(mat.roughnessNode as any,filmOf(mat),(mat.normalNode as any).x,1);
    const floor = new THREE.Mesh(tile,m);
    scene.add(floor);
    const b = renderer.backend.createNodeBuilder(floor,renderer);
    b.scene = scene; b.camera = camera; b.material = m; b.context.material = m;
    b.lightsNode = renderer.lighting.getNode(scene,camera);
    b.environmentNode = null; b.fogNode = null; b.clippingContext = null; b.build();
    floor.removeFromParent(); m.dispose(); mat.dispose();
    return b.fragmentShader;
  };
  try {
    const square = program(true), elsewhere = program(false);
    expect(square).toContain('slabDownhill =');
    expect(square).toContain('puddleCrown =');
    expect(elsewhere).not.toContain('slabDownhill');
    expect(square).toContain('rainFront =');
    expect(square).toContain('pavementRain =');
    expect(square).toContain('rainCell =');
    expect(elsewhere).not.toContain('rainFront');
    expect(program(true,false)).not.toContain('rainFront');
    const bindings = (s: string) => s.match(/: texture_/g)?.length;
    expect(bindings(square)).toBe(bindings(elsewhere));
  } finally { tile.dispose(); t.dispose(); a.dispose(); }
});
