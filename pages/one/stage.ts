// What the first mission is drawn with: one renderer for the whole page and a scene for each of its places, in the city's own surfaces, light
// and dark picture. The pieces are those of pages/parts/stage.ts, which opens a renderer of its own for every place and so cannot hold two.
import * as THREE from 'three/webgpu';
import { seen } from '../../src/core/breath';
import { SharedMeshes } from '../../src/draw/shared';
import { goodsMaterial, goodsSheets } from '../../src/look/green/goods';
import { rockMaterial, rockSheets } from '../../src/look/green/cliff';
import { awningMaterial, awningSheets, clothMaterial, clothSheet, leafMaterial, leafSheet, type Leaves } from '../../src/look/green/leaf-material';
import { oneLight } from '../../src/look/light/one';
import { SameLamps } from '../../src/look/light/same-lamps';
import { Contact } from '../../src/yard/contact';
import { works } from '../../src/core/works';
import { letsGo, inBackground, type Ready } from '../../src/look/ready';
import { toSun } from '../../src/look/light/hours';
import { billMaterial, billMesh, boardAtlas, boardMaterial, boardMesh } from '../../src/look/parts/boards';
import { paneMaterial, paneMesh, roomPictures } from '../../src/look/parts/panes';
import { dirtPictures, scanMaterial } from '../../src/look/scans/material';
import { SCANS, Scans } from '../../src/look/scans/scans';
import { Workshop } from '../../src/look/workshop';
import { forgetsLoose } from '../../src/zone/city/forgets';
import type { OneLight, PlaceParts } from './types';
import { halfShapes } from '../../src/render/half-shapes';
import { thinShadows } from '../../src/render/thin-shadows';

export interface Scenery { /** he is back in it (kept.ts) */ wakes?(): void; /** before its first picture, again and again: the light of its lamps is worked out for somebody who stands there */ lights?(at: { x: number; y: number; z: number }): void; /** the flash of steel on steel (src/yard/contact.ts), there from the start: a lamp that comes in with him would have every shader of the place written again */ flash?: THREE.PointLight; /** whoever is in it now belongs to it. And he leaves, and it stays for his next visit (kept.ts): everything stands as it did when that was said, and nobody who came later is in it */ settles?(/** and these don't: he himself, and what goes with him */ but?: readonly THREE.Object3D[]): void; rests?(): void; /** bodies that wait here for the next visit */ bodies?: unknown[]; /** the shaders of something that is not in the picture yet, made between the pictures and not in one: it stands there at once when it is wanted. Give it its cold edge first */ makes(o: THREE.Object3D): Promise<void>; /** the shaders of the whole place, while another one is being played: what is there by the time he comes, he does not wait for (ahead.ts) */ prepares?(): Promise<void>; anew(): void; scene: THREE.Scene; light: OneLight; readonly ready: boolean; draw(dt: number): void; stop(): void }

export interface Wear { readonly scans: Scans; readonly dirt: Awaited<ReturnType<typeof dirtPictures>>; readonly rooms: Awaited<ReturnType<typeof roomPictures>> }
export class Screen {
  /** one after the other */ making: Promise<void> = Promise.resolve();
  readonly camera = new THREE.PerspectiveCamera(52, 1, 0.1, 900); pictures = 0;
  private constructor(readonly renderer: THREE.WebGPURenderer, private readonly ask: URLSearchParams, readonly shaders: Ready, /** the scanned surfaces, the dirt and the rooms behind the panes, loaded once for every place */ readonly wear: Wear) {
    addEventListener('resize', this.size); this.size();
  }
  static async open(canvas: HTMLCanvasElement, ask: URLSearchParams): Promise<Screen> {
    const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, trackTimestamp: ask.has('time') });
    renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; thinShadows(); halfShapes(); await renderer.init(); const shaders = inBackground(renderer);
    const [scans, dirt, rooms] = await Promise.all([Scans.load(renderer, SCANS.map((s) => s.id), matchMedia('(pointer: coarse)').matches), dirtPictures(), roomPictures()]);
    return new Screen(renderer, ask, shaders, { scans, dirt, rooms });
  }
  private readonly size = (): void => { const { renderer, camera, ask } = this, w = Number(ask.get('w')) || innerWidth, h = Number(ask.get('h')) || innerHeight; renderer.setPixelRatio(Number(ask.get('ratio')) || Math.min(devicePixelRatio, 1.5)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };

  /** a place's scene. It can be made while another one is being played */
  async scene(id: string, p: PlaceParts, phone: boolean, drift: { gone: number }): Promise<Scenery> {
    const screen = this;
    const { renderer, camera, wear: { scans, dirt, rooms } } = this, scene = new THREE.Scene(), look = p.look ?? { shapes: {} }, all = [...Object.values(look.shapes), ...(look.movers ?? []).map((m) => m.shape)];
    const light = await oneLight(renderer, scene, camera, { place: 'market', ...p.lights, solids: p.solids, lamps: p.lamps, wet: p.wet, bulb: p.bulb, phone }), { now, mirror } = light;
    /** whoever has stood in this scene, also those who have gone out of it since (spare bodies): their shapes go with the place */ const stood = new Set<WeakRef<THREE.Object3D>>(); scene.addEventListener('childadded', (e) => { stood.add(new WeakRef(e.child)); });
    const skin = scanMaterial(scans, dirt, now), pieces = new SharedMeshes(skin, { shadow: true, vertices: 400_000, indices: 900_000 }), m = new THREE.Matrix4(); scene.add(pieces.group);
    // (the market is made while Ho talks: four milliseconds of it in a picture and no more. The first place of all has nobody to wait for)
    let since = performance.now();
    const breath = async (): Promise<void> => { works(); if (!seen() || performance.now() - since < 4) return; await new Promise<void>((r) => { const go = (): void => { clearTimeout(bell); r(); }, bell = setTimeout(go, 100); requestAnimationFrame(go); }); since = performance.now(); };
    for (const [name, s] of Object.entries(look.shapes)) if (s.triangles) { pieces.add(name, s.build(), new THREE.Matrix4()); await breath(); }
    /** what only this place has, and goes with it */ const own: { dispose(): void }[] = [pieces, skin];
    const movers = (look.movers ?? []).map((v, i) => { const name = `mover ${i}`; v.at(0, m); pieces.add(name, v.shape.build(), m); return { v, name }; });
    const mesh = (g: THREE.BufferGeometry, by: THREE.Material): void => { own.push(by); const x = new THREE.Mesh(g, by); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; scene.add(x); };
    const flat = (g: THREE.BufferGeometry, by: THREE.Material): void => { const q = new SharedMeshes(by, { vertices: 4096, indices: 8192, pieces: 4 }); own.push(q, by); q.add('all', g, new THREE.Matrix4()); scene.add(q.group); };
    const blown: Leaves[] = [], grown = (g: { build(): THREE.BufferGeometry }, by: Leaves): void => { mesh(g.build(), by.material); blown.push(by); }, sun = toSun(light.air.hours.hour);
    await breath(); if (look.green?.triangles) grown(look.green, leafMaterial(await leafSheet(), { toSun: sun, calm: 0 }));
    await breath(); if (look.cloth?.triangles) grown(look.cloth, clothMaterial(await clothSheet(), { toSun: sun }));
    await breath(); if (look.awnings?.triangles) grown(look.awnings, awningMaterial(await awningSheets(), { toSun: sun, plain: false }));
    await breath(); if (look.goods?.triangles) mesh(look.goods.build(), goodsMaterial(await goodsSheets(), { plain: false }));
    await breath(); if (look.rock?.triangles) mesh(look.rock.build(), rockMaterial(await rockSheets()));
    const panes = all.flatMap((s) => s.panes), boards = all.flatMap((s) => s.boards), bills = all.flatMap((s) => s.bills);
    await breath(); if (panes.length) flat(paneMesh(panes), paneMaterial(rooms, dirt.noise, now));
    if (boards.length) { const atlas = await boardAtlas(boards); own.push(atlas.texture); flat(boardMesh(boards, atlas), boardMaterial(atlas, dirt.noise, now)); }
    if (bills.length) flat(billMesh(bills), await billMaterial(dirt.noise, now));
    await breath(); if (look.wet?.triangles) { const x = new THREE.Mesh(look.wet.build(), scanMaterial(scans, dirt, now, mirror ? { mirror } : {})); x.receiveShadow = true; own.push(x.material as THREE.Material); light.wet(x.material as THREE.Material); x.frustumCulled = false; scene.add(x); }
    for (const t of p.things ?? []) scene.add(t);
    const flash = Contact.lamp(); scene.add(flash);
    /** what belongs to it, where it stood and whether it was seen, when he came in the first time */
    let base = new Set(scene.children); const stands = new Map<THREE.Object3D, { seen: boolean; at: THREE.Vector3; turn: THREE.Quaternion; size: THREE.Vector3 }>();
    /** those of the last visit, whose shaders the next one's still find */ let last: THREE.Object3D[] = []; const shed = (l: THREE.Object3D[]): void => { for (const x of l) x.traverse((o) => { ((o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined)?.dispose(); }); };
    let seconds = 0, drawn = 0; const lamps = new SameLamps();
    // three.js makes them a slice at a time if it is asked beforehand, and all in one picture if not (Zhen's first in C2: 1.4 s). It works for the
    // target that is set when it is called, and between two slices it sets that one again: the page's pictures would then go into the pass and not on
    // to the screen, and all is black. So after every slice the page's own target is put back
    const shop = new Workshop(screen);
    const made = (o: THREE.Object3D, whole: boolean): Promise<void> => shop.does(async () => {
        const r = screen.renderer as unknown as THREE.WebGPURenderer & { _finishPreCompile?(): void }, slice = r._finishPreCompile, pass = light.dark.scenePass as unknown as { renderTarget: THREE.RenderTarget; options: { samples?: number }; setSize(w: number, h: number): void; getMRT(): unknown }; /* (what it needs is that this place has been drawn once: then the pass has its target. Not that the light is `ready`: its grids are written again and again, and for the first seconds of every place nothing was made beforehand at all) */ if (!slice || (!drawn && !whole)) return;
        /* (never drawn: the pass gets the target its first drawing would give it, as three's own PassNode.setup and updateBefore do) */ if (!drawn) { const rt = pass.renderTarget, size = r.getDrawingBufferSize(new THREE.Vector2()); rt.samples = pass.options.samples ?? r.samples; rt.texture.type = r.getOutputBufferType(); pass.setSize(size.x, size.y); }
        const target = r.getRenderTarget(), mrt = r.getMRT(), was = new Map<THREE.Object3D, [boolean, boolean]>(), back = (): void => { r.setRenderTarget(target); r.setMRT(mrt as never); };
        o.traverse((x) => { was.set(x, [x.visible, x.frustumCulled]); if (!whole) x.visible = true; x.frustumCulled = false; const g = (x as THREE.Mesh).geometry; if (g && !g.boundingSphere) g.computeBoundingSphere(); });
        r._finishPreCompile = function () { slice.call(this); back(); };
        try {
          let done: Promise<unknown>; try { r.setRenderTarget(pass.renderTarget); r.setMRT(pass.getMRT() as never); done = r.compileAsync(o, camera, scene); } finally { back(); for (const [x, [seen, culled]] of was) { x.visible = seen; x.frustumCulled = culled; } }
          await done;
        } finally { r._finishPreCompile = slice; back(); }
    });
    const view: Scenery & { bodies: unknown[] } = {
      bodies: [], flash, scene, light, get ready() { return light.ready; },
      draw(dt) {
        seconds += dt; for (const b of blown) b.wind(light.air.storm); for (const { v, name } of movers) { v.at(seconds, m); pieces.move(name, m); }
        light.frame(dt, drift.gone); light.render(); screen.pictures++; drawn++; lamps.look((renderer.lighting as unknown as { getNode(s: THREE.Scene): { getLights(): THREE.Light[] } }).getNode(scene).getLights());
      },
      lights({ x, y, z }) { camera.position.set(x, y + 1.9, z); light.frame(0, drift.gone); },
      makes: (o) => made(o, false), prepares: () => made(scene, true),
      /** drawn whole again: what is only drawn when it is asked for was drawn while shaders were still missing */ anew() { light.air.hours.sun.shadow.needsUpdate = true; light.dark.anew(); },
      // (what is shared between places stays: the scans, the dirt, the rooms and the painted sheets, look/sheet.ts)
      settles(but = []) { base = new Set(scene.children.filter((x) => !but.includes(x))); stands.clear(); for (const x of base) x.traverse((o) => { if (!(o as THREE.Bone).isBone) stands.set(o, { seen: o.visible, at: o.position.clone(), turn: o.quaternion.clone(), size: o.scale.clone() }); }); },
      wakes: () => shop.opens(),
      rests() {
        const stay = new Set((view.bodies as { body: { group: THREE.Object3D } }[]).map((b) => b.body.group)), out = scene.children.filter((x) => !base.has(x)); for (const x of out) scene.remove(x); for (const x of base) if (x.parent !== scene) scene.add(x);
        shed(last); last = [...stood].map((r) => r.deref()).filter((x): x is THREE.Object3D => !!x && !base.has(x) && !stay.has(x)); stood.clear(); for (const x of stay) stood.add(new WeakRef(x));
        for (const [o, s] of stands) { o.visible = s.seen; o.position.copy(s.at); o.quaternion.copy(s.turn); o.scale.copy(s.size); } flash.intensity = 0; light.film = false; light.indoors = 0; /* (not light.reset(): that paints the hour again, by the weather of that moment) */ light.air.power.turn('all', true, 0); /* (what was drawn here and hangs here no more: marks, hoops, a bout's people. Not the bodies that wait for him, nor this visit's things, whose shaders the next one's find) */ shop.shuts(() => { forgetsLoose(renderer, scene, [...stay, ...last]); light.dark.rests(); });
      },
      stop() { shed(last); last = []; letsGo(renderer, scene); shop.shuts(() => light.dispose()); for (const x of [scene, ...[...stood].map((r) => r.deref())]) x?.traverse((o) => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; g?.dispose(); }); stood.clear(); for (const x of own) x.dispose(); scene.clear(); },
    };
    return view;
  }
}
