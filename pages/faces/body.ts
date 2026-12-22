// ?body: Ren Tao's head on the game's own body, as he stands, walks, runs and talks. ?old keeps the body's first head,
// ?many=8 draws that many of him (for a timing), ?far=3 stands the camera so many metres away.
import * as THREE from 'three/webgpu';
import { create, type Hero } from '../../src/hero/hero';
import type { HeroState } from '../../src/hero/state';
import { Worn } from '../../src/faces/worn';
import { Lights, RIGS } from '../../src/faces/light';
import { darkPicture } from '../../src/look/dark';

/** the lamps of light.ts are set for a head that stands in the middle */
const DOWN = -1.64;
const DOES: Record<string, Partial<HeroState> & { speed: number }> = {
  stand: { speed: 0 }, walk: { speed: 1.6 }, run: { speed: 6, sprinting: true }, talk: { speed: 0, speak: 1 },
};

export async function openBody(canvas: HTMLCanvasElement, ask: URLSearchParams): Promise<void> {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, trackTimestamp: ask.has('time') });
  renderer.toneMapping = THREE.AgXToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  await renderer.init();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, .1, 60), lights = new Lights(renderer, scene, 1024);
  const people: Hero[] = Array.from({ length: Number(ask.get('many') ?? 1) }, (_, i) => { const h = create({}, 1, ask.has('phone') ? 'heroPhone' : 'hero'); h.group.name = `him ${i}`; scene.add(h.group); return h; });
  if (!ask.has('old')) await Promise.all(people.map((h) => Worn.on(h, 'ren-tao')));
  const now = { does: ask.get('does') ?? 'stand', turn: Number(ask.get('turn') ?? 0), far: Number(ask.get('far') || 3), high: 1.45, aim: 1.35, fov: 40, light: (ask.get('light') ?? 'lamp') as keyof typeof RIGS };
  const light = (): void => { const k = now.light in RIGS ? now.light : 'lamp'; lights.set(RIGS[k]); };
  light();
  const dark = darkPicture(renderer, scene, camera, { shade: false, glow: false, grade: false });
  let before = 0, frames = 0;
  const step = (dt: number): void => {
    const d = DOES[now.does] ?? DOES.stand, a = now.turn * Math.PI / 180;
    people.forEach((h, i) => h.update(dt, { pos: { x: (i % 4 - (Math.min(4, people.length) - 1) / 2) * .9, y: DOWN, z: -Math.floor(i / 4) * .9 }, facing: a, vel: { x: Math.sin(a) * d.speed, y: 0, z: Math.cos(a) * d.speed }, grounded: true, mode: 'move', sprinting: d.sprinting ?? false, speak: d.speak ?? 0 } as HeroState));
  };
  const draw = (t: number): void => {
    const dt = Math.min(.05, (t - before) / 1000); before = t; step(dt);
    renderer.setPixelRatio(Number(ask.get('ratio') ?? Math.min(devicePixelRatio, 2))); renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight; camera.fov = now.fov; camera.position.set(0, now.high + DOWN, now.far); camera.lookAt(0, now.aim + DOWN, 0); camera.updateProjectionMatrix(); dark.render(); frames++;
  };
  renderer.setAnimationLoop(draw);
  const settle = async (n: number): Promise<void> => { const to = frames + n; while (frames < to) await new Promise((r) => setTimeout(r, 10)); };
  Object.assign(window, { __faces: { people, renderer, scene, camera, now, triangles: { all: 0 }, step,
    /** a flash, 0 to 1, and how far he is gone, 0 to 1 */
    hit: async (lit: number, gone: number): Promise<void> => { for (const h of people) { h.lit.setScalar(lit); h.fade(gone); } await settle(20); },
    show: async (o: Partial<typeof now>): Promise<void> => { Object.assign(now, o); light(); await settle(50); },
    /** milliseconds of drawing on the graphics card and of moving him, the middle one of `n` frames */
    time: async (n = 120): Promise<{ card: number; moving: number; draws: number; triangles: number }> => {
      renderer.setAnimationLoop(null);
      const card: number[] = [], moving: number[] = []; let draws = 0, triangles = 0;
      for (let i = 0; i < n; i++) {
        await new Promise((r) => requestAnimationFrame(r));
        const a = performance.now(); step(1 / 60); moving.push(performance.now() - a); renderer.info.reset(); dark.render(); draws = renderer.info.render.drawCalls; triangles = renderer.info.render.triangles;
        const ms = await renderer.resolveTimestampsAsync(THREE.TimestampQuery.RENDER); if (ms) card.push(ms);
      }
      const mid = (v: number[]): number => v.sort((p, q) => p - q)[v.length >> 1] ?? NaN;
      renderer.setAnimationLoop(draw); return { card: mid(card), moving: mid(moving), draws, triangles };
    } } });
  await settle(4); document.body.dataset.ready = 'yes';
}
