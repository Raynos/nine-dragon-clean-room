// The crowd (row R1) in the look helper's deep street, framed like the approved picture 02b.
//   ?empty=1   the street alone     &walkers=46   &bodies=24     &ratio=1   &size=1672x941   &without=rain,mirror
//   __people.cost() measures the whole view; __people.film(600, address) films it
//   ?eye=x,y,z,yaw,pitch,fov   another place for the lens
import { openStand } from '../../src/look/stand/open';
import { GORGE_BOXES } from '../../src/look/stand/gorge';
import { gorgePeople, type Box } from '../../src/crowd/gorge';
import { mirrored } from '../../src/town/figures';

const q = new URLSearchParams(location.search), say = document.getElementById('say')!, num = (k: string, or: number): number => Number(q.get(k) ?? or);
q.set('place', 'gorge');
interface Lookers { dark: { clear(m: unknown): void }; frame(n: number): Promise<unknown> }

async function open(): Promise<void> {
  const stand = await openStand(document.getElementById('gl') as HTMLCanvasElement, q), at = q.get('eye')?.split(',').map(Number);
  if (at) stand.aim({ eye: [at[0], at[1], at[2]], yaw: at[3], pitch: at[4], fov: at[5] ?? 60 });
  const own = (window as unknown as { __stand: Lookers }).__stand, took: number[] = [];
  const people = q.get('empty') === '1' ? null : await gorgePeople(stand.scene, stand.camera, { boxes: GORGE_BOXES as unknown as Box[], walkers: num('walkers', 46), bodies: num('bodies', 24) });
  if (people) {
    for (const m of people.clear) own.dark.clear(m);
    stand.ticks.push((dt, seconds) => { const from = performance.now(); people.frame(dt, seconds); took.push(performance.now() - from); if (took.length > 600) took.shift(); });
  }
  // &mirror=0: nobody in the wet floor, to compare
  if (q.get('mirror') === '0') mirrored.value = -1e6;
  await stand.settle(40);
  say.textContent = '';
  const cost = async (): Promise<unknown> => { took.length = 0; const whole = await own.frame(300), s = [...took].sort((a, b) => a - b); return { ...(whole as object), people: s.length ? { ms: s[s.length >> 1], worst: s[Math.floor(s.length * 0.95)] } : null, seen: people && { ...people.view.seen } }; };
  /** films `n` frames of a sixtieth of a second each, however slow the machine: every picture goes to that address as a jpeg */
  const film = async (n: number, to: string): Promise<number> => {
    const { renderer } = stand, draw = renderer.getAnimationLoop() as unknown as () => void, clock = performance.now.bind(performance); let t = clock();
    await renderer.setAnimationLoop(null); performance.now = () => t;
    try {
      for (let i = 0; i < n; i++) { t += 1000 / 60; draw(); const b = await new Promise<Blob | null>((done) => renderer.domElement.toBlob(done, 'image/jpeg', 0.95)); await fetch(to, { method: 'POST', body: b }); }
    } finally { performance.now = clock; await renderer.setAnimationLoop(draw); }
    return n;
  };
  Object.assign(window, { __people: { done: true, stand, people, cost, film, mirrored } });
}
open().catch((e: Error) => { say.textContent = `This page could not start: ${e.message}`; console.error(e); });
