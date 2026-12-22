// What the first mission is drawn with: one renderer for the whole page and a scene for each of its places, in the city's own surfaces, light
// and dark picture. The pieces are those of pages/parts/stage.ts, which opens a renderer of its own for every place and so cannot hold two.
import * as THREE from 'three/webgpu';
import { SharedMeshes } from '../../src/draw/shared';
import { goodsMaterial, goodsSheets } from '../../src/look/green/goods';
import { rockMaterial, rockSheets } from '../../src/look/green/cliff';
import { awningMaterial, awningSheets, clothMaterial, clothSheet, leafMaterial, leafSheet, type Leaves } from '../../src/look/green/leaf-material';
import { oneLight } from '../../src/look/light/one';
import { inBackground, type Ready } from '../../src/look/ready';
import { toSun } from '../../src/look/light/hours';
import { billMaterial, billMesh, boardAtlas, boardMaterial, boardMesh } from '../../src/look/parts/boards';
import { paneMaterial, paneMesh, roomPictures } from '../../src/look/parts/panes';
import { dirtPictures, scanMaterial } from '../../src/look/scans/material';
import { SCANS, Scans } from '../../src/look/scans/scans';
import type { OneLight, PlaceParts } from './types';

export interface Scenery { anew(): void; scene: THREE.Scene; light: OneLight; readonly ready: boolean; draw(dt: number): void; stop(): void }

export interface Wear { readonly scans: Scans; readonly dirt: Awaited<ReturnType<typeof dirtPictures>>; readonly rooms: Awaited<ReturnType<typeof roomPictures>> }
export class Screen {
  readonly camera = new THREE.PerspectiveCamera(52, 1, 0.1, 900); pictures = 0;
  private constructor(readonly renderer: THREE.WebGPURenderer, private readonly ask: URLSearchParams, readonly shaders: Ready, /** the scanned surfaces, the dirt and the rooms behind the panes, loaded once for every place */ readonly wear: Wear) {
    addEventListener('resize', this.size); this.size();
  }
  static async open(canvas: HTMLCanvasElement, ask: URLSearchParams): Promise<Screen> {
    const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, trackTimestamp: ask.has('time') });
    renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; await renderer.init(); const shaders = inBackground(renderer);
    const [scans, dirt, rooms] = await Promise.all([Scans.load(renderer, SCANS.map((s) => s.id)), dirtPictures(), roomPictures()]);
    return new Screen(renderer, ask, shaders, { scans, dirt, rooms });
  }
  private readonly size = (): void => { const { renderer, camera, ask } = this, w = Number(ask.get('w')) || innerWidth, h = Number(ask.get('h')) || innerHeight; renderer.setPixelRatio(Number(ask.get('ratio')) || Math.min(devicePixelRatio, 1.5)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };

  /** a place's scene. It can be made while another one is being played */
  async scene(id: string, p: PlaceParts, phone: boolean, drift: { gone: number }): Promise<Scenery> {
    const screen = this;
    const { renderer, camera, wear: { scans, dirt, rooms } } = this, scene = new THREE.Scene(), look = p.look ?? { shapes: {} }, all = [...Object.values(look.shapes), ...(look.movers ?? []).map((m) => m.shape)];
    const light = await oneLight(renderer, scene, camera, { place: 'market', ...p.lights, solids: p.solids, lamps: p.lamps, wet: p.wet, bulb: p.bulb, phone }), { now, mirror } = light;
    const skin = scanMaterial(scans, dirt, now), pieces = new SharedMeshes(skin, { shadow: true, vertices: 400_000, indices: 900_000 }), m = new THREE.Matrix4(); scene.add(pieces.group);
    for (const [name, s] of Object.entries(look.shapes)) if (s.triangles) pieces.add(name, s.build(), new THREE.Matrix4());
    const movers = (look.movers ?? []).map((v, i) => { const name = `mover ${i}`; v.at(0, m); pieces.add(name, v.shape.build(), m); return { v, name }; });
    const mesh = (g: THREE.BufferGeometry, by: THREE.Material): void => { const x = new THREE.Mesh(g, by); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; scene.add(x); };
    const flat = (g: THREE.BufferGeometry, by: THREE.Material): void => { const q = new SharedMeshes(by, { vertices: 4096, indices: 8192, pieces: 4 }); q.add('all', g, new THREE.Matrix4()); scene.add(q.group); };
    const blown: Leaves[] = [], grown = (g: { build(): THREE.BufferGeometry }, by: Leaves): void => { mesh(g.build(), by.material); blown.push(by); }, sun = toSun(light.air.hours.hour);
    if (look.green?.triangles) grown(look.green, leafMaterial(await leafSheet(), { toSun: sun, calm: 0 }));
    if (look.cloth?.triangles) grown(look.cloth, clothMaterial(await clothSheet(), { toSun: sun }));
    if (look.awnings?.triangles) grown(look.awnings, awningMaterial(await awningSheets(), { toSun: sun, plain: false }));
    if (look.goods?.triangles) mesh(look.goods.build(), goodsMaterial(await goodsSheets(), { plain: false }));
    if (look.rock?.triangles) mesh(look.rock.build(), rockMaterial(await rockSheets()));
    const panes = all.flatMap((s) => s.panes), boards = all.flatMap((s) => s.boards), bills = all.flatMap((s) => s.bills);
    if (panes.length) flat(paneMesh(panes), paneMaterial(rooms, dirt.noise, now));
    if (boards.length) { const atlas = await boardAtlas(boards); flat(boardMesh(boards, atlas), boardMaterial(atlas, dirt.noise, now)); }
    if (bills.length) flat(billMesh(bills), await billMaterial(dirt.noise, now));
    if (look.wet?.triangles) { const x = new THREE.Mesh(look.wet.build(), scanMaterial(scans, dirt, now, mirror ? { mirror } : {})); x.receiveShadow = true; light.wet(x.material as THREE.Material); x.frustumCulled = false; scene.add(x); }
    for (const t of p.things ?? []) scene.add(t);
    let seconds = 0;
    return {
      scene, light, get ready() { return light.ready; },
      draw(dt) {
        seconds += dt; for (const b of blown) b.wind(light.air.storm); for (const { v, name } of movers) { v.at(seconds, m); pieces.move(name, m); }
        light.frame(dt, drift.gone); light.render(); screen.pictures++;
      },
      /** drawn whole again: what is only drawn when it is asked for was drawn while shaders were still missing */ anew() { light.air.hours.sun.shadow.needsUpdate = true; light.dark.anew(); },
      // (what is shared between places stays: only this scene's own shapes go)
      stop() { light.dispose(); scene.traverse((o) => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; g?.dispose(); }); scene.clear(); },
    };
  }
}
