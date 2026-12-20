// Nine Dragon City V2: which page this is. Small on purpose: it starts what takes long, then fetches that page and no other.
//   ?tier=phone|desktop  the tier (else by device)     ?gl=1    WebGPURenderer's WebGL2 backend
//   ?course=1            the movement test course      ?live=1  frame readings on the page
//   (default)            Dead Drop on the walked Stack (world/page.ts)
//   ?city=1&stack=0      the earlier Sunny City, with its own save
//   ?city=1&walk=1       the whole city in grey
//   ?place=taiping-ward  one District by hand, on its own (places/page.ts)
//   ?touch=1             the touch controls from the start (else by device, or at the first finger)
//   ?dev=1              the readings in the corner of the city's pages
//   ?mute=1              no sound (always so for a driven browser)
//   ?scene=dont-go       the first cutscene, "Don't go up there", with its own people and place (scene/proof.ts)
//   ?scene=demo          a cutscene in stand-ins on the course, then people talking as you walk (scene/demo.ts)
//                        P pauses, hold Enter or the button skips
import { pickTier } from './render/tier';
import { cover } from './ui/cover';
import { settings } from './ui/settings';
import { wake } from './world/source';

const q = new URLSearchParams(location.search), on = (k: string) => q.get(k) === '1';
// before anything is built: everything after this may depend on it
if (!q.has('tier') && settings.picture !== 'auto') q.set('tier', settings.picture);
const tier = pickTier(q, { coarse: matchMedia('(pointer: coarse)').matches, width: innerWidth, height: innerHeight });
const tag = document.getElementById('tag')!;
tag.textContent = `${tier.name} tier, loading`;

// Keep this in sync with the page's pre-script cover in index.html.
const city = !on('arena') && !q.has('place') && (on('city') || (
  q.get('city') !== '0' && !on('course') && !q.has('scene')
));
// the old city's builder reads its plan while the engines are still on their way
if (city) { if (on('old')) wake(); cover.step('script'); }
(q.has('place') ? import('./places/page').then((m) => m.bootPlace(tier, q)) : on('arena') ? import('./combat/page').then((m) => m.bootArena(tier, q)) : city ? import('./world/page').then((m) => m.bootCity(tier, q)) : import('./course/page').then((m) => m.bootCourse(tier, q))).catch((e) => {
  // Limit recovery to downloading an application module. A renderer or
  // gameplay error needs the original diagnostic and must never replay.
  const message = String(e?.message ?? e);
  const transfer = /failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|unable to preload CSS/i.test(message);
  if (transfer && !document.dispatchEvent(new Event('nine-dragon:missing-script', { cancelable:true }))) return;
  cover.fail(transfer ? 'Check your connection and try again.' : message);
  tag.textContent = `could not start: ${message}`;
  throw e;
});
