// The water and the fall can be put into a scene, with a mirror (a computer) and without one (a phone, the grey rooms) (K15).
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { open, type Bout } from '../../src/kit/bout';
import { bouts } from '../../src/kit/bouts/water';
import { WaterView } from '../../src/kit/flood-view';
import { If } from 'three/tsl';
import { vec3 } from '../../src/look/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
it.each(bouts.map((b) => [b.id, b] as const))('draws the room %s, with a mirror and without', async (_id, bout) => {
  for (const mirror of [true, false]) {
    const s = await open(bout as unknown as Bout), g = bout.begin(s) as any, scene = new THREE.Scene();
    const own = (lean: (p: any) => any): THREE.Material => { const m = new THREE.MeshBasicNodeMaterial(); m.colorNode = lean(vec3(0, 0, 0)); return m; };
    // (the city's light asks `If` of the shader it is in: read outside of one it threw, and no page opened)
    const lit = (p: any): any => { const c = vec3(p).toVar(); If(c.x.greaterThan(1), () => { c.assign(vec3(1, 1, 1)); }); return c; };
    const v = new WaterView(scene, { flood: g.flood, rings: g.rings, curtain: g.curtain, hero: s.hero, water: mirror ? own : null, lit });
    v.draw(1 / 60); expect(v.meshes.length).toBe(g.flood.pools.length + (g.curtain ? 3 : 0)); expect(scene.children.length).toBe(v.meshes.length);
  }
}, 60_000);
