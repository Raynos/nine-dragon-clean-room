// Nine Dragon City V2: which page this is. Small on purpose: it starts what takes long, then fetches that page and no other.
//   ?tier=phone|desktop  the tier (else by device)     ?gl=1    WebGPURenderer's WebGL2 backend
//   ?course=1            the movement test course      ?live=1  frame readings on the page
//   ?city=1              the whole city in grey (world/page.ts)
//   ?place=taiping-ward  one District by hand, on its own (places/page.ts)
//   ?touch=1             the touch controls from the start (else by device, or at the first finger)
//   ?mute=1              no sound (always so for a driven browser)
//   ?scene=dont-go       the first cutscene, "Don't go up there", with its own people and place (scene/proof.ts)
//   ?scene=demo          a cutscene in stand-ins on the course, then people talking as you walk (scene/demo.ts)
//                        P pauses, hold Enter or the button skips
import { pickTier } from './render/tier';
import { wake } from './world/source';

const q = new URLSearchParams(location.search), on = (k: string) => q.get(k) === '1';
// before anything is built: everything after this may depend on it
const tier = pickTier(q, { coarse: matchMedia('(pointer: coarse)').matches, width: innerWidth, height: innerHeight });
const tag = document.getElementById('tag')!;
tag.textContent = `${tier.name} tier, loading`;

const city = on('city') && !on('arena') && !q.has('place');
// the city's builder reads the plan while the engines are still on their way
if (city) wake();
(q.has('place') ? import('./places/page').then((m) => m.bootPlace(tier, q)) : on('arena') ? import('./combat/page').then((m) => m.bootArena(tier, q)) : city ? import('./world/page').then((m) => m.bootCity(tier, q)) : import('./course/page').then((m) => m.bootCourse(tier, q))).catch((e) => {
  tag.textContent = `could not start: ${e?.message ?? e}`;
  throw e;
});
