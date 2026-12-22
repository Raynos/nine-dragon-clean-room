// The Red Door block in grey, which can really fall (B10a).
//   ?at=roof   where he starts   ?live=1   what a frame costs   ?tier=phone   as a phone has it   ?gl=1   WebGL2
// Something to bring it down with is there only on a development server: F, where he looks; G, the whole lowest storey.
import { FallSounds } from '../../src/audio/fall-sounds';
import { Asker } from '../../src/fall/asker';
import { Falls } from '../../src/fall/falls';
import { Harm, struck } from '../../src/fall/harm';
import { LIMITS } from '../../src/fall/collapse';
import { Show } from '../../src/fall/show';
import { press } from '../../src/core/sheet';
import { Hud } from '../../src/move/hud';
import { settings } from '../../src/ui/settings';
import { Page } from '../../src/page/engine';
import { buildCase } from '../../src/page/grounds/five';
import { PARTS } from '../../src/page/parts';
import { compile } from '../../src/plan/compile';
import { five } from '../../src/plan/five';

const $ = (id: string): HTMLElement => document.getElementById(id)!, q = new URLSearchParams(location.search);
async function boot(): Promise<void> {
  const page = await Page.open($('gl') as HTMLCanvasElement, buildCase('Red Door'), { query: q, sounds: true }), { graph } = compile(five['Red Door']()), { asker } = Asker.thread();
  const falls = new Falls(page.phys, asker, LIMITS[page.tier.name === 'phone' ? 'phone' : 'laptop']), show = new Show(falls.collapse); page.drawing.scene.add(show.group);
  const ready = new Promise<void>((ok) => { asker.onReady = () => ok(); }); falls.add('Red Door block', { graph });
  falls.onOpen = (of, what) => { show.open(of, what); void page.dropBuilding(of); }; falls.onWarn = (of, ids) => show.warn(of, ids);
  falls.sounds = new FallSounds(page.sounds!.audio);
  // what comes down on him hurts, and his health shows as on the walking page
  const harm = new Harm(falls.collapse), hud = new Hud(), hears = page.hero.onMove; hud.hears(page.input); page.hero.onMove = (e) => { hears?.(e); hud.tell(e); };
  page.frames.push((dt) => { const on = page.input.device, say = (id: 'grapple' | 'jump'): string => press(id, on, settings.keys).caps[0]; hud.update(dt, page.hero, page.back.black, on === 'touch' ? null : { hook: say('grapple'), jump: say('jump') }); });
  const cost = { tick: 0, frame: 0, worst: 0 }; page.ticks.push((dt) => { const t = performance.now(); falls.tick(dt); harm.tick(dt); struck(page.hero, harm, dt); show.tick(); cost.tick = performance.now() - t; cost.worst = Math.max(cost.worst, cost.tick); if (page.input.consume('reload')) page.go(page.built.stations[0].at, page.built.stations[0].facing); });
  page.frames.push((dt) => { const t = performance.now(); show.frame(dt); cost.frame = performance.now() - t; });
  Object.assign(window, { __page: page, __falls: falls, __cost: cost }); page.run();
  // (hot: there on a development server and in no build at all. DEV would follow NODE_ENV, and a build started with the wrong one would hold the weapon)
  if (import.meta.hot) { const { charge } = await import('../../src/fall/charge'), keys = $('keys').textContent; Object.assign(window, { __charge: charge(page, falls, (text) => { $('keys').textContent = `${text}. ${keys}`; }) }); $('keys').textContent = `F blows up what he looks at, G the lowest storey. ${keys}`; }
  const live = $('live'); live.hidden = q.get('live') !== '1'; if (!live.hidden) setInterval(() => { const r = page.parts.read(), row = (n: string, v: readonly number[]): string => `${n.padEnd(8)}${v.map((x) => x.toFixed(2).padStart(7)).join('')}`; live.textContent = [`${page.backend}, ${page.tier.name}, ${r.fps} frames a second, ${r.draws} draws, ${Math.round(r.triangles / 1000)}k triangles`, `${falls.collapse.loose.length} loose, ${falls.collapse.rubble.length} lie still, tick ${cost.tick.toFixed(1)} ms (worst ${cost.worst.toFixed(1)}), sum ${falls.took.toFixed(0)} ms`, ...PARTS.flatMap((p) => r.parts[p] ? [row(p, r.parts[p])] : [])].join('\n'); }, 500);
  await ready; await new Promise<void>((done) => { let n = 0; const look = (): void => { if (!page.held && ++n > 3) { page.frames.splice(page.frames.indexOf(look), 1); done(); } }; page.frames.push(look); }); $('wait').hidden = true; document.body.dataset.ready = 'yes';
}
boot().catch((e: unknown) => { $('wait').hidden = false; $('wait').textContent = 'This page could not start. Reload it, or try another browser.'; console.error(e); });
