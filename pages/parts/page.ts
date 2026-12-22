// Every part and every piece of furniture (rows L23 and L24): one by one, on a sheet, in five rooms and on a street corner.
//   ?show=things&n=12   one piece     ?sheet=home   a page of pieces     ?room=1 to 5     ?corner     ?still hides the words
import { PLACES } from './places';
import { openStage } from './stage';

const ask = new URLSearchParams(location.search), $ = (q: string): HTMLElement => document.querySelector<HTMLElement>(q)!;
if (ask.has('still')) document.body.classList.add('still');
async function open(): Promise<void> {
  const name = ask.get('show') ?? 'things', { place, title, words, next } = PLACES[name](ask);
  $('nav').innerHTML = Object.keys(PLACES).map((k) => `<a href="?show=${k}"${k === name ? ' class="on"' : ''}>${k}</a>`).join('');
  $('#say').innerHTML = `<b></b><span></span>`; $('#say b').textContent = title; $('#say span').textContent = words;
  for (const [label, to] of Object.entries(next ?? {})) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { location.search = to; }; $('#step').append(b); }
  const canvas = document.querySelector<HTMLCanvasElement>('#gl')!, stage = await openStage(canvas, place, ask), spots = place.spots, first = spots[ask.get('spot') ?? ''] ?? Object.values(spots)[0];
  // drag to walk round what stands in the middle, wheel to come nearer
  let turn = 0, lift = 0, near = 1; const look = (): void => { const d = [0, 1, 2].map((i) => first.eye[i] - first.at[i]), c = Math.cos(turn), q = Math.sin(turn); stage.aim({ ...first, eye: [first.at[0] + (d[0] * c + d[2] * q) * near, Math.max(.08, first.at[1] + d[1] * near + lift), first.at[2] + (d[2] * c - d[0] * q) * near] }); };
  canvas.onpointermove = (e) => { if (e.buttons) { turn -= e.movementX * .006; lift += e.movementY * .008; look(); } }; canvas.onwheel = (e) => { near = Math.max(.25, Math.min(2.5, near * Math.exp(e.deltaY * .001))); look(); };
  addEventListener('keydown', (e) => { const to = Object.values(next ?? {}); if (e.key === 'ArrowRight' && to[1]) location.search = to[1]; if (e.key === 'ArrowLeft' && to[0]) location.search = to[0]; });
  await place.begin?.(stage); look(); await stage.settle();
  Object.assign(window, { __parts: { stage, info: stage.info }, __camera: { spots: Object.keys(spots), hold: async (s: Parameters<typeof stage.aim>[0]) => { stage.aim(s); await stage.settle(); }, go: async (k: string) => { stage.aim(spots[k]); await stage.settle(); } } });
  document.body.dataset.ready = 'yes';
}
open().catch((e: Error) => { $('#say').textContent = `This page could not start: ${e.message}`; console.error(e); });
