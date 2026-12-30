// Shaders made in the background. Asked for while drawing, as three.js does it, the first picture of a place stands still until
// the graphics chip has translated every one of them: 14 to 16 s on a Mac that has never seen them (22 December 2026). Here they
// are asked for all at once and beside the drawing. What is not ready is left out of the picture and stands in it as soon as it is.
//
//   const ready = inBackground(renderer);      right after renderer.init()
//   await ready.all(() => pictures);           every shader asked for so far is there, and two pictures more asked for none
//
// One thing is never shown in parts: a person. Skin, clothes, head and hat have shaders of their own, and where the cover had gone before
// the last of them was there, a hat and a face walked about without a body (mission 4 and mission 7, 22 December 2026). So a person is
// left out as a whole until every part of him has been there once.
//
//   await ready.stands(him.group, () => pictures);   he is whole. The street may come piece by piece, he may not
//
// So cover the picture until all() has ended, or show only what may come piece by piece. Whatever is drawn only once in a
// while (a sun's shadow, a meter's first reading) has to be drawn again after it. WebGL2 needs KHR_parallel_shader_compile to do this.
import * as THREE from 'three/webgpu';
import { castAfter, shaderNext } from '../draw/shade-turns';
import { did, works } from '../core/works';
import { letsTextsGo } from './modules';
import { OnceMore, type Wants } from './once-more';
import { Gate } from './turns';
import { seeHouses } from './towers/facades';

type Promises = Promise<unknown>[];
/** three counts who needs it, and throws a finished shader away with the last one. One more is counted here: what the graphics chip has made once stays for as long as the page, and the next place finds it */
interface Used { usedTimes: number }
/** what three asks before it draws a thing */
interface Pipelines { isReady(item: Wants & { object: THREE.Object3D; camera?: THREE.Camera }): boolean }
interface Backend { isWebGPUBackend?: boolean; isWebGLBackend?: boolean; parallel?: { COMPLETION_STATUS_KHR: number } | null; get(pipeline: object): { pipeline?: unknown; error?: boolean }; createRenderPipeline(item: unknown, promises: Promises | null): void }
export interface Ready {
  /** what may be asked for now, and what waits its turn (turns.ts) */ readonly gate: Gate;
  /** shaders asked for, and those of them that are there */ readonly asked: number; readonly here: number;
  /** whose shaders they are, in the order they were asked for. What comes in here during play was missing from a picture: show it once before */ readonly names: readonly string[];
  /** whose shaders the chip has refused, each time it did (once-more.ts); and how many of them are missing now. Both are for whoever checks a page */ readonly failed: readonly string[]; readonly missing: number;
  /** ends when nothing is on its way or waits its turn, and two pictures in a row have asked for nothing. `pictures`: how many were drawn so far */
  all(pictures: () => number): Promise<void>;
  /** ends when nothing within `r` m of him has been missing for two pictures, and nothing that lies over the whole picture. What is farther off comes in while he plays */ near(him: THREE.Vector3Like, r: number, pictures: () => number): Promise<void>;
  /** ends when no part of whoever this is has been missing for two pictures */ stands(person: THREE.Object3D, pictures: () => number): Promise<void>;
}

/** ms: whoever is still held back after so long, with nothing coming in any more, is drawn as he is. A boss once stayed a name plate over an empty ring for his whole fight */
const STUCK = 3000;

/** whom a thing belongs to: the outermost group round it that holds a skinned mesh itself. A finished head has skin of its own and hangs in the body's group */
export function personOf(o: THREE.Object3D): THREE.Object3D | null {
  let is: THREE.Object3D | null = null; for (let at = o.parent; at && !(at as THREE.Scene).isScene; at = at.parent) if (at.children.some((c) => (c as THREE.SkinnedMesh).isSkinnedMesh)) is = at; return is;
}

const ball = new THREE.Sphere();
/** does it reach within `r` m of him? What is in no scene lies over the whole picture, and what has no size yet might be anywhere: both do */
export function reaches(o: THREE.Object3D, him: THREE.Vector3Like, r: number): boolean {
  let top: THREE.Object3D = o; while (top.parent) top = top.parent; if (!(top as THREE.Scene).isScene) return true;
  const m = o as THREE.Mesh & { boundingSphere?: THREE.Sphere | null }, size = m.boundingSphere ?? m.geometry?.boundingSphere; if (!size || !(size.radius >= 0)) return true;
  ball.copy(size).applyMatrix4(m.matrixWorld); return ball.center.distanceTo(him) - ball.radius < r;
}

/** ms: so long the cover waits for the lamps' light at most, for where the sun moves it is worked out again and again */
const LIGHT = 8000;
/**
 * A place's first pictures, under its cover: ends when they are whole. The heads, the shaders, and then the light of the lamps, which is worked
 * out beside the drawing too. At the first visit the shaders took longer than the light, and nobody missed the wait for it; on the way back they
 * were there already, and the street stood there dark and clear, without the lamps' mist, until the light came in (22 December 2026).
 */
export async function firstPictures(o: { arrived(): unknown; shaders: Pick<Ready, 'all'>; /** has the lamps' light come in? undefined: there is none */ light(): boolean | undefined; /** the eye measures anew */ anew(): void; pictures(): number; step(what: string): void }): Promise<void> {
  /* (The sun's shadow is drawn once in a while only. Whoever came in after its first drawing was asked for a shader of his shade when the light was in, and the cover waited once more: 26 shaders, 1.5 s on a Mac that has never seen them, 23 December 2026. So it is drawn again and again while the cover waits anyway) */ let last = o.pictures(); const again = setInterval(() => { if (o.pictures() > last) { last = o.pictures(); o.anew(); } }, 250);
  try { await whole(o); } finally { clearInterval(again); }
}
async function whole(o: Parameters<typeof firstPictures>[0]): Promise<void> {
  const rests = (): Promise<unknown> => new Promise((r) => setTimeout(r, 8)); await o.arrived(); o.step('heads'); await o.shaders.all(o.pictures); o.step('shaders'); { const by = performance.now() + LIGHT; while (o.light() === false && performance.now() < by) await rests(); } o.step('light');
  /* (the eye measures the lit place, not the dark one) */ o.anew(); const n = o.pictures(); while (o.pictures() < n + 3) await rests();
}

export function inBackground(renderer: THREE.WebGPURenderer): Ready {
  letsTextsGo(renderer);
  const backend = renderer.backend as unknown as Backend, was = backend.createRenderPipeline; let asked = 0, here = 0, /** when a shader last came in: while they come, somebody who waits is not forgotten */ moved = 0; const names: string[] = [];
  // Three polls KHR_parallel_shader_compile when given a promise list.
  // Its normal pipeline readiness check then waits for the bindings too.
  // A driver without that extension keeps the synchronous path.
  const parallel = backend.isWebGPUBackend || (backend.isWebGLBackend && typeof backend.parallel?.COMPLETION_STATUS_KHR === 'number');
  if (parallel) seeHouses(renderer);
  /** how many shaders are on their way for a thing */ const coming = new Map<THREE.Object3D, number>(), gate = new Gate(personOf), misses = (person: THREE.Object3D): boolean => { if (gate.lacks(person)) return true; for (const o of coming.keys()) for (let at: THREE.Object3D | null = o; at; at = at.parent) if (at === person) return true; return false; };
  gate.preparing = () => shaderNext(renderer);
  /** whose a thing is, as long as he has never been whole. After that he is drawn as he comes: a new sword must not make him blink */ const whose = new WeakMap<THREE.Object3D, THREE.Object3D | null>(), met = new WeakMap<THREE.Object3D, number>(), whole = new WeakSet<THREE.Object3D>();
  const waits = (o: THREE.Object3D): boolean => {
    let person = whose.get(o); if (person === undefined) whose.set(o, (person = personOf(o))); if (!person) return false;
    if (!whole.has(person)) { /* (his other parts are asked for in the same picture, after this one: a picture is drawn in one go, so what is put off comes after the last of them) */ if (!met.has(person)) { const t = performance.now(); void Promise.resolve().then(() => met.set(person, t)); return true; } if (misses(person)) { if (performance.now() - Math.max(met.get(person)!, moved) < STUCK) return true; console.warn(`drawn as he is, for part of him never came: ${person.name || 'somebody'} (${[...coming.keys()].filter((x) => { for (let at: THREE.Object3D | null = x; at; at = at.parent) if (at === person) return true; return false; }).map((x) => x.name || x.type).join(', ')})`); } whole.add(person); }
    whose.set(o, null); return false;
  };
  if (parallel) {
    type Pass = { overrideMaterial?: { isShadowPassMaterial?: boolean } | null } | undefined;
    const r = renderer as unknown as { renderObject?: (o: THREE.Object3D, scene: Pass, camera: unknown, geometry: unknown, m: THREE.Material, ...rest: unknown[]) => void };
    const draws = r.renderObject;
    // At this hook Three still passes a wall's original material, even
    // when the scene replaces it with a depth program a moment later.
    if (draws) r.renderObject = function (o, scene, camera, geometry, m, ...rest) {
      if (gate.lets(o, m, scene?.overrideMaterial?.isShadowPassMaterial)) draws.call(this, o, scene, camera, geometry, m, ...rest);
    };
  }
  const more = new OnceMore((p) => backend.get(p), (item) => backend.createRenderPipeline(item, null));
  const { _pipelines: lines } = renderer as unknown as { _pipelines?: Pipelines };
  const linking = new WeakMap<object, Promise<unknown>>();
  if (parallel && lines) {
    const is = lines.isReady;
    lines.isReady = function (item) {
      more.drawn(item);
      const ready = !waits(item.object) && is.call(this, item);
      if (!ready && item.pipeline && item.camera) {
        const waiting = linking.get(item.pipeline);
        if (waiting) castAfter(item.camera, waiting);
      }
      return ready;
    };
  }
  if (parallel) backend.createRenderPipeline = function (item, promises) {
    const mine: Promises = promises ?? []; const from = mine.length;
    was.call(this, item, mine); asked++; works(); const { pipeline: p } = item as { pipeline?: Used & { vertexProgram?: Used; fragmentProgram?: Used } }; for (const x of [p, p?.vertexProgram, p?.fragmentProgram]) if (x) x.usedTimes++;
    const { material, object } = item as { material?: { name?: string; type?: string }; object?: { name?: string } }; const name = `${material?.name || material?.type || '?'} on ${object?.name || '?'}`; names.push(name);
    /* (nobody waits for his shade alone: it is drawn again when all have come) */ const thing = material?.name === 'ShadowMaterial' ? undefined : (item as { object?: THREE.Object3D }).object; if (thing) coming.set(thing, (coming.get(thing) ?? 0) + 1);
    const done = Promise.allSettled(mine.slice(from))
      .then(() => { if (p) linking.delete(p); more.answered(p, name); here++; moved = performance.now(); if (thing) { const n = coming.get(thing)! - 1; if (n) coming.set(thing, n); else coming.delete(thing); } works(); did('shaders'); });
    // During the opening firstPictures already refreshes the maps.
    if (p && mine.length > from && material?.name === 'ShadowMaterial' && gate.mode !== 'first') linking.set(p, done);
  };
  return {
    gate, get asked() { return asked; }, get here() { return here; }, names, failed: more.failed, get missing() { return more.missing; },
    async stands(person, pictures) { for (let from = pictures(); pictures() < from + 2 || misses(person);) { if (misses(person)) from = pictures(); await new Promise((done) => setTimeout(done, 8)); } },
    async near(him, r, pictures) { const lacks = (): boolean => { for (const o of coming.keys()) if (reaches(o, him, r)) return true; return false; }; for (let from = pictures(); pictures() < from + 2 || lacks();) { if (lacks()) from = pictures(); await new Promise((done) => setTimeout(done, 8)); } },
    async all(pictures) {
      for (let seen = -1, since = 0; ;) {
        if (asked !== seen || here < asked || gate.held) { seen = asked; since = pictures(); } else if (pictures() >= since + 2) return;
        await new Promise((done) => setTimeout(done, 8));
      }
    },
  };
}
/** What three keeps of every thing it has ever drawn in that scene: its shaders' values, and with them the thing and the whole scene. It lets that go only with the
 *  material, and clothes, props and painted sheets are worn for as long as the page is open: so every place he had left stayed in memory, 340 MB a change (22 December 2026) */
export function letsGo(renderer: THREE.WebGPURenderer, scene: THREE.Scene): void {
  const all = (renderer as unknown as { _objects?: { _renderObjects?: Set<{ scene: unknown; dispose(): void }> } })._objects?._renderObjects; if (all) for (const o of [...all]) if (o.scene === scene) o.dispose();
}
