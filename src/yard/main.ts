// The yard's page (pages/yard/). `?strip=cut` draws a clip as a strip of pictures (strip.ts); without it, a fight (play.ts).
import { Stage } from './stage';
import { play } from './play';
import { strip } from './strip';

const q = new URLSearchParams(location.search), canvas = document.getElementById('gl') as HTMLCanvasElement;
const page = window as unknown as { yard: { done: boolean | string } };
page.yard = { done: false };
async function boot(): Promise<void> {
  const stage = await Stage.make(canvas, { gl: q.get('gl') === '1' });
  if (!q.has('strip')) { Object.assign(page.yard, await play(stage, q)); return; }
  stage.build([{ x: 0, y: -0.5, z: 0, hx: 40, hy: 0.5, hz: 40 }]);
  canvas.style.display = 'none';
  await strip(stage, q, document.body);
}
boot().then(() => { page.yard.done = true; }, (e: unknown) => { page.yard.done = 'error ' + String(e instanceof Error ? e.stack : e); });
