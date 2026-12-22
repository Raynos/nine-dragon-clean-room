// The crowd (row R1) in the look helper's deep street, framed like the approved picture 02b.
//   ?place=sunny   the street high up in the sun (src/crowd/sunny.ts)     &near=1   only the three near the lens
//   ?empty=1   the street alone     &walkers=66   &plain=1 (grey clothes, the street's own light only)   &bodies=24     &ratio=1   &size=1672x941   &without=rain,mirror
//   &lite=0   without the light shader that bodies past six metres have (src/crowd/lite.ts); &thin=1  who is small in the picture has 2,800 triangles instead of 6,000
//   &off=bodies,things,figures,shade,shapes,sun   these are not drawn, all else stays as it was: what does each cost?
//   __people.cost() measures the whole view; __people.film(600, address) films it
//   ?moment=1   nobody moves until __people.moment(240, address): so many frames of a sixtieth from the same start, the last sent there as a png
//   ?eye=x,y,z,yaw,pitch,fov   another place for the lens
import { openStand } from '../../src/look/stand/open';
import { GORGE_BOXES } from '../../src/look/stand/gorge';
import { gorgePeople, type Box } from '../../src/crowd/gorge';
import { sunnyPeople } from '../../src/crowd/sunny';
import { THIN } from '../../src/crowd/body';
import { LITE } from '../../src/crowd/view';
import type { CityAir } from '../../src/look/light/air';
import { toSun } from '../../src/look/light/hours';
import { mirrored } from '../../src/town/figures';

const q = new URLSearchParams(location.search), say = document.getElementById('say')!, num = (k: string, or: number): number => Number(q.get(k) ?? or);
const sun = q.get('place') === 'sunny';
if (!sun) q.set('place', 'gorge');
interface Lookers { air: CityAir | null; dark: { clear(m: unknown): void }; frame(n: number): Promise<unknown> }

LITE.on = q.get('lite') !== '0';
if (q.get('thin') === '1') THIN.from = 6.4;
async function open(): Promise<void> {
  const stand = await openStand(document.getElementById('gl') as HTMLCanvasElement, q), at = q.get('eye')?.split(',').map(Number);
  // &letgo=1: whoever leaves gives the chip's memory back at once, to measure whether that is what stays behind
  if (q.get('letgo') === '1') addEventListener('pagehide', () => (stand.renderer as unknown as { backend: { device?: { destroy(): void } } }).backend.device?.destroy());
  if (at) stand.aim({ eye: [at[0], at[1], at[2]], yaw: at[3], pitch: at[4], fov: at[5] ?? 60 });
  const own = (window as unknown as { __stand: Lookers }).__stand, took: number[] = [], fixed = q.get('moment') === '1';
  const off = new Set(q.get('off')?.split(',') ?? []);
  let held = fixed, ticks = 0;
  const people = q.get('empty') === '1' ? null : sun ? await sunnyPeople(stand.scene, stand.camera, { walkers: q.has('walkers') ? num('walkers', 34) : undefined, bodies: num('bodies', 24), near: q.get('near') === '1', sun: { renderer: stand.renderer, way: toSun(own.air!.hours.hour), sun: (p) => own.air!.light.grids.air(p).sun } }) : await gorgePeople(stand.scene, stand.camera, { power: own.air?.weather().power, boxes: GORGE_BOXES as unknown as Box[], walkers: num('walkers', 66), bodies: num('bodies', 24), ...(q.get('plain') === '1' && { plain: { coat: [0.5, 0.5, 0.5], trim: [0.5, 0.5, 0.5], legs: [0.5, 0.5, 0.5] } }) });
  if (people) {
    for (const m of people.clear) own.dark.clear(m);
    stand.ticks.push((real, time) => { if (held) return; const dt = fixed ? 1 / 60 : real, seconds = fixed ? ++ticks / 60 : time, from = performance.now(); people.frame(dt, seconds); if (off.size) people.view.hide(off); took.push(performance.now() - from); if (took.length > 600) took.shift(); });
  }
  // &mirror=0: nobody in the wet floor, to compare
  if (q.get('mirror') === '0') mirrored.value = -1e6;
  await stand.settle(40);
  say.textContent = '';
  const cost = async (): Promise<unknown> => { took.length = 0; const whole = await own.frame(300), s = [...took].sort((a, b) => a - b); return { ...(whole as object), people: s.length ? { ms: s[s.length >> 1], worst: s[Math.floor(s.length * 0.95)] } : null, seen: people && { ...people.view.seen } }; };
  /** films `n` frames of a sixtieth of a second each, however slow the machine: every picture goes to that address as a jpeg */
  const film = async (n: number, to: string, last = false): Promise<number> => {
    const { renderer } = stand, draw = renderer.getAnimationLoop() as unknown as () => void, clock = performance.now.bind(performance); let t = clock();
    await renderer.setAnimationLoop(null); performance.now = () => t; held = false;
    // (three.js draws its passes anew only once the browser has begun another frame: without waiting for one, the picture is of some moment long before)
    const next = (): Promise<unknown> => new Promise((done) => { requestAnimationFrame(() => done(0)); setTimeout(done, 400); });
    try {
      for (let i = 0; i < n; i++) { await next(); t += 1000 / 60; draw(); if (last && i < n - 1) continue; const b = await new Promise<Blob | null>((done) => renderer.domElement.toBlob(done, last ? 'image/png' : 'image/jpeg', 0.95)); await fetch(to, { method: 'POST', body: b }); }
    } finally { held = fixed; performance.now = clock; await renderer.setAnimationLoop(draw); }
    return n;
  };
  Object.assign(window, { __people: { done: true, stand, people, cost, film, moment: (n: number, to: string) => film(n, to, true), mirrored } });
}
open().catch((e: Error) => { say.textContent = `This page could not start: ${e.message}`; console.error(e); });
